export const SHARED_BAR_VISIT_VERSION=2;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const list=value=>Array.isArray(value)?value:[];
const ACTIVE_STATES=new Set(['reserved','needsOrder','takingOrder','cooking','ready','serving','eating','needsBill','gettingBill','billPresented','needsPayment','processingPayment','guestIntervention','dirty','cleaning']);
const STATE_PRIORITY=['guestIntervention','ready','needsPayment','processingPayment','needsBill','gettingBill','needsOrder','takingOrder','cooking','serving','dirty','cleaning','reserved','eating'];

export function createBarVisit({id,partyId,guestIndexes=[],seatSlots=[],taskSince=0,ordinal=0}={}){
 const visitId=String(id||`bar-visit:${String(partyId||'party')}`),visitOrdinal=Math.max(1,Math.floor(finite(ordinal,1)));
 return {id:visitId,ordinal:visitOrdinal,partyId:String(partyId||''),guestIndex:list(guestIndexes)[0]??-1,guestIndexes:[...list(guestIndexes)],seatSlots:[...new Set(list(seatSlots).map(x=>Math.floor(finite(x,-1))).filter(x=>x>=0))],state:'reserved',taskSince:finite(taskSince),order:null,workload:null,serviceQueue:[],serviceDelivered:0,plateUnitsDelivered:0,productionUnits:0,cookRemaining:0,eatUntil:0,payAt:0,cleanRemaining:0,dishCount:0,preppedOrder:false,manualBoostUntil:0,interventionPending:null,feedbackUntil:0,feedbackLabel:''};
}
export function barVisits(surface){if(!surface)return [];if(!Array.isArray(surface.barVisits))surface.barVisits=[];return surface.barVisits}
export function barVisitById(surface,id){return barVisits(surface).find(v=>v.id===id)??null}
export function barVisitForParty(surface,partyId){return barVisits(surface).find(v=>v.partyId===partyId)??null}
export function addBarVisit(surface,visit){const visits=barVisits(surface);if(visits.some(v=>v.id===visit.id))throw new Error('SHARED_BAR_VISIT: duplicate visit');visits.push(visit);return visit}
export function removeBarVisit(surface,id){const visits=barVisits(surface),index=visits.findIndex(v=>v.id===id);if(index<0)return null;return visits.splice(index,1)[0]??null}
export function activeBarVisits(surface){return barVisits(surface).filter(v=>ACTIVE_STATES.has(String(v.state||'')))}
export function aggregateBarState(surface){const visits=activeBarVisits(surface);if(!visits.length)return 'free';for(const state of STATE_PRIORITY)if(visits.some(v=>v.state===state))return state;return visits[0]?.state||'free'}
export function barVisitDiagnostics(surface){const visits=barVisits(surface),ids=visits.map(v=>v.id),parties=visits.map(v=>v.partyId).filter(Boolean),ordinals=visits.map(v=>v.ordinal).filter(Number.isFinite);return {version:SHARED_BAR_VISIT_VERSION,count:visits.length,invariants:{uniqueIds:new Set(ids).size===ids.length,uniqueParties:new Set(parties).size===parties.length,uniqueOrdinals:new Set(ordinals).size===ordinals.length,guestIndexesArrays:visits.every(v=>Array.isArray(v.guestIndexes)),seatSlotsArrays:visits.every(v=>Array.isArray(v.seatSlots))},aggregate:aggregateBarState(surface)};}
