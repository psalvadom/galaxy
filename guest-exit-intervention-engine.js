export const GUEST_EXIT_INTERVENTION_VERSION=1;

const SERVICE_WALKOUT_STATES=new Set(['needsOrder']);
const clamp01=value=>Math.max(0,Math.min(1,Number(value)||0));

function stableUnit(value=''){
 let h=2166136261>>>0;
 const text=String(value);
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}
 h^=h<<13;h^=h>>>17;h^=h<<5;
 return (h>>>0)/4294967296;
}

export function deriveGuestWalkoutProfile({day=1,guestIndex=0,memberId='' }={}){
 const propensity=stableUnit(`${day}:${memberId||guestIndex}:service-walkout-v1`);
 return {
  propensity,
  pressureThreshold:.62+(1-propensity)*.18,
  recoverableSeconds:3.8+propensity*.8
 };
}
export function deriveGuestWalkoutCandidate({day=1,guestIndex=0,memberId='',guestState='',satisfaction=100,tableState='',tableTaskAge=0,alreadyTriggered=false,interventionPending=false}={}){
 if(guestState!=='seated'||alreadyTriggered||interventionPending||!SERVICE_WALKOUT_STATES.has(tableState))return null;
 const profile=deriveGuestWalkoutProfile({day,guestIndex,memberId});
 const delayPressure=clamp01(Number(tableTaskAge)/14);
 const moodPressure=clamp01((72-Number(satisfaction))/34);
 const pressure=clamp01(delayPressure*.78+moodPressure*.22);
 if(pressure<profile.pressureThreshold)return null;
 return {
  kind:'service_walkout',
  reason:'service_wait',
  pressure,
  propensity:profile.propensity,
  recoverableSeconds:profile.recoverableSeconds
 };
}

export function deriveGuestExitIntervention({state='',departureReason='',departureAge=0,returnTableIndex=-1,recoverableSeconds=4.2,paid=false}={}){
 if(state==='leaving'||paid)return {state:'normalExit',actionable:false,pulse:false,label:'✓ PAGÓ · SE RETIRA',tableIndex:returnTableIndex};
 if(state==='returning')return {state:'inProgress',actionable:false,pulse:false,label:returnTableIndex>=0?`REGRESANDO A M${returnTableIndex+1}`:'REGRESANDO',tableIndex:returnTableIndex};
 if(state!=='abandoning'||departureReason!=='service_walkout'||returnTableIndex<0)return {state:'none',actionable:false,pulse:false,label:'',tableIndex:returnTableIndex};
 const committed=Number(departureAge)>=Math.max(.5,Number(recoverableSeconds)||4.2);
 return committed
  ?{state:'committed',actionable:false,pulse:false,label:'! SE VA · DECISIÓN TOMADA',tableIndex:returnTableIndex}
  :{state:'available',actionable:true,pulse:true,label:`REGRESAR A M${returnTableIndex+1}`,tableIndex:returnTableIndex};
}
