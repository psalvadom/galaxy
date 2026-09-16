export const OPERATIONAL_TASK_ENGINE_VERSION=5;

const SERVICE_PENDING={needsOrder:'order',ready:'serve',needsBill:'bill',needsPayment:'payment'};
const SERVICE_WORKING={takingOrder:'order',serving:'serve',gettingBill:'bill',processingPayment:'payment'};
const SERVICE_LABEL={order:'PEDIDO',serve:'SERVIR',bill:'CUENTA',payment:'COBRO'};
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
const age=(now,since)=>{const n=Number(now)||0,s=Number(since);return Math.max(0,n-(Number.isFinite(s)?s:n))};

function tableId(table,index){return String(table?.id??`table-${index+1}`)}
function jobMatches(job,kind,index,visitId=null){return !!job&&job.kind===kind&&Number(job.tableIndex)===index&&(job.visitId??null)===(visitId??null)}
function serviceAssignee(snapshot,kind,index,visitId=null){
 if(snapshot.ownerJob?.kind==='service'&&snapshot.ownerJob.serviceKind===kind&&Number(snapshot.ownerJob.tableIndex)===index&&(snapshot.ownerJob.visitId??null)===(visitId??null))return 'owner';
 if(jobMatches(snapshot.waiterJob,kind,index,visitId))return 'waiter';
 return 'staff';
}

export function deriveOperationalTasks(snapshot={}){
 const now=Number(snapshot.simTime)||0,tables=Array.isArray(snapshot.tables)?snapshot.tables:[],tasks=[];
 tables.forEach((table,index)=>{
  const tableIndex=Number.isInteger(Number(table?.tableIndex))?Number(table.tableIndex):index,visitId=table?.visitId??null,unitLabel=String(table?.unitLabel??`M${tableIndex+1}`),state=String(table?.state??''),id=tableId(table,index),taskAge=age(now,table?.taskSince),executable=table?.executable!==false,blockedReason=table?.blockedReason??null;
  const pendingKind=SERVICE_PENDING[state],workingKind=SERVICE_WORKING[state];
  const serviceMeta={visitId,unitLabel,partyId:table?.partyId??null,partySize:Math.max(1,Number(table?.partySize)||1),serviceUnits:Math.max(1,Number(table?.serviceUnits)||1),serviceDelivered:Math.max(0,Number(table?.serviceDelivered)||0),executable,blockedReason};
  if(pendingKind)tasks.push({id:`${id}:service:${pendingKind}`,group:'service',kind:pendingKind,tableIndex,visitId,status:'pending',age:taskAge,urgency:clamp(taskAge/12),label:`${unitLabel} · ${SERVICE_LABEL[pendingKind]}`,...serviceMeta});
  if(workingKind)tasks.push({id:`${id}:service:${workingKind}`,group:'service',kind:workingKind,tableIndex,visitId,status:'claimed',assignee:serviceAssignee(snapshot,workingKind,tableIndex,visitId),age:taskAge,urgency:clamp(taskAge/12),label:`${unitLabel} · ${SERVICE_LABEL[workingKind]}`,...serviceMeta});
  if(state==='cooking')tasks.push({id:`${id}:kitchen`,group:'kitchen',kind:'cook',tableIndex,visitId,status:'active',assignee:'cook',age:taskAge,urgency:clamp(taskAge/14),remaining:Math.max(0,Number(table?.cookRemaining)||0),label:`${unitLabel} · EN COCINA`,order:table?.order??null,partyId:table?.partyId??null,partySize:Math.max(1,Number(table?.partySize)||1),productionUnits:Math.max(1,Number(table?.productionUnits)||1),serviceUnits:Math.max(1,Number(table?.serviceUnits)||1),serviceDelivered:Math.max(0,Number(table?.serviceDelivered)||0),unitLabel});
  if(state==='ready')tasks.push({id:`${id}:kds-ready`,group:'kds',kind:'ready',tableIndex,visitId,status:'pending',age:taskAge,urgency:clamp(.62+taskAge/18),label:`${unitLabel} · LISTO`,order:table?.order??null,partyId:table?.partyId??null,partySize:Math.max(1,Number(table?.partySize)||1),productionUnits:Math.max(1,Number(table?.productionUnits)||1),serviceUnits:Math.max(1,Number(table?.serviceUnits)||1),serviceDelivered:Math.max(0,Number(table?.serviceDelivered)||0),unitLabel,executable,blockedReason});
  if(state==='dirty')tasks.push({id:`${id}:clean`,group:'clean',kind:'clean',tableIndex,visitId,status:'pending',age:taskAge,urgency:clamp(taskAge/12),label:`${unitLabel} · LIMPIAR`,unitLabel,executable:true});
  if(state==='cleaning')tasks.push({id:`${id}:clean`,group:'clean',kind:'clean',tableIndex,visitId,status:'claimed',assignee:jobMatches(snapshot.busserJob,'clean',tableIndex,visitId)?'busser':jobMatches(snapshot.waiterJob,'clean',tableIndex,visitId)?'waiter':snapshot.ownerJob?.kind==='clean'&&Number(snapshot.ownerJob.tableIndex)===tableIndex&&(snapshot.ownerJob.visitId??null)===(visitId??null)?'owner':'staff',age:taskAge,urgency:clamp(taskAge/12),label:`${unitLabel} · LIMPIEZA`,unitLabel,executable:true});
 });
 return tasks;
}
function actionState(kind,work,claimed,snapshot,{support=false,blockedWork=[]}={}){
 const ownerKind=snapshot.ownerJob?.kind??null,ownerBusy=!!snapshot.ownerJob,ownerCanWork=snapshot.ownerCanWork!==false;
 if(ownerKind===kind)return {status:'active',pulse:false,critical:false,count:work.length,claimed:claimed.length,support};
 if(kind==='wash'&&snapshot.dishwasherJob)return {status:'claimed',pulse:false,critical:false,count:work.length,claimed:1,assignee:'dishwasher'};
 if(work.length){
  if(!ownerCanWork)return {status:'blocked',pulse:false,critical:work.some(t=>t.urgency>=.8),count:work.length,claimed:claimed.length};
  if(ownerBusy)return {status:'queued',pulse:false,critical:work.some(t=>t.urgency>=.8),count:work.length,claimed:claimed.length};
  return {status:'available',pulse:true,critical:work.some(t=>t.urgency>=.8),count:work.length,claimed:claimed.length,support};
 }
 if(claimed.length)return {status:'claimed',pulse:false,critical:false,count:0,claimed:claimed.length,assignee:claimed[0]?.assignee??'staff'};
 if(blockedWork.length)return {status:'blocked',pulse:false,critical:blockedWork.some(t=>t.urgency>=.8),count:blockedWork.length,claimed:0,blocked:blockedWork.length};
 return {status:'unavailable',pulse:false,critical:false,count:0,claimed:0};
}

export function deriveOperationalActionStates(snapshot={}){
 const tasks=deriveOperationalTasks(snapshot),pending=group=>tasks.filter(t=>t.group===group&&t.status==='pending'),claimed=group=>tasks.filter(t=>t.group===group&&t.status!=='pending');
 const serviceAll=pending('service'),servicePending=serviceAll.filter(t=>t.executable!==false),serviceBlocked=serviceAll.filter(t=>t.executable===false);
 const kitchenWork=tasks.filter(t=>t.group==='kitchen');
 const cleanPending=pending('clean');
 const washCount=Math.max(0,Math.round(Number(snapshot.dirtyPlates)||0)),washWork=washCount?[{urgency:clamp(washCount/6),count:washCount}]:[];
 const actions={
  service:actionState('service',servicePending,claimed('service'),snapshot,{blockedWork:serviceBlocked}),
  kitchen:actionState('kitchen',kitchenWork,[],snapshot,{support:true}),
  clean:actionState('clean',cleanPending,claimed('clean'),snapshot),
  wash:actionState('wash',washWork,[],snapshot)
 };
 return {version:OPERATIONAL_TASK_ENGINE_VERSION,tasks,actions};
}
export function deriveKdsQueue(snapshot={}){
 const tasks=deriveOperationalTasks(snapshot),rows=tasks.filter(t=>t.group==='kitchen'||t.group==='kds').map(task=>({id:task.id,tableIndex:task.tableIndex,visitId:task.visitId??null,unitLabel:task.unitLabel??null,status:task.kind==='ready'?'ready':'cooking',label:task.label,remaining:task.remaining??0,age:task.age,urgency:task.urgency,order:task.order??null,partyId:task.partyId??null,partySize:task.partySize??1,productionUnits:task.productionUnits??1,serviceUnits:task.serviceUnits??1,serviceDelivered:task.serviceDelivered??0,executable:task.executable!==false,blockedReason:task.blockedReason??null}));
 rows.sort((a,b)=>a.status===b.status?(b.urgency-a.urgency||a.tableIndex-b.tableIndex):(a.status==='ready'?-1:1));
 return {version:OPERATIONAL_TASK_ENGINE_VERSION,count:rows.length,ready:rows.filter(x=>x.status==='ready').length,cooking:rows.filter(x=>x.status==='cooking').length,rows};
}

export function operationalTaskDiagnostics(model={}){
 const tasks=model.tasks??[],actions=model.actions??{},ids=tasks.map(t=>t.id),validStatuses=new Set(['available','active','queued','claimed','blocked','unavailable']);
 const invariants={uniqueTaskIds:new Set(ids).size===ids.length,allActionKinds:['service','kitchen','clean','wash'].every(k=>!!actions[k]),actionStatusesValid:Object.values(actions).every(a=>validStatuses.has(a.status)),pulseOnlyAvailable:Object.values(actions).every(a=>!a.pulse||a.status==='available'),activeOwnerExclusive:Object.values(actions).filter(a=>a.status==='active').length<=1};
 return {ok:Object.values(invariants).every(Boolean),invariants};
}
