import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const line=app.split('\n').find(x=>x.startsWith('function updateGuestSeatingTransit('));
if(!line) throw new Error('updateGuestSeatingTransit source missing');
function makeCtx(overrides={}){
  const events=[];
  const party={id:'p1'};
  const customer={tableIndex:0,target:{},mesh:{position:{distanceTo:()=>1},userData:{navRoute:{x:1}}},seatLastDistance:1,seatLastProgressAt:9,seatAssignedAt:9,seatRecoveryCount:0};
  const ctx={
    tables:[{}],simTime:10,tableLifecycleStats:{seatingReroutes:0},
    runtimePartyForCustomer:()=>party,
    abortPartySeating:(p,reason)=>{events.push(['abort',reason]);return 'aborted';},
    moveTowardFloor:()=>false,
    finishGuestSeating:()=>{events.push(['finish']);return 'finished';},
    ...overrides
  };
  vm.createContext(ctx); vm.runInContext(`${line};this.fn=updateGuestSeatingTransit`,ctx);
  return {ctx,customer,events};
}
{
  const {ctx,customer,events}=makeCtx({moveTowardFloor:()=>true});
  const r=ctx.fn(customer,0,.1);
  if(r!=='finished'||events[0]?.[0]!=='finish') throw new Error('reached guest did not finish seating');
}
{
  const {ctx,customer,events}=makeCtx({tables:[]});
  const r=ctx.fn(customer,0,.1);
  if(r!=='aborted'||events[0]?.[1]!=='MESA NO DISPONIBLE') throw new Error('missing table did not abort safely');
}
{
  const {ctx,customer,events}=makeCtx({simTime:20}); customer.seatAssignedAt=10; customer.seatLastProgressAt=19.5;
  const r=ctx.fn(customer,0,.1);
  if(r!=='aborted'||events[0]?.[1]!=='RUTA BLOQUEADA') throw new Error('long transit did not abort blocked route');
}
{
  const {ctx,customer}=makeCtx({simTime:12}); customer.seatAssignedAt=11; customer.seatLastProgressAt=10; customer.seatLastDistance=1;
  const r=ctx.fn(customer,0,.1);
  if(r!==false||customer.seatRecoveryCount!==1||ctx.tableLifecycleStats.seatingReroutes!==1||customer.mesh.userData.navRoute!==null) throw new Error('stalled transit did not reroute');
}
console.log('guest-seating-transit-runtime-smoke PASS');
