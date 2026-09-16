import fs from 'node:fs/promises';
import path from 'node:path';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57961').replace(/\/+$/,'');
const output=process.env.RPM_QA_DIR||'/tmp/rpm-v33-visual-compare';
await fs.mkdir(output,{recursive:true});
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const result={origin,assets:{},errors:[],failures:[],httpErrors:[]};
try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  page.on('pageerror',error=>result.errors.push(String(error)));
  page.on('requestfailed',request=>result.failures.push(request.url()));
  page.on('response',response=>{if(response.status()>=400)result.httpErrors.push({url:response.url(),status:response.status()})});
  await page.goto(`${origin}/character-lab.html?asset=rpm&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('loadingState')?.hidden===true,{timeout:40000});
  const shot=async name=>(await page.$('#characterCanvas')).screenshot({path:path.join(output,name+'.png')});
  for(const asset of ['rpm','rpm33']){
    await page.select('#assetSelect',asset);await page.waitForFunction(a=>window.__rpmxCharacterLabDebug?.().assetId===a&&document.getElementById('loadingState')?.hidden===true,{timeout:40000},asset);
    await page.select('#presentationSelect','base');await page.select('#emotionSelect','NEUTRAL');await page.select('#animationSelect','idle');
    const views=[];
    for(const hair of ['short','buzz','curly','bun','none']){
      await page.select('[data-trait-input="hairStyle"]',hair);await pause(180);
      for(const angle of ['front','threeQuarter','side']){
        await page.select('#angleSelect',angle);await pause(160);await shot(`${asset}-${hair}-${angle}`);views.push({hair,angle});
      }
    }
    await page.click('#gameViewBtn');await pause(250);await shot(`${asset}-game`);
    await page.click('#castViewBtn');await page.waitForFunction(()=>window.__rpmxCharacterLabDebug?.().cast.length===4,{timeout:40000});await pause(350);await shot(`${asset}-cast`);
    result.assets[asset]={views,debug:await page.evaluate(()=>window.__rpmxCharacterLabDebug())};
    await page.click('#studioViewBtn');
  }
  result.ok=result.errors.length===0&&result.failures.length===0&&result.httpErrors.length===0;
}finally{
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');await browser.close();
}
console.log(JSON.stringify(result,null,2));
