import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;
const moduleSpec=process.env.PUPPETEER_MODULE;
assert(chrome&&moduleSpec,'CHROME_BIN and PUPPETEER_MODULE are required');
const {default:puppeteer}=await import(
  moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec
);

const browser=await puppeteer.launch({
  headless:true,
  executablePath:chrome,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']
});
const result={origin,errors:[],consoleErrors:[],httpErrors:[]};
try{
  const page=await browser.newPage();
  await page.setViewport({width:1400,height:980});
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(
    `${origin}/character-lab.html?asset=nim&presentation=base&t=${Date.now()}`,
    {waitUntil:'domcontentloaded'}
  );
  await page.waitForFunction(
    ()=>document.querySelector('#loadingState')?.hidden===true&&
       window.__rpmxCharacterLabDebug?.().assetId==='nim',
    {timeout:60000}
  );

  result.debug=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  result.title=await page.title();
  result.manifest=await page.evaluate(
    ()=>fetch('./character-assets/authored/nim/asset-manifest.json',{cache:'no-store'}).then(r=>r.json())
  );

  assert.equal(result.debug.assetId,'nim');
  assert.equal(result.debug.presentationId,'base');
  assert.deepEqual(result.debug.visual.authoredPieces,[]);
  assert.equal(result.manifest.schema,'seis89.character.asset.v1');
  assert.equal(result.manifest.assetId,'nim');
  assert(!/RPMX/i.test(result.title),'visible title must not expose RPMX');
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.consoleErrors,[]);
  assert.deepEqual(result.httpErrors,[]);
  result.ok=true;
  console.log(JSON.stringify(result,null,2));
}finally{
  await browser.close();
}
