export const FURNITURE_TABLE_FAMILY_VERSION=1;
export const DINING_TABLE_DEFINITIONS=Object.freeze(['dining.table','dining.table.square']);
export function isDiningTableDefinition(definitionId){return DINING_TABLE_DEFINITIONS.includes(String(definitionId||''))}
export function isDiningTableAsset(asset){return !!asset&&isDiningTableDefinition(asset.definitionId)}
export function activeDiningTableAssets(state,{installedOnly=false}={}){return (state?.assets??[]).filter(asset=>isDiningTableAsset(asset)&&asset.status!=='removed'&&(!installedOnly||(asset.status!=='stored'&&asset.meta?.assetLifecycle?.state!=='stored')))}
export function diningTableQuantity(state,{installedOnly=false}={}){return activeDiningTableAssets(state,{installedOnly}).reduce((sum,asset)=>sum+Math.max(0,Number(asset.quantity)||0),0)}
