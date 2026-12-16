// Run against tools/local_game.py. This samples real draws, including dropped frames.
// It never edits simulation time, character state, visibility or camera transforms.
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const origin=new URL(process.env.RPM_ORIGIN||'http://127.0.0.1:57980');
assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname));
const puppeteerPath=process.env.PUPPETEER_MODULE||new URL('../.qa-libs/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js',import.meta.url).pathname;
const {default:puppeteer}=await import(path.isAbsolute(puppeteerPath)?pathToFileURL(puppeteerPath).href:puppeteerPath);
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader',...(process.env.RPM_QA_CONTAINER==='1'?['--no-sandbox']:[])]});
const id='yum-kaax-quick-01';
async function visit(mobile,quality,scenario=id){
  const page=await browser.newPage();
  const faults=[],requests=[];
  try{
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>faults.push(String(e)));
    page.on('console',m=>{if(m.type()==='error'||m.text().includes('Room art unavailable'))faults.push(m.text())});
    page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/yum-kaax-room.js'))requests.push(r.url())});
    await page.setViewport(mobile?{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}:
      {width:1280,height:800,deviceScaleFactor:1});
    const url=new URL(origin);
    if(quality!=='auto')url.searchParams.set('roomArt',quality);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__rpmxWorldReady&&window.__rpmxQuickScenarios?.length>=2);
    assert.equal(requests.length,0);
    const click=selector=>page.$eval(selector,el=>el.click());
    await click('#quickModeTab');
    if(scenario!==id)await click('#quickNext');
    await click('[data-quick-scenario="'+scenario+'"]');
    await page.waitForFunction(()=>window.__rpmxDebug.mode().phase==='service'&&window.__rpmxDebug.state().simTime>=3);
    const pilot=quality!=='classic'&&scenario===id;
    const view=await page.evaluate(()=>window.__rpmxRoomRendering());
    assert.equal(view.art,pilot?'yum-kaax':'classic');
    assert.equal(requests.length,pilot?1:0);
    if(!pilot||quality==='full')assert.equal(view.scale,1);
    if(scenario===id){
      await page.waitForFunction(()=>window.__rpmxDebug.state().simTime>=4);
      const metrics=await page.evaluate(()=>new Promise(resolve=>{
        const start=performance.now(),draws=[];
        let last;
        function watch(){
          const r=window.__rpmxRoomRendering(),t=performance.now();
          if(last!==r.frame)draws.push({...r,t});
          last=r.frame;
          if(t-start<8000)return requestAnimationFrame(watch);
          const milliseconds=draws.slice(1).map((d,i)=>d.t-draws[i].t).sort((a,b)=>a-b);
          const median=key=>draws.map(d=>d[key]).sort((a,b)=>a-b)[Math.floor(draws.length/2)];
          resolve({samples:draws.length,drawsPerSecond:1000*(draws.length-1)/(draws.at(-1).t-draws[0].t),
            p95:milliseconds[Math.ceil(.95*milliseconds.length)-1],calls:median('calls'),
            triangles:median('triangles'),ratio:median('pixelRatio')});
        }
        requestAnimationFrame(watch);
      }));
      assert(metrics.samples>1&&metrics.p95>0);
      console.log(JSON.stringify({scenario,mobile,quality,...metrics}));
    }
    assert.deepEqual(faults,[]);
  } finally {await page.close()}
}
try{
  await visit(false,'auto','la-petita-quick-01');
  for(const mobile of [false,true]){
    for(const profile of ['classic','full','auto'])await visit(mobile,profile);
  }
} finally {await browser.close()}
