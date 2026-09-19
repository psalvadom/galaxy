const cdp=process.env.CHROME_CDP||'http://127.0.0.1:9225';
const origin=process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com';
const url=origin+'/?nimRuntimeGate=1&t='+Date.now();
const target=await fetch(cdp+'/json/new?'+encodeURIComponent(url),{method:'PUT'}).then(r=>r.json());
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
let seq=0;const pending=new Map();const pageErrors=[],consoleErrors=[],httpErrors=[];
ws.addEventListener('message',event=>{
  const msg=JSON.parse(event.data);
  if(msg.id){const p=pending.get(msg.id);if(!p)return;pending.delete(msg.id);msg.error?p.reject(new Error(msg.error.message)):p.resolve(msg.result);return}
  if(msg.method==='Runtime.exceptionThrown')pageErrors.push(msg.params?.exceptionDetails?.exception?.description||msg.params?.exceptionDetails?.text||'Runtime exception');
  if(msg.method==='Log.entryAdded'&&msg.params?.entry?.level==='error')consoleErrors.push(msg.params.entry.text);
  if(msg.method==='Network.responseReceived'){const status=Number(msg.params?.response?.status||0);if(status>=400)httpErrors.push({status,url:msg.params.response.url})}
});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
const evaluate=async expression=>{const out=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(out.exceptionDetails)throw new Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text);return out.result?.value};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Log.enable');
await new Promise(r=>setTimeout(r,2500));
const dna={version:1,origin:'seeded',seed:'42',algorithm:'xmur3-mulberry32-v1',traits:{height:.93,shoulders:.94,torso:.94,legs:1.04,head:1.1,skin:'#f0c6a4',hairStyle:'buzz',hairColor:'#3a281d'}};
await evaluate(`(()=>{localStorage.setItem('rpmx.character.humanoid.v1','true');localStorage.setItem('rpmx.character.target.v1','cook');localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook','waiter','busser','dishwasher']));localStorage.setItem('rpmx.character.activeProvider.v1','nim');localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(${JSON.stringify(dna)}));localStorage.removeItem('rpmx.character.costumeInventory.v1');return true})()`);
await send('Page.reload',{ignoreCache:true});
let debug=null;
for(let i=0;i<160;i++){
  await new Promise(r=>setTimeout(r,500));
  try{
    debug=await evaluate('window.__rpmxCharacterDebug?.()');
    if(debug?.cook?.providerResolved==='nim'&&debug?.waiter?.providerResolved==='nim'&&debug?.busser?.providerResolved==='nim'&&debug?.dishwasher?.providerResolved==='nim')break;
  }catch{}
}
if(!debug)throw new Error('game character debug unavailable');
const expected={
  cook:['nim_chef_hat','nim_chef_top','nim_dark_apron','nim_simple_shoes'],
  waiter:['nim_waiter_shirt','nim_dark_apron','nim_simple_shoes','nim_service_tray'],
  busser:['nim_bucket','nim_dark_apron','nim_simple_shoes'],
  dishwasher:['nim_bucket','nim_dark_apron','nim_simple_shoes']
};
const result={};
for(const role of Object.keys(expected)){
  const actual=debug[role]||{};
  const pieces=[...(actual.authoredPieces||[])].sort();
  const want=[...expected[role]].sort();
  result[role]={mode:actual.mode,providerResolved:actual.providerResolved,nimAuthoredPresentation:actual.nimAuthoredPresentation,pieces,skeletonPreserved:actual.skeletonPreserved};
  if(actual.mode!=='humanoid'||actual.providerResolved!=='nim')throw new Error(role+' did not resolve Nim: '+JSON.stringify(result[role]));
  if(JSON.stringify(pieces)!==JSON.stringify(want))throw new Error(role+' pieces mismatch: '+JSON.stringify(result[role]));
  if(actual.skeletonPreserved!==true)throw new Error(role+' skeleton not preserved');
}
const meaningfulHttp=httpErrors.filter(x=>!x.url.includes('favicon'));
if(pageErrors.length||consoleErrors.length||meaningfulHttp.length)throw new Error(JSON.stringify({pageErrors,consoleErrors,httpErrors:meaningfulHttp}));
console.log(JSON.stringify({ok:true,url,result,pageErrors,consoleErrors,httpErrors:meaningfulHttp},null,2));
ws.close();await fetch(cdp+'/json/close/'+target.id,{method:'PUT'}).catch(()=>{});
