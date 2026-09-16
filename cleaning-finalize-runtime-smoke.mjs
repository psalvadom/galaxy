import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
function extract(name){
  const start=app.indexOf(`function ${name}(`); assert(start>=0,`${name} exists`);
  const brace=app.indexOf('{',start); let depth=0;
  for(let i=brace;i<app.length;i++){
    if(app[i]==='{')depth++;
    else if(app[i]==='}'&&--depth===0)return app.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const code=['clearTableVisitState','clearServiceRecord','cleaningJobMatches','cleaningRecordHasActiveOwner','reconcileCleaningOwnership'].map(extract).join('\n');
function table({dishCount=0,state='cleaning',cleanRemaining=0}={}){
  return {seatType:'table',state,dishCount,cleanRemaining,taskSince:88,cookRemaining:2,readyAt:3,eatUntil:4,payAt:5,manualBoostUntil:6,interventionPending:{x:1},feedbackUntil:7,feedbackLabel:'OLD',guestIndex:1,guestIndexes:[1],partyId:'p',order:{},workload:{},serviceQueue:[1],serviceDelivered:1,plateUnitsDelivered:1,productionUnits:1,top:{material:{color:{set(v){this.value=v}}}}};
}
function context(t){
  const ctx={tables:[t],simTime:100,waiterJob:null,busserJob:null,ownerJob:null,markSelectable(){},refreshTask(){},Number,Math};
  ctx.isSharedBar=x=>x?.seatType==='bar'; ctx.serviceRecords=()=>[{tableIndex:0,visitId:null,record:t,table:t}];
  ctx.clearServiceVisits=surface=>{if(surface)surface.barVisits=[];return true};ctx.removeBarServiceVisit=()=>{}; ctx.syncSharedBarSurface=()=>{};
  vm.createContext(ctx); vm.runInContext(code+'\nthis.api={clearServiceRecord,reconcileCleaningOwnership};',ctx); return ctx;
}
{
  const t=table({dishCount:0,cleanRemaining:0}),ctx=context(t);
  assert.equal(ctx.api.clearServiceRecord(0),true);
  assert.equal(t.state,'free','completed clean must release normal table');
  assert.equal(t.cleanRemaining,0); assert.equal(t.taskSince,0);
  assert.equal(t.guestIndex,-1); assert.equal(t.guestIndexes.length,0);
  assert.equal(ctx.api.reconcileCleaningOwnership(),0,'free table must not resurrect as dirty');
}
{
  const t=table({dishCount:2,cleanRemaining:0}),ctx=context(t);
  ctx.api.clearServiceRecord(0);
  assert.equal(t.state,'dirty','record with tableware stays dirty until dishes are collected');
  assert.equal(t.taskSince,100); assert.equal(t.dishCount,2);
}
assert(app.includes("table.state=hasDishes?'dirty':'free'"));
assert(app.includes('table.cleanRemaining=0'));
console.log('cleaning-finalize-runtime-smoke PASS');
