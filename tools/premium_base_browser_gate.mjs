import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57995').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN,moduleSpec=process.env.PUPPETEER_MODULE;
assert(chrome&&moduleSpec,'CHROME_BIN and PUPPETEER_MODULE are required');
const {default:puppeteer}=await import(moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec);
const out=process.env.RPM_QA_DIR||'visual/premium-base/chrome'; await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,errors:[],httpErrors:[],shots:[]};
try{
  const page=await browser.newPage(); await page.setViewport({width:900,height:900,deviceScaleFactor:1});
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/tools/premium-base-browser-viewer.html?t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__premiumBaseQA?.debug?.().ready===true,{timeout:45000});
  const initial=await page.evaluate(()=>window.__premiumBaseQA.debug()); result.initial=initial;
  assert.deepEqual(initial.errors,[]); assert.deepEqual(initial.carrierArt,[]);
  assert(initial.premiumMeshes>=21,`premium meshes ${initial.premiumMeshes}`);
  assert(initial.animations.length>=32,`animations ${initial.animations.length}`);
  const height=initial.bounds.size[1]; assert(height>.63&&height<.69,`height ${height}`);
  for(const angle of ['front','threeQuarter','side','back']){
    await page.evaluate(a=>window.__premiumBaseQA.setAngle(a),angle); await new Promise(r=>setTimeout(r,250));
    const file=path.join(out,`premium-${angle}.png`); await page.screenshot({path:file}); result.shots.push(file);
  }
  await page.evaluate(()=>{window.__premiumBaseQA.setAnimation('none');window.__premiumBaseQA.setAngle('threeQuarter')}); await new Promise(r=>setTimeout(r,120));
  result.walkBaseline=await page.evaluate(()=>window.__premiumBaseQA.debug());
  const walkOk=await page.evaluate(()=>window.__premiumBaseQA.setAnimation('walk'));
  assert.equal(walkOk,true); await page.evaluate(()=>window.__premiumBaseQA.advance(.20)); await new Promise(r=>setTimeout(r,80));
  const walkFile=path.join(out,'premium-walk-threeQuarter.png'); await page.screenshot({path:walkFile}); result.shots.push(walkFile);
  result.final=await page.evaluate(()=>window.__premiumBaseQA.debug());
  const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  result.poseMotion={handL:delta(result.walkBaseline.pose.PREMIUM_HAND_L,result.final.pose.PREMIUM_HAND_L),footL:delta(result.walkBaseline.pose.PREMIUM_FOOT_L,result.final.pose.PREMIUM_FOOT_L)};
  assert(result.poseMotion.handL>.01,'walk must move hand shell'); assert(result.poseMotion.footL>.005,'walk must move foot shell');
  assert.deepEqual(result.errors,[]); assert.deepEqual(result.httpErrors,[]); result.ok=true;
}finally{
  await fs.writeFile(path.join(out,'premium-base-browser-result.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify({ok:result.ok,meshes:result.initial?.premiumMeshes,animations:result.initial?.animations?.length,height:result.initial?.bounds?.size?.[1],shots:result.shots.length,poseMotion:result.poseMotion},null,2));
