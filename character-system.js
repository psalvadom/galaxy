import {
  CHARACTER_TRAIT_ORDER,
  characterDNAFingerprint,
  customizeCharacterDNA,
  generateCharacterDNA,
  validateCharacterDNA
} from './character-contracts.js';

export {
  CHARACTER_DNA_VERSION,
  CHARACTER_SEED_CONTRACT_VERSION,
  CHARACTER_SEED_ALGORITHM,
  CHARACTER_FEATURE_KEY,
  CHARACTER_TARGET_KEY,
  CHARACTER_FEATURE_DEFAULT,
  CHARACTER_VISUAL_MODES,
  CHARACTER_DEFAULT_VISUAL_MODE,
  CHARACTER_EXPERIMENTAL_VISUAL_MODE,
  CHARACTER_TRAIT_ORDER,
  CHARACTER_TRAITS,
  normalizeCharacterSeed,
  generateCharacterDNA,
  customizeCharacterDNA,
  validateCharacterDNA,
  characterDNAFingerprint,
  parseCharacterFeatureEnabled,
  resolveCharacterVisualMode
} from './character-contracts.js';

export const CHARACTER_LAB_STATE_VERSION=1;
export const CHARACTER_STORAGE_KEY='rpmx.characterLab.v1';
export const CHARACTER_ACTIVE_DNA_KEY='rpmx.character.activeDNA.v1';
export const CHARACTER_ACTIVE_PROVIDER_KEY='rpmx.character.activeProvider.v1';
export const CHARACTER_DEFAULT_PROVIDER='kenney';
export const CHARACTER_VISUAL_PROVIDERS=Object.freeze(['kenney','quaternius','rpm33','rpm34','nim']);
export function normalizeCharacterVisualProvider(value){return CHARACTER_VISUAL_PROVIDERS.includes(String(value||'').toLowerCase())?String(value).toLowerCase():CHARACTER_DEFAULT_PROVIDER}
function normalizeLocks(locks=[]){
  const source=Array.isArray(locks)?locks:Object.entries(locks||{}).filter(([,value])=>!!value).map(([key])=>key);
  return CHARACTER_TRAIT_ORDER.filter(key=>source.includes(key));
}

export function randomizeCharacterDNA(current,locks=[],seed=String(Date.now())){
  const currentCheck=validateCharacterDNA(current,{verifySeeded:false});
  if(!currentCheck.ok)throw new Error(`invalid current CharacterDNA: ${currentCheck.errors.join('; ')}`);
  const locked=normalizeLocks(locks);
  const generated=generateCharacterDNA(seed);
  if(!locked.length)return generated;
  const patch=Object.fromEntries(locked.map(key=>[key,current.traits[key]]));
  return customizeCharacterDNA(generated,patch);
}

export function serializeCharacterLabState({dna,locks=[]}={}){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  return JSON.stringify({
    version:CHARACTER_LAB_STATE_VERSION,
    dna,
    locks:normalizeLocks(locks),
    fingerprint:characterDNAFingerprint(dna)
  });
}

export function deserializeCharacterLabState(serialized){
  const parsed=typeof serialized==='string'?JSON.parse(serialized):serialized;
  if(!parsed||Number(parsed.version)!==CHARACTER_LAB_STATE_VERSION)throw new Error('unsupported Character Lab state');
  const check=validateCharacterDNA(parsed.dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid stored CharacterDNA: ${check.errors.join('; ')}`);
  return {version:CHARACTER_LAB_STATE_VERSION,dna:parsed.dna,locks:normalizeLocks(parsed.locks)};
}

export function saveCharacterLabState(storage,state){
  if(!storage?.setItem)throw new Error('storage adapter required');
  storage.setItem(CHARACTER_STORAGE_KEY,serializeCharacterLabState(state));
  return state;
}export function loadCharacterLabState(storage){
  if(!storage?.getItem)throw new Error('storage adapter required');
  const raw=storage.getItem(CHARACTER_STORAGE_KEY);
  return raw?deserializeCharacterLabState(raw):null;
}

export function saveActiveCharacterDNA(storage,dna){
  if(!storage?.setItem)throw new Error('storage adapter required');
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid active CharacterDNA: ${check.errors.join('; ')}`);
  storage.setItem(CHARACTER_ACTIVE_DNA_KEY,JSON.stringify(dna));
  return dna;
}

export function loadActiveCharacterDNA(storage){
  if(!storage?.getItem)throw new Error('storage adapter required');
  const raw=storage.getItem(CHARACTER_ACTIVE_DNA_KEY);
  if(!raw)return null;
  const dna=JSON.parse(raw),check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid active CharacterDNA: ${check.errors.join('; ')}`);
  return dna;
}

export function saveActiveCharacterVisualProvider(storage,provider){
  if(!storage?.setItem)throw new Error('storage adapter required');
  const normalized=normalizeCharacterVisualProvider(provider);
  storage.setItem(CHARACTER_ACTIVE_PROVIDER_KEY,normalized);
  return normalized;
}

export function loadActiveCharacterVisualProvider(storage){
  if(!storage?.getItem)throw new Error('storage adapter required');
  return normalizeCharacterVisualProvider(storage.getItem(CHARACTER_ACTIVE_PROVIDER_KEY));
}
