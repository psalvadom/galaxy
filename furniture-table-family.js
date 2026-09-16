export const FURNITURE_TABLE_FAMILY_VERSION=2;
export const DINING_TABLE_DEFINITIONS=Object.freeze(['dining.table','dining.table.square']);
export const DINING_BAR_DEFINITIONS=Object.freeze(['dining.bar.basic']);
export const DINING_SEATING_SURFACE_DEFINITIONS=Object.freeze([...DINING_TABLE_DEFINITIONS,...DINING_BAR_DEFINITIONS]);
export function isDiningTableDefinition(definitionId){return DINING_TABLE_DEFINITIONS.includes(String(definitionId||''))}
export function isDiningBarDefinition(definitionId){return DINING_BAR_DEFINITIONS.includes(String(definitionId||''))}
export function isDiningSeatingSurfaceDefinition(definitionId){return DINING_SEATING_SURFACE_DEFINITIONS.includes(String(definitionId||''))}
export function isDiningTableAsset(asset){return !!asset&&isDiningTableDefinition(asset.definitionId)}
export function isDiningBarAsset(asset){return !!asset&&isDiningBarDefinition(asset.definitionId)}
export function isDiningSeatingSurfaceAsset(asset){return !!asset&&isDiningSeatingSurfaceDefinition(asset.definitionId)}
export function activeDiningTableAssets(state,{installedOnly=false}={}){return (state?.assets??[]).filter(asset=>isDiningTableAsset(asset)&&asset.status!=='removed'&&(!installedOnly||(asset.status!=='stored'&&asset.meta?.assetLifecycle?.state!=='stored')))}
export function activeDiningSeatingSurfaceAssets(state,{installedOnly=false}={}){return (state?.assets??[]).filter(asset=>isDiningSeatingSurfaceAsset(asset)&&asset.status!=='removed'&&(!installedOnly||(asset.status!=='stored'&&asset.meta?.assetLifecycle?.state!=='stored')))}
export function diningTableQuantity(state,{installedOnly=false}={}){return activeDiningTableAssets(state,{installedOnly}).reduce((sum,asset)=>sum+Math.max(0,Number(asset.quantity)||0),0)}
export function diningSeatingSurfaceQuantity(state,{installedOnly=false}={}){return activeDiningSeatingSurfaceAssets(state,{installedOnly}).reduce((sum,asset)=>sum+Math.max(0,Number(asset.quantity)||0),0)}
