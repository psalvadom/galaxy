const cdp=process.env.CHROME_CDP||'http://127.0.0.1:9225';
const origin=process.env.RPM_ORIGIN||'https://mapa.restaurantesenpuertomorelos.com';
const target=await fetch(cdp+'/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'}).then(r=>r.json());
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
let seq=0;const pending=new Map(),errors=[];
ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);return}if(m.method==='Runtime.exceptionThrown')errors.push(m.params?.exceptionDetails?.text||'runtime')});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
const ev=async expression=>{const out=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(out.exceptionDetails)throw new Error(out.exceptionDetails.text);return out.result?.value};
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Network.setBypassServiceWorker',{bypass:true});
await send('Page.navigate',{url:origin+'/character-lab.html?asset=nimcanon&presentation=base&t='+Date.now()});
let ready=false;
for(let i=0;i<180;i++){await new Promise(r=>setTimeout(r,250));const d=await ev('window.__rpmxCharacterLabDebug?.()').catch(()=>null);if(d?.assetId==='nimcanon'&&d?.visual?.nimVersion===5){ready=true;break}}
if(!ready)throw new Error('NIM canon v5 not ready');
const animations=['idle','walk','interact','sit'];
const angles=['front','threeQuarter','side','back'];
const expected={front:2,threeQuarter:2,side:1,back:0};
const result={};let ok=true;
for(const animation of animations){
  result[animation]={};
  await ev(`(()=>{const a=document.querySelector('#animationSelect');a.value='${animation}';a.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  for(const angle of angles){
    await ev(`(()=>{const s=document.querySelector('#angleSelect');s.value='${angle}';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
    await new Promise(r=>setTimeout(r,320));
    const occ=await ev('window.__rpmxCharacterLabEyeOcclusion()');
    const visible=Object.values(occ||{}).filter(v=>v?.visible===true).length;
    result[animation][angle]={visibleEyes:visible,expected:expected[angle]};
    if(visible!==expected[angle])ok=false;
  }
}
const dbg=await ev('window.__rpmxCharacterLabDebug?.()');
if(dbg?.presentationId!=='base'||dbg?.visual?.authoredPieces?.length)ok=false;
if(errors.length)ok=false;
console.log(JSON.stringify({ok,assetId:dbg?.assetId,presentationId:dbg?.presentationId,authoredPieces:dbg?.visual?.authoredPieces||[],result,errors},null,2));
ws.close();await fetch(cdp+'/json/close/'+target.id,{method:'PUT'}).catch(()=>{});
if(!ok)process.exitCode=1;
