import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {characterDNAFingerprint,validateCharacterDNA} from './character-contracts.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js';

export const HUMANOID_ASSET_ID='kenney-mini-character-male-a-v1';
export const HUMANOID_MODEL_URL=new URL('./character-assets/third-party/kenney-mini/character-male-a.glb',import.meta.url).href;
export const HUMANOID_BASE_SCALE=1.05;
export const HUMANOID_SUPPORTED_TRAITS=Object.freeze(['height','shoulders','torso','legs','head']);
export const HUMANOID_ANIMATION_ALIASES=Object.freeze({
  idle:'idle',walk:'walk',sprint:'sprint',sit:'sit',pickup:'pick-up',interact:'interact-right'
});

let templatePromise=null;
function loadTemplate(){
  if(!templatePromise){
    templatePromise=new Promise((resolve,reject)=>{
      new GLTFLoader().load(HUMANOID_MODEL_URL,gltf=>resolve(gltf),undefined,reject);
    });
  }
  return templatePromise;
}

export function preloadHumanoidAsset(){return loadTemplate()}
function boneByName(root,name){
  let found=null;
  root.traverse(node=>{if(!found&&node.isBone&&node.name===name)found=node});
  return found;
}

function applyDNAProportions(root,dna){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  const t=dna.traits;
  root.scale.set(HUMANOID_BASE_SCALE,HUMANOID_BASE_SCALE*t.height,HUMANOID_BASE_SCALE);
  const torso=boneByName(root,'torso');
  const leftLeg=boneByName(root,'leg-left'),rightLeg=boneByName(root,'leg-right');
  const head=boneByName(root,'head');
  if(torso)torso.scale.set(t.shoulders,t.torso,1);
  if(leftLeg)leftLeg.scale.y=t.legs;
  if(rightLeg)rightLeg.scale.y=t.legs;
  if(head)head.scale.setScalar(t.head);
  root.userData.characterDNAFingerprint=characterDNAFingerprint(dna);
  root.userData.characterDNATraitsApplied=[...HUMANOID_SUPPORTED_TRAITS];
}

function clipByAlias(clips,alias){
  const name=HUMANOID_ANIMATION_ALIASES[alias]||alias;
  return clips.find(clip=>clip.name===name)||null;
}
export async function createHumanoidInstance({dna,presentation=null}={}){
  const template=await loadTemplate();
  const root=cloneSkeleton(template.scene);
  root.name='character-humanoid-visual';
  root.userData.characterAssetId=HUMANOID_ASSET_ID;
  root.userData.characterPresentation=presentation;
  applyDNAProportions(root,dna);
  const clips=template.animations||[];
  const mixer=new THREE.AnimationMixer(root);
  let currentAction=null,currentAlias=null;
  const play=alias=>{
    const clip=clipByAlias(clips,alias);
    if(!clip||currentAlias===alias)return !!clip;
    const next=mixer.clipAction(clip);
    next.reset().play();
    if(currentAction&&currentAction!==next)currentAction.fadeOut(.12);
    next.fadeIn(.12);
    currentAction=next;currentAlias=alias;
    return true;
  };
  play('idle');
  return {root,mixer,clips,play,tick:dt=>mixer.update(Math.max(0,Number(dt)||0)),get animation(){return currentAlias}};
}

export function applyHumanoidDNA(instance,dna){
  if(!instance?.root)throw new Error('humanoid instance required');
  applyDNAProportions(instance.root,dna);
  return instance;
}
export const humanoidCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,
  mode:'humanoid',
  async mount(input){
    const check=validateCharacterVisualMount(input);
    if(!check.ok)throw new Error(check.errors.join('; '));
    const instance=await createHumanoidInstance({dna:input.dna,presentation:input.presentation});
    input.actorRoot.add(instance.root);
    return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:input.dna,presentation:input.presentation};
  },
  update(handle,{dna=null,presentation=null}={}){
    if(!handle?.instance)throw new Error('humanoid handle required');
    if(dna){applyHumanoidDNA(handle.instance,dna);handle.dna=dna}
    if(presentation){
      handle.presentation=presentation;
      handle.instance.root.userData.characterPresentation=presentation;
      const activity=String(presentation.activity||'idle').toLowerCase();
      handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?activity:'idle');
    }
  },
  dispose(handle){
    if(!handle?.instance)return;
    handle.instance.mixer.stopAllAction();
    handle.instance.mixer.uncacheRoot(handle.instance.root);
    handle.instance.root.removeFromParent();
  }
});
