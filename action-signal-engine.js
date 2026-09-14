export const ACTION_SIGNAL_SYSTEM_VERSION=1;
export const ACTION_SIGNAL_STATES=Object.freeze(['available','inProgress','covered','blocked']);

const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
const tableLabel=i=>Number.isInteger(Number(i))?`M${Number(i)+1}`:'—';
const signalStateForAction=status=>status==='available'?'available':status==='active'?'inProgress':status==='claimed'?'covered':'blocked';

function serviceLabel(task){
 const table=tableLabel(task.tableIndex);
 if(task.kind==='order')return `TOMAR PEDIDO ${table}`;
 if(task.kind==='serve'){
  const total=Math.max(1,Math.round(Number(task.serviceUnits)||1)),done=Math.max(0,Math.round(Number(task.serviceDelivered)||0)),left=Math.max(1,total-done);
  return left>1?`SERVIR ${left} · ${table}`:`SERVIR ${table}`;
 }
 if(task.kind==='bill')return `LLEVAR CUENTA ${table}`;
 if(task.kind==='payment')return `COBRAR ${table}`;
 return `SERVICIO ${table}`;
}
function workLabel(task){if(task.group==='service')return serviceLabel(task);if(task.group==='clean')return `LIMPIAR ${tableLabel(task.tableIndex)}`;return String(task.label??'ACCIÓN')}
function coveredLabel(task){const target=Number.isInteger(Number(task.tableIndex))?` · ${tableLabel(task.tableIndex)}`:'';return `CUBIERTO${target}`}
function ownerInProgressLabel(snapshot,group,task){
 const job=snapshot.ownerJob??{},travel=String(job.phase??'').startsWith('to')||job.phase==='backToTable';
 if(group==='service'||group==='clean')return `${travel?'EN CAMINO':'EN CURSO'} · ${tableLabel(job.tableIndex??task?.tableIndex)}`;
 if(group==='wash')return `${travel?'EN CAMINO':'EN CURSO'} · LAVADO`;
 if(group==='kitchen')return `${travel?'EN CAMINO':'EN CURSO'} · COCINA`;
 return 'EN CURSO';
}
function rankSignals(signals){return [...signals].sort((a,b)=>(b.urgency-a.urgency)||(a.tableIndex??999)-(b.tableIndex??999)||String(a.id).localeCompare(String(b.id)))}

export function deriveActionSignals(snapshot={},operational={}){
 const actions=operational.actions??{},tasks=Array.isArray(operational.tasks)?operational.tasks:[],signals=[];
 for(const task of tasks){
  if(task.group!=='service'&&task.group!=='clean')continue;
  const group=task.group,action=actions[group]??{status:'unavailable'};
  let state;
  if(task.status!=='pending')state=task.assignee==='owner'?'inProgress':'covered';
  else if(group==='service'&&task.kind==='serve'&&snapshot.career&&Number(snapshot.cleanPlates)<=0)state='blocked';
  else state=action.status==='available'?'available':'blocked';
  if(state==='inProgress'&&task.assignee!=='owner'&&snapshot.ownerJob?.kind!==group)state='covered';
  signals.push({id:task.id,group,kind:task.kind,state,tableIndex:task.tableIndex,assignee:task.assignee??null,urgency:clamp(task.urgency),critical:clamp(task.urgency)>=.8,pulse:state==='available',label:state==='covered'?coveredLabel(task):state==='inProgress'?ownerInProgressLabel(snapshot,group,task):workLabel(task),taskId:task.id});
 }
 const seating=Array.isArray(snapshot.seatingCandidates)?snapshot.seatingCandidates:[];
 for(const candidate of seating){
  const hasTarget=Number.isInteger(Number(candidate.targetTableIndex))&&Number(candidate.targetTableIndex)>=0,state=hasTarget?'available':'blocked',urgency=clamp(candidate.urgency);
  signals.push({id:`party:${candidate.partyId}:seat`,group:'seat',kind:'seat',state,partyId:candidate.partyId,size:Math.max(1,Math.round(Number(candidate.size)||1)),tableIndex:hasTarget?Number(candidate.targetTableIndex):null,urgency,critical:urgency>=.8,pulse:state==='available',label:`SENTAR PARTY ×${Math.max(1,Math.round(Number(candidate.size)||1))}`});
 }
 const kitchenAction=actions.kitchen??{status:'unavailable'},kitchenTasks=tasks.filter(t=>t.group==='kitchen');
 if(kitchenTasks.length){const state=snapshot.ownerJob?.kind==='kitchen'?'inProgress':signalStateForAction(kitchenAction.status),urgency=Math.max(0,...kitchenTasks.map(t=>clamp(t.urgency)));signals.push({id:'owner:kitchen-support',group:'kitchen',kind:'kitchen',state,urgency,critical:urgency>=.8,pulse:state==='available',label:state==='inProgress'?ownerInProgressLabel(snapshot,'kitchen'):state==='available'?'APOYAR COCINA':'COCINA CUBIERTA'})}
 const dirty=Math.max(0,Math.round(Number(snapshot.dirtyPlates)||0));
 if(dirty>0){const action=actions.wash??{status:'unavailable'},state=snapshot.ownerJob?.kind==='wash'?'inProgress':snapshot.dishwasherJob?'covered':signalStateForAction(action.status),units=Math.min(dirty,Math.max(1,Math.round(Number(snapshot.washBatchSize)||dirty))),urgency=clamp(dirty/6);signals.push({id:'owner:wash',group:'wash',kind:'wash',state,units,urgency,critical:urgency>=.8,pulse:state==='available',assignee:snapshot.dishwasherJob?'dishwasher':state==='inProgress'?'owner':null,label:state==='covered'?'CUBIERTO · LAVADO':state==='inProgress'?ownerInProgressLabel(snapshot,'wash'):state==='available'?`LAVAR ${units}`:'LAVADO · NO DISP.'})}
 return rankSignals(signals);
}

export function summarizeActionGroups(signals=[]){
 const groups={};
 for(const group of ['service','kitchen','clean','wash']){
  const all=rankSignals(signals.filter(s=>s.group===group)),inProgress=all.filter(s=>s.state==='inProgress'),available=all.filter(s=>s.state==='available'),covered=all.filter(s=>s.state==='covered'),blocked=all.filter(s=>s.state==='blocked');
  const pool=inProgress.length?inProgress:available.length?available:covered.length?covered:blocked,state=inProgress.length?'inProgress':available.length?'available':covered.length?'covered':'blocked',focus=pool[0]??null;
  let label;
  if(!focus)label=group==='service'?'SERVICIO · —':group==='kitchen'?'COCINA · —':group==='clean'?'LIMPIAR · —':'LAVAR · —';
  else if(state==='available'&&available.length>1)label=`${group==='service'?'SERVICIO':group==='clean'?'LIMPIEZA':group==='wash'?'LAVADO':'COCINA'} · ${available.length}`;
  else if(state==='covered'&&covered.length>1)label=`${group==='service'?'SERVICIO':group==='clean'?'LIMPIEZA':group==='wash'?'LAVADO':'COCINA'} CUBIERTO · ${covered.length}`;
  else label=focus.label;
  groups[group]={group,state,label,count:pool.length,availableCount:available.length,coveredCount:covered.length,blockedCount:blocked.length,critical:pool.some(s=>s.critical),focus,signals:all};
 }
 return groups;
}

export function deriveActionSignalSystem(snapshot={},operational={}){
 const signals=deriveActionSignals(snapshot,operational),groups=summarizeActionGroups(signals);
 const primary=signals.find(s=>s.state==='inProgress')??signals.find(s=>s.group==='seat'&&s.state==='available')??signals.find(s=>s.state==='available')??null;
 const invariants={statesValid:signals.every(s=>ACTION_SIGNAL_STATES.includes(s.state)),pulseOnlyAvailable:signals.every(s=>!s.pulse||s.state==='available'),coveredNeverPulses:signals.filter(s=>s.state==='covered').every(s=>!s.pulse),visibleSignalsHaveSource:signals.every(s=>!!s.id&&(s.group==='seat'||s.group==='wash'||s.group==='kitchen'||!!s.taskId))};
 return {version:ACTION_SIGNAL_SYSTEM_VERSION,signals,groups,primary,diagnostics:{ok:Object.values(invariants).every(Boolean),invariants}};
}
