import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {characterDNAFingerprint,validateCharacterDNA} from './character-contracts.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js';

export const QUATERNIUS_ASSET_ID='quaternius-universal-base-superhero-male-v1';
export const QUATERNIUS_BASE_URL=new URL('./character-assets/third-party/quaternius/base/Superhero_Male_FullBody.gltf',import.meta.url).href;
export const QUATERNIUS_ANIMATION_URL=new URL('./character-assets/third-party/quaternius/animations/UAL1_Standard.glb',import.meta.url).href;
export const QUATERNIUS_BASE_SCALE=1.02;
export const QUATERNIUS_SUPPORTED_TRAITS=Object.freeze(['height','shoulders','torso','legs','head','skin','hairStyle','hairColor']);
export const QUATERNIUS_ANIMATION_ALIASES=Object.freeze({
  idle:'Idle_Loop',walk:'Walk_Loop',sprint:'Sprint_Loop',sit:'Sitting_Idle_Loop',pickup:'PickUp_Table',interact:'Interact'
});

let templatesPromise=null;
const loadGLTF=url=>new Promise((resolve,reject)=>new GLTFLoader().load(url,resolve,undefined,reject));

export function prepareQuaterniusAnimationClip(clip){
  const tracks=clip.tracks.filter(track=>!track.name.endsWith('.scale')).map(track=>track.clone());
  return new THREE.AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
}

function loadTemplates(){
  if(!templatesPromise){
    templatesPromise=Promise.all([loadGLTF(QUATERNIUS_BASE_URL),loadGLTF(QUATERNIUS_ANIMATION_URL)])
      .then(([base,library])=>({base,clips:(library.animations||[]).map(prepareQuaterniusAnimationClip)}));
  }
  return templatesPromise;
}

export function preloadQuaterniusAsset(){return loadTemplates()}
function boneByName(root,name){
  let found=null;
  root.traverse(node=>{if(!found&&node.isBone&&node.name===name)found=node});
  return found;
}

function cloneInstanceMaterials(root){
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

function disposeOwnedGroup(group){
  for(const child of [...group.children]){
    group.remove(child);
    child.traverse?.(node=>{node.geometry?.dispose?.();if(Array.isArray(node.material))node.material.forEach(m=>m.dispose?.());else node.material?.dispose?.()});
  }
}
function ensureHair(root){
  const cached=root.userData.characterDNAHair;if(cached)return cached;
  const head=boneByName(root,'Head');if(!head)return null;
  const group=new THREE.Group();group.name='character-dna-hair';head.add(group);
  const refs={group};root.userData.characterDNAHair=refs;return refs;
}

function rebuildHair(root,style,color){
  const refs=ensureHair(root);if(!refs)return;
  disposeOwnedGroup(refs.group);
  const eyebrow=root.getObjectByName('Eyebrows');
  if(eyebrow?.material){eyebrow.material.color.set(color)}
  if(style==='none')return;
  const material=new THREE.MeshStandardMaterial({color,roughness:.82});
  const add=(geometry,x,y,z,sx=1,sy=1,sz=1)=>{
    const mesh=new THREE.Mesh(geometry,material.clone());mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);refs.group.add(mesh);return mesh;
  };
  if(style==='buzz')add(new THREE.SphereGeometry(.115,18,10,0,Math.PI*2,0,Math.PI*.48),0,.125,-.006,1,.60,1);
  else if(style==='short')add(new THREE.SphereGeometry(.119,18,10,0,Math.PI*2,0,Math.PI*.58),0,.126,-.004,1,.78,1);
  else if(style==='curly'){
    add(new THREE.SphereGeometry(.116,16,9,0,Math.PI*2,0,Math.PI*.55),0,.126,-.004,1,.72,1);
    for(const [x,z] of [[-.075,-.02],[-.035,-.075],[.03,-.078],[.077,-.02],[.06,.05],[-.055,.052]])add(new THREE.SphereGeometry(.038,9,7),x,.205,z);
  }else if(style==='bun'){
    add(new THREE.SphereGeometry(.118,18,10,0,Math.PI*2,0,Math.PI*.55),0,.126,-.004,1,.7,1);
    add(new THREE.SphereGeometry(.055,12,9),0,.235,.018);
  }
}

function applySkin(root,color){
  const body=root.getObjectByName('SuperHero_Male');
  if(body?.material)body.material.color.set(color);
}
function applyDNAProportions(root,dna){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  const t=dna.traits;
  root.scale.set(QUATERNIUS_BASE_SCALE,QUATERNIUS_BASE_SCALE*t.height,QUATERNIUS_BASE_SCALE);
  setBoneScale(root,'spine_03',t.shoulders,1,1);
  setBoneScale(root,'spine_02',1,t.torso,1);
  setBoneScale(root,'thigh_l',1,t.legs,1);
  setBoneScale(root,'thigh_r',1,t.legs,1);
  setBoneScale(root,'Head',t.head,t.head,t.head);
  applySkin(root,t.skin);
  rebuildHair(root,t.hairStyle,t.hairColor);
  root.userData.characterDNAFingerprint=characterDNAFingerprint(dna);
  root.userData.characterDNATraitsApplied=[...QUATERNIUS_SUPPORTED_TRAITS];
}

function ensurePresentationOverlay(root){
  const cached=root.userData.characterPresentationOverlay;if(cached)return cached;
  const head=boneByName(root,'Head'),torso=boneByName(root,'spine_02');
  const headGroup=new THREE.Group(),torsoGroup=new THREE.Group();
  headGroup.name='character-presentation-head';torsoGroup.name='character-presentation-torso';
  head?.add(headGroup);torso?.add(torsoGroup);
  const refs={headGroup,torsoGroup};root.userData.characterPresentationOverlay=refs;return refs;
}

function applyPresentation(root,presentation={}){
  const refs=ensurePresentationOverlay(root),role=String(presentation?.roleId||'').toLowerCase();
  if(root.userData.characterPresentationRole===(role||null))return;
  disposeOwnedGroup(refs.headGroup);disposeOwnedGroup(refs.torsoGroup);root.userData.characterPresentationRole=role||null;
  if(role!=='cook')return;
  const white=new THREE.MeshStandardMaterial({color:0xf5f3ea,roughness:.9}),apronMat=new THREE.MeshStandardMaterial({color:0x29434b,roughness:.86});
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.035,16),white);brim.position.set(0,.22,0);refs.headGroup.add(brim);
  for(const x of [-.055,0,.055]){const puff=new THREE.Mesh(new THREE.SphereGeometry(.052,10,8),white.clone());puff.position.set(x,.265,0);refs.headGroup.add(puff)}
  const apron=new THREE.Mesh(new THREE.BoxGeometry(.27,.34,.018),apronMat);apron.position.set(0,.10,-.15);refs.torsoGroup.add(apron);
}
function clipByAlias(clips,alias){
  const name=QUATERNIUS_ANIMATION_ALIASES[alias]||alias;
  return clips.find(clip=>clip.name===name)||null;
}

export async function createQuaterniusInstance({dna,presentation=null}={}){
  const templates=await loadTemplates();
  const root=cloneSkeleton(templates.base.scene);
  cloneInstanceMaterials(root);
  root.name='character-humanoid-visual';
  root.userData.characterAssetId=QUATERNIUS_ASSET_ID;
  root.userData.characterPresentation=presentation;
  applyDNAProportions(root,dna);
  applyPresentation(root,presentation);
  const clips=templates.clips;
  const mixer=new THREE.AnimationMixer(root);
  let currentAction=null,currentAlias=null;
  const play=alias=>{
    const clip=clipByAlias(clips,alias);
    if(!clip||currentAlias===alias)return !!clip;
    const next=mixer.clipAction(clip);next.reset().setLoop(THREE.LoopRepeat,Infinity).play();
    if(currentAction&&currentAction!==next)currentAction.fadeOut(.12);
    next.fadeIn(.12);currentAction=next;currentAlias=alias;return true;
  };
  play('idle');
  return {root,mixer,clips,play,tick:dt=>mixer.update(Math.max(0,Number(dt)||0)),get animation(){return currentAlias}};
}

export function applyQuaterniusDNA(instance,dna){
  if(!instance?.root)throw new Error('quaternius instance required');
  applyDNAProportions(instance.root,dna);return instance;
}

export function applyQuaterniusPresentation(instance,presentation={}){
  if(!instance?.root)throw new Error('quaternius instance required');
  instance.root.userData.characterPresentation=presentation;
  applyPresentation(instance.root,presentation);return instance;
}
export const quaterniusCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,
  mode:'humanoid',
  providerId:'quaternius',
  async mount(input){
    const check=validateCharacterVisualMount(input);
    if(!check.ok)throw new Error(check.errors.join('; '));
    const instance=await createQuaterniusInstance({dna:input.dna,presentation:input.presentation});
    input.actorRoot.add(instance.root);
    return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:input.dna,presentation:input.presentation};
  },
  update(handle,{dna=null,presentation=null}={}){
    if(!handle?.instance)throw new Error('quaternius handle required');
    if(dna){applyQuaterniusDNA(handle.instance,dna);handle.dna=dna}
    if(presentation){
      handle.presentation=presentation;applyQuaterniusPresentation(handle.instance,presentation);
      const activity=String(presentation.activity||'idle').toLowerCase();
      handle.instance.play(QUATERNIUS_ANIMATION_ALIASES[activity]?activity:'idle');
    }
  },
  tick(handle,dt){handle?.instance?.tick?.(dt)},
  dispose(handle){
    if(!handle?.instance)return;
    handle.instance.mixer.stopAllAction();
    handle.instance.mixer.uncacheRoot(handle.instance.root);
    handle.instance.root.removeFromParent();
  }
});
