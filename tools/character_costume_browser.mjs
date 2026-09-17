import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57991').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');
const spec=process.env.PUPPETEER_MODULE;assert(spec,'PUPPETEER_MODULE required');
const {default:puppeteer}=await import(spec.startsWith('/')?pathToFileURL(spec).href:spec);
const output=process.env.RPM_QA_DIR||'/tmp/rpmx-costume-qa';await fs.mkdir(output,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,errors:[],httpErrors:[],steps:{}};
try{
  const page=await browser.newPage();await page.setViewport({width:1600,height:1100});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.__rpmxCharacterLabDebug==='function'&&window.__rpmxCharacterLabDebug()?.visual?.costumeId,{timeout:45000});
  result.steps.initial=await page.evaluate(()=>({
    debug:window.__rpmxCharacterLabDebug(),
    cards:[...document.querySelectorAll('[data-costume-id]')].map(el=>({id:el.dataset.costumeId,active:el.classList.contains('active')})),
    panelHidden:document.querySelector('#costumeGalleryPanel')?.hidden
  }));
  assert.equal(result.steps.initial.panelHidden,false);
  assert.equal(result.steps.initial.cards.length,6);
  assert.equal(result.steps.initial.debug.assetId,'rpm34');
  assert.equal(result.steps.initial.debug.visual.costumeId,'costume.jaguar-warrior.v1');
  assert.equal(result.steps.initial.debug.visual.costumeRenderable,true);
  assert.deepEqual(Object.keys(result.steps.initial.debug.visual.costumeSlots).sort(),['accessory','back','feet','hands','head','torso']);
  assert.equal(result.steps.initial.cards.find(x=>x.id==='costume.jaguar-warrior.v1')?.active,true);
  await page.screenshot({path:path.join(output,'jaguar-idle.png'),fullPage:true});
  await page.select('#animationSelect','walk');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug().visual.animation==='walk');
  await page.select('#animationSelect','sit');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug().visual.animation==='sit');
  await page.select('#animationSelect','interact');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug().visual.animation==='interact');
  result.steps.animation=await page.evaluate(()=>window.__rpmxCharacterLabDebug().visual.animation);assert.equal(result.steps.animation,'interact');
  await page.click('#unequipCostumeBtn');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug().visual.costumeId==='costume.none');
  result.steps.unequipped=await page.evaluate(()=>window.__rpmxCharacterLabDebug().visual.costumeId);assert.equal(result.steps.unequipped,'costume.none');
  await page.click('[data-costume-id="costume.jaguar-warrior.v1"]');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug().visual.costumeId==='costume.jaguar-warrior.v1');
  result.steps.reequipped=await page.evaluate(()=>window.__rpmxCharacterLabDebug().visual.costumeId);assert.equal(result.steps.reequipped,'costume.jaguar-warrior.v1');
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
  await page.screenshot({path:path.join(output,'jaguar-final.png'),fullPage:true});
}finally{
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(result,null,2));
