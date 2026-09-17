export const COLLECTIBLE_CATALOG_VERSION=1;
export const COLLECTIBLE_TYPES=Object.freeze(['costume','furniture','prop','world_item']);
export const COLLECTIBLE_RARITIES=Object.freeze(['common','rare','epic','legendary']);

const item=input=>Object.freeze({
  version:COLLECTIBLE_CATALOG_VERSION,
  type:'world_item',rarity:'common',collection:null,
  thumbnail:null,previewAsset:null,
  unlock:Object.freeze({mode:'default'}),
  gameplay:Object.freeze({cosmeticOnly:true}),
  status:'locked',
  ...input
});

const CATALOG=Object.freeze([
  item({id:'costume.jaguar-warrior.v1',type:'costume',slug:'jaguar-warrior',name:'GUERRERO JAGUAR',description:'Capucha, collar, garras, patas, cola y escudo. El robot base permanece intacto.',collection:'civilizaciones-antiguas',rarity:'common',thumbnail:'jaguar',status:'available'}),
  item({id:'costume.eagle-warrior.v1',type:'costume',slug:'eagle-warrior',name:'GUERRERO ÁGUILA',description:'Disfraz de colección preparado para una futura pieza visual.',collection:'civilizaciones-antiguas',rarity:'common',thumbnail:'eagle',status:'locked',unlock:Object.freeze({mode:'discovery'})}),
  item({id:'costume.explorer.v1',type:'costume',slug:'explorer',name:'EXPLORADOR',description:'Equipo de exploración del mundo exterior.',collection:'exploracion',rarity:'rare',thumbnail:'explorer',status:'locked',unlock:Object.freeze({mode:'achievement'})}),
  item({id:'costume.merchant.v1',type:'costume',slug:'merchant',name:'MERCADER',description:'Atuendo de intercambio y rutas comerciales.',collection:'exploracion',rarity:'rare',thumbnail:'merchant',status:'locked',unlock:Object.freeze({mode:'discovery'})}),
  item({id:'costume.dancer.v1',type:'costume',slug:'dancer',name:'DANZANTE',description:'Pieza ceremonial de colección.',collection:'civilizaciones-antiguas',rarity:'epic',thumbnail:'dancer',status:'locked',unlock:Object.freeze({mode:'event'})}),
  item({id:'costume.gatherer.v1',type:'costume',slug:'gatherer',name:'RECOLECTOR',description:'Equipo de recolección y descubrimiento.',collection:'exploracion',rarity:'common',thumbnail:'gatherer',status:'coming_soon',unlock:Object.freeze({mode:'discovery'})})
]);

export function collectibleCatalog({type=null}={}){
  const rows=type?CATALOG.filter(entry=>entry.type===type):CATALOG;
  return rows.map(entry=>({...entry,unlock:{...entry.unlock},gameplay:{...entry.gameplay}}));
}
export function collectibleCatalogItem(id){return CATALOG.find(entry=>entry.id===id)??null}
export function validateCollectibleItem(entry){
  const errors=[];
  if(!entry||typeof entry!=='object')errors.push('collectible object required');
  if(!String(entry?.id||'').trim())errors.push('collectible id required');
  if(!COLLECTIBLE_TYPES.includes(entry?.type))errors.push('unsupported collectible type');
  if(!COLLECTIBLE_RARITIES.includes(entry?.rarity))errors.push('unsupported collectible rarity');
  if(!['available','locked','coming_soon'].includes(entry?.status))errors.push('unsupported collectible status');
  if(entry?.gameplay?.cosmeticOnly!==true&&entry?.type==='costume')errors.push('costume must remain cosmetic-only');
  return {ok:errors.length===0,errors};
}
export function collectibleCatalogCheck(){
  const seen=new Set(),errors=[];
  for(const entry of CATALOG){
    const check=validateCollectibleItem(entry);if(!check.ok)errors.push(...check.errors.map(error=>`${entry?.id||'unknown'}: ${error}`));
    if(seen.has(entry.id))errors.push(`${entry.id}: duplicate id`);seen.add(entry.id);
  }
  return {ok:errors.length===0,errors,count:CATALOG.length};
}
