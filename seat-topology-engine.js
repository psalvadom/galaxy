export const SEAT_TOPOLOGY_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const int=(value,fallback=1)=>Math.max(1,Math.floor(finite(value,fallback)));

export function transformSeatLocal(transform={},local={}){
 const x=finite(transform.x),z=finite(transform.z),r=finite(transform.rotation);
 const lx=finite(local.x),lz=finite(local.z),c=Math.cos(r),s=Math.sin(r);
 return {x:x+lx*c-lz*s,z:z+lx*s+lz*c};
}

function tableSlots(capacity){
 const compass=[{x:.57,z:0},{x:-.57,z:0},{x:0,z:.57},{x:0,z:-.57}];
 if(capacity<=4)return compass.slice(0,capacity);
 return Array.from({length:capacity},(_,i)=>{
  const a=i/Math.max(1,capacity)*Math.PI*2;
  return {x:+(Math.cos(a)*.62).toFixed(4),z:+(Math.sin(a)*.62).toFixed(4)};
 });
}

function barSlots(capacity){
 const spacing=.42,offset=(capacity-1)*spacing/2;
 return Array.from({length:capacity},(_,i)=>({x:+(i*spacing-offset).toFixed(4),z:0}));
}
function localSlots(type,capacity,explicit){
 if(Array.isArray(explicit)&&explicit.length>=capacity){
  return explicit.slice(0,capacity).map(p=>({x:finite(p?.x),z:finite(p?.z)}));
 }
 if(type==='solo')return [{x:0,z:0}];
 if(type==='bar')return barSlots(capacity);
 return tableSlots(capacity);
}

function normalizeAllowed(raw,capacity){
 const values=Array.isArray(raw)?raw.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=capacity):[];
 return values.length?[...new Set(values)].sort((a,b)=>a-b):Array.from({length:capacity},(_,i)=>i+1);
}

function normalizeUnit(raw,index){
 const id=String(raw?.id||`seat-unit-${index+1}`),type=String(raw?.type||'table');
 const capacity=int(raw?.capacity,1),shape=String(raw?.shape||(type==='bar'?'line':'square'));
 const transform={x:finite(raw?.transform?.x),z:finite(raw?.transform?.z),rotation:finite(raw?.transform?.rotation)};
 const occupied=new Set(Array.isArray(raw?.occupiedSlotIds)?raw.occupiedSlotIds.map(String):[]);
 const slots=localSlots(type,capacity,raw?.slotLocals).map((local,i)=>{
  const slotId=`${id}:seat-${i+1}`;
  return {id:slotId,index:i,local,world:transformSeatLocal(transform,local),occupied:occupied.has(slotId)};
 });
 return {id,type,capacity,shape,transform,allowedPartySizes:normalizeAllowed(raw?.allowedPartySizes,capacity),available:raw?.available!==false,blockReason:String(raw?.blockReason||''),slots,freeSlotIds:slots.filter(s=>!s.occupied).map(s=>s.id)};
}
export function deriveSeatTopology(rawUnits=[]){
 const units=(Array.isArray(rawUnits)?rawUnits:[]).map(normalizeUnit);
 const unitIds=units.map(u=>u.id),slots=units.flatMap(u=>u.slots),slotIds=slots.map(s=>s.id);
 const invariants={
  uniqueSeatUnitIds:new Set(unitIds).size===unitIds.length,
  uniqueSeatSlotIds:new Set(slotIds).size===slotIds.length,
  slotsCoverCapacity:units.every(u=>u.slots.length>=u.capacity),
  allowedSizesWithinCapacity:units.every(u=>u.allowedPartySizes.every(n=>n>=1&&n<=u.capacity)),
  worldCoordinatesFinite:slots.every(s=>Number.isFinite(s.world.x)&&Number.isFinite(s.world.z))
 };
 return {version:SEAT_TOPOLOGY_VERSION,authority:'shadow',altersRuntime:false,units,slots,invariants,ok:Object.values(invariants).every(Boolean)};
}

export function assignPartyToSeatUnit({party={},units=[]}={}){
 const partyId=String(party.id||'party'),size=int(party.size,1);
 const memberIds=Array.isArray(party.memberIds)&&party.memberIds.length===size?party.memberIds.map(String):Array.from({length:size},(_,i)=>`${partyId}:member-${i+1}`);
 const candidates=(Array.isArray(units)?units:[]).filter(u=>u?.available!==false&&u.capacity>=size&&u.allowedPartySizes?.includes(size)&&u.freeSlotIds?.length>=size);
 candidates.sort((a,b)=>(a.capacity-size)-(b.capacity-size)||a.capacity-b.capacity||String(a.id).localeCompare(String(b.id)));
 const selected=candidates[0]||null;
 if(!selected)return {version:SEAT_TOPOLOGY_VERSION,ok:false,reason:'no-compatible-unit',partyId,size,candidateUnitIds:[],selectedUnitId:null,assignments:[],altersRuntime:false};
 const assignments=memberIds.map((memberId,i)=>({memberId,slotId:selected.freeSlotIds[i],unitId:selected.id}));
 const invariants={memberAssignmentsUnique:new Set(assignments.map(a=>a.memberId)).size===assignments.length,slotAssignmentsUnique:new Set(assignments.map(a=>a.slotId)).size===assignments.length,selectedCapacityFits:selected.capacity>=size,partyAtomic:assignments.every(a=>a.unitId===selected.id)};
 return {version:SEAT_TOPOLOGY_VERSION,ok:Object.values(invariants).every(Boolean),reason:'assigned-shadow',partyId,size,candidateUnitIds:candidates.map(u=>u.id),selectedUnitId:selected.id,assignments,invariants,altersRuntime:false};
}
