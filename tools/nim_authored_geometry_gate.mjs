const cdp=process.env.CHROME_CDP||'http://127.0.0.1:9225';
const origin=process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com';
const presets=(process.env.NIM_PRESETS||'cook,waiter,explorer,player,cleaner,tourist,inspector,delivery,jaguar').split(',').map(x=>x.trim()).filter(Boolean);
async function inspect(presentation){
  const url=origin+`/character-lab.html?asset=nim&presentation=${presentation}&t=${Date.now()}`;
  const t=await fetch(cdp+'/json/new?'+encodeURIComponent(url),{method:'PUT'}).then(r=>r.json());
  const ws=new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true})});
  let seq=0;const pending=new Map();
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(!m.id)return;const q=pending.get(m.id);if(!q)return;pending.delete(m.id);m.error?q.reject(new Error(m.error.message)):q.resolve(m.result)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
  const ev=async expression=>{const o=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(o.exceptionDetails)throw new Error(o.exceptionDetails.exception?.description||o.exceptionDetails.text);return o.result?.value};
  await send('Runtime.enable');
  let ready=false;
  for(let i=0;i<120;i++){await new Promise(r=>setTimeout(r,500));try{const d=await ev('window.__rpmxCharacterLabDebug?.()');if(d?.presentationId===presentation&&d?.visual?.authoredPieces?.length){ready=true;break}}catch{}}
  if(!ready)throw new Error('not ready '+presentation);
  const expr='window.__rpmxCharacterLabGeometry?.()';
  const geo=await ev(expr);
  ws.close();await fetch(cdp+'/json/close/'+t.id,{method:'PUT'}).catch(()=>{});
  return geo;
}
const failures=[];const results={};
for(const p of presets){
  const g=await inspect(p);if(g.error)throw new Error(p+' '+g.error);
  results[p]=g;
  for(const x of g.pieces){
    const hand=/hand-(left|right)/.test(x.parent||'');
    const head=(x.parent||'')==='head';
    const torso=(x.parent||'')==='torso';
    if(x.maxDim<0.01||x.maxDim>0.75)failures.push([p,x.id,'size',x.maxDim]);
    if(Math.abs(x.centerX)>2.0||Math.abs(x.centerZ)>2.0||x.centerY<-.35||x.centerY>1.45)failures.push([p,x.id,'outside-body-space',[x.centerX,x.centerY,x.centerZ]]);
    if(hand&&x.anchorDist>.55)failures.push([p,x.id,'hand-anchor-distance',x.anchorDist]);
    if(head&&(x.centerY<.65||x.anchorDist>.65))failures.push([p,x.id,'head-placement',[x.centerY,x.anchorDist]]);
    if(torso&&x.anchorDist>.75)failures.push([p,x.id,'torso-anchor-distance',x.anchorDist]);
  }
}
console.log(JSON.stringify({ok:failures.length===0,failures,results},null,2));
if(failures.length)process.exitCode=1;
