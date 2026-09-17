import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57956').replace(/\/+$/,'');
const output=process.env.RPM_QA_DIR||'/tmp/rpm-pose-qa';
const labAsset=process.env.RPM_LAB_ASSET||'rpm';
const expectedAssetName=labAsset==='rpm34'?'GALAXY ROBOT v1 · PROTOTIPO':labAsset==='rpm33'?'RPM BASE v3.3 · CANDIDATO':'RPM BASE v3.2';
await fs.mkdir(output,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,
  env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const result={origin,labAsset,roles:[],fits:{},errors:[],failures:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  page.on('pageerror',error=>result.errors.push(String(error)));
  page.on('requestfailed',request=>result.failures.push(request.url()));
  page.on('response',response=>{if(response.status()>=400)result.httpErrors.push({url:response.url(),status:response.status()})});
  await page.goto(`${origin}/character-lab.html?asset=${labAsset}&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(asset=>document.getElementById('loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().assetId===asset,{timeout:40000},labAsset);
  assert.equal(await page.$eval('#assetName',e=>e.textContent),expectedAssetName);
  const initialDebug=await page.evaluate(()=>window.__rpmxCharacterLabDebug?.());
  if(['rpm33','rpm34'].includes(labAsset)){const expectedEyeScale=labAsset==='rpm34'?1.48:1.36,expectedEyeSpacing=labAsset==='rpm34'?1:1.08;assert.equal(initialDebug?.visual?.mouthVisible,false,'Galaxy mouth must be hidden');assert.equal(initialDebug?.visual?.eyeScale,expectedEyeScale,'Galaxy eye scale');assert.equal(initialDebug?.visual?.eyeSpacingScale,expectedEyeSpacing,'Galaxy eye spacing');assert.equal(initialDebug?.visual?.eyeShape,initialDebug?.visual?.faceExpression==='FELIZ'?'happy-arc':labAsset==='rpm34'&&initialDebug?.visual?.faceExpression==='MOLESTO'?'robot-angry':'vertical','Galaxy initial eye shape must match emotion');}
  if(labAsset==='rpm'){assert.equal(initialDebug?.visual?.mouthVisible,true,'rpm32 mouth must remain visible');assert.equal(initialDebug?.visual?.eyeScale,1,'rpm32 eye scale');assert.equal(initialDebug?.visual?.eyeSpacingScale,1,'rpm32 eye spacing');}
  const animations=await page.$$eval('#animationSelect option',options=>options.map(o=>o.value));
  await page.select('#emotionSelect','FELIZ');await pause(250);if(['rpm33','rpm34'].includes(labAsset))assert.equal((await page.evaluate(()=>window.__rpmxCharacterLabDebug())).visual.eyeShape,'happy-arc','Galaxy happy eye shape');
  const shot=async name=>(await page.$('#characterCanvas')).screenshot({path:path.join(output,name+'.png')});
  for(const role of ['cook-v4','waiter-v1','busser-v1','dishwasher-v1']){
    await page.select('#presentationSelect',role);await page.select('#angleSelect','threeQuarter');
    for(const animation of animations){
      await page.select('#animationSelect',animation);await pause(400);
      const debug=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
      assert.equal(debug.visual.presetId,role);assert.equal(debug.visual.animation,animation);
      result.roles.push({role,animation});await shot(role+'-'+animation);
    }
  }
  await page.select('#presentationSelect','waiter-v1');
  await page.waitForFunction(()=>!document.getElementById('propActivitySelect').disabled&&window.__rpmxCharacterLabDebug().visual.presetId==='waiter-v1');
  result.carry=[];
  for(const load of ['tray','serve'])for(const animation of animations){
    await page.select('#propActivitySelect',load);await page.select('#animationSelect',animation);await pause(250);
    const debug=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
    assert.equal(debug.visual.propId,load==='tray'?'tray':'plate');assert.equal(debug.visual.animation,animation);
    result.carry.push({load,animation});await shot('carry-'+load+'-'+animation);
  }
  await page.select('#propActivitySelect','auto');
  await page.select('#presentationSelect','dishwasher-v1');await page.select('#animationSelect','idle');
  for(const angle of ['front','threeQuarter','side','back']){await page.select('#angleSelect',angle);await pause(200);await shot('dishwasher-'+angle)}
  await page.click('#gameViewBtn');await pause(400);
  const game=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(game.view,'game');assert.equal(game.camera.fov,47);result.gameFov=47;await shot('game');
  await page.select('#animationSelect','walk');await page.click('#studioViewBtn');await page.select('#angleSelect','front');await page.click('#castViewBtn');await pause(600);
  let cast=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(cast.cast.length,4);assert.deepEqual(cast.cast.map(x=>x.phaseOffset),[0,.19,.37,.56]);assert.equal(new Set(cast.cast.map(x=>x.fingerprint)).size,1);if(['rpm33','rpm34'].includes(labAsset)){const expectedEyeScale=labAsset==='rpm34'?1.48:1.36,expectedEyeSpacing=labAsset==='rpm34'?1:1.08;assert.ok(cast.cast.every(x=>x.eyeScale===expectedEyeScale&&x.eyeSpacingScale===expectedEyeSpacing&&x.mouthVisible===false),'Galaxy cast face contract');if(labAsset==='rpm34')assert.ok(cast.cast.every(x=>x.visualVariant==='galaxy-robot-v1'&&x.skeletonPreserved===true),'robot cast skeleton contract');}result.castCount=4;result.castPhaseOffsets=cast.cast.map(x=>x.phaseOffset);result.castSharedDNA=true;await shot('cast');
  await page.select('#angleSelect','back');await pause(200);cast=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(cast.view,'cast');assert.equal(cast.angle,'back');assert.ok(Math.abs(cast.camera.castYaw-Math.PI)<.002);result.castBackAngle=true;await shot('cast-back');
  const runtimeState=()=>({feature:localStorage.getItem('rpmx.character.humanoid.v1'),provider:localStorage.getItem('rpmx.character.activeProvider.v1'),targets:localStorage.getItem('rpmx.character.targets.v1')});
  const before=await page.evaluate(runtimeState);
  if(['rpm33','rpm34'].includes(labAsset)){
    await page.click('#activeDuoBtn');const active=await page.evaluate(runtimeState);assert.equal(active.feature,'true');assert.equal(active.provider,labAsset);assert.deepEqual(JSON.parse(active.targets),['cook','waiter','busser','dishwasher']);result.runtimeReady=true;
  }else{
    await page.click('#activeBtn');await page.click('#activeDuoBtn');assert.deepEqual(await page.evaluate(runtimeState),before);result.runtimeBlocked=true;
  }
  await page.click('#studioViewBtn');await page.select('#presentationSelect','base');await page.select('#animationSelect','idle');await page.select('#emotionSelect','NEUTRAL');
  await page.evaluate(asset=>{const root=document.getElementById('traitControls');for(const input of root.querySelectorAll('input[type=range]')){input.value='1';input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))}if(asset!=='rpm34'){const selects=[...root.querySelectorAll('select')];const hair=selects[1];if(hair){hair.value='short';hair.dispatchEvent(new Event('change',{bubbles:true}))}}},labAsset);
  await pause(300);
  for(const angle of ['front','side','back']){await page.select('#angleSelect',angle);await pause(200);const fit=await page.evaluate(()=>window.__rpmxCharacterLabReferenceFit());if(labAsset==='rpm')assert.equal(fit.ok,true,JSON.stringify(fit));result.fits[angle]=fit}
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.failures,[]);assert.deepEqual(result.httpErrors,[]);result.ok=true;
}finally{await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));
