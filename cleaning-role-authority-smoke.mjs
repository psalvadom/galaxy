import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
function extract(name){
  const start=app.indexOf(`function ${name}(`); assert(start>=0,`${name} exists`);
  const brace=app.indexOf('{',start); let depth=0;
  for(let i=brace;i<app.length;i++){
    if(app[i]==='{')depth++; else if(app[i]==='}'&&--depth===0)return app.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const code=['workerCanAcceptTask','busserCanOwnCleaning','waiterCandidates','busserCandidates'].map(extract).join('\n');
const dirty={state:'dirty',taskSince:10,manualBoostUntil:0};
const ctx={
  simTime:100, serviceClosed:true, busserJob:null, staffManualMoves:new Map(),
  workers:{busser:{hired:false,resting:false,exhausted:false}},
  workerResting:w=>!!w?.resting, workerExhausted:w=>!!w?.exhausted,
  customers:[], tables:[{group:{visible:true}}],
  tableSeatStatus:()=>({available:false}),
  serviceRecords:()=>[{tableIndex:0,visitId:null,record:dirty}],
  serviceRecordServeAvailability:()=>({available:true}), serviceTargetKey:(i,v)=>`surface-${i}:${v??'table'}`,
  servicePolicy:{basePriority:{clean:50},agingPerSecond:{clean:10},maxAgeBonus:120,cleanPerWaiting:0,cleanBlockedCapacityBonus:0,manualBoost:75},
  Set, Map, Math
};
vm.runInNewContext(code+'\nthis.api={waiterCandidates,busserCandidates,busserCanOwnCleaning};',ctx);
const cleanCount=list=>list.filter(x=>x.kind==='clean').length;
assert.equal(cleanCount(ctx.api.waiterCandidates()),1,'no busser: waiter cleans even after service close');
assert.equal(cleanCount(ctx.api.busserCandidates()),0,'no busser: no busser candidate');
ctx.workers.busser.hired=true;
assert.equal(ctx.api.busserCanOwnCleaning(),true,'hired ready busser owns cleaning');
assert.equal(cleanCount(ctx.api.waiterCandidates()),0,'ready busser: waiter yields cleaning');
assert.equal(cleanCount(ctx.api.busserCandidates()),1,'ready busser gets cleaning');
ctx.busserJob={kind:'clean',tableIndex:9};
assert.equal(cleanCount(ctx.api.waiterCandidates()),1,'busy busser: waiter absorbs another dirty surface');
ctx.busserJob=null; ctx.workers.busser.resting=true;
assert.equal(cleanCount(ctx.api.waiterCandidates()),1,'resting busser: waiter fallback');
ctx.workers.busser.resting=false; ctx.workers.busser.exhausted=true;
assert.equal(cleanCount(ctx.api.waiterCandidates()),1,'exhausted busser: waiter fallback');
ctx.workers.busser.exhausted=false; ctx.staffManualMoves.set('busser',{target:{}});
assert.equal(cleanCount(ctx.api.waiterCandidates()),1,'manually moving busser: waiter fallback');
assert(app.includes("const workerKey=next.kind==='clean'&&busserCanOwnCleaning()?'busser':'waiter'"),'manual priority uses live cleaning authority');
assert(app.includes("waiterJob.kind==='clean'?'LIMPIA'"),'waiter fallback cleaning is labeled LIMPIA');
assert(html.includes('app.js?v=176'),'cache guard v176');
console.log('cleaning-role-authority-smoke PASS');
