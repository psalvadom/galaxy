// Run against a loopback fixture serving two or more geolocated restaurants.
// Hold the map download so both orders of arrival are reproducible.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const origin = new URL(process.env.RPM_ORIGIN || 'http://127.0.0.1:57980');
assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname));
const moduleName = process.env.PUPPETEER_MODULE || new URL('../.qa-libs/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js',import.meta.url).pathname;
const {default:puppeteer} = await import(path.isAbsolute(moduleName) ? pathToFileURL(moduleName).href : moduleName);
const browser = await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader',...(process.env.RPM_QA_CONTAINER==='1'?['--no-sandbox']:[])]});
const errors = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
async function scenario(width,late){
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.setViewport({width,height:720});
    await page.setCacheEnabled(false);
    await page.setRequestInterception(true);
    let held;
    page.on('request',req=>{
      if(new URL(req.url()).pathname.endsWith('/vendor/cesium/Cesium.js'))held=req;
      else req.continue();
    });
    await page.goto(origin.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__rpmxWorldReady && window.__rpmxQuickScenarios?.length>=2);
    await page.waitForFunction(()=>document.querySelector('script[src*="Cesium.js"]'));
    for(let i=0;!held&&i<100;i++)await sleep(20);
    assert(held,'expected one deferred map request');
    const click=selector=>page.$eval(selector,el=>el.click());
    await click('#quickModeTab');
    await click('#quickNext');
    const selected=await page.$eval('[data-quick-scenario]',el=>el.dataset.quickScenario);
    assert.equal(await page.evaluate(()=>!!window.__rpmxGeoReady),false);
    if(!late){
      await held.continue();
      await page.waitForFunction(()=>window.__rpmxGeoReady===true);
      assert(await page.evaluate(id=>{
        const geo=window.__rpmxGeo;
        return geo.scenarioRestaurants.size===window.__rpmxQuickScenarios.length &&
          geo.scenarioRestaurants.get(id)?.label.show && !geo.restaurant.show;
      },selected),'the map must restore the selected listing');
      await click('#dioramaMode');
      assert(await page.evaluate(()=>__rpmxDebug.mode().worldDioramaMode && !__rpmxGeo.viewer.useDefaultRenderLoop));
      await click('#dioramaMode');
      assert(await page.evaluate(()=>!__rpmxDebug.mode().worldDioramaMode && __rpmxGeo.viewer.useDefaultRenderLoop));
    }
    await click('[data-quick-scenario]');
    await page.waitForFunction(()=>window.__rpmxDebug.mode().phase==='service' && window.__rpmxDebug.state().simTime>0);
    if(late){
      await held.continue();
      await page.waitForFunction(()=>!!window.Cesium);
      assert.equal(await page.evaluate(()=>!!window.__rpmxGeoReady),false,'late map must not initialize over the shift');
    }else{
      assert.equal(await page.evaluate(()=>window.__rpmxGeo.viewer.useDefaultRenderLoop),false);
    }
    assert.equal(await page.evaluate(()=>window.__rpmxDebug.mode().scenarioId),selected);
    const time=()=>page.evaluate(()=>window.__rpmxDebug.state().simTime);
    await click('#helpBtn');
    const heldTime=await time();
    await sleep(450);
    assert.equal(await time(),heldTime);
    await click('#closeGuidePanel');
    await page.waitForFunction(t=>window.__rpmxDebug.state().simTime>t,{},heldTime);
    // Simulate the document's visibility events independently of headless platform throttling.
    const hiddenTime=await page.evaluate(()=>{
      Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      return window.__rpmxDebug.state().simTime;
    });
    await sleep(700);
    assert.equal(await time(),hiddenTime);
    const firstVisible=await page.evaluate(()=>new Promise(resolve=>{
      delete document.visibilityState;
      document.dispatchEvent(new Event('visibilitychange'));
      requestAnimationFrame(()=>resolve(window.__rpmxDebug.state().simTime));
    }));
    assert.equal(firstVisible,hiddenTime,'must discard hidden time');
    await page.waitForFunction(t=>window.__rpmxDebug.state().simTime>t,{},hiddenTime);
    assert.equal(await page.evaluate(()=>window.__rpmxOperationalFeedback().targetFps),width<=760?45:60);
    assert.deepEqual(await page.evaluate(()=>window.__rpmxBootErrors),[]);
    console.log('browser-timing PASS',JSON.stringify({width,late,selected,hiddenTime,firstVisible}));
  }finally{await page.close()}
}
// Live entry 36 now has its own slug and is absent from the curated scenarios.
async function renamedListing(){
  const page=await browser.newPage();
  try{
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>errors.push(String(e)));
    const geo={lat:20.85636,lng:-86.90275};
    const items=[{id:101,name:'A',slug:'alpha',geo},{id:36,name:"K'aak",slug:'kaak',geo,
      media:{logo:{url:'/media/listing/36/8895f80742bf0af726c9-cf42a56dc980.png'}}}];
    await page.setRequestInterception(true);
    page.on('request',req=>{
      if(new URL(req.url()).pathname==='/api/establishments.php'){
        req.respond({status:200,contentType:'application/json',body:JSON.stringify({items})});
      }else req.continue();
    });
    await page.goto(new URL('?restaurante=kaak',origin).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__rpmxWorldReady&&window.__rpmxQuickScenarios?.length===2);
    const id='rpm-live-36';
    const chosen=await page.evaluate(()=>window.__rpmxSelectedQuickScenario);
    assert.equal(chosen.id,id);
    assert.equal(chosen.restaurant.name,"K'aak");
    assert.equal(chosen.capabilities.connectedMenu,false);
    assert.equal(chosen.restaurant.logo,'./assets/kaak-logo.png');
    assert.equal(chosen.restaurant.cover,chosen.restaurant.logo);
    await page.waitForFunction(()=>document.querySelector('.quickRestaurantCard > img')?.naturalWidth>0);
    assert.equal(await page.evaluate(()=>window.__rpmxEntryDebug().quickHidden),false);
    const button=await page.waitForSelector('[data-quick-scenario="rpm-live-36"]',{visible:true});
    await button.click();
    await page.waitForFunction(()=>window.__rpmxRoomRendering().art==='yum-kaax'&&
      ['cook','waiter','busser'].every(k=>window.__rpmxNimPilot()?.mounted.includes(k)));
    assert.equal(await page.evaluate(()=>window.__rpmxDebug.mode().scenarioId),id);
    assert.equal(await page.$eval('#nimStudioButton',el=>el.hidden),false);
    assert.deepEqual(await page.evaluate(()=>window.__rpmxNimPilot().failed),[]);
    console.log('browser-live-listing PASS',id);
  }finally{await page.close()}
}
// Same URL, different entrance. Exercise career without seeding or replacing a save.
async function personalRestaurant(){
  const page=await browser.newPage();
  try{
    page.setDefaultTimeout(50000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.setViewport({width:1180,height:760});
    await page.goto(new URL('?restaurante=la-casa-de-yum-kaax',origin).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__rpmxQuickScenarios?.length&&window.__rpmxWorldReady);
    const click=selector=>page.$eval(selector,el=>el.click());
    await click('#careerModeTab');
    await click('#careerModeBtn');
    const ready=()=>page.waitForFunction(()=>window.__rpmxRoomRendering().art==='yum-kaax'&&
      ['owner','cook','waiter'].every(id=>window.__rpmxNimPilot()?.mounted.includes(id)));
    await click('#focusRestaurant');
    await ready();
    const status=()=>page.evaluate(()=>({
      mode:window.__rpmxDebug.mode().gameMode,day:document.querySelector('#modeLabel').textContent,
      cash:document.querySelector('#cash').textContent,studio:!document.querySelector('#nimStudioButton').hidden
    }));
    const start=await status();
    assert.equal(start.mode,'career');
    assert.match(start.day,/DÍA 18/);
    assert.equal(start.cash,'$182,000');
    assert.equal(start.studio,true);
    const saved=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const initial=await saved();
    await click('#worldMode');
    await page.waitForFunction(()=>!window.__rpmxNimPilot()&&window.__rpmxRoomRendering().art==='classic');
    assert.equal(await saved(),initial);
    await click('#focusRestaurant');
    await ready();
    assert.deepEqual(await status(),start);
    assert.deepEqual(await page.evaluate(()=>window.__rpmxNimPilot().failed),[]);
    console.log('browser-personal-restaurant PASS',JSON.stringify(start));
  }finally{await page.close()}
}
try{
  await scenario(960,false);
  await scenario(390,true);
  await renamedListing();
  await personalRestaurant();
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
