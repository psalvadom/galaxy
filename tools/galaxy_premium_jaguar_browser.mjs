import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57997').replace(/\/+$/,'');
const out=process.env.RPM_PREMIUM_JAGUAR_QA_DIR||'/tmp/rpmx-premium-jaguar';
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,angles:{},animations:[],errors:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1500,height:1000});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({status:r.status(),url:r.url()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&galaxyPremium=1&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.premiumJaguarActive===true,{timeout:60000});
  let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(d.visual.premiumBase,true);assert.equal(d.visual.costumeId,'costume.jaguar-warrior.v1');
  assert.equal(d.visual.premiumJaguarAvailable,true);assert.equal(d.visual.premiumJaguarActive,true);assert(d.visual.premiumJaguarMeshCount>=50);
  assert.equal(d.visual.premiumJaguarVisibleMeshes,d.visual.premiumJaguarMeshCount);assert.equal(d.visual.premiumJaguarBaseOwnedHidden,true);
  assert.equal(d.visual.premiumJaguarSource,'blender-glb');assert.equal(d.visual.premiumJaguarError,null);
  assert.equal(d.visual.costumeVisualProfile?.premiumStructural,true);assert.equal(d.visual.costumeVisualProfile?.trueHoodShell,true);assert.equal(d.visual.costumeVisualProfile?.rearLeakPrevented,true);
  for(const angle of ['front','threeQuarter','side','back']){
    await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,220));
    d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.premiumJaguarActive,true);assert.equal(d.visual.premiumJaguarBaseOwnedHidden,true);
    await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`jaguar-${angle}.png`)});result.angles[angle]=true;
  }
  for(const animation of ['idle','walk','interact','sit']){
    await page.select('#animationSelect',animation);await new Promise(r=>setTimeout(r,260));d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
    assert.equal(d.visual.animation,animation);assert.equal(d.visual.premiumJaguarActive,true);assert.equal(d.visual.premiumJaguarVisibleMeshes,d.visual.premiumJaguarMeshCount);result.animations.push(animation);
  }
  await page.click('#unequipCostumeBtn');await new Promise(r=>setTimeout(r,220));d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(d.visual.costumeId,'costume.none');assert.equal(d.visual.premiumJaguarActive,false);assert.equal(d.visual.premiumJaguarVisibleMeshes,0);assert.equal(d.visual.premiumJaguarBaseOwnedHidden,false);
  await page.click('[data-costume-id="costume.jaguar-warrior.v1"]');await new Promise(r=>setTimeout(r,220));d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(d.visual.costumeId,'costume.jaguar-warrior.v1');assert.equal(d.visual.premiumJaguarActive,true);assert.equal(d.visual.premiumJaguarBaseOwnedHidden,true);
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
}finally{await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));
