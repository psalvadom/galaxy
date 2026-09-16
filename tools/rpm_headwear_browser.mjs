const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE||'puppeteer');
const origin=(process.env.RPM_ORIGIN||'http://127.0.0.1:57963').replace(/\/+$/,'');
const variant=process.env.RPM_QA_VARIANT||'rpm';
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN,env:process.env,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage();
  await page.goto(`${origin}/character-lab.html?asset=${variant}&t=${Date.now()}`,{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(async({origin,variant})=>{const M=await import(`${origin}/tools/rpm_headwear_smoke.js?t=${Date.now()}`);return M.runRPMHeadwearSmoke(variant)},{origin,variant});
  console.log(JSON.stringify(result,null,2));
}finally{await browser.close()}
