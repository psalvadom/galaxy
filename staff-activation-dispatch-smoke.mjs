import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
function extract(name){
  const start=app.indexOf(`function ${name}(`); assert(start>=0,`${name} exists`);
  const brace=app.indexOf('{',start); let depth=0;
  for(let i=brace;i<app.length;i++){
    if(app[i]==='{')depth++; else if(app[i]==='}'&&--depth===0)return app.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const names=['staffRolePolicy','staffRoleCapabilities','busserOwnsCleaningQueue','busserCanStartCleaning','cleaningJobMatches','cleaningRecordHasActiveOwner','busserCandidates','startBusserCandidate','chooseBusserJob','reconcileStaffActivation'];
const code=names.map(extract).join('\n');
function scenario({waiterPhase='toTable',second='dirty',orphan=false}={}){
  const records=[{state:orphan?'cleaning':'cleaning',cleanRemaining:1.15,taskSince:10,manualBoostUntil:0},{state:second,cleanRemaining:1.15,taskSince:20,manualBoostUntil:0}];
  const ctx={
    worldEngineConfig:{storyRuntime:{staffRoles:{busser:{taskCapabilities:['table_turnover']},dishwasher:{taskCapabilities:['dishwashing']}}}},
    workers:{busser:{hired:true},dishwasher:{hired:true}}, staffManualMoves:new Map([['busser',{target:{}}]]),
    staffJobs:{waiter:orphan?null:{kind:'clean',tableIndex:0,visitId:null,phase:waiterPhase},busser:null,dishwasher:null}, ownerJob:null,
    waiter:{userData:{navRoute:{old:true}}}, tables:[{group:{visible:true}},{group:{visible:true}}], customers:[], simTime:100,
    servicePolicy:{basePriority:{clean:50},agingPerSecond:{clean:10},maxAgeBonus:120,cleanPerWaiting:0,cleanBlockedCapacityBonus:0,manualBoost:75},
    upgradeCatalog:{serviceBusser:{cleanSeconds:.86}},
    workerCanAcceptTask:w=>!!w&&w.hired!==false, tableSeatStatus:()=>({available:false}),
    serviceRecords:()=>records.map((record,tableIndex)=>({tableIndex,visitId:null,record,table:ctx.tables[tableIndex]})),
    serviceRecord:(i)=>records[i], serviceTargetKey:(i,v)=>`surface-${i}:${v??'table'}`,
    isSharedBar:()=>false, syncSharedBarSurface:()=>{}, acknowledgeManualDispatch:()=>{},
    selectRouteEligibleCandidate:(actor,candidates)=>candidates.length?{candidate:candidates[0],check:{ok:true,key:'qa-route'}}:null,clearStaffRouteBlock:()=>{},STAFF_ROUTE_DISPATCH_VERSION:1,
    markSelectable:()=>{}, refreshTask:()=>{}, chooseDishwasherJob:()=>{ctx.dishwasherStarted=true},
    Set,Map,Math,Number
  };
  vm.createContext(ctx); vm.runInContext(code+'\nthis.api={reconcileStaffActivation};',ctx);
  return {ctx,records};
}
{
  const {ctx,records}=scenario({waiterPhase:'toTable'});
  const result=ctx.api.reconcileStaffActivation('busser',{taskCapabilities:['table_turnover']});
  assert.equal(ctx.staffJobs.waiter,null,'fallback waiter clean en route is released');
  assert.equal(ctx.staffManualMoves.has('busser'),false,'new busser is released from stale manual movement');
  assert.ok(ctx.staffJobs.busser,'new busser immediately claims pending cleaning');
  assert.equal(records.filter(r=>r.state==='cleaning').length,1,'exactly one cleaning becomes active');
  assert.equal(records.filter(r=>r.state==='dirty').length,1,'remaining backlog stays queued');
  assert.equal(result.assigned,`surface-${ctx.staffJobs.busser.tableIndex}:table`);
}
{
  const {ctx,records}=scenario({waiterPhase:'cleaning'});
  ctx.api.reconcileStaffActivation('busser',{taskCapabilities:['table_turnover']});
  assert.ok(ctx.staffJobs.waiter,'already executing waiter cleaning is not interrupted');
  assert.equal(ctx.staffJobs.busser?.tableIndex,1,'busser takes the next dirty task instead');
  assert.equal(records[0].state,'cleaning');
}
{
  const {ctx}=scenario({orphan:true,second:'free'});
  ctx.api.reconcileStaffActivation('busser',{taskCapabilities:['table_turnover']});
  assert.ok(ctx.staffJobs.busser,'orphan cleaning state is recovered and assigned');
  assert.equal(ctx.staffJobs.busser.tableIndex,0);
}
{
  const {ctx}=scenario({orphan:true,second:'free'});
  const result=ctx.api.reconcileStaffActivation('dishwasher',{taskCapabilities:['dishwashing']});
  assert.equal(ctx.dishwasherStarted,true,'dishwasher activation immediately dispatches dirty dishes');
  assert.equal(result.assigned,null);
}
assert(app.includes('dayStaffCost+=cost;reconcileStaffActivation(roleId,cfg)'), 'hire path dispatches capabilities immediately');
assert(app.includes("const idle=resolvedStaffIdlePoint(roleId,{avoidActors:false})??staffHomeForKey(roleId)"), 'new worker resolves preferred home to a valid idle point');
assert(app.includes('reconcileStaffHomeSemantics({instant:true});deriveWorkerEmotion(w)'), 'new worker is evicted immediately if its preferred home is blocked');
console.log('staff-activation-dispatch-smoke PASS');
