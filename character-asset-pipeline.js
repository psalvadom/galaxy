import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {characterDNAFingerprint,validateCharacterDNA} from './character-contracts.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js';
import {resolveCharacterPresentationPreset} from './character-presentation-presets.js?v=1';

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
  const bind=(boneName,groupName)=>{
    const group=new THREE.Group();group.name=groupName;
    boneByName(root,boneName)?.add(group);return group;
  };
  const refs={
    headGroup:bind('head','character-presentation-head'),
    torsoGroup:bind('torso','character-presentation-torso'),
    armLeftGroup:bind('arm-left','character-presentation-arm-left'),
    armRightGroup:bind('arm-right','character-presentation-arm-right'),
    legLeftGroup:bind('leg-left','character-presentation-leg-left'),
    legRightGroup:bind('leg-right','character-presentation-leg-right'),
    propRightGroup:bind('arm-right','character-presentation-prop-right')
  };
  root.userData.characterPresentationOverlay=refs;return refs;
}

function presentationMaterial(color,roughness=.9){return new THREE.MeshStandardMaterial({color,roughness,metalness:0})}
function addBox(group,size,pos,material,rotation=null){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material.clone());mesh.position.set(...pos);
  if(rotation)mesh.rotation.set(...rotation);group.add(mesh);return mesh;
}
function addCylinder(group,rTop,rBottom,height,pos,material,segments=10){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBottom,height,segments),material.clone());mesh.position.set(...pos);group.add(mesh);return mesh;
}
function addSphere(group,radius,pos,material,sx=1,sy=1,sz=1){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,10,7),material.clone());mesh.position.set(...pos);mesh.scale.set(sx,sy,sz);group.add(mesh);return mesh;
}
function dominantBoneName(mesh,index){
  const skinIndex=mesh.geometry.attributes.skinIndex,skinWeight=mesh.geometry.attributes.skinWeight;
  let best=-1,boneIndex=0;
  for(let slot=0;slot<4;slot++){
    const weight=skinWeight.getComponent(index,slot);
    if(weight>best){best=weight;boneIndex=skinIndex.getComponent(index,slot)}
  }
  return mesh.skeleton.bones[boneIndex]?.name||'';
}
function ensurePresentationBodyPalette(root,refs){
  const body=root.getObjectByName('body-mesh');if(!body?.isSkinnedMesh)return null;
  if(!refs.bodyOriginalGeometry){refs.bodyOriginalGeometry=body.geometry;refs.bodyOriginalMaterial=body.material}
  if(!refs.presentationGeometry){
    refs.presentationGeometry=body.geometry.clone();
    refs.presentationGeometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(body.geometry.attributes.position.count*3),3));
    refs.presentationMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0});
  }
  body.geometry=refs.presentationGeometry;body.material=refs.presentationMaterial;return body;
}
function updatePresentationBodyPalette(root,preset,skinColor){
  const refs=ensurePresentationOverlay(root),body=ensurePresentationBodyPalette(root,refs);if(!body||!preset?.palette)return;
  const source=refs.bodyOriginalGeometry,position=source.attributes.position,color=refs.presentationGeometry.attributes.color,p=preset.palette;
  const jacket=new THREE.Color(p.jacket),trousers=new THREE.Color(p.trousers),shoe=new THREE.Color(p.shoe),skin=new THREE.Color(skinColor);
  for(let i=0;i<position.count;i++){
    const bone=dominantBoneName(body,i),x=position.getX(i),y=position.getY(i);let c=skin;
    if(bone==='torso')c=jacket;
    else if(bone==='arm-left'||bone==='arm-right')c=Math.abs(x)<.232?jacket:skin;
    else if(bone==='leg-left'||bone==='leg-right')c=y<.045?shoe:trousers;
    color.setXYZ(i,c.r,c.g,c.b);
  }
  color.needsUpdate=true;
}
function restoreBaseBodyPalette(root){
  const refs=root.userData.characterPresentationOverlay,body=root.getObjectByName('body-mesh');
  if(body&&refs?.bodyOriginalGeometry){body.geometry=refs.bodyOriginalGeometry;body.material=refs.bodyOriginalMaterial}
}
function buildCookV3(refs,preset){
  const p=preset.palette,white=presentationMaterial(p.jacket,.93),trim=presentationMaterial(p.trim,.93),
    apron=presentationMaterial(p.apron,.9),accent=presentationMaterial(p.apronAccent,.88),button=presentationMaterial(p.button,.84);

  const brim=addCylinder(refs.headGroup,.128,.134,.036,[0,.337,0],white,14);brim.scale.z=.9;
  for(const [x,z,s] of [[-.062,0,1],[0,-.004,1.04],[.062,0,1]])addSphere(refs.headGroup,.061,[x,.389,z],white,s,.88,.92);

  addBox(refs.torsoGroup,[.065,.020,.012],[-.034,.151,.111],trim,[0,0,-.45]);
  addBox(refs.torsoGroup,[.065,.020,.012],[.034,.151,.111],trim,[0,0,.45]);
  for(const y of [.096,.050,.004,-.042]){
    addSphere(refs.torsoGroup,.0075,[-.027,y,.119],button,.82,.82,.55);
    addSphere(refs.torsoGroup,.0075,[.027,y,.119],button,.82,.82,.55);
  }

  addBox(refs.torsoGroup,[.145,.090,.008],[0,.050,.137],apron);
  addBox(refs.torsoGroup,[.238,.015,.010],[0,-.002,.134],accent);
  addBox(refs.torsoGroup,[.218,.108,.008],[0,-.066,.136],apron);
  addBox(refs.torsoGroup,[.082,.038,.006],[0,-.055,.142],accent);
  for(const armGroup of [refs.armLeftGroup,refs.armRightGroup])addCylinder(armGroup,.057,.055,.014,[0,-.105,0],trim,9);
}
function buildActivityProp(refs,preset,activity){
  disposeOwnedGroup(refs.propRightGroup);
  const prop=preset?.activityProps?.[activity]||null;
  refs.propRightGroup.userData.presentationProp=prop;
  if(prop!=='spatula')return;
  const handle=presentationMaterial(preset.palette.propHandle,.82),metal=presentationMaterial(preset.palette.prop,.62);
  addBox(refs.propRightGroup,[.145,.014,.014],[-.345,0,-.012],handle,[0,0,.03]);
  const blade=addBox(refs.propRightGroup,[.070,.082,.010],[-.445,0,-.012],metal);blade.rotation.x=.08;
}
function applyCharacterPresentation(root,presentation={}){
  const refs=ensurePresentationOverlay(root),preset=resolveCharacterPresentationPreset(presentation),activity=String(presentation?.activity||'idle').toLowerCase();
  const presetChanged=root.userData.characterPresentationPresetId!==preset.id;
  if(presetChanged){
    for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);
    restoreBaseBodyPalette(root);
    const dnaHair=root.getObjectByName('character-dna-hair');if(dnaHair)dnaHair.visible=preset.id==='base';
    if(preset.id==='cook-v3'){
      buildCookV3(refs,preset);updatePresentationBodyPalette(root,preset,root.userData.characterLastSkin||'#f0c6a4');
      root.userData.characterPresentationRole='cook';root.userData.characterPresentationUniform='cook-v3';root.userData.characterOutfitId='kenney-cook-v3';
    }else{
      root.userData.characterPresentationRole=null;root.userData.characterPresentationUniform=null;root.userData.characterOutfitId=null;
    }
    root.userData.characterPresentationPresetId=preset.id;
    root.userData.characterAnimationBlend=preset.animationBlend||.14;
  }
  if(presetChanged||root.userData.characterPresentationActivity!==activity){
    buildActivityProp(refs,preset,activity);root.userData.characterPresentationActivity=activity;
  }
  root.userData.characterPresentationProp=refs.propRightGroup.userData.presentationProp||null;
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
  root.userData.characterLastSkin=t.skin;
  if(root.userData.characterPresentationPresetId==='cook-v3')updatePresentationBodyPalette(root,resolveCharacterPresentationPreset({roleId:'cook',uniformId:'cook-v3'}),t.skin);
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
    const blend=Math.max(.05,Number(root.userData.characterAnimationBlend)||.14);
    if(currentAction&&currentAction!==next)currentAction.fadeOut(blend);
    next.fadeIn(blend);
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
    const root=handle.instance.root,refs=root.userData.characterPresentationOverlay;
    handle.instance.mixer.stopAllAction();
    handle.instance.mixer.uncacheRoot(root);
    if(refs){
      for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);
      refs.cookGeometry?.dispose?.();refs.cookMaterial?.dispose?.();
    }
    root.removeFromParent();
  }
});
