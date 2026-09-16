export const PARTY_PRESENTATION_VERSION=2;
const n=v=>Math.max(0,Math.round(Number(v)||0));
export function partyBadge({size=1,selected=false,state='waiting'}={}){
 const count=Math.max(1,n(size));
 if(count<=1)return null;
 const suffix=selected?' · MESA':state==='abandoning'?' · SALE':state==='seating'?' · SENTANDO':'';
 return `PARTY ×${count}${suffix}`;
}
export function tablePartySuffix(size=1){const count=Math.max(1,n(size));return count>1?` ×${count}`:''}
export function aggregateItemNames(items=[]){
 const counts=new Map();
 for(const item of items){const name=String(item?.name||'').trim();if(!name)continue;const qty=Math.max(1,n(item?.qty)||1);counts.set(name,(counts.get(name)||0)+qty)}
 return [...counts.entries()].map(([name,qty])=>qty>1?`${qty} ${name}`:name);
}
export function kdsPartyPresentation(row={}){
 const size=Math.max(1,n(row.partySize)||1),units=Math.max(1,n(row.serviceUnits)||n(row.productionUnits)||1),items=aggregateItemNames(row.order?.items??[]);
 return {
  title:`${String(row.unitLabel||`M${n(row.tableIndex)+1}`)}${size>1?` · ×${size}`:''}`,
  status:row.status==='ready'?`LISTO · ${units}`:`COCINANDO · ${units}`,
  detail:items.length?items.join(' · '):(units===1?'1 UNIDAD':`${units} UNIDADES`),
  partySize:size,units
 };
}
