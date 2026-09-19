const cdp=process.env.CHROME_CDP||'http://127.0.0.1:9225';
const origin=process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com';
const url=origin+'/?nimCostumeGate=1&t='+Date.now();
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
const inventory={version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.jaguar-warrior.v1'};
await evaluate(`(()=>{localStorage.setItem('rpmx.character.humanoid.v1','true');localStorage.setItem('rpmx.character.target.v1','cook');localStorage.setItem('rpmx.character.targets.v1',JSON.stringify(['cook']));localStorage.setItem('rpmx.character.activeProvider.v1','nim');localStorage.setItem('rpmx.character.activeDNA.v1',JSON.stringify(${JSON.stringify(dna)}));localStorage.setItem('rpmx.character.costumeInventory.v1',JSON.stringify(${JSON.stringify(inventory)}));return true})()`);
await send('Page.reload',{ignoreCache:true});
let debug=null;
for(let i=0;i<160;i++){
 await new Promise(r=>setTimeout(r,500));
 try{
   debug=await evaluate('window.__rpmxCharacterDebug?.()');
   const pieces=[...(debug?.cook?.authoredPieces||[])].sort();
   if(debug?.cook?.providerResolved==='nim'&&debug?.cook?.nimAuthoredPresentation==='jaguar'&&pieces.includes('nim_jaguar_body')&&pieces.includes('nim_jaguar_hood')&&pieces.includes('nim_jaguar_tail'))break;
 }catch{}
}
if(!debug)throw new Error('game character debug unavailable');
const actual=debug.cook||{},pieces=[...(actual.authoredPieces||[])].sort(),want=['nim_jaguar_body','nim_jaguar_hood','nim_jaguar_tail'].sort();
const result={mode:actual.mode,providerResolved:actual.providerResolved,workerKey:actual.workerKey,nimAuthoredPresentation:actual.nimAuthoredPresentation,pieces,skeletonPreserved:actual.skeletonPreserved};
if(actual.mode!=='humanoid'||actual.providerResolved!=='nim')throw new Error('cook did not resolve Nim: '+JSON.stringify(result));
if(actual.workerKey!=='cook')throw new Error('role changed while dressing: '+JSON.stringify(result));
if(actual.nimAuthoredPresentation!=='jaguar'||JSON.stringify(pieces)!==JSON.stringify(want))throw new Error('Jaguar costume mismatch: '+JSON.stringify(result));
if(actual.skeletonPreserved!==true)throw new Error('Nim skeleton not preserved');
const meaningfulHttp=httpErrors.filter(x=>!x.url.includes('favicon'));
if(pageErrors.length||consoleErrors.length||meaningfulHttp.length)throw new Error(JSON.stringify({pageErrors,consoleErrors,httpErrors:meaningfulHttp}));
console.log(JSON.stringify({ok:true,url,result,pageErrors,consoleErrors,httpErrors:meaningfulHttp},null,2));
await evaluate("localStorage.removeItem('rpmx.character.costumeInventory.v1');true").catch(()=>{});
ws.close();await fetch(cdp+'/json/close/'+target.id,{method:'PUT'}).catch(()=>{});
