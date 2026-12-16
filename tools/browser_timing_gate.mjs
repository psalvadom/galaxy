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
try{
  await scenario(960,false);
  await scenario(390,true);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
