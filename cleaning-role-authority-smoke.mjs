import {hasAppModule} from './tools/asset-versions.mjs';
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
const names=['workerCanAcceptTask','busserOwnsCleaningQueue','busserCanStartCleaning','waiterCandidates','busserCandidates'];
const code=names.map(extract).join('\n');
const records=[
  {state:'dirty',taskSince:10,manualBoostUntil:0},
  {state:'dirty',taskSince:20,manualBoostUntil:0}
];
const ctx={
  simTime:100, serviceClosed:true, staffJobs:{waiter:null,busser:null,dishwasher:null}, staffManualMoves:new Map(),
  workers:{busser:{hired:false,resting:false,exhausted:false}},
  workerResting:w=>!!w?.resting, workerExhausted:w=>!!w?.exhausted,
  customers:[], tables:[{group:{visible:true}},{group:{visible:true}}],
  tableSeatStatus:()=>({available:false}),
  serviceRecords:()=>records.map((record,tableIndex)=>({tableIndex,visitId:null,record})),
  serviceRecordServeAvailability:()=>({available:true}), serviceTargetKey:(i,v)=>`surface-${i}:${v??'table'}`,
  servicePolicy:{basePriority:{clean:50},agingPerSecond:{clean:10},maxAgeBonus:120,cleanPerWaiting:0,cleanBlockedCapacityBonus:0,manualBoost:75},
  Set, Map, Math
};
vm.runInNewContext(code+'\nthis.api={waiterCandidates,busserCandidates,busserOwnsCleaningQueue,busserCanStartCleaning};',ctx);
const cleanCount=list=>list.filter(x=>x.kind==='clean').length;
assert.equal(cleanCount(ctx.api.waiterCandidates()),2,'before hire: waiter sees existing dirty backlog');
assert.equal(cleanCount(ctx.api.busserCandidates()),0,'before hire: busser owns nothing');
ctx.workers.busser.hired=true;
assert.equal(ctx.api.busserOwnsCleaningQueue(),true,'after hire: busser owns cleaning queue immediately');
assert.equal(cleanCount(ctx.api.waiterCandidates()),0,'after hire: waiter yields pre-existing dirty backlog');
assert.equal(cleanCount(ctx.api.busserCandidates()),2,'after hire: both pre-existing dirty surfaces enter busser queue');
records[0].state='cleaning'; ctx.staffJobs.busser={kind:'clean',tableIndex:0};
assert.equal(ctx.api.busserOwnsCleaningQueue(),true,'busy busser still owns queue');
assert.equal(ctx.api.busserCanStartCleaning(),false,'busy busser cannot start second job concurrently');
assert.equal(cleanCount(ctx.api.waiterCandidates()),0,'busy busser: waiter does not steal remaining dirty surface');
assert.equal(cleanCount(ctx.api.busserCandidates()),1,'busy busser: remaining dirty surface stays queued for busser');
records[0].state='dirty'; ctx.staffJobs.busser=null; ctx.workers.busser.resting=true;
assert.equal(cleanCount(ctx.api.waiterCandidates()),2,'resting busser: waiter fallback protects throughput');
ctx.workers.busser.resting=false; ctx.workers.busser.exhausted=true;
assert.equal(cleanCount(ctx.api.waiterCandidates()),2,'exhausted busser: waiter fallback protects throughput');
ctx.workers.busser.exhausted=false; ctx.staffManualMoves.set('busser',{target:{}});
assert.equal(cleanCount(ctx.api.waiterCandidates()),2,'temporarily unavailable busser: waiter fallback');
assert(app.includes("const workerKey=next.kind==='clean'&&busserOwnsCleaningQueue()?'busser':'waiter'"),'manual priority follows queue ownership');
assert(app.includes("staffJobs.waiter.kind==='clean'?'LIMPIA'"),'waiter fallback cleaning is labeled LIMPIA');
assert(hasAppModule(html),'app module cache guard');
console.log('cleaning-role-authority-smoke PASS');
