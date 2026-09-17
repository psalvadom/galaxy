import {collectibleCatalogItem} from './collectible-catalog.js';

export const CHARACTER_COSTUME_REGISTRY_VERSION=1;
export const CHARACTER_COSTUME_NONE='costume.none';
export const CHARACTER_COSTUME_STORAGE_KEY='rpmx.character.costumeInventory.v1';
export const CHARACTER_COSTUME_BASE_AVATAR='galaxy-robot-v1';

const costume=input=>Object.freeze({
  version:CHARACTER_COSTUME_REGISTRY_VERSION,
  compatibleAvatarFamilies:Object.freeze([CHARACTER_COSTUME_BASE_AVATAR]),
  slots:Object.freeze({}),hideBaseParts:Object.freeze([]),renderable:false,
  ...input
});

const COSTUMES=Object.freeze({
  [CHARACTER_COSTUME_NONE]:costume({id:CHARACTER_COSTUME_NONE,collectibleId:null,label:'Sin disfraz',renderable:true}),
  'costume.jaguar-warrior.v1':costume({
    id:'costume.jaguar-warrior.v1',collectibleId:'costume.jaguar-warrior.v1',label:'Guerrero Jaguar',renderable:true,
    slots:Object.freeze({head:'jaguar-hood-v1',torso:'jaguar-collar-v1',hands:'jaguar-claws-v1',feet:'jaguar-paws-v1',back:'jaguar-tail-v1',accessory:'jaguar-round-shield-v1'}),hideBaseParts:Object.freeze(['headwear'])
  }),
  'costume.eagle-warrior.v1':costume({id:'costume.eagle-warrior.v1',collectibleId:'costume.eagle-warrior.v1',label:'Guerrero Águila'}),
  'costume.explorer.v1':costume({id:'costume.explorer.v1',collectibleId:'costume.explorer.v1',label:'Explorador'}),
  'costume.merchant.v1':costume({id:'costume.merchant.v1',collectibleId:'costume.merchant.v1',label:'Mercader'}),
  'costume.dancer.v1':costume({id:'costume.dancer.v1',collectibleId:'costume.dancer.v1',label:'Danzante'}),
  'costume.gatherer.v1':costume({id:'costume.gatherer.v1',collectibleId:'costume.gatherer.v1',label:'Recolector'})
});

export function characterCostumeDefinition(id=CHARACTER_COSTUME_NONE){return COSTUMES[id]??COSTUMES[CHARACTER_COSTUME_NONE]}
export function characterCostumeDefinitions(){return Object.values(COSTUMES).map(entry=>({...entry,slots:{...entry.slots},hideBaseParts:[...entry.hideBaseParts],compatibleAvatarFamilies:[...entry.compatibleAvatarFamilies]}))}
export function validateCharacterCostumeDefinition(entry){
  const errors=[];
  if(!entry||typeof entry!=='object')errors.push('costume object required');
  if(Number(entry?.version)!==CHARACTER_COSTUME_REGISTRY_VERSION)errors.push('costume version mismatch');
  if(!String(entry?.id||'').trim())errors.push('costume id required');
  if(!Array.isArray(entry?.compatibleAvatarFamilies)||!entry.compatibleAvatarFamilies.includes(CHARACTER_COSTUME_BASE_AVATAR))errors.push('Galaxy Robot compatibility required');
  if(entry?.collectibleId&&!collectibleCatalogItem(entry.collectibleId))errors.push('collectible reference missing');
  return {ok:errors.length===0,errors};
}
export function characterCostumeRegistryCheck(){
  const errors=[];
  for(const entry of Object.values(COSTUMES)){const check=validateCharacterCostumeDefinition(entry);if(!check.ok)errors.push(...check.errors.map(error=>`${entry.id}: ${error}`))}
  return {ok:errors.length===0,errors,count:Object.keys(COSTUMES).length};
}

export function defaultCharacterCostumeInventory(){
  return {version:1,ownedIds:['costume.jaguar-warrior.v1'],unlockedIds:['costume.jaguar-warrior.v1'],equippedCostumeId:'costume.jaguar-warrior.v1'};
}
export function normalizeCharacterCostumeInventory(input={}){
  const base=defaultCharacterCostumeInventory(),known=new Set(Object.keys(COSTUMES).filter(id=>id!==CHARACTER_COSTUME_NONE));
  const uniq=list=>[...new Set((Array.isArray(list)?list:[]).filter(id=>known.has(id)))];
  const ownedIds=uniq(Array.isArray(input.ownedIds)?input.ownedIds:base.ownedIds),unlockedIds=uniq(Array.isArray(input.unlockedIds)?input.unlockedIds:base.unlockedIds);
  const requested=String(input.equippedCostumeId||base.equippedCostumeId),equippedCostumeId=ownedIds.includes(requested)&&characterCostumeDefinition(requested).renderable?requested:CHARACTER_COSTUME_NONE;
  return {version:1,ownedIds,unlockedIds,equippedCostumeId};
}

export function loadCharacterCostumeInventory(storage){
  if(!storage?.getItem)return defaultCharacterCostumeInventory();
  try{const raw=storage.getItem(CHARACTER_COSTUME_STORAGE_KEY);return raw?normalizeCharacterCostumeInventory(JSON.parse(raw)):defaultCharacterCostumeInventory()}
  catch{return defaultCharacterCostumeInventory()}
}
export function saveCharacterCostumeInventory(storage,input){
  if(!storage?.setItem)throw new Error('storage adapter required');
  const inventory=normalizeCharacterCostumeInventory(input);storage.setItem(CHARACTER_COSTUME_STORAGE_KEY,JSON.stringify(inventory));return inventory;
}
export function equipCharacterCostume(inventory,id){
  const normalized=normalizeCharacterCostumeInventory(inventory),target=characterCostumeDefinition(id);
  if(id===CHARACTER_COSTUME_NONE)return {...normalized,equippedCostumeId:CHARACTER_COSTUME_NONE};
  if(!normalized.ownedIds.includes(id))throw new Error('costume not owned');
  if(!normalized.unlockedIds.includes(id))throw new Error('costume not unlocked');
  if(!target.renderable)throw new Error('costume not renderable yet');
  return {...normalized,equippedCostumeId:id};
}
