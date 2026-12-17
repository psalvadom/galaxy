import {
  CHARACTER_FEATURE_KEY,
  CHARACTER_TARGET_KEY,
  resolveCharacterVisualMode
} from './character-contracts.js';
import {createCharacterPresentation} from './character-visual-adapter.js?v=4';
import {CHARACTER_COSTUME_STORAGE_KEY,loadCharacterCostumeInventory} from './character-costume-registry.js?v=1';
import {
  CHARACTER_DEFAULT_PROVIDER,
  loadActiveCharacterDNA,
  loadActiveCharacterVisualProvider,
  normalizeCharacterVisualProvider
} from './character-system.js?v=5';
import {humanoidCharacterVisualAdapter,rpmCandidateCharacterVisualAdapter,galaxyRobotCharacterVisualAdapter,nimCharacterVisualAdapter} from './character-asset-pipeline.js?v=51';
import {characterIsTargeted} from './character-targeting.js?v=1';
import {quaterniusCookCharacterVisualAdapter} from './character-outfit-quaternius.js';

const activeMounts=new Set();
const defaultAdapters=Object.freeze({
  kenney:humanoidCharacterVisualAdapter,
  quaternius:quaterniusCookCharacterVisualAdapter,
  rpm33:rpmCandidateCharacterVisualAdapter,
  rpm34:galaxyRobotCharacterVisualAdapter,
  nim:nimCharacterVisualAdapter
});
function primitiveNodes(actorRoot){
  const nodes=actorRoot?.userData?.primitiveVisualNodes;
  return Array.isArray(nodes)?nodes.filter(Boolean):[];
}
function setPrimitiveVisible(actorRoot,visible){
  for(const node of primitiveNodes(actorRoot))node.visible=!!visible;
}
function primitiveState(input,reason=null,error=null,meta={}){
  setPrimitiveVisible(input.actorRoot,true);
  return {
    mode:'primitive',
    characterId:String(input.characterId),
    actorRoot:input.actorRoot,
    reason,error,
    adapter:null,handle:null,
    presentation:input.presentation,
    providerRequested:meta.providerRequested??null,
    providerResolved:meta.providerResolved??null,
    fallbackFrom:meta.fallbackFrom??null
  };
}
function readStorage(storage,key){
  try{return storage?.getItem?.(key)??null}catch{return null}
}
function resolveDNA(storage,provided){
  if(provided)return provided;
  try{return loadActiveCharacterDNA(storage)}catch{return null}
}
function resolvePresentation(storage,presentation={},provider=null){
  const input={...presentation};
  let costumeExplicit=Object.prototype.hasOwnProperty.call(input,'costumeId');
  if(!costumeExplicit){
    const storedCostumeInventory=readStorage(storage,CHARACTER_COSTUME_STORAGE_KEY);
    if(provider==='nim'&&storedCostumeInventory==null){
      input.costumeId=null;
    }else{
      try{input.costumeId=loadCharacterCostumeInventory(storage).equippedCostumeId}catch{input.costumeId=null}
      costumeExplicit=storedCostumeInventory!=null;
    }
  }
  const normalized=createCharacterPresentation(input);
  normalized.costumeExplicit=costumeExplicit;
  return normalized;
}
function resolveProvider(storage,provided){
  if(provided!=null)return normalizeCharacterVisualProvider(provided);
  try{return loadActiveCharacterVisualProvider(storage)}catch{return CHARACTER_DEFAULT_PROVIDER}
}
function adapterCandidates({provider,adapter,adapters}){
  if(adapter===null)return [];
  if(adapter!==undefined)return [{provider:adapter.providerId||'explicit',adapter}];
  const registry=adapters||defaultAdapters;
  const primary=registry[provider]||registry[CHARACTER_DEFAULT_PROVIDER]||null;
  const candidates=[];
  if(primary)candidates.push({provider:provider in registry?provider:CHARACTER_DEFAULT_PROVIDER,adapter:primary});
  if(provider!=='kenney'&&registry.kenney&&registry.kenney!==primary)candidates.push({provider:'kenney',adapter:registry.kenney});
  return candidates;
}

export async function mountExperimentalCharacter({
  actorRoot,characterId,dna=null,presentation=null,storage=globalThis.localStorage,
  provider=null,adapter=undefined,adapters=null,explicitVisual=false
}={}){
  const providerRequested=resolveProvider(storage,provider);
  const normalizedPresentation=resolvePresentation(storage,presentation||{},providerRequested);
  const input={actorRoot,characterId:String(characterId??''),presentation:normalizedPresentation,storage};
  const resolvedDNA=resolveDNA(storage,dna);
  const candidates=adapterCandidates({provider:providerRequested,adapter,adapters});
  const legacyTarget=readStorage(storage,CHARACTER_TARGET_KEY),targeted=characterIsTargeted(storage,input.characterId,legacyTarget);
  const visualMode=resolveCharacterVisualMode({
    featureEnabled:readStorage(storage,CHARACTER_FEATURE_KEY),
    targetCharacterId:targeted?input.characterId:null,
    characterId:input.characterId,
    humanoidAvailable:!!resolvedDNA&&candidates.length>0
  });
  if(!explicitVisual&&visualMode!=='humanoid')return primitiveState(input,'feature-off-or-not-targeted',null,{providerRequested});
  let firstError=null,fallbackFrom=null;
  for(let i=0;i<candidates.length;i++){
    const candidate=candidates[i];
    try{
      const handle=await candidate.adapter.mount({...input,dna:resolvedDNA});
      setPrimitiveVisible(actorRoot,false);
      const state={
        mode:'humanoid',characterId:input.characterId,actorRoot,
        adapter:candidate.adapter,handle,dna:resolvedDNA,presentation:normalizedPresentation,
        providerRequested,providerResolved:candidate.provider,
        fallbackFrom:i>0?fallbackFrom:null,reason:i>0?'provider-fallback':null,
        error:firstError
      };
      activeMounts.add(state);return state;
    }catch(error){
      if(!firstError)firstError=error;
      if(i===0)fallbackFrom=candidate.provider;
    }
  }
  return primitiveState(input,'humanoid-mount-failed',firstError,{
    providerRequested,providerResolved:null,fallbackFrom
  });
}

export function updateExperimentalCharacter(state,{dna=null,presentation=null}={}){
  if(!state||state.mode!=='humanoid'||!state.adapter||!state.handle)return state;
  let nextPresentation=null;
  if(presentation){
    const costumeOverride=Object.prototype.hasOwnProperty.call(presentation,'costumeId');
    nextPresentation=createCharacterPresentation({...state.presentation,...presentation});
    nextPresentation.costumeExplicit=costumeOverride?true:state.presentation?.costumeExplicit===true;
  }
  state.adapter.update(state.handle,{dna,presentation:nextPresentation});
  if(dna)state.dna=dna;
  if(nextPresentation)state.presentation=nextPresentation;
  return state;
}
export function tickCharacterVisualRuntime(dt){
  const safeDt=Math.min(.1,Math.max(0,Number(dt)||0));
  for(const state of activeMounts){
    if(state.pauseWhenHidden&&state.actorRoot.visible===false)continue;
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
    providerRequested:state.providerRequested??null,
    providerResolved:state.providerResolved??null,
    fallbackFrom:state.fallbackFrom??null,
    reason:state.reason??null,
    animation:state.handle?.instance?.animation??null,
    outfitId:state.handle?.instance?.root?.userData?.characterOutfitId??null,
    presentationRole:state.handle?.instance?.root?.userData?.characterPresentationRole??null,
    presentationPreset:state.handle?.instance?.root?.userData?.characterPresentationPresetId??null,
    dnaFingerprint:state.handle?.instance?.root?.userData?.characterDNAFingerprint??null,
    baseAvatarId:state.handle?.instance?.root?.userData?.characterBaseAvatarId??null,
    visualVariant:state.handle?.instance?.root?.userData?.characterVisualVariant??null,
    nimAuthoredPresentation:state.handle?.instance?.root?.userData?.characterNimAuthoredPresentation??null,
    authoredPieces:state.handle?.instance?.root?.userData?.characterAuthoredPieces?[...state.handle.instance.root.userData.characterAuthoredPieces]:[],
    skeletonPreserved:state.handle?.instance?.root?.userData?.characterRobotSkeletonPreserved??state.handle?.instance?.root?.userData?.characterSkeletonPreserved??null,
    lightingStandardVersion:state.handle?.instance?.root?.userData?.characterLightingStandardVersion??null,
    shadowCasterCount:state.handle?.instance?.root?.userData?.characterShadowCasterCount??0,
    shadowReceiverCount:state.handle?.instance?.root?.userData?.characterShadowReceiverCount??0,
    premiumBase:state.handle?.instance?.root?.userData?.characterPremiumBase??false,
    premiumBaseRequested:state.handle?.instance?.root?.userData?.characterPremiumBaseRequested??false,
    premiumBaseFallback:state.handle?.instance?.root?.userData?.characterPremiumBaseFallback??false,
    premiumBaseSource:state.handle?.instance?.root?.userData?.characterPremiumBaseSource??null,
    premiumBaseError:state.handle?.instance?.root?.userData?.characterPremiumBaseError??null,
    premiumJaguarAvailable:state.handle?.instance?.root?.userData?.characterPremiumJaguarAvailable??false,
    premiumJaguarActive:state.handle?.instance?.root?.userData?.characterPremiumJaguarActive??false,
    premiumJaguarMeshCount:state.handle?.instance?.root?.userData?.characterPremiumJaguarMeshCount??0,
    premiumJaguarVisibleMeshes:state.handle?.instance?.root?.userData?.characterPremiumJaguarVisibleMeshes??0,
    premiumJaguarBaseOwnedHidden:state.handle?.instance?.root?.userData?.characterPremiumJaguarBaseOwnedHidden??false,
    jaguarBaseOwnedHidden:state.handle?.instance?.root?.userData?.characterJaguarBaseOwnedHidden??false,
    robotHeadVisible:state.handle?.instance?.root?.getObjectByName?.('robot-head-shell')?.visible??null,
    premiumJaguarSource:state.handle?.instance?.root?.userData?.characterPremiumJaguarSource??null,
    premiumJaguarError:state.handle?.instance?.root?.userData?.characterPremiumJaguarError??null,
    jaguarHoodMetrics:state.handle?.instance?.root?.userData?.characterJaguarHoodMetrics??null,
    premiumHeadColor:state.handle?.instance?.root?.getObjectByName?.('PREMIUM_HEAD')?.material?.color?.getHexString?.()??null,
    premiumTorsoColor:state.handle?.instance?.root?.getObjectByName?.('PREMIUM_TORSO')?.material?.color?.getHexString?.()??null,
    lookFingerprint:state.handle?.instance?.root?.userData?.characterLookFingerprint??null,
    look:state.handle?.instance?.root?.userData?.characterLook??null,
    renderedProportions:state.handle?.instance?.root?.userData?.characterRenderedProportions??null,
    propId:state.handle?.instance?.root?.userData?.characterPresentationProp??null,
    activity:state.handle?.instance?.root?.userData?.characterPresentationActivity??null,
    propActivity:state.handle?.instance?.root?.userData?.characterPresentationPropActivity??null,
    carryPose:state.handle?.instance?.root?.userData?.characterPresentationCarryPose??null,
    faceExpression:state.handle?.instance?.root?.userData?.characterFaceExpression??null,
    mouthVisible:state.handle?.instance?.root?.userData?.characterMouthVisible??null,
    eyeScale:state.handle?.instance?.root?.userData?.characterEyeScale??null,
    eyeSpacingScale:state.handle?.instance?.root?.userData?.characterEyeSpacingScale??null,
    eyeShape:state.handle?.instance?.root?.userData?.characterEyeShape??null,
    emotionLevel:state.handle?.instance?.root?.userData?.characterEmotionLevel??null,
    emotionPose:state.handle?.instance?.root?.userData?.characterEmotionPose??null,
    primitiveHidden:primitiveNodes(state.actorRoot).some(node=>node.visible===false),
    error:state.error?String(state.error.message||state.error):null
  }));
}
