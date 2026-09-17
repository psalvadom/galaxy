import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57994').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN,moduleSpec=process.env.PUPPETEER_MODULE;
assert(chrome&&moduleSpec,'CHROME_BIN and PUPPETEER_MODULE required');
const {default:puppeteer}=await import(moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec);
const out=process.env.RPM_PARITY_DIR||path.resolve('visual/chrome');await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={ok:false,origin,captures:[],errors:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1600,height:1100,deviceScaleFactor:1});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.robotVisualProfile?.facePlate?.integrated===true,{timeout:45000});
  const capture=async(variant,costumeId)=>{
    const selector='[data-costume-select]';await page.waitForSelector(selector);
    await page.select(selector,costumeId);await page.waitForFunction(id=>window.__rpmxCharacterLabDebug?.().visual?.costumeId===id,{timeout:15000},costumeId);
    for(const angle of ['front','threeQuarter','side','back']){
      await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,350));
      const file=path.join(out,`${variant}-${angle}.png`);await (await page.$('#characterCanvas')).screenshot({path:file});
      const debug=await page.evaluate(()=>window.__rpmxCharacterLabDebug());result.captures.push({variant,angle,file:path.relative(process.cwd(),file),facePlate:debug.visual.robotVisualProfile.facePlate,costumeId:debug.visual.costumeId});
    }
  };
  await capture('base','costume.none');await capture('jaguar','costume.jaguar-warrior.v1');
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.httpErrors,[]);assert.equal(result.captures.length,8);result.ok=true;
}finally{await fs.writeFile(path.join(out,'parity-preflight.json'),JSON.stringify(result,null,2)+'\n');await browser.close();}
console.log(JSON.stringify({ok:result.ok,captures:result.captures.length,origin},null,2));
