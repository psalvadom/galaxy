import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57993').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN,moduleSpec=process.env.PUPPETEER_MODULE;assert(chrome&&moduleSpec,'browser env required');
const {default:puppeteer}=await import(moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec);
const out=process.env.RPM_QA_DIR||'/tmp/rpmx-integrated-face';await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,errors:[],httpErrors:[],steps:{}};
try{
  const page=await browser.newPage();await page.setViewport({width:1600,height:1100});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.robotVisualProfile?.version===4,{timeout:45000});
  const initial=await page.evaluate(()=>window.__rpmxCharacterLabDebug());result.steps.initial=initial.visual;
  const f=initial.visual.robotVisualProfile.facePlate;assert.equal(f.integrated,true);assert.equal(f.eyeContainer,'inside-face-plate');assert.equal(f.geometry,'curved-shell-patch');assert.equal(f.border,'shell-reveal');assert(f.surfaceOffset<=.0005);
  assert.equal(initial.visual.costumeId,'costume.jaguar-warrior.v1');assert.equal(initial.visual.costumeVisualProfile?.version,5);assert.equal(initial.visual.costumeVisualProfile?.faceFrame?.shape,'partial-cheeks');
  for(const angle of ['front','threeQuarter','side']){await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,300));await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`jaguar-${angle}.png`)});}
  for(const animation of ['idle','walk','interact','sit']){await page.select('#animationSelect',animation);await new Promise(r=>setTimeout(r,250));const d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.animation,animation);assert.equal(d.visual.robotVisualProfile.facePlate.integrated,true);}
  await page.screenshot({path:path.join(out,'integrated-face-full.png'),fullPage:true});assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
}finally{await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close();}
console.log(JSON.stringify({ok:result.ok,version:result.steps.initial?.robotVisualProfile?.version,costumeVersion:result.steps.initial?.costumeVisualProfile?.version,integrated:result.steps.initial?.robotVisualProfile?.facePlate?.integrated},null,2));