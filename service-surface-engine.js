import {createBarVisit,barVisits,barVisitById,barVisitForParty,addBarVisit,removeBarVisit,aggregateBarState,barVisitDiagnostics} from './shared-bar-visit-engine.js';

export const SERVICE_SURFACE_ENGINE_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const indexes=value=>Array.isArray(value)?[...value]:[];

export function isSharedServiceSurface(surface){return surface?.seatType==='bar'}
export function serviceSurfaceKind(surface){return isSharedServiceSurface(surface)?'shared-bar':'table'}

export function serviceVisitEntries(surface){
 if(!surface)return [];
 if(!isSharedServiceSurface(surface))return [{visitId:null,record:surface}];
 return barVisits(surface).map(record=>({visitId:record.id,record}));
}

export function serviceVisitRecord(surface,visitId=null){
 if(!surface)return null;
 if(!isSharedServiceSurface(surface))return visitId==null?surface:null;
 if(visitId!=null)return barVisitById(surface,visitId);
 const visits=barVisits(surface);
 return visits.length===1?visits[0]:null;
}
export function serviceVisitForParty(surface,partyId){
 if(!surface||partyId==null)return null;
 if(isSharedServiceSurface(surface))return barVisitForParty(surface,partyId);
 return surface.partyId===partyId?surface:null;
}

export function openServiceVisit(surface,{id=null,partyId='',guestIndexes=[],seatSlots=[],taskSince=0,ordinal=null}={}){
 if(!surface)throw new Error('SERVICE_SURFACE: surface required');
 const guests=indexes(guestIndexes);
 if(!isSharedServiceSurface(surface)){
  surface.state='reserved';surface.partyId=partyId||null;surface.guestIndexes=guests;surface.guestIndex=guests[0]??-1;surface.taskSince=finite(taskSince);
  return {visitId:null,record:surface};
 }
 surface.barVisitSequence=Math.max(0,Math.floor(finite(surface.barVisitSequence)))+1;
 const visitOrdinal=ordinal==null?surface.barVisitSequence:Math.max(1,Math.floor(finite(ordinal,1)));
 const visit=createBarVisit({id:id||`barvisit:${partyId}`,partyId,guestIndexes:guests,seatSlots,taskSince,ordinal:visitOrdinal});
 addBarVisit(surface,visit);
 return {visitId:visit.id,record:visit};
}

export function removeServiceVisit(surface,visitId){
 if(!surface||!isSharedServiceSurface(surface)||visitId==null)return null;
 return removeBarVisit(surface,visitId);
}
export function clearServiceVisits(surface){
 if(!surface)return false;
 if(isSharedServiceSurface(surface)){surface.barVisits=[];return true}
 return false;
}

export function projectServiceSurface(surface,{activeGuestIndexes=[],now=0}={}){
 if(!surface||!isSharedServiceSurface(surface))return surface;
 const visits=barVisits(surface),state=aggregateBarState(surface),lead=visits.find(v=>v.state===state)??visits[0]??null,active=indexes(activeGuestIndexes);
 surface.state=state;surface.guestIndexes=active;surface.guestIndex=active[0]??-1;surface.partyId=null;
 surface.taskSince=visits.length?Math.min(...visits.map(v=>finite(v.taskSince,now))):0;
 surface.order=lead?.order??null;surface.workload=lead?.workload??null;surface.serviceQueue=lead?.serviceQueue??[];
 surface.serviceDelivered=lead?.serviceDelivered??0;surface.plateUnitsDelivered=lead?.plateUnitsDelivered??0;surface.productionUnits=lead?.productionUnits??0;
 surface.cookRemaining=lead?.cookRemaining??0;surface.eatUntil=lead?.eatUntil??0;surface.payAt=lead?.payAt??0;surface.cleanRemaining=lead?.cleanRemaining??0;
 surface.dishCount=visits.reduce((n,v)=>n+Math.max(0,finite(v.dishCount)),0);surface.interventionPending=lead?.interventionPending??null;
 return surface;
}

export function serviceSurfaceDiagnostics(surface){
 if(!surface)return {version:SERVICE_SURFACE_ENGINE_VERSION,kind:'missing',visitCount:0,invariants:{recordAddressable:false}};
 const entries=serviceVisitEntries(surface),shared=isSharedServiceSurface(surface);
 const base={version:SERVICE_SURFACE_ENGINE_VERSION,kind:serviceSurfaceKind(surface),visitCount:entries.length,invariants:{recordAddressable:entries.every(({visitId,record})=>serviceVisitRecord(surface,visitId)===record)}};
 return shared?{...base,shared:barVisitDiagnostics(surface)}:base;
}

export function resetServiceVisits(surface){
 if(!surface)return false;
 surface.barVisits=[];
 surface.barVisitSequence=0;
 return true;
}
