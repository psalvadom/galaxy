import {addAsset,appendLedgerEntry,cashBalance} from './world-engine.js';
import {isDiningTableAsset,isDiningBarAsset,isDiningSeatingSurfaceAsset} from './furniture-table-family.js?v=2';

export const FURNITURE_SEAT_ENGINE_VERSION=3;
export const BASIC_CHAIR_DEFINITION='dining.chair.basic';
export const HIGH_STOOL_DEFINITION='dining.stool.high';
const clone=value=>JSON.parse(JSON.stringify(value));
const num=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const required=(condition,message)=>{if(!condition)throw new Error(`FURNITURE_SEAT: ${message}`)};
const seatOf=(asset,definitionId)=>asset?.definitionId===definitionId;
const activeSurface=asset=>isDiningSeatingSurfaceAsset(asset)&&asset.status!=='removed';
const inventoryFor=(state,definitionId)=>{const all=(state?.assets??[]).filter(a=>seatOf(a,definitionId));return {assigned:all.filter(a=>a.status!=='removed'&&a.meta?.seatLifecycle?.state==='assigned'),stored:all.filter(a=>a.status!=='removed'&&a.meta?.seatLifecycle?.state!=='assigned'),sold:all.filter(a=>a.status==='removed'||a.meta?.seatLifecycle?.state==='sold')}};
const assignedFor=(state,surfaceId,definitionId)=>inventoryFor(state,definitionId).assigned.filter(a=>a.meta?.attachedTableAssetId===surfaceId).sort((a,b)=>num(a.meta?.seatSlot)-num(b.meta?.seatSlot));

export function chairInventory(state){return inventoryFor(state,BASIC_CHAIR_DEFINITION)}
export function stoolInventory(state){return inventoryFor(state,HIGH_STOOL_DEFINITION)}
export function assignedChairsForTable(state,tableAssetId){return assignedFor(state,tableAssetId,BASIC_CHAIR_DEFINITION)}
export function assignedStoolsForBar(state,barAssetId){return assignedFor(state,barAssetId,HIGH_STOOL_DEFINITION)}

export function normalizeStorySeatAssets(state,{legacySeatsPerTable=4}={}){
 required(Array.isArray(state?.assets),'story assets required');let changed=false,created=0;
 const seats=Math.max(0,Math.min(4,Math.floor(num(legacySeatsPerTable,4))));
 for(const table of state.assets.filter(a=>isDiningTableAsset(a)&&a.status!=='removed')){
  table.meta={...(table.meta??{})};if(Number(table.meta?.seatingModel?.version)>=1)continue;
  const stored=table.status==='stored'||table.meta?.assetLifecycle?.state==='stored';
  for(let slot=0;slot<seats;slot++){
   const id=`legacy-chair:${table.id}:${slot+1}`;if(state.assets.some(a=>a.id===id))continue;
   addAsset(state,{id,definitionId:BASIC_CHAIR_DEFINITION,quantity:1,status:stored?'stored':'installed',meta:{source:'legacy-table-bundle',purchaseSnapshot:{version:1,paid:0,currency:'MXN',day:Math.max(1,Math.floor(num(state.day,1))),source:'legacy-table-bundle',inferred:true},cashResaleEligible:false,seatLifecycle:{version:1,state:stored?'stored':'assigned'},attachedTableAssetId:stored?null:table.id,seatSlot:stored?null:slot,legacyTableAssetId:table.id}});created++;
  }
  table.meta.seatingModel={version:1,migratedLegacyBundle:true};changed=true;
 }
 return {version:1,changed,created,inventory:chairInventory(state),stools:stoolInventory(state)};
}

export function markTableForIndependentSeats(surfaceAsset){required(activeSurface(surfaceAsset),'seating surface asset required');surfaceAsset.meta={...(surfaceAsset.meta??{}),seatingModel:{version:1,migratedLegacyBundle:false}};return surfaceAsset;}

function purchaseSeat(state,{id,definitionId,price,day=1,currency='MXN'}={}){
 required(id,'seat id required');const paid=Math.max(0,num(price));required(currency==='MXN','MXN required');required(cashBalance(state)>=paid,'insufficient restaurant cash');
 const purchaseSnapshot={version:1,paid,currency,day:Math.max(1,Math.floor(num(day,1))),source:'cash',inferred:false};
 appendLedgerEntry(state,{kind:'asset_purchase',amount:-paid,currency,reference:`asset-purchase:${id}:day:${purchaseSnapshot.day}`,meta:{day:purchaseSnapshot.day,assetId:id,definitionId,purchaseSnapshot:clone(purchaseSnapshot)}});
 const asset=addAsset(state,{id,definitionId,quantity:1,status:'stored',meta:{source:'cash',purchaseSnapshot,cashResaleEligible:true,seatLifecycle:{version:1,state:'stored'},attachedTableAssetId:null,seatSlot:null}});
 return {asset:clone(asset),paid,cashAfter:cashBalance(state)};
}
export function purchaseBasicChair(state,{id,price=500,day=1,currency='MXN'}={}){return purchaseSeat(state,{id,definitionId:BASIC_CHAIR_DEFINITION,price,day,currency})}
export function purchaseHighStool(state,{id,price=700,day=1,currency='MXN'}={}){return purchaseSeat(state,{id,definitionId:HIGH_STOOL_DEFINITION,price,day,currency})}

function seatResaleQuote(asset,definitionId,{baseResaleRate=.6,condition=1,marketFactor=1}={}){
 const purchase=asset?.meta?.purchaseSnapshot??{},paid=Math.max(0,num(purchase.paid)),eligible=seatOf(asset,definitionId)&&asset.status!=='removed'&&asset.meta?.cashResaleEligible===true&&paid>0;
 const rate=Math.max(0,Math.min(1,num(baseResaleRate,.6))),conditionRate=Math.max(0,Math.min(1,num(condition,1))),market=Math.max(0,num(marketFactor,1));
 const salePrice=eligible?Math.max(0,Math.round(paid*rate*conditionRate*market)):0,recoveryPercent=paid>0?+(salePrice/paid*100).toFixed(1):0;
 return {version:1,eligible,paid,salePrice,recoveryPercent,loss:Math.max(0,paid-salePrice),baseResaleRate:rate,condition:conditionRate,marketFactor:market,currency:'MXN'};
}
export function chairResaleQuote(asset,options={}){return seatResaleQuote(asset,BASIC_CHAIR_DEFINITION,options)}
export function stoolResaleQuote(asset,options={}){return seatResaleQuote(asset,HIGH_STOOL_DEFINITION,options)}

function sellStoredSeat(state,seatId,definitionId,quoteFn,{day=1,baseResaleRate=.6,condition=1,marketFactor=1}={}){
 const inventory=inventoryFor(state,definitionId),asset=inventory.stored.find(a=>a.id===seatId);required(asset,'stored seat not found');
 const quote=quoteFn(asset,{baseResaleRate,condition,marketFactor});required(quote.eligible,'seat cannot be resold for restaurant cash');
 const saleSnapshot={version:1,salePrice:quote.salePrice,currency:'MXN',day:Math.max(1,Math.floor(num(day,1))),condition:quote.condition,marketFactor:quote.marketFactor,recoveryPercent:quote.recoveryPercent,purchasePaid:quote.paid};
 asset.status='removed';asset.meta={...(asset.meta??{}),saleSnapshot,seatLifecycle:{version:1,state:'sold'},attachedTableAssetId:null,seatSlot:null};
 appendLedgerEntry(state,{kind:'asset_sale',amount:quote.salePrice,currency:'MXN',reference:`asset-sale:${asset.id}:day:${saleSnapshot.day}`,meta:{day:saleSnapshot.day,assetId:asset.id,definitionId:asset.definitionId,purchaseSnapshot:clone(asset.meta.purchaseSnapshot),saleSnapshot:clone(saleSnapshot)}});
 return {assetId:asset.id,quote,saleSnapshot,cashAfter:cashBalance(state),storedAfter:Math.max(0,inventory.stored.length-1)};
}
export function sellStoredChairAsset(state,chairId,options={}){return sellStoredSeat(state,chairId,BASIC_CHAIR_DEFINITION,chairResaleQuote,options)}
export function sellStoredHighStoolAsset(state,stoolId,options={}){return sellStoredSeat(state,stoolId,HIGH_STOOL_DEFINITION,stoolResaleQuote,options)}

function assignStoredSeat(state,seatId,surfaceId,definitionId,targetCheck,{slot=null}={}){
 const inventory=inventoryFor(state,definitionId),asset=inventory.stored.find(a=>a.id===seatId),surface=(state?.assets??[]).find(a=>a.id===surfaceId&&targetCheck(a));required(asset,'stored seat not found');required(surface,'compatible seating surface not found');required(surface.status!=='stored'&&surface.meta?.assetLifecycle?.state!=='stored','seating surface is stored');
 const used=new Set(assignedFor(state,surfaceId,definitionId).map(a=>num(a.meta?.seatSlot,-1))),chosen=slot===null?[0,1,2,3].find(n=>!used.has(n)):Math.floor(num(slot,-1));required(Number.isInteger(chosen)&&chosen>=0&&chosen<4&&!used.has(chosen),'no free seat slot');
 asset.status='installed';asset.meta={...(asset.meta??{}),seatLifecycle:{version:1,state:'assigned'},attachedTableAssetId:surfaceId,seatSlot:chosen};return {assetId:asset.id,tableAssetId:surfaceId,slot:chosen};
}
export function assignStoredChair(state,chairId,tableAssetId,options={}){return assignStoredSeat(state,chairId,tableAssetId,BASIC_CHAIR_DEFINITION,isDiningTableAsset,options)}
export function assignStoredHighStool(state,stoolId,barAssetId,options={}){return assignStoredSeat(state,stoolId,barAssetId,HIGH_STOOL_DEFINITION,isDiningBarAsset,options)}

function storeSeat(state,seatId,definitionId){const asset=inventoryFor(state,definitionId).assigned.find(a=>a.id===seatId);required(asset,'assigned seat not found');asset.status='stored';asset.meta={...(asset.meta??{}),seatLifecycle:{version:1,state:'stored'},attachedTableAssetId:null,seatSlot:null};return {assetId:asset.id,state:'stored'};}
export function storeChairAsset(state,chairId){return storeSeat(state,chairId,BASIC_CHAIR_DEFINITION)}
export function storeHighStoolAsset(state,stoolId){return storeSeat(state,stoolId,HIGH_STOOL_DEFINITION)}
export function detachChairsForTable(state,tableAssetId){const assigned=assignedChairsForTable(state,tableAssetId);for(const asset of assigned)storeChairAsset(state,asset.id);return {tableAssetId,detached:assigned.length};}
export function detachStoolsForBar(state,barAssetId){const assigned=assignedStoolsForBar(state,barAssetId);for(const asset of assigned)storeHighStoolAsset(state,asset.id);return {tableAssetId:barAssetId,detached:assigned.length};}
export function detachSeatsForSurface(state,surfaceAsset){if(isDiningBarAsset(surfaceAsset))return detachStoolsForBar(state,surfaceAsset.id);return detachChairsForTable(state,surfaceAsset.id)}
