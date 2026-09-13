import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {characterDNAFingerprint,validateCharacterDNA} from './character-contracts.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js';

export const HUMANOID_ASSET_ID='kenney-mini-character-male-a-v1';
export const HUMANOID_MODEL_URL=new URL('./character-assets/third-party/kenney-mini/character-male-a.glb',import.meta.url).href;
export const HUMANOID_BASE_SCALE=1.05;
export const HUMANOID_SUPPORTED_TRAITS=Object.freeze(['height','shoulders','torso','legs','head','skin','hairStyle','hairColor']);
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

function disposeOwnedGroup(group){
  for(const child of [...group.children]){
    group.remove(child);
    child.traverse?.(node=>{if(node.geometry)node.geometry.dispose?.();if(node.material)node.material.dispose?.()});
  }
}

function ensureDNAAppearance(root){
  const cached=root.userData.characterDNAAppearance;
  if(cached)return cached;
  const headBone=boneByName(root,'head');
  if(!headBone)return null;
  const sourceHead=root.getObjectByName('head-mesh');
  if(sourceHead)sourceHead.visible=false;
  const group=new THREE.Group();group.name='character-dna-head';
  const skinMaterial=new THREE.MeshStandardMaterial({color:0xf0c6a4,roughness:.92});
  const face=new THREE.Mesh(new THREE.SphereGeometry(.158,16,12),skinMaterial);
  face.position.set(0,.16,0);face.scale.set(.92,1,.92);group.add(face);
  const hair=new THREE.Group();hair.name='character-dna-hair';group.add(hair);
  headBone.add(group);
  const refs={group,face,hair,skinMaterial};
  root.userData.characterDNAAppearance=refs;
  return refs;
}

function rebuildHair(refs,style,color){
  if(!refs)return;
  disposeOwnedGroup(refs.hair);
  if(style==='none')return;
  const material=new THREE.MeshStandardMaterial({color,roughness:.86});
  const add=(geometry,x,y,z,sx=1,sy=1,sz=1)=>{const mesh=new THREE.Mesh(geometry,material.clone());mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);refs.hair.add(mesh);return mesh};
  if(style==='buzz')add(new THREE.SphereGeometry(.161,14,8,0,Math.PI*2,0,Math.PI*.48),0,.164,0,.94,.62,.94);
  else if(style==='short')add(new THREE.SphereGeometry(.166,14,8,0,Math.PI*2,0,Math.PI*.56),0,.166,0,.96,.78,.96);
  else if(style==='curly'){
    add(new THREE.SphereGeometry(.154,12,8,0,Math.PI*2,0,Math.PI*.52),0,.17,0,.98,.72,.98);
    for(const [x,z] of [[-.10,-.02],[-.05,-.10],[.03,-.11],[.10,-.03],[.08,.07],[-.07,.08]])add(new THREE.SphereGeometry(.055,8,6),x,.285,z);
  }else if(style==='bun'){
    add(new THREE.SphereGeometry(.163,14,8,0,Math.PI*2,0,Math.PI*.52),0,.166,0,.96,.68,.96);
    add(new THREE.SphereGeometry(.072,10,7),0,.325,.045);
  }
}

function applyDNAAppearance(root,traits){
  const refs=ensureDNAAppearance(root);
  if(!refs)return;
  refs.skinMaterial.color.set(traits.skin);
  rebuildHair(refs,traits.hairStyle,traits.hairColor);
}

function ensurePresentationOverlay(root){
  const cached=root.userData.characterPresentationOverlay;if(cached)return cached;
  const head=boneByName(root,'head'),torso=boneByName(root,'torso');
  const headGroup=new THREE.Group(),torsoGroup=new THREE.Group();
  headGroup.name='character-presentation-head';torsoGroup.name='character-presentation-torso';
  head?.add(headGroup);torso?.add(torsoGroup);
  const refs={headGroup,torsoGroup};root.userData.characterPresentationOverlay=refs;return refs;
}

function applyCharacterPresentation(root,presentation={}){
  const refs=ensurePresentationOverlay(root),role=String(presentation?.roleId||'').toLowerCase();
  if(root.userData.characterPresentationRole===(role||null))return;
  disposeOwnedGroup(refs.headGroup);disposeOwnedGroup(refs.torsoGroup);root.userData.characterPresentationRole=role||null;
  if(role!=='cook')return;
  const white=new THREE.MeshStandardMaterial({color:0xf4f4ef,roughness:.88}),apronMat=new THREE.MeshStandardMaterial({color:0x29434b,roughness:.86});
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.13,.14,.055,14),white);brim.position.y=.34;refs.headGroup.add(brim);
  for(const x of [-.075,0,.075]){const puff=new THREE.Mesh(new THREE.SphereGeometry(.073,10,7),white.clone());puff.position.set(x,.405,0);refs.headGroup.add(puff)}
  const apron=new THREE.Mesh(new THREE.BoxGeometry(.22,.24,.025),apronMat);apron.position.set(0,.075,-.12);refs.torsoGroup.add(apron);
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
  applyDNAAppearance(root,t);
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
  applyCharacterPresentation(root,presentation);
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
export function applyHumanoidPresentation(instance,presentation={}){
  if(!instance?.root)throw new Error('humanoid instance required');
  instance.root.userData.characterPresentation=presentation;
  applyCharacterPresentation(instance.root,presentation);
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
      applyHumanoidPresentation(handle.instance,presentation);
      const activity=String(presentation.activity||'idle').toLowerCase();
      handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?activity:'idle');
    }
  },
  tick(handle,dt){
    handle?.instance?.tick?.(dt);
  },
  dispose(handle){
    if(!handle?.instance)return;
    handle.instance.mixer.stopAllAction();
    handle.instance.mixer.uncacheRoot(handle.instance.root);
    handle.instance.root.removeFromParent();
  }
});
