import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57998').replace(/\/+$/,'');
const out=process.env.RPM_PREMIUM_LIGHTING_QA_DIR||'/tmp/rpmx-premium-material-lighting';
const chrome=process.env.CHROME_BIN;assert(chrome,'CHROME_BIN required');await fs.mkdir(out,{recursive:true});
const dna={version:1,origin:'custom',seed:null,algorithm:null,traits:{height:1,shoulders:1,torso:1,legs:1,head:1,skin:'#f0c6a4',hairStyle:'short',hairColor:'#3a281d'}};
const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const result={origin,base:{},jaguar:{},game:{},errors:[]};
const setCostume=costume=>localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:costume}));
const near=(actual,target,tol=.001)=>assert(Math.abs(Number(actual)-target)<=tol,`${actual} not within ${target} ± ${tol}`);
const pick=(materials,name)=>{const m=materials.find(x=>x.name===name);assert(m,`material ${name} missing`);return m};
function assertRenderStandard(render){
  assert.equal(render.version,1);assert.equal(render.toneMapping,'ACESFilmic');near(render.exposure,1.05);
  assert.equal(render.shadowMapEnabled,true);assert.equal(render.shadowType,'PCFSoftShadowMap');assert.equal(render.keyCastShadow,true);
  assert.deepEqual(render.keyShadowMapSize,[1024,1024]);near(render.keyShadowNormalBias,.018);near(render.keyShadowRadius,4);near(render.keyShadowIntensity,.45);
  assert.equal(render.root.lightingVersion,1);assert(render.root.casters>=21);assert.equal(render.root.casters,render.root.receivers);
}
async function lab(costume){
  const page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));await page.setViewport({width:1500,height:1000});
  await page.evaluateOnNewDocument(setCostume,costume);
  await page.goto(`${origin}/character-lab.html?asset=rpm34&presentation=base&galaxyPremium=1&lighting=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loadingState')?.hidden===true&&window.__rpmxCharacterLabDebug?.().visual?.premiumBase===true,{timeout:45000});
  return page;
}
try{
  let page=await lab('costume.none');let d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assertRenderStandard(d.render);
  let mats=d.render.root.materials,white=pick(mats,'MAT_PREMIUM_WHITE'),face=pick(mats,'MAT_PREMIUM_FACE'),eye=pick(mats,'MAT_PREMIUM_EYE'),joint=pick(mats,'MAT_PREMIUM_JOINT');
  near(white.roughness,.31);near(white.metalness,.11);near(white.clearcoat,.18);near(face.roughness,.18);near(face.metalness,.28);near(face.clearcoat,.36);
  near(eye.roughness,.28);near(eye.metalness,.05);near(eye.emissiveIntensity,1.45);near(joint.roughness,.38);near(joint.metalness,.13);
  for(const angle of ['front','threeQuarter']){await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,220));await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`base-${angle}.png`)})}
  result.base={casters:d.render.root.casters,white:{roughness:white.roughness,metalness:white.metalness,clearcoat:white.clearcoat},face:{roughness:face.roughness,metalness:face.metalness,clearcoat:face.clearcoat},eye:{roughness:eye.roughness,metalness:eye.metalness,emissiveIntensity:eye.emissiveIntensity}};await page.close();

  page=await lab('costume.jaguar-warrior.v1');d=await page.evaluate(()=>window.__rpmxCharacterLabDebug());assertRenderStandard(d.render);assert.equal(d.visual.premiumJaguarActive,true);assert.equal(d.visual.premiumJaguarVisibleMeshes,54);mats=d.render.root.materials;
  const yellow=pick(mats,'MAT_PREMIUM_JAGUAR'),cream=pick(mats,'MAT_PREMIUM_JAGUAR_CREAM'),dark=pick(mats,'MAT_PREMIUM_JAGUAR_DARK'),red=pick(mats,'MAT_PREMIUM_JAGUAR_RED'),green=pick(mats,'MAT_PREMIUM_JAGUAR_GREEN'),gold=pick(mats,'MAT_PREMIUM_JAGUAR_GOLD');
  near(yellow.roughness,.59);near(yellow.metalness,0);near(cream.roughness,.62);near(dark.roughness,.66);near(red.roughness,.56);near(green.roughness,.58);near(gold.roughness,.40);near(gold.metalness,.15);
  for(const angle of ['threeQuarter','back']){await page.select('#angleSelect',angle);await new Promise(r=>setTimeout(r,220));await (await page.$('#characterCanvas')).screenshot({path:path.join(out,`jaguar-${angle}.png`)})}
  result.jaguar={pieces:d.visual.premiumJaguarVisibleMeshes,yellow:yellow.roughness,cream:cream.roughness,dark:dark.roughness,gold:{roughness:gold.roughness,metalness:gold.metalness}};await page.close();
  page=await browser.newPage();page.on('pageerror',e=>result.errors.push(String(e)));await page.setViewport({width:1440,height:1000});
  await page.evaluateOnNewDocument((dna)=>{localStorage.setItem('rpmx.character.humanoid.v1','true');localStorage.setItem('rpmx.character.activeProvider.v1','rpm34');localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(dna));localStorage.setItem('rpmx.character.target.v1','cook');localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook','waiter','busser','dishwasher']));localStorage.setItem('rpmx.character.galaxyPremiumBase.v1','true');localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify({version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.jaguar-warrior.v1'}))},dna);
  await page.goto(`${origin}/?premiumLighting=${Date.now()}`,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__rpmxWorldReady===true&&typeof window.__rpmxCharacterDebug==='function',{timeout:60000});
  await page.waitForFunction(()=>{const d=window.__rpmxCharacterDebug?.();return d&&['cook','waiter','busser','dishwasher'].every(k=>d[k]?.mode!=='pending')},{timeout:60000});
  const game=await page.evaluate(()=>window.__rpmxCharacterDebug());assertRenderStandard(game.render);const roles=['cook','waiter','busser','dishwasher'];
  for(const role of roles){const row=game.runtime.find(x=>x.characterId===role);assert(row,`runtime ${role} missing`);assert.equal(row.providerResolved,'rpm34');assert.equal(row.premiumBase,true);assert.equal(row.premiumJaguarActive,true);assert.equal(row.lightingStandardVersion,1);assert(row.shadowCasterCount>=71);assert.equal(row.shadowCasterCount,row.shadowReceiverCount)}
  await page.screenshot({path:path.join(out,'game-premium-lighting.png'),fullPage:true});result.game={roles,shadowMap:game.render.keyShadowMapSize,casters:game.runtime.map(x=>[x.characterId,x.shadowCasterCount])};await page.close();
  assert.deepEqual(result.errors,[]);result.ok=true;
}finally{await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
console.log(JSON.stringify(result,null,2));
