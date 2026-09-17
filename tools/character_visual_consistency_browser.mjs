import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57992').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');
const moduleSpec=process.env.PUPPETEER_MODULE;assert(moduleSpec,'PUPPETEER_MODULE required');
const {default:puppeteer}=await import(moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec);
const out=process.env.RPM_QA_DIR||'/tmp/rpmx-visual-consistency';await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,errors:[],httpErrors:[],steps:{}};
try{
  const page=await browser.newPage();await page.setViewport({width:1600,height:1100});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.robotVisualProfile?.version===2,{timeout:45000});
  const initial=await page.evaluate(()=>window.__rpmxCharacterLabDebug());result.steps.initial=initial.visual;
  const v=initial.visual.robotVisualProfile.visor;assert(v.glassFrontZ<v.bezelFrontZ);assert(v.eyeFrontZ<v.bezelFrontZ);assert(v.glassFrontZ-v.shellFrontZ<=.001);assert(v.bezelFrontZ-v.shellFrontZ<=.001);
  assert.equal(initial.visual.costumeId,'costume.jaguar-warrior.v1');assert.equal(initial.visual.costumeVisualProfile?.version,2);assert.equal(initial.visual.costumeVisualProfile?.spots,5);assert.equal(initial.visual.costumeVisualProfile?.feathers,5);  for(const animation of ['idle','walk','interact','sit']){
    await page.select('#animationSelect',animation);await new Promise(r=>setTimeout(r,350));
    const d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.animation,animation);assert.equal(d.visual.costumeId,'costume.jaguar-warrior.v1');
  }
  await page.screenshot({path:path.join(out,'visual-consistency-full.png'),fullPage:true});
  const canvas=await page.$('#characterCanvas');if(canvas)await canvas.screenshot({path:path.join(out,'visual-consistency-canvas.png')});
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
}finally{
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify({ok:result.ok,version:result.steps.initial?.robotVisualProfile?.version,costumeVersion:result.steps.initial?.costumeVisualProfile?.version,visorInset:+(result.steps.initial.robotVisualProfile.visor.bezelFrontZ-result.steps.initial.robotVisualProfile.visor.glassFrontZ).toFixed(5)},null,2));