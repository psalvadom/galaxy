import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57963').replace(/\/+$/,'');
const output=process.env.RPM_QA_DIR||'/tmp/galaxy-modular-look-v1';
await fs.mkdir(output,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const result={origin,slots:{},roles:{},errors:[],failures:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('requestfailed',r=>result.failures.push(r.url()));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm33&presentation=cook-v4&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('loadingState')?.hidden===true,{timeout:40000});
  const shot=async name=>(await page.$('#characterCanvas')).screenshot({path:path.join(output,name+'.png')});
  const debug=()=>page.evaluate(()=>window.__rpmxCharacterLabDebug());
  const canonical={height:1,shoulders:1,torso:1,legs:1,head:1};
  const first=await debug();assert.deepEqual(Object.fromEntries(Object.entries(first.visual.renderedProportions).filter(([k])=>k in canonical)),canonical);assert.equal(first.visual.baseAvatarId,'rpm-shared-base-v1');
  const traitKeys=await page.$$eval('#traitControls [data-trait-input]',els=>els.map(e=>e.dataset.traitInput));assert.deepEqual(traitKeys.sort(),['hairColor','skin']);
  const slotEls=await page.$$eval('#lookControls [data-look-slot]',els=>els.map(e=>e.dataset.lookSlot));assert.deepEqual(slotEls,['hairId','headwearId','topId','apronId','accessoryId','glovesId']);
  for(const slot of slotEls){
    const options=await page.$$eval(`[data-look-slot="${slot}"] option`,els=>els.map(e=>e.value));assert.ok(options.length>=2,slot);
    const before=await debug(),next=options.find(x=>x!==before.visual.look[slot]);assert.ok(next,slot);await page.select(`[data-look-slot="${slot}"]`,next);await pause(180);
    const after=await debug();assert.equal(after.visual.look[slot],next);assert.notEqual(after.visual.lookFingerprint,before.visual.lookFingerprint);assert.deepEqual(Object.fromEntries(Object.entries(after.visual.renderedProportions).filter(([k])=>k in canonical)),canonical);result.slots[slot]=next;
  }
  await page.select('#presentationSelect','cook-v4');await page.select('#angleSelect','front');await pause(200);await shot('cook-front');await page.select('#angleSelect','threeQuarter');await pause(180);await shot('cook-threeQuarter');await page.select('#angleSelect','side');await pause(180);await shot('cook-side');
  for(const role of ['cook-v4','waiter-v1','busser-v1','dishwasher-v1']){
    await page.select('#presentationSelect',role);await page.select('#angleSelect','threeQuarter');await pause(220);const d=await debug();assert.equal(d.visual.baseAvatarId,'rpm-shared-base-v1');assert.deepEqual(Object.fromEntries(Object.entries(d.visual.renderedProportions).filter(([k])=>k in canonical)),canonical);result.roles[role]=d.visual.look;await shot(role);
  }
  await page.select('#animationSelect','walk');await page.click('#castViewBtn');await pause(700);const cast=await debug();assert.equal(cast.cast.length,4);assert.equal(new Set(cast.cast.map(x=>x.baseAvatarId)).size,1);assert.ok(cast.cast.every(x=>x.baseAvatarId==='rpm-shared-base-v1'));assert.ok(cast.cast.every(x=>Object.entries(canonical).every(([k,v])=>x.renderedProportions?.[k]===v)));await shot('cast');
  result.ok=result.errors.length===0&&result.failures.length===0&&result.httpErrors.length===0;
}finally{await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));
