import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:58000').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');
const out=process.env.RPM_JAGUAR_SCULPT_QA_DIR||'/tmp/rpmx-jaguar-hood-sculpt';
await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage();await page.setViewport({width:1500,height:1000});
const result={origin,angles:{},metrics:null,errors:[]};page.on('pageerror',e=>result.errors.push(String(e)));
await page.evaluateOnNewDocument(()=>localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.jaguar-warrior.v1'})));
try{
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&galaxyPremium=0&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().assetId==='rpm34',{timeout:60000});
  let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  const m=d.visual.jaguarHoodMetrics;assert(m,'hood metrics required');result.metrics=m;
  assert.equal(d.visual.costumeVisualProfile?.hoodSculpt,'asymmetric-forward-volume-v1');
  assert.equal(m.spotCount,10);assert.equal(m.rearSpotCount,4);assert(m.rearFrontDepthRatio<=.90,'rear depth must be visibly shorter than front');
  assert.equal(d.visual.jaguarBaseOwnedHidden,true);assert.equal(d.visual.robotHeadVisible,false);
  for(const angle of ['front','threeQuarter','side','back']){
    await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,250));
    await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`jaguar-${angle}.png`)});result.angles[angle]=true;
  }
  await page.select('[data-costume-select]','costume.none');await new Promise(r=>setTimeout(r,250));
  d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.robotHeadVisible,true);
  await page.select('[data-costume-select]','costume.jaguar-warrior.v1');await new Promise(r=>setTimeout(r,250));
  d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.robotHeadVisible,false);
  assert.deepEqual(result.errors,[]);result.restore=true;result.reequip=true;result.ok=true;
}finally{
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(result,null,2));
