export const STAFF_ROUTE_DISPATCH_VERSION=1;
const point=p=>({x:Number(p?.x)||0,z:Number(p?.z)||0});
export function staffRouteTaskKey(actorKey,task={}){
 const target=task.targetKey??`t${Number(task.tableIndex)}`+(task.visitId==null?'':`:v${task.visitId}`);
 return `${String(actorKey||'staff')}:${String(task.kind||'task')}:${target}`;
}
export function buildStaffTaskRoutePlan({actorKey='waiter',task={},origin,servicePoint,kitchenPoint,cashierPoint,washPoint,paymentMode}={}){
 const from=point(origin),service=point(servicePoint),kitchen=point(kitchenPoint),cashier=point(cashierPoint),wash=point(washPoint),kind=String(task.kind||'');
 const leg=(a,b,label)=>({from:point(a),to:point(b),label});
 if(actorKey==='busser'&&kind==='clean')return [leg(from,service,'toTable')];
 if(actorKey==='dishwasher')return [leg(from,wash,'toWash')];
 if(actorKey!=='waiter')return servicePoint?[leg(from,service,'toTarget')]:[];
 if(kind==='order')return [leg(from,service,'toTable'),leg(service,kitchen,'toKitchen')];
 if(kind==='serve')return [leg(from,kitchen,'toKitchen'),leg(kitchen,service,'toTable')];
 if(kind==='bill')return [leg(from,cashier,'toCashier'),leg(cashier,service,'toTable')];
 if(kind==='payment')return paymentMode==='terminal'?[leg(from,service,'toTable')]:[leg(from,service,'toTable'),leg(service,cashier,'toCashier'),leg(cashier,service,'backToTable')];
 if(kind==='clean')return [leg(from,service,'toTable')];
 return servicePoint?[leg(from,service,'toTable')]:[];
}
export function makeStaffRouteBlock({actorKey,task,now=0,layoutSignature='',cooldown=7,reason='NO_ROUTE'}={}){
 return {key:staffRouteTaskKey(actorKey,task),actorKey:String(actorKey||''),kind:String(task?.kind||''),tableIndex:Number(task?.tableIndex),visitId:task?.visitId??null,layoutSignature:String(layoutSignature),reason:String(reason),createdAt:Number(now)||0,until:(Number(now)||0)+Math.max(.1,Number(cooldown)||7)};
}
export function staffRouteBlockActive(block,{now=0,layoutSignature=''}={}){
 return !!block&&String(block.layoutSignature)===String(layoutSignature)&&Number(block.until)>Number(now);
}
