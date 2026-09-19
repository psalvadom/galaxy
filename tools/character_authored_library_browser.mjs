import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:58006').replace(/\/+$/,'');
const chrome=process.env.CHROME_BIN;
const moduleSpec=process.env.PUPPETEER_MODULE;
assert(chrome&&moduleSpec,'CHROME_BIN and PUPPETEER_MODULE are required');
const {default:puppeteer}=await import(
  moduleSpec.startsWith('/')?pathToFileURL(moduleSpec).href:moduleSpec
);

const manifestPath=new URL(
  '../character-assets/authored/nim/asset-manifest.json',
  import.meta.url
);
const original=await fs.readFile(manifestPath,'utf8');
const manifest=JSON.parse(original);
manifest.pieces['qa-nim-mini']={
  id:'qa-nim-mini',
  label:'QA Mini',
  type:'accessory',
  slot:'head',
  status:'approved',
  runtimeReady:true,
  model:'../../rpm/nim-base-v4.glb',
  attach:{mode:'root',bone:null},
  transform:{position:[0,.02,0],rotationDeg:[0,0,0],scale:[.05,.05,.05]}
};
manifest.presentations['qa-authored']={
  type:'preset',
  label:'QA Authored',
  presetId:'qa-authored',
  pieces:{head:'qa-nim-mini'}
};
await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');

const result={origin,errors:[],httpErrors:[],consoleErrors:[]};
const browser=await puppeteer.launch({
  headless:true,
  executablePath:chrome,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage();
  await page.setViewport({width:1400,height:980});
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({url:r.url(),status:r.status()})});

  await page.goto(
    `${origin}/character-lab.html?asset=nim&presentation=qa-authored&t=${Date.now()}`,
    {waitUntil:'domcontentloaded'}
  );
  await page.waitForFunction(
    ()=>document.querySelector('#loadingState')?.hidden===true&&
       window.__rpmxCharacterLabDebug?.().assetId==='nim',
    {timeout:60000}
  );
  result.authored=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(result.authored.presentationId,'qa-authored');
  assert.equal(result.authored.visual.authoredPieces.length,1);
  assert.equal(result.authored.visual.authoredPieces[0],'qa-nim-mini');
  assert.equal(result.authored.visual.authoredPresentation?.presentationId,'qa-authored');

  const options=await page.$$eval(
    '#presentationSelect option',
    els=>els.map(x=>({value:x.value,text:x.textContent,disabled:x.disabled}))
  );
  result.options=options;
  const qaOption=options.find(x=>x.value==='qa-authored');
  assert(qaOption&&!qaOption.disabled,'authored presentation must be selectable');

  await page.select('#presentationSelect','base');
  await page.waitForFunction(
    ()=>window.__rpmxCharacterLabDebug?.().presentationId==='base'&&
       window.__rpmxCharacterLabDebug?.().visual.authoredPieces?.length===0,
    {timeout:30000}
  );
  result.base=await page.evaluate(()=>window.__rpmxCharacterLabDebug());
  assert.equal(result.base.visual.authoredPresentation,null);
  assert.deepEqual(result.base.visual.authoredPieces,[]);

  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.httpErrors,[]);
  assert.deepEqual(result.consoleErrors,[]);
  result.ok=true;
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser.close();
  await fs.writeFile(manifestPath,original);
}
