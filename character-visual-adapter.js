import {CHARACTER_DEFAULT_VISUAL_MODE,CHARACTER_VISUAL_MODES,validateCharacterDNA} from './character-contracts.js';
import {resolveCharacterLook,validateCharacterLook} from './character-look.js?v=1';

export const CHARACTER_VISUAL_ADAPTER_VERSION=1;
export const CHARACTER_PRESENTATION_VERSION=1;

export const CHARACTER_VISUAL_ADAPTER_METHODS=Object.freeze(['mount','update','dispose']);
const REQUIRED_METHODS=CHARACTER_VISUAL_ADAPTER_METHODS;
const sharedRegistry=new Map();

export function assertCharacterVisualAdapter(adapter){
  if(!adapter||typeof adapter!=='object')throw new Error('CharacterVisualAdapter object required');
  if(Number(adapter.contractVersion)!==CHARACTER_VISUAL_ADAPTER_VERSION)throw new Error(`CharacterVisualAdapter contractVersion must be ${CHARACTER_VISUAL_ADAPTER_VERSION}`);
  if(!CHARACTER_VISUAL_MODES.includes(adapter.mode))throw new Error(`unsupported CharacterVisualAdapter mode ${adapter.mode}`);
  for(const method of REQUIRED_METHODS)if(typeof adapter[method]!=='function')throw new Error(`CharacterVisualAdapter.${method} required`);
  return adapter;
}

export function validateCharacterPresentation(presentation={}){
  const errors=[];
  if(Number(presentation.version)!==CHARACTER_PRESENTATION_VERSION)errors.push(`presentation version must be ${CHARACTER_PRESENTATION_VERSION}`);
  if(presentation.roleId!==null&&presentation.roleId!==undefined&&typeof presentation.roleId!=='string')errors.push('presentation roleId must be string or null');
  if(presentation.uniformId!==null&&presentation.uniformId!==undefined&&typeof presentation.uniformId!=='string')errors.push('presentation uniformId must be string or null');
  if(presentation.costumeId!==null&&presentation.costumeId!==undefined&&typeof presentation.costumeId!=='string')errors.push('presentation costumeId must be string or null');
  if(presentation.activity!==null&&presentation.activity!==undefined&&typeof presentation.activity!=='string')errors.push('presentation activity must be string or null');
  if(presentation.emotion!==null&&presentation.emotion!==undefined&&typeof presentation.emotion!=='string')errors.push('presentation emotion must be string or null');
  if(presentation.emotionLevel!==null&&presentation.emotionLevel!==undefined&&(!Number.isFinite(Number(presentation.emotionLevel))||Number(presentation.emotionLevel)<1||Number(presentation.emotionLevel)>3))errors.push('presentation emotionLevel must be 1..3 or null');
  if(presentation.propActivity!==null&&presentation.propActivity!==undefined&&typeof presentation.propActivity!=='string')errors.push('presentation propActivity must be string or null');
  if(presentation.look!=null){const lookCheck=validateCharacterLook(presentation.look);if(!lookCheck.ok)errors.push(...lookCheck.errors.map(error=>`presentation look: ${error}`))}
  return {ok:errors.length===0,errors};
}

export function createCharacterPresentation(input={}){
  const presentation={
    version:CHARACTER_PRESENTATION_VERSION,
    roleId:input.roleId==null?null:String(input.roleId),
    uniformId:input.uniformId==null?null:String(input.uniformId),
    costumeId:input.costumeId==null?null:String(input.costumeId),
    activity:input.activity==null?null:String(input.activity),
    propActivity:input.propActivity==null?null:String(input.propActivity),
    emotion:input.emotion==null?null:String(input.emotion),
    emotionLevel:input.emotionLevel==null?null:Number(input.emotionLevel),
    look:input.look==null?null:resolveCharacterLook(input.uniformId||input.roleId||'base',input.look)
  };
  const check=validateCharacterPresentation(presentation);
  if(!check.ok)throw new Error(check.errors.join('; '));
  return presentation;
}

export function createCharacterVisualRegistry(adapters=[]){
  const registry=new Map();
  for(const candidate of adapters){const adapter=assertCharacterVisualAdapter(candidate);registry.set(adapter.mode,adapter)}
  return registry;
}

export function registerCharacterVisualAdapter(adapter){
  const valid=assertCharacterVisualAdapter(adapter);
  sharedRegistry.set(valid.mode,valid);
  return valid;
}

export function unregisterCharacterVisualAdapter(mode){return sharedRegistry.delete(mode)}

export function getRegisteredCharacterVisualAdapter(mode){return sharedRegistry.get(mode)||sharedRegistry.get(CHARACTER_DEFAULT_VISUAL_MODE)||null}

export function getCharacterVisualAdapter(registry,mode){
  if(!(registry instanceof Map))throw new Error('CharacterVisualAdapter registry required');
  return registry.get(mode)||registry.get(CHARACTER_DEFAULT_VISUAL_MODE)||null;
}

export function validateCharacterVisualMount(input={}){
  const errors=[];
  if(!input.actorRoot)errors.push('actorRoot required');
  if(!String(input.characterId??'').trim())errors.push('characterId required');
  const dnaCheck=validateCharacterDNA(input.dna);
  if(!dnaCheck.ok)errors.push(...dnaCheck.errors.map(error=>`dna: ${error}`));
  const presentationCheck=validateCharacterPresentation(input.presentation);
  if(!presentationCheck.ok)errors.push(...presentationCheck.errors.map(error=>`presentation: ${error}`));
  return {ok:errors.length===0,errors};
}

/*
CharacterVisualAdapter v1

adapter = {
  contractVersion: 1,
  mode: 'primitive' | 'humanoid',
  mount({ actorRoot, characterId, dna, presentation }) => handle,
  update(handle, { dna?, presentation? }) => void,
  dispose(handle) => void
}

Ownership invariant:
- GAME owns actorRoot, transforms, visibility, worker/staff ids, hit targets,
  selection halo/status UI, pathfinding and gameplay state.
- CHARACTER owns only render content mounted under actorRoot.
- role/uniform/activity/emotion are transient presentation and never mutate DNA.
*/
