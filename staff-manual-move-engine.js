export const STAFF_MANUAL_MOVE_VERSION=1;
const MOVABLE=new Set(['owner','waiter','busser','dishwasher']);
const TRANSIT_PHASES={owner:new Set(['toKitchen','toWash','toTable','toCashier','backToTable']),waiter:new Set(['toKitchen','toTable','toCashier','backToTable']),busser:new Set(['toTable']),dishwasher:new Set()};
export function manualMoveEligibility(actorKey,job=null){
 const key=String(actorKey||'');if(!MOVABLE.has(key))return {allowed:false,reason:'ROL FIJO'};
 if(!job)return {allowed:true,reason:'LIBRE'};
 const phase=String(job.phase||'');if(TRANSIT_PHASES[key]?.has(phase))return {allowed:true,reason:'EN TRÁNSITO'};
 return {allowed:false,reason:'TAREA EN CURSO'};
}
export function manualMoveTarget(x,z){const nx=Number(x),nz=Number(z);if(!Number.isFinite(nx)||!Number.isFinite(nz))throw new Error('STAFF_MANUAL_MOVE: invalid target');return {x:nx,z:nz};}
