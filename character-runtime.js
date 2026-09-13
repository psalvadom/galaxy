import {
  CHARACTER_FEATURE_KEY,
  CHARACTER_TARGET_KEY,
  resolveCharacterVisualMode
} from './character-contracts.js';
import {createCharacterPresentation} from './character-visual-adapter.js';
import {loadActiveCharacterDNA} from './character-system.js';
import {humanoidCharacterVisualAdapter} from './character-asset-pipeline.js';

const activeMounts=new Set();
function primitiveNodes(actorRoot){
  const nodes=actorRoot?.userData?.primitiveVisualNodes;
  return Array.isArray(nodes)?nodes.filter(Boolean):[];
}
function setPrimitiveVisible(actorRoot,visible){
  for(const node of primitiveNodes(actorRoot))node.visible=!!visible;
}
function primitiveState(input,reason=null,error=null){
  setPrimitiveVisible(input.actorRoot,true);
  return {mode:'primitive',characterId:String(input.characterId),actorRoot:input.actorRoot,reason,error,adapter:null,handle:null,presentation:input.presentation};
}
function readStorage(storage,key){
  try{return storage?.getItem?.(key)??null}catch{return null}
}
function resolveDNA(storage,provided){
  if(provided)return provided;
  try{return loadActiveCharacterDNA(storage)}catch{return null}
}
export async function mountExperimentalCharacter({
  actorRoot,characterId,dna=null,presentation=null,storage=globalThis.localStorage,
  adapter=humanoidCharacterVisualAdapter
}={}){
  const normalizedPresentation=createCharacterPresentation(presentation||{});
  const input={actorRoot,characterId:String(characterId??''),presentation:normalizedPresentation};
  const resolvedDNA=resolveDNA(storage,dna);
  const visualMode=resolveCharacterVisualMode({
    featureEnabled:readStorage(storage,CHARACTER_FEATURE_KEY),
    targetCharacterId:readStorage(storage,CHARACTER_TARGET_KEY),
    characterId:input.characterId,
    humanoidAvailable:!!resolvedDNA&&!!adapter
  });
  if(visualMode!=='humanoid')return primitiveState(input,'feature-off-or-not-targeted');
  try{
    const handle=await adapter.mount({...input,dna:resolvedDNA});
    setPrimitiveVisible(actorRoot,false);
    const state={mode:'humanoid',characterId:input.characterId,actorRoot,adapter,handle,dna:resolvedDNA,presentation:normalizedPresentation,reason:null,error:null};
    activeMounts.add(state);return state;
  }catch(error){
    return primitiveState(input,'humanoid-mount-failed',error);
  }
}

export function updateExperimentalCharacter(state,{dna=null,presentation=null}={}){
  if(!state||state.mode!=='humanoid'||!state.adapter||!state.handle)return state;
  const nextPresentation=presentation?createCharacterPresentation(presentation):null;
  state.adapter.update(state.handle,{dna,presentation:nextPresentation});
  if(dna)state.dna=dna;if(nextPresentation)state.presentation=nextPresentation;
  return state;
}
export function tickCharacterVisualRuntime(dt){
  const safeDt=Math.min(.1,Math.max(0,Number(dt)||0));
  for(const state of activeMounts){
    try{state.adapter?.tick?.(state.handle,safeDt)}catch(error){state.error=error}
  }
}

export function disposeExperimentalCharacter(state){
  if(!state)return false;
  activeMounts.delete(state);
  try{state.adapter?.dispose?.(state.handle)}finally{setPrimitiveVisible(state.actorRoot,true)}
  state.mode='primitive';state.handle=null;return true;
}

export function characterRuntimeDiagnostics(){
  return [...activeMounts].map(state=>({
    characterId:state.characterId,
    mode:state.mode,
    animation:state.handle?.instance?.animation??null,
    primitiveHidden:primitiveNodes(state.actorRoot).some(node=>node.visible===false),
    error:state.error?String(state.error.message||state.error):null
  }));
}
