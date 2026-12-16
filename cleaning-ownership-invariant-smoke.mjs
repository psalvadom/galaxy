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
const names=['workerCanAcceptTask','busserOwnsCleaningQueue','cleaningJobMatches','cleaningRecordHasActiveOwner','reconcileCleaningOwnership','waiterCandidates','startWaiterCandidate','chooseWaiterJob'];
const code=names.map(extract).join('\n');
const records=[0,1,2].map((_,i)=>({state:'cleaning',cleanRemaining:1.15,taskSince:10+i,manualBoostUntil:0}));
const tables=records.map(()=>({group:{visible:true}}));
const ctx={
  simTime:100,workers:{waiter:{hired:true},busser:{hired:false}},staffManualMoves:new Map(),
  staffJobs:{waiter:null,busser:null,dishwasher:null},ownerJob:null,customers:[],tables,
  workerResting:()=>false,workerExhausted:()=>false,tableSeatStatus:()=>({available:false}),
  serviceRecords:()=>records.map((record,tableIndex)=>({tableIndex,visitId:null,record,table:tables[tableIndex]})),
  serviceRecord:i=>records[i],serviceRecordServeAvailability:()=>({available:true}),serviceTargetKey:(i,v)=>`M${i+1}:${v??'table'}`,
  servicePolicy:{basePriority:{clean:50},agingPerSecond:{clean:10},maxAgeBonus:120,cleanPerWaiting:0,cleanBlockedCapacityBonus:0,manualBoost:75},
  isSharedBar:()=>false,syncSharedBarSurface:()=>{},markSelectable:()=>{ctx.marked=(ctx.marked||0)+1},refreshTask:()=>{},
  acknowledgeManualDispatch:()=>{},waiter:{userData:{navRoute:null}},ownedUpgrades:{serviceTray:false,portableTerminal:false},upgradeCatalog:{},
  selectRouteEligibleCandidate:(actor,candidates)=>candidates.length?{candidate:candidates[0],check:{ok:true,key:'qa-route'}}:null,clearStaffRouteBlock:()=>{},STAFF_ROUTE_DISPATCH_VERSION:1,
  reserveTableServiceBatch:()=>null,Set,Map,Math,Number
};
vm.createContext(ctx);vm.runInContext(code+'\nthis.api={reconcileCleaningOwnership,chooseWaiterJob};',ctx);
assert.equal(ctx.api.reconcileCleaningOwnership(),3,'all orphan cleaning records are returned to dirty');
assert.deepEqual(records.map(r=>r.state),['dirty','dirty','dirty']);
assert.equal(ctx.marked,1,'repair invalidates selectable state once');
assert.equal(ctx.api.chooseWaiterJob(),true,'waiter immediately reclaims repaired cleaning backlog');
assert.ok(ctx.staffJobs.waiter,'waiter receives a cleaning job');
assert.equal(records.filter(r=>r.state==='cleaning').length,1,'one repaired surface becomes active cleaning');
// Active ownership must never be disturbed.
const activeIndex=ctx.staffJobs.waiter.tableIndex;
assert.equal(ctx.api.reconcileCleaningOwnership(),0,'active cleaning owner is preserved');
assert.equal(records[activeIndex].state,'cleaning');
assert(app.includes('updateTables(dt);reconcileCleaningOwnership();if(!manualMoves.has(\'waiter\'))updateWaiter(dt)'), 'ownership invariant runs before staff dispatch');
assert(hasAppModule(html),'app module cache guard');
console.log('cleaning-ownership-invariant-smoke PASS');
