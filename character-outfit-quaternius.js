import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js';
import {
  QUATERNIUS_ANIMATION_ALIASES,
  applyQuaterniusDNA,
  createQuaterniusInstance
} from './character-asset-quaternius.js';

export const QUATERNIUS_COOK_OUTFIT_ID='quaternius-modular-male-peasant-cook-v1';
export const QUATERNIUS_COOK_OUTFIT_URL=new URL(
  './character-assets/third-party/quaternius/outfits/male-peasant/Male_Peasant.gltf',
  import.meta.url
).href;

let outfitTemplatePromise=null;
const loadOutfitTemplate=()=>outfitTemplatePromise??=(new Promise((resolve,reject)=>{
  new GLTFLoader().load(QUATERNIUS_COOK_OUTFIT_URL,resolve,undefined,reject);
}));

function boneByName(root,name){
  let found=null;
  root.traverse(node=>{if(!found&&node.isBone&&node.name===name)found=node});
  return found;
}
function cloneMaterials(root){
  root.traverse(node=>{
    if(!node.isMesh&&!node.isSkinnedMesh)return;
    if(Array.isArray(node.material))node.material=node.material.map(material=>material.clone());
    else if(node.material)node.material=node.material.clone();
  });
}

function baseScale(node){
  if(!node)return null;
  if(!node.userData.characterBaseScale)node.userData.characterBaseScale=node.scale.clone();
  return node.userData.characterBaseScale;
}

function setBoneScale(root,name,x=1,y=1,z=1){
  const bone=boneByName(root,name);if(!bone)return;
  const base=baseScale(bone);
  bone.scale.set(base.x*x,base.y*y,base.z*z);
}

function applyOutfitProportions(root,dna){
  const t=dna.traits;
  setBoneScale(root,'spine_03',t.shoulders,1,1);
  setBoneScale(root,'spine_02',1,t.torso,1);
  setBoneScale(root,'thigh_l',1,t.legs,1);
  setBoneScale(root,'thigh_r',1,t.legs,1);
}
function makeMaterial(color,roughness=.9){
  return new THREE.MeshStandardMaterial({color,roughness,metalness:0});
}

function ensureOutfitMaterials(root){
  if(root.userData.characterOutfitMaterials)return root.userData.characterOutfitMaterials;
  const materials={
    jacket:makeMaterial(0xf1eee6,.94),pants:makeMaterial(0x26383f,.93),
    shoes:makeMaterial(0x171b1d,.84),skin:makeMaterial(0xffffff,.88)
  };
  root.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    const previous=Array.isArray(node.material)?node.material:[node.material];
    previous.filter(Boolean).forEach(material=>material.dispose?.());
    if(node.name==='Male_Peasant_Arms')node.material=[materials.jacket,materials.skin];
    else if(node.name==='Male_Peasant_Body')node.material=materials.jacket;
    else if(node.name==='Male_Peasant_Legs')node.material=materials.pants;
    else if(node.name==='Male_Peasant_Feet')node.material=materials.shoes;
  });
  root.userData.characterOutfitMaterials=materials;return materials;
}
function setOutfitMaterials(root,skin){
  ensureOutfitMaterials(root).skin.color.set(skin);
}

function cropHeadMesh(baseRoot){
  const source=baseRoot.getObjectByName('SuperHero_Male');
  if(!source?.geometry?.index)return null;
  const geometry=source.geometry.clone();
  const index=geometry.index,skinIndex=geometry.attributes.skinIndex,skinWeight=geometry.attributes.skinWeight;
  if(!skinIndex||!skinWeight)return null;
  const headBoneIndexes=new Set((source.skeleton?.bones||[]).map((bone,index)=>['neck_01','Head'].includes(bone.name)?index:null).filter(index=>index!==null)),keep=[];
  if(!headBoneIndexes.size)return null;
  const headWeight=vertex=>{
    let total=0;
    for(let slot=0;slot<4;slot++)if(headBoneIndexes.has(skinIndex.getComponent(vertex,slot)))total+=skinWeight.getComponent(vertex,slot);
    return total;
  };
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    if(headWeight(a)>=.25&&headWeight(b)>=.25&&headWeight(c)>=.25)keep.push(a,b,c);
  }
  const clone=source.clone();clone.name='character-head-only';
  clone.geometry=geometry;clone.material=makeMaterial(0xffffff,.88);clone.geometry.setIndex(keep);clone.geometry.computeBoundingSphere();clone.visible=false;
  source.parent.add(clone);return clone;
}
function ensureChefHat(instance){
  if(instance.cookOutfit?.hat)return instance.cookOutfit.hat;
  const head=boneByName(instance.root,'Head');if(!head)return null;
  const group=new THREE.Group();group.name='character-cook-hat';head.add(group);
  const white=makeMaterial(0xf5f3ea,.92);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.105,.115,.06,16),white.clone());band.position.y=.22;group.add(band);
  for(const [x,z,s] of [[-.055,0,.95],[0,0,1.08],[.055,0,.95],[-.026,.035,.88],[.032,.035,.88]]){
    const puff=new THREE.Mesh(new THREE.SphereGeometry(.058*s,12,9),white.clone());puff.position.set(x,.285,z);group.add(puff);
  }
  return group;
}

function playOutfit(instance,alias){
  const state=instance.cookOutfit;if(!state)return false;
  const name=QUATERNIUS_ANIMATION_ALIASES[alias]||alias;
  const clip=instance.clips.find(item=>item.name===name);if(!clip)return false;
  if(state.currentAlias===alias)return true;
  const next=state.mixer.clipAction(clip);next.reset().setLoop(THREE.LoopRepeat,Infinity).play();
  if(state.currentAction&&state.currentAction!==next)state.currentAction.fadeOut(.12);
  next.fadeIn(.12);state.currentAction=next;state.currentAlias=alias;return true;
}

async function ensureCookOutfit(instance,dna){
  if(instance.cookOutfit)return instance.cookOutfit;
  const template=await loadOutfitTemplate(),root=cloneSkeleton(template.scene);cloneMaterials(root);
  root.name='character-cook-outfit';root.visible=false;instance.root.add(root);
  const headOnly=cropHeadMesh(instance.root),mixer=new THREE.AnimationMixer(root);
  const state={root,headOnly,mixer,currentAction:null,currentAlias:null,hat:null};
  instance.cookOutfit=state;state.hat=ensureChefHat(instance);
  applyOutfitProportions(root,dna);setOutfitMaterials(root,dna.traits.skin);playOutfit(instance,'idle');
  return state;
}
export async function createQuaterniusCookCapableInstance({dna,presentation=null}={}){
  const instance=await createQuaterniusInstance({dna,presentation:{activity:presentation?.activity||'idle'}});
  await ensureCookOutfit(instance,dna);
  const basePlay=instance.play.bind(instance),baseTick=instance.tick.bind(instance);
  instance.play=alias=>{const a=basePlay(alias),b=playOutfit(instance,alias);return a||b};
  instance.tick=dt=>{baseTick(dt);instance.cookOutfit?.mixer.update(Math.max(0,Number(dt)||0))};
  applyQuaterniusCookDNA(instance,dna);
  applyQuaterniusCookPresentation(instance,presentation||{});
  instance.play(presentation?.activity||'idle');
  return instance;
}

export function applyQuaterniusCookDNA(instance,dna){
  applyQuaterniusDNA(instance,dna);
  const state=instance.cookOutfit;if(!state)return instance;
  applyOutfitProportions(state.root,dna);setOutfitMaterials(state.root,dna.traits.skin);
  if(state.headOnly?.material)state.headOnly.material.color.set(dna.traits.skin);
  return instance;
}

export function applyQuaterniusCookPresentation(instance,presentation={}){
  const state=instance?.cookOutfit;if(!state)return instance;
  const role=String(presentation?.roleId||'').toLowerCase(),cook=role==='cook';
  const baseBody=instance.root.getObjectByName('SuperHero_Male');
  const dnaHair=instance.root.getObjectByName('character-dna-hair');
  if(baseBody)baseBody.visible=!cook;
  if(dnaHair)dnaHair.visible=!cook;
  state.root.visible=cook;if(state.headOnly)state.headOnly.visible=cook;if(state.hat)state.hat.visible=cook;
  instance.root.userData.characterPresentationRole=cook?'cook':null;
  instance.root.userData.characterOutfitId=cook?QUATERNIUS_COOK_OUTFIT_ID:null;
  const activity=String(presentation?.activity||instance.animation||'idle').toLowerCase();
  if(cook)playOutfit(instance,activity);
  return instance;
}

export function disposeQuaterniusCook(instance){
  const state=instance?.cookOutfit;if(!state)return;
  state.mixer.stopAllAction();state.mixer.uncacheRoot(state.root);state.root.removeFromParent();
  Object.values(state.root.userData.characterOutfitMaterials||{}).forEach(material=>material.dispose?.());
  state.headOnly?.geometry?.dispose?.();state.headOnly?.material?.dispose?.();state.headOnly?.removeFromParent();
  state.hat?.traverse?.(node=>{node.geometry?.dispose?.();node.material?.dispose?.()});state.hat?.removeFromParent();
  instance.cookOutfit=null;
}

export const quaterniusCookCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,
  mode:'humanoid',
  providerId:'quaternius',
  async mount(input){
    const check=validateCharacterVisualMount(input);
    if(!check.ok)throw new Error(check.errors.join('; '));
    const instance=await createQuaterniusCookCapableInstance({dna:input.dna,presentation:input.presentation});
    input.actorRoot.add(instance.root);
    return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:input.dna,presentation:input.presentation};
  },
  update(handle,{dna=null,presentation=null}={}){
    if(!handle?.instance)throw new Error('quaternius cook handle required');
    if(dna){applyQuaterniusCookDNA(handle.instance,dna);handle.dna=dna}
    if(presentation){
      handle.presentation=presentation;
      applyQuaterniusCookPresentation(handle.instance,presentation);
      const activity=String(presentation.activity||'idle').toLowerCase();
      handle.instance.play(QUATERNIUS_ANIMATION_ALIASES[activity]?activity:'idle');
    }
  },
  tick(handle,dt){handle?.instance?.tick?.(dt)},
  dispose(handle){
    if(!handle?.instance)return;
    disposeQuaterniusCook(handle.instance);
    handle.instance.mixer.stopAllAction();
    handle.instance.mixer.uncacheRoot(handle.instance.root);
    handle.instance.root.removeFromParent();
  }
});
