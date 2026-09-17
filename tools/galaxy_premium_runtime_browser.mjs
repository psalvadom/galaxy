import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57996').replace(/\/+$/,'');
const out=process.env.RPM_PREMIUM_QA_DIR||'/tmp/rpmx-premium-runtime';
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');await fs.mkdir(out,{recursive:true});
const dna={version:1,origin:'custom',seed:null,algorithm:null,traits:{height:1,shoulders:1,torso:1,legs:1,head:1,skin:'#f0c6a4',hairStyle:'short',hairColor:'#3a281d'}};
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,lab:{},fallback:{},game:{},errors:[]};
const noCostume=()=>localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.none'}));
async function labPage(query,{abortPremium=false}={}){
  const page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));
  await page.setViewport({width:1500,height:1000});await page.evaluateOnNewDocument(noCostume);
  if(abortPremium){await page.setRequestInterception(true);page.on('request',r=>r.url().includes('galaxy-robot-v1-premium-base.glb')?r.abort():r.continue())}
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&${query}&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().assetId==='rpm34',{timeout:45000});
  return page;
}
try{
  let page=await labPage('galaxyPremium=1');let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(d.visual.premiumBase,true);assert.equal(d.visual.premiumBaseFallback,false);assert.equal(d.visual.premiumBaseSource,'blender-glb');
  assert.equal(d.visual.facePlateIntegrated,true);assert(d.visual.premiumMeshCount>=21);assert.equal(d.visual.costumeId,'costume.none');
  for(const angle of ['front','threeQuarter','side','back']){await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,180));await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`lab-premium-${angle}.png`)})}
  for(const animation of ['idle','walk','interact','sit']){await page.select('#animationSelect',animation);await new Promise(r=>setTimeout(r,180));d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.animation,animation)}
  result.lab={premium:true,meshes:d.visual.premiumMeshCount,source:d.visual.premiumBaseSource};await page.close();
  page=await labPage('galaxyPremium=0');d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.premiumBase,false);assert.equal(d.visual.premiumBaseRequested,false);assert.equal(d.visual.premiumBaseFallback,false);result.lab.defaultOff=true;await page.close();
  page=await labPage('galaxyPremium=1',{abortPremium:true});d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assert.equal(d.visual.premiumBase,false);assert.equal(d.visual.premiumBaseRequested,true);assert.equal(d.visual.premiumBaseFallback,true);assert.match(d.visual.premiumBaseError||'',/load|fetch|network|abort|request/i);result.fallback={ok:true,error:d.visual.premiumBaseError};await page.close();
  page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));await page.setViewport({width:1440,height:1000});
  await page.evaluateOnNewDocument((dna)=>{localStorage.setItem('rpmx.character.humanoid.v1','true');localStorage.setItem('rpmx.character.activeProvider.v1','rpm34');localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(dna));localStorage.setItem('rpmx.character.target.v1','cook');localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook','waiter','busser','dishwasher']));localStorage.setItem('rpmx.character.galaxyPremiumBase.v1','true');localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.none'}))},dna);
  await page.goto(`${origin}/?premiumRuntime=${Date.now()}`,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__rpmxWorldReady===true&&typeof window.__rpmxCharacterDebug==='function',{timeout:60000});
  await page.waitForFunction(()=>{const d=window.__rpmxCharacterDebug?.();return d&&['cook','waiter','busser','dishwasher'].every(k=>d[k]?.mode!=='pending')},{timeout:60000});
  let game=await page.evaluate(()=>window.__rpmxCharacterDebug());const roles=['cook','waiter','busser','dishwasher'];
  for(const role of roles){assert.equal(game[role].mode,'humanoid');assert.equal(game[role].providerResolved,'rpm34');assert.equal(game[role].premiumBase,true);assert.equal(game[role].premiumBaseFallback,false);assert.equal(game[role].premiumBaseSource,'blender-glb')}assert(game.busser.premiumHeadColor&&game.busser.premiumTorsoColor);assert.notEqual(game.busser.premiumHeadColor,game.busser.premiumTorsoColor,'role palette must not recolor premium head');
  await page.click('#quickModeTab');await page.waitForSelector('[data-quick-scenario]',{timeout:30000});await page.click('[data-quick-scenario]');await page.waitForFunction(()=>document.querySelector('#operationHud')?.classList.contains('active'),{timeout:30000});await new Promise(r=>setTimeout(r,1000));
  await page.screenshot({path:path.join(out,'game-premium-room.png'),fullPage:true});game=await page.evaluate(()=>window.__rpmxCharacterDebug());result.game={premiumRoles:roles.filter(r=>game[r].premiumBase),runtime:game.runtime.length,busserHead:game.busser.premiumHeadColor,busserTorso:game.busser.premiumTorsoColor};assert.equal(result.game.premiumRoles.length,4);assert.equal(game.runtime.length,4);await page.close();
  assert.deepEqual(result.errors,[]);result.ok=true;
}finally{await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));
