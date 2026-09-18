import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:58019').replace(/\/+$/,'');
const out=process.env.RPM_NIM_QA_DIR||'./visual/nim-canon/chrome';
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,angles:{},animations:[],emotions:{},materials:{},errors:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1500,height:1000});
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({status:r.status(),url:r.url()})});
  await page.goto(`${origin}/character-lab.html?asset=nim&presentation=base&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.nimCanon===true,{timeout:60000});
  let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(d.assetId,'nim');assert.equal(d.presentationId,'base');assert.equal(d.visual.nimCanon,true);
  assert.equal(d.visual.nimVersion,4);assert.equal(d.visual.skeletonPreserved,true);assert.equal(d.visual.visualVariant,'nim-organic-unified-v4');
  const canvas=await page.$('#characterCanvas');assert(canvas,'character canvas required');
  for(const angle of ['front','threeQuarter','side','back']){
    await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,240));
    d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.angle,angle);assert.equal(d.visual.nimCanon,true);
    await canvas.screenshot({path:path.join(out,`nim-${angle}.png`)});result.angles[angle]=true;
  }
  await page.select('#angleSelect','threeQuarter');await new Promise(r=>setTimeout(r,240));
  for(const animation of ['idle','walk','interact','sit']){
    await page.select('#animationSelect',animation);await new Promise(r=>setTimeout(r,320));
    d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
    assert.equal(d.visual.animation,animation);assert.equal(d.visual.nimCanon,true);result.animations.push(animation);
    if(animation!=='idle')await canvas.screenshot({path:path.join(out,`nim-${animation}-threeQuarter.png`)});
  }
  await page.select('#animationSelect','idle');await page.select('#angleSelect','front');await new Promise(r=>setTimeout(r,260));
  for(const [emotion,shape] of [['NEUTRAL','vertical'],['FELIZ','happy-squint'],['MOLESTO','focused-tilt']]){
    await page.select('#emotionSelect',emotion);await new Promise(r=>setTimeout(r,260));
    d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
    assert.equal(d.visual.faceExpression,emotion);assert.equal(d.visual.eyeShape,shape);assert.equal(d.visual.mouthVisible,false);
    result.emotions[emotion]=shape;await canvas.screenshot({path:path.join(out,`nim-emotion-${emotion.toLowerCase()}.png`)});
  }
  const finalDebug=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  const mats=Object.fromEntries((finalDebug.render?.root?.materials||[]).map(m=>[m.name,m.color]));
  assert.equal(mats.MAT_NIM_SKIN,'f4efe6');assert.equal(mats.MAT_NIM_EYE,'2b2b2b');result.materials=mats;
  result.debug={assetId:finalDebug.assetId,presentationId:finalDebug.presentationId,visual:finalDebug.visual,camera:finalDebug.camera};
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
}finally{
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(result,null,2));
