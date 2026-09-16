import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const target=(process.env.RPM_BOOT_URL||'https://mapa.restaurantesenpuertomorelos.com').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;
const qaDir=process.env.RPM_BROWSER_QA_DIR||'/tmp/rpmx-browser-gate';
const defaultModule=new URL('../.qa-libs/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js',import.meta.url).pathname;
if(!chrome)throw new Error('CHROME_BIN is required');
const spec=process.env.PUPPETEER_MODULE||defaultModule;
const resolved=spec.startsWith('/')?pathToFileURL(spec).href:spec;
const {default:puppeteer}=await import(resolved);
await fs.mkdir(qaDir,{recursive:true});

const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
const result={target,pageErrors:[],consoleErrors:[],requestFailures:[],httpErrors:[]};
page.on('pageerror',e=>result.pageErrors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});
page.on('requestfailed',r=>result.requestFailures.push({url:r.url(),error:r.failure()?.errorText||''}));
page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
await page.evaluateOnNewDocument(()=>{window.__rpmxCspViolations=[];document.addEventListener('securitypolicyviolation',e=>window.__rpmxCspViolations.push({effectiveDirective:e.effectiveDirective,blockedURI:e.blockedURI,sourceFile:e.sourceFile,lineNumber:e.lineNumber}))});
try{
 await page.goto(`${target}/?browsergate=${Date.now()}`,{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>window.__rpmxWorldReady===true,{timeout:45000});
 await new Promise(resolve=>setTimeout(resolve,2500));
 result.snapshot=await page.evaluate(()=>({
  worldReady:window.__rpmxWorldReady===true,
  geoReady:window.__rpmxGeoReady??null,
  mode:window.__rpmxDebug?.mode?.()??null,
  browserQaExposed:!!window.__rpmxBrowserQa,
  cspViolations:[...(window.__rpmxCspViolations??[])],
  character:window.__rpmxCharacterDebug?.()??null,
  serviceSurface:window.__rpmxServiceSurfaceDebug?.()??null
 }));
 assert.equal(result.snapshot.worldReady,true);assert.equal(result.snapshot.browserQaExposed,false);
 assert.equal(result.snapshot.serviceSurface?.version,1);assert(result.snapshot.serviceSurface.surfaces.every(s=>s.invariants?.recordAddressable===true));
 assert.deepEqual(result.snapshot.cspViolations,[],'CSP violations');
 assert.deepEqual(result.pageErrors,[],'page errors');
 assert.deepEqual(result.consoleErrors,[],'console errors');
 assert.deepEqual(result.requestFailures,[],'request failures');
 assert.deepEqual(result.httpErrors,[],'http errors');
 result.pass=true;
 await page.screenshot({path:path.join(qaDir,'browser-boot-gate.png'),fullPage:true});
 await fs.writeFile(path.join(qaDir,'browser-boot-gate.json'),JSON.stringify(result,null,2));
 console.log('browser-boot-gate PASS',JSON.stringify({target,geoReady:result.snapshot.geoReady}));
}catch(error){result.pass=false;result.failure=String(error?.stack||error);await fs.writeFile(path.join(qaDir,'browser-boot-gate.json'),JSON.stringify(result,null,2));throw error}
finally{await browser.close()}
