import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57997').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');
const result={origin,fallback:{},game:{},errors:[]};
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
 let page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));await page.setRequestInterception(true);
 page.on('request',r=>r.url().includes('galaxy-jaguar-v1-premium-costume.glb')?r.abort():r.continue());
 await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&galaxyPremium=1&fallback=${Date.now()}`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true,{timeout:60000});let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
 assert.equal(d.visual.premiumBase,true);assert.equal(d.visual.costumeId,'costume.jaguar-warrior.v1');assert.equal(d.visual.premiumJaguarAvailable,false);assert.equal(d.visual.premiumJaguarActive,false);assert.match(d.visual.premiumJaguarError||'',/load|fetch|network|abort|request/i);assert.notEqual(d.visual.costumeVisualProfile?.premiumStructural,true);result.fallback={ok:true,error:d.visual.premiumJaguarError};await page.close();
 const dna={version:1,origin:'custom',seed:null,algorithm:null,traits:{height:1,shoulders:1,torso:1,legs:1,head:1,skin:'#f0c6a4',hairStyle:'short',hairColor:'#3a281d'}};page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));
 await page.evaluateOnNewDocument(d=>{localStorage.setItem('rpmx.character.humanoid.v1','true');localStorage.setItem('rpmx.character.activeProvider.v1','rpm34');localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(d));localStorage.setItem('rpmx.character.target.v1','cook');localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook','waiter','busser','dishwasher']));localStorage.setItem('rpmx.character.galaxyPremiumBase.v1','true');localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.jaguar-warrior.v1'}))},dna);
 await page.goto(`${origin}/?premiumJaguarGame=${Date.now()}`,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__rpmxWorldReady===true&&typeof window.__rpmxCharacterDebug==='function',{timeout:60000});const roles=['cook','waiter','busser','dishwasher'];await page.waitForFunction(rs=>{const x=window.__rpmxCharacterDebug?.();return x&&rs.every(k=>x[k]?.mode!=='pending')},{timeout:60000},roles);const game=await page.evaluate(()=>window.__rpmxCharacterDebug());
 for(const role of roles){assert.equal(game[role].premiumBase,true);assert.equal(game[role].premiumJaguarAvailable,true);assert.equal(game[role].premiumJaguarActive,true);assert(game[role].premiumJaguarMeshCount>=50);assert.equal(game[role].premiumJaguarError,null)}result.game={roles:roles.filter(r=>game[r].premiumJaguarActive),counts:Object.fromEntries(roles.map(r=>[r,game[r].premiumJaguarMeshCount]))};assert.equal(result.game.roles.length,4);await page.close();
 assert.deepEqual(result.errors,[]);result.ok=true;
}finally{await fs.writeFile((process.env.RPM_PREMIUM_JAGUAR_FALLBACK_RESULT||'/tmp/p03618d-fallback-game.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));