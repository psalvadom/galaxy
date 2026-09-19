import fs from 'fs';
import path from 'path';
const cdp=process.env.CHROME_CDP||'http://127.0.0.1:9225';
const origin=process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com';
const outDir=path.resolve('visual/character-authored/canvas');
fs.mkdirSync(outDir,{recursive:true});
const expected={
  cook:['nim_chef_hat','nim_dark_apron'],
  waiter:['nim_dark_apron','nim_service_tray'],
  explorer:['nim_explorer_bag','nim_explorer_hat'],
  player:['nim_beach_cap'],
  cleaner:['nim_bucket','nim_dark_apron'],
  tourist:['nim_explorer_bag','nim_round_glasses'],
  inspector:['nim_lanyard_badge','nim_notebook'],
  delivery:['nim_beach_cap','nim_delivery_pack'],
  jaguar:['nim_jaguar_hood','nim_jaguar_tail'],
};
async function capture(presentation){
  const url=origin+`/character-lab.html?asset=nim&presentation=${presentation}&t=${Date.now()}`;
  const target=await fetch(cdp+'/json/new?'+encodeURIComponent(url),{method:'PUT'}).then(r=>r.json());
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
  let seq=0;const pending=new Map();
  ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(!m.id)return;const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
  const evalv=async expression=>{const out=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(out.exceptionDetails)throw new Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text);return out.result?.value};
  await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  const want=[...expected[presentation]].sort();
  let ready=false;
  for(let i=0;i<120;i++){
    await new Promise(r=>setTimeout(r,500));
    try{
      const d=await evalv('window.__rpmxCharacterLabDebug?.()');
      const hidden=await evalv("document.querySelector('#loadingState')?.hidden===true");
      const got=[...(d?.visual?.authoredPieces||[])].sort();
      if(hidden&&d?.presentationId===presentation&&JSON.stringify(got)===JSON.stringify(want)){ready=true;break}
    }catch{}
  }
  if(!ready)throw new Error('not ready '+presentation);
  await evalv("(()=>{const s=document.querySelector('#angleSelect');if(s){s.value='threeQuarter';s.dispatchEvent(new Event('change',{bubbles:true}))}return true})()");
  await new Promise(r=>setTimeout(r,700));
  const rect=await evalv("(()=>{const r=document.querySelector('#characterCanvas').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()");
  const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true,clip:{x:rect.x,y:rect.y,width:rect.width,height:rect.height,scale:1}});
  const file=path.join(outDir,`nim-${presentation}-canvas.png`);
  fs.writeFileSync(file,Buffer.from(shot.data,'base64'));
  console.log('CAPTURED',presentation,Math.round(rect.width)+'x'+Math.round(rect.height));
  ws.close();await fetch(cdp+'/json/close/'+target.id,{method:'PUT'}).catch(()=>{});
}
const selected=(process.env.NIM_PRESETS||Object.keys(expected).join(',')).split(',').map(x=>x.trim()).filter(Boolean);
for(const p of selected)await capture(p);
console.log('DONE');
