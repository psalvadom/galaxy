import fs from 'node:fs/promises';
import {runCharacterHandPropsSmoke} from './character_hand_props_smoke.mjs';
const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer-core');
const origin=process.env.RPM_ORIGIN||'http://127.0.0.1:57956/';
const rpmVariant=process.env.RPM_QA_VARIANT||'rpm';
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage();await page.goto(new URL(`character-lab.html?asset=${rpmVariant}`,origin).href,{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(runCharacterHandPropsSmoke,origin,rpmVariant);if(process.env.RPM_QA_RESULT)await fs.writeFile(process.env.RPM_QA_RESULT,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}finally{await browser.close()}
