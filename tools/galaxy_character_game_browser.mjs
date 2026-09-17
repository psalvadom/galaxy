import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57963').replace(/\/+$/,'');
const output=process.env.RPM_GAME_QA_SCREEN||'/tmp/galaxy-character-game.png';
const provider=process.env.RPM_QA_PROVIDER||'rpm33';
const dna={version:1,origin:'custom',seed:null,algorithm:null,traits:{height:1,shoulders:1,torso:1,legs:1,head:1,skin:'#f0c6a4',hairStyle:'short',hairColor:'#3a281d'}};
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,errors:[],failures:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  page.on('pageerror',e=>result.errors.push(String(e)));page.on('requestfailed',r=>result.failures.push(r.url()));page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.evaluateOnNewDocument((dna,provider)=>{
    localStorage.setItem('rpmx.character.humanoid.v1','true');
    localStorage.setItem('rpmx.character.activeProvider.v1',provider);
    localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(dna));
    localStorage.setItem('rpmx.character.target.v1','cook');
    localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook','waiter','busser','dishwasher']));
  },dna,provider);
  await page.goto(`${origin}/?characterFieldTest=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__rpmxWorldReady===true&&typeof window.__rpmxCharacterDebug==='function',{timeout:45000});
  await page.waitForFunction(()=>{const d=window.__rpmxCharacterDebug?.();return d&&['cook','waiter','busser','dishwasher'].every(k=>d[k]?.mode!=='pending')},{timeout:45000});
  const debug=await page.evaluate(()=>window.__rpmxCharacterDebug());
  const roles=['cook','waiter','busser','dishwasher'];
  for(const role of roles){const x=debug[role];assert.equal(x.mode,'humanoid',`${role} not humanoid`);assert.equal(x.providerResolved,provider,`${role} wrong provider`);assert.equal(x.baseAvatarId,'rpm-shared-base-v1',`${role} wrong base`);assert.equal(x.mouthVisible,false,`${role} mouth should be hidden in Galaxy field test`);assert.equal(x.eyeScale,provider==='rpm34'?1.48:1.36,`${role} eye scale`);assert.equal(x.eyeSpacingScale,provider==='rpm34'?1:1.08,`${role} eye spacing`);if(provider==='rpm34'){assert.equal(x.visualVariant,'galaxy-robot-v1',`${role} robot variant`);assert.equal(x.skeletonPreserved,true,`${role} skeleton contract`);assert.equal(x.robotVisualProfile?.version,4,`${role} visual style v4`);assert.equal(x.robotVisualProfile?.facePlate?.integrated,true,`${role} integrated face plate`)}for(const k of ['height','shoulders','torso','legs','head'])assert.equal(x.renderedProportions?.[k],1,`${role} ${k} changed`)}
  const expected={cook:'top-cook-v2',waiter:'top-waiter-v2',busser:'top-busser-v2',dishwasher:'top-dishwasher-v2'};
  for(const role of roles)assert.equal(debug[role].look?.topId,expected[role],`${role} modular outfit missing`);
  assert.equal(new Set(debug.runtime.map(x=>x.dnaFingerprint)).size,1,'staff did not share one DNA fingerprint');
  assert.equal(debug.runtime.length,4,'runtime mount count');
  await page.screenshot({path:output,fullPage:true});
  await page.click('#quickModeTab');
  await page.waitForSelector('[data-quick-scenario]',{timeout:30000});
  await page.click('[data-quick-scenario]');
  await page.waitForFunction(()=>document.querySelector('#operationHud')?.classList.contains('active'),{timeout:30000});
  await new Promise(resolve=>setTimeout(resolve,1200));
  const roomOutput=output.replace(/\.png$/,'-room.png');await page.screenshot({path:roomOutput,fullPage:true});
  result.roomActive=await page.$eval('#operationHud',el=>el.classList.contains('active'));
  result.worldError=await page.$eval('#worldError',el=>el.textContent).catch(()=>null);
  assert.equal(result.worldError,null,`boot/world error visible: ${result.worldError}`);
  const knownPublicWorkerError=message=>origin==='https://mapa.restaurantesenpuertomorelos.com'&&message.includes("Failed to execute 'importScripts' on 'WorkerGlobalScope'")&&message.includes('blob:https://mapa.restaurantesenpuertomorelos.com/');
  result.knownBaselineErrors=result.errors.filter(knownPublicWorkerError);
  result.unexpectedErrors=result.errors.filter(message=>!knownPublicWorkerError(message));
  result.runtime=debug.runtime;result.staff=Object.fromEntries(roles.map(r=>[r,debug[r]]));
  result.ok=result.unexpectedErrors.length===0&&result.failures.length===0&&result.httpErrors.length===0;
  assert.equal(result.ok,true,JSON.stringify(result));
}finally{await fs.writeFile(output+'.json',JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify({ok:result.ok,mounts:result.runtime?.map(x=>({id:x.characterId,provider:x.providerResolved,base:x.baseAvatarId,preset:x.presentationPreset,look:x.look?.topId,primitiveHidden:x.primitiveHidden})),errors:result.errors,httpErrors:result.httpErrors},null,2));
