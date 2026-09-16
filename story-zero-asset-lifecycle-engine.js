import {addAsset,appendLedgerEntry,cashBalance} from './world-engine.js';
import {isDiningTableAsset,isDiningSeatingSurfaceAsset,isDiningSeatingSurfaceDefinition} from './furniture-table-family.js?v=2';

export const STORY_ZERO_ASSET_LIFECYCLE_VERSION=1;
const clone=value=>JSON.parse(JSON.stringify(value));
const num=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const required=(condition,message)=>{if(!condition)throw new Error(`ASSET_LIFECYCLE: ${message}`)};
const isTable=asset=>isDiningSeatingSurfaceAsset(asset);
const activeTable=asset=>isTable(asset)&&asset.status!=='removed';

function inferredPurchaseSnapshot(asset,{catalogPrice=0,day=1}={}){
 const source=String(asset?.meta?.source||'legacy');
 const cashEligible=source==='cash'||source==='legacy'||source==='runtime-capacity';
 return {version:1,paid:cashEligible?Math.max(0,num(catalogPrice)):0,currency:'MXN',day:Math.max(1,Math.floor(num(day,1))),source,inferred:true};
}

function normalizeUnit(asset,{catalogPrice=0,day=1}={}){
 asset.quantity=1;asset.meta={...(asset.meta??{})};
 const source=String(asset.meta.source||'legacy');
 const purchaseSnapshot=asset.meta.purchaseSnapshot??inferredPurchaseSnapshot(asset,{catalogPrice,day});
 const state=asset.status==='stored'?'stored':asset.status==='removed'?'sold':'installed';
 asset.status=state==='sold'?'removed':state;
 asset.meta.purchaseSnapshot=clone(purchaseSnapshot);
 asset.meta.cashResaleEligible=asset.meta.cashResaleEligible??(source!=='portfolio_points'&&num(purchaseSnapshot.paid)>0);
 asset.meta.assetLifecycle={version:1,state,...(asset.meta.assetLifecycle??{})};
 return asset;
}
export function normalizeStoryTableAssets(state,options={}){
 required(Array.isArray(state?.assets),'story assets required');const next=[];let changed=false;
 for(const asset of state.assets){if(!isTable(asset)){next.push(asset);continue}const quantity=Math.max(1,Math.floor(num(asset.quantity,1))),hadLifecycle=!!asset.meta?.assetLifecycle,hadPurchase=!!asset.meta?.purchaseSnapshot,hadResaleFlag=typeof asset.meta?.cashResaleEligible==='boolean';
  for(let i=0;i<quantity;i++){const unit=i===0?asset:clone(asset);if(i>0)unit.id=`${asset.id}:unit:${i+1}`;normalizeUnit(unit,options);next.push(unit)}
  if(quantity!==1||!hadLifecycle||!hadPurchase||!hadResaleFlag)changed=true;
 }
 state.assets=next;return {version:1,changed,tables:next.filter(activeTable).length};
}

export function tableAssetInventory(state){const all=(state?.assets??[]).filter(isTable);return {
 installed:all.filter(a=>a.status!=='removed'&&a.meta?.assetLifecycle?.state!=='stored'),
 stored:all.filter(a=>a.status==='stored'||a.meta?.assetLifecycle?.state==='stored'),
 sold:all.filter(a=>a.status==='removed'||a.meta?.assetLifecycle?.state==='sold')};}

export function tableAssetForInstalledIndex(state,index){return tableAssetInventory(state).installed[Math.max(0,Math.floor(num(index)))]??null}

export function tableResaleQuote(asset,{baseResaleRate=.6,condition=1,marketFactor=1}={}){
 const purchase=asset?.meta?.purchaseSnapshot??{},paid=Math.max(0,num(purchase.paid)),eligible=asset?.meta?.cashResaleEligible===true&&paid>0;
 const rate=Math.max(0,Math.min(1,num(baseResaleRate,.6))),conditionRate=Math.max(0,Math.min(1,num(condition,1))),market=Math.max(0,num(marketFactor,1));
 const salePrice=eligible?Math.max(0,Math.round(paid*rate*conditionRate*market)):0,recoveryPercent=paid>0?+(salePrice/paid*100).toFixed(1):0;
 return {version:1,eligible,paid,salePrice,recoveryPercent,loss:Math.max(0,paid-salePrice),baseResaleRate:rate,condition:conditionRate,marketFactor:market,currency:'MXN'};
}
export function storeTableAsset(state,assetId,{position=null,minInstalled=1}={}){
 const inventory=tableAssetInventory(state),asset=inventory.installed.find(a=>a.id===assetId);required(asset,'installed table not found');if(isDiningTableAsset(asset)){const installedTables=inventory.installed.filter(isDiningTableAsset).length;required(installedTables>Math.max(0,num(minInstalled,1)),'minimum installed tables reached');}
 asset.status='stored';asset.meta={...(asset.meta??{}),assetLifecycle:{...(asset.meta?.assetLifecycle??{}),version:1,state:'stored'},storedPosition:Array.isArray(position)?[num(position[0]),num(position[1])]:asset.meta?.storedPosition??null};
 return {assetId:asset.id,state:'stored',installedAfter:inventory.installed.length-1,storedAfter:inventory.stored.length+1};
}

export function installStoredTableAsset(state,assetId,{position=null}={}){
 const inventory=tableAssetInventory(state),asset=inventory.stored.find(a=>a.id===assetId);required(asset,'stored table not found');asset.status='installed';asset.meta={...(asset.meta??{}),assetLifecycle:{...(asset.meta?.assetLifecycle??{}),version:1,state:'installed'}};
 if(Array.isArray(position))asset.meta.installedPosition=[num(position[0]),num(position[1])];
 return {assetId:asset.id,state:'installed',installedAfter:inventory.installed.length+1,storedAfter:Math.max(0,inventory.stored.length-1)};
}

export function sellTableAsset(state,assetId,{day=1,baseResaleRate=.6,condition=1,marketFactor=1,minInstalled=1}={}){
 const inventory=tableAssetInventory(state),asset=[...inventory.installed,...inventory.stored].find(a=>a.id===assetId);required(asset,'table asset not found');if(asset.status!=='stored'&&isDiningTableAsset(asset)){const installedTables=inventory.installed.filter(isDiningTableAsset).length;required(installedTables>Math.max(0,num(minInstalled,1)),'minimum installed tables reached');}
 const quote=tableResaleQuote(asset,{baseResaleRate,condition,marketFactor});required(quote.eligible,'table cannot be resold for restaurant cash');
 const wasStored=asset.status==='stored';
 const saleSnapshot={version:1,salePrice:quote.salePrice,currency:'MXN',day:Math.max(1,Math.floor(num(day,1))),condition:quote.condition,marketFactor:quote.marketFactor,recoveryPercent:quote.recoveryPercent,purchasePaid:quote.paid};
 asset.status='removed';asset.meta={...(asset.meta??{}),saleSnapshot,assetLifecycle:{...(asset.meta?.assetLifecycle??{}),version:1,state:'sold'}};
 appendLedgerEntry(state,{kind:'asset_sale',amount:quote.salePrice,currency:'MXN',reference:`asset-sale:${asset.id}:day:${saleSnapshot.day}`,meta:{day:saleSnapshot.day,assetId:asset.id,definitionId:asset.definitionId,purchaseSnapshot:clone(asset.meta.purchaseSnapshot),saleSnapshot:clone(saleSnapshot)}});
 return {assetId:asset.id,quote,saleSnapshot,cashAfter:cashBalance(state),installedAfter:inventory.installed.length-(wasStored?0:1)};
}
export function purchaseTableAsset(state,{id,definitionId='dining.table',price,day=1,currency='MXN',source='cash',setupItemId=definitionId}={}){
 required(id,'asset id required');required(isDiningSeatingSurfaceDefinition(definitionId),'dining seating surface definition required');const paid=Math.max(0,num(price));required(currency==='MXN','MXN required');required(source==='cash','operating purchase must use cash');required(cashBalance(state)>=paid,'insufficient restaurant cash');
 const purchaseSnapshot={version:1,paid,currency,day:Math.max(1,Math.floor(num(day,1))),source,inferred:false};
 appendLedgerEntry(state,{kind:'asset_purchase',amount:-paid,currency,reference:`asset-purchase:${id}:day:${purchaseSnapshot.day}`,meta:{day:purchaseSnapshot.day,assetId:id,definitionId,setupItemId,purchaseSnapshot:clone(purchaseSnapshot)}});
 const asset=addAsset(state,{id,definitionId,quantity:1,status:'installed',meta:{setupItemId,source,purchaseSnapshot,cashResaleEligible:true,assetLifecycle:{version:1,state:'installed'},seatingModel:{version:1,migratedLegacyBundle:false}}});
 return {asset:clone(asset),paid,cashAfter:cashBalance(state)};
}
