export const CHARACTER_TARGETS_VERSION=1;
export const CHARACTER_TARGETS_KEY='rpmx.character.targets.v1';

export function normalizeCharacterTargets(value){
  if(Array.isArray(value))return [...new Set(value.map(x=>String(x||'').trim()).filter(Boolean))];
  if(value==null||value==='')return [];
  if(typeof value==='string'){
    const text=value.trim();if(!text)return [];
    try{const parsed=JSON.parse(text);if(Array.isArray(parsed))return normalizeCharacterTargets(parsed)}catch{}
    return normalizeCharacterTargets(text.split(','));
  }
  return normalizeCharacterTargets([value]);
}
export function loadCharacterTargets(storage){
  try{return normalizeCharacterTargets(storage?.getItem?.(CHARACTER_TARGETS_KEY))}catch{return []}
}
export function saveCharacterTargets(storage,targets){
  const normalized=normalizeCharacterTargets(targets);
  storage?.setItem?.(CHARACTER_TARGETS_KEY,JSON.stringify(normalized));return normalized;
}
export function clearCharacterTargets(storage){
  try{storage?.removeItem?.(CHARACTER_TARGETS_KEY)}catch{}
}
export function characterIsTargeted(storage,characterId,legacyTarget=null){
  const id=String(characterId||'');if(!id)return false;
  return String(legacyTarget??'')===id||loadCharacterTargets(storage).includes(id);
}