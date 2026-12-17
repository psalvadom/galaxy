import * as THREE from './vendor/three.module.js';
import {captureCharacterHandRig,applyCharacterHandPose,updateCharacterHandProp,buildCharacterHandProp} from './character-hand-props.js?v=1';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';
import {configureCharacterShadowRoot} from './character-render-standard.js?v=1';
import {characterDNAFingerprint,customizeCharacterDNA,validateCharacterDNA} from './character-contracts.js';
import {CHARACTER_VISUAL_ADAPTER_VERSION,validateCharacterVisualMount} from './character-visual-adapter.js?v=3';
import {resolveCharacterPresentationPreset} from './character-presentation-presets.js?v=7';
import {characterEmotionPose,normalizeCharacterEmotion} from './character-emotion.js?v=1';
import {CHARACTER_BASE_AVATAR_ID,CHARACTER_CANONICAL_BODY_OVERRIDES,CHARACTER_HAIR_MODULES,CHARACTER_HEADWEAR_MODULES,CHARACTER_APRON_MODULES,CHARACTER_ACCESSORY_MODULES,CHARACTER_GLOVE_MODULES,characterLookFingerprint,characterLookPalette,resolveCharacterLook} from './character-look.js?v=1';
import {GALAXY_ROBOT_VISUAL_STYLE} from './character-visual-style.js?v=3';
import {CHARACTER_COSTUME_NONE,characterCostumeDefinition} from './character-costume-registry.js?v=1';
import {renderCharacterCostume} from './character-costume-renderer.js?v=7';
import {applyAuthoredPresentation,clearAuthoredPresentation} from './character-authored-library.js?v=4';

export const HUMANOID_ASSET_ID='kenney-mini-character-male-a-v1';
export const HUMANOID_MODEL_URL=new URL('./character-assets/third-party/kenney-mini/character-male-a.glb',import.meta.url).href;
export const RPM_BASE_ASSET_ID='rpm-base-v3-2';
export const RPM_BASE_MODEL_URL=new URL('./character-assets/rpm/rpm-base-v3-2.glb',import.meta.url).href;
export const RPM_BLUEPRINT_URL=new URL('./character-assets/rpm/rpm-canonical-blueprint-v3.json',import.meta.url).href;
export const RPM_CANDIDATE_ASSET_ID='rpm-base-v3-3';
export const RPM_CANDIDATE_MODEL_URL=new URL('./character-assets/rpm/rpm-base-v3-3.glb',import.meta.url).href;
export const RPM_CANDIDATE_BLUEPRINT_URL=new URL('./character-assets/rpm/rpm-canonical-blueprint-v3-3.json',import.meta.url).href;
export const GALAXY_ROBOT_VARIANT_ID='galaxy-robot-v1';
export const GALAXY_PREMIUM_BASE_ASSET_ID='galaxy-robot-premium-base-v1';
export const GALAXY_PREMIUM_BASE_MODEL_URL=new URL('./character-assets/rpm/galaxy-robot-v1-premium-base.glb',import.meta.url).href;
export const GALAXY_PREMIUM_JAGUAR_MODEL_URL=new URL('./character-assets/rpm/galaxy-jaguar-v1-premium-costume.glb',import.meta.url).href;
export const GALAXY_PREMIUM_BASE_FEATURE_KEY='rpmx.character.galaxyPremiumBase.v1';
export const NIM_BASE_ASSET_ID='nim-base-v4';
export const NIM_BASE_MODEL_URL=new URL('./character-assets/rpm/nim-base-v4.glb',import.meta.url).href;
export const NIM_VISUAL_VARIANT_ID='nim-organic-unified-v4';
export const NIM_CANON_ASSET_ID='nim-base-v5-canon-v5';
export const NIM_CANON_MODEL_URL=new URL('./character-assets/rpm/nim-base-v5-canon-v5.glb',import.meta.url).href;
export const NIM_CANON_VISUAL_VARIANT_ID='nim-canon-v5';
export const NIM_GAME_MODEL_URL=new URL('./character-assets/rpm/nim-canon-v5-game.glb?v=2',import.meta.url).href;
let nimGameTemplatePromise=null;
export const HUMANOID_BASE_SCALE=1.05;
export const HUMANOID_SUPPORTED_TRAITS=Object.freeze(['height','shoulders','torso','legs','head','skin','hairStyle','hairColor']);
export const HUMANOID_ANIMATION_ALIASES=Object.freeze({
  idle:'idle',walk:'walk',sprint:'sprint',sit:'sit',pickup:'pick-up',interact:'interact-right'
});

let templatePromise=null,galaxyPremiumJaguarTemplatePromise=null,nimTemplatePromise=null,nimCanonTemplatePromise=null;
const rpmTemplatePromises=new Map();
function loadTemplate(){
  if(!templatePromise){
    templatePromise=new Promise((resolve,reject)=>{
      new GLTFLoader().load(HUMANOID_MODEL_URL,gltf=>resolve(gltf),undefined,reject);
    });
  }
  return templatePromise;
}

export function preloadHumanoidAsset(){return loadTemplate()}
function loadRPMTemplateFor(assetId,modelUrl,blueprintUrl){
  if(!rpmTemplatePromises.has(assetId)){
    const modelPromise=new Promise((resolve,reject)=>new GLTFLoader().load(modelUrl,gltf=>resolve(gltf),undefined,reject));
    const blueprintPromise=fetch(blueprintUrl,{cache:'no-store'}).then(response=>{if(!response.ok)throw new Error(`RPM blueprint HTTP ${response.status}`);return response.json()});
    rpmTemplatePromises.set(assetId,Promise.all([modelPromise,blueprintPromise]).then(([gltf,blueprint])=>{gltf.rpmBlueprint=blueprint;return gltf}));
  }
  return rpmTemplatePromises.get(assetId);
}
function loadRPMTemplate(){return loadRPMTemplateFor(RPM_BASE_ASSET_ID,RPM_BASE_MODEL_URL,RPM_BLUEPRINT_URL)}
function loadRPMCandidateTemplate(){return loadRPMTemplateFor(RPM_CANDIDATE_ASSET_ID,RPM_CANDIDATE_MODEL_URL,RPM_CANDIDATE_BLUEPRINT_URL)}
function loadGalaxyPremiumTemplate(){return loadRPMTemplateFor(GALAXY_PREMIUM_BASE_ASSET_ID,GALAXY_PREMIUM_BASE_MODEL_URL,RPM_CANDIDATE_BLUEPRINT_URL)}
function loadGalaxyPremiumJaguarTemplate(){
  if(!galaxyPremiumJaguarTemplatePromise)galaxyPremiumJaguarTemplatePromise=new Promise((resolve,reject)=>new GLTFLoader().load(GALAXY_PREMIUM_JAGUAR_MODEL_URL,gltf=>resolve(gltf),undefined,reject));
  return galaxyPremiumJaguarTemplatePromise;
}
function loadNimTemplate(){
  if(!nimTemplatePromise)nimTemplatePromise=new Promise((resolve,reject)=>new GLTFLoader().load(NIM_BASE_MODEL_URL,gltf=>resolve(gltf),undefined,reject));
  return nimTemplatePromise;
}
function loadNimCanonTemplate(){
  if(!nimCanonTemplatePromise)nimCanonTemplatePromise=new Promise((resolve,reject)=>new GLTFLoader().load(NIM_CANON_MODEL_URL,gltf=>resolve(gltf),undefined,reject));
  return nimCanonTemplatePromise;
}
export function preloadRPMBaseAsset(){return loadRPMTemplate()}
export function preloadRPMCandidateAsset(){return loadRPMCandidateTemplate()}
export function preloadGalaxyPremiumBaseAsset(){return loadGalaxyPremiumTemplate()}
export function preloadGalaxyPremiumJaguarAsset(){return loadGalaxyPremiumJaguarTemplate()}
export function preloadNimBaseAsset(){return loadNimTemplate()}
export function preloadNimCanonAsset(){return loadNimCanonTemplate()}
export function galaxyPremiumBaseEnabled(storage=globalThis.localStorage,search=globalThis.location?.search||''){
  try{const q=new URLSearchParams(String(search||'')),value=q.get('galaxyPremium');if(value==='1'||value==='true')return true;if(value==='0'||value==='false')return false}catch{}
  try{return storage?.getItem?.(GALAXY_PREMIUM_BASE_FEATURE_KEY)==='true'}catch{return false}
}
function isRPMV2(root){return /^rpm-base-v(?:2|3)/.test(String(root?.userData?.characterAssetId||''))}
function isRPMV3(root){return String(root?.userData?.characterAssetId||'').startsWith('rpm-base-v3')}
function rpmBlueprintMetrics(root){
  const bp=root?.userData?.rpmBlueprint;if(!bp)return null;
  const H=Number(bp.model?.head_unit)||.24,head=bp.head||{},carrier=bp.rig?.carrier_rest_model||{};
  const headCenterY=H*Number(head.center_z||2.18)-Number(carrier.head_head_z||.34325);
  const face=bp.face||{};return {bp,H,headCenterY,headHalfW:H*Number(head.width||1.28)/2,headHalfH:H*Number(head.height||1)/2,headHalfD:H*Number(head.depth||1.05)/2,panelW:H*Number(face.width||head.face_panel_width||.90),panelH:H*Number(face.height||head.face_panel_height||.68),panelD:H*Number(face.surface_offset||head.face_panel_depth||.015)};
}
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
  if(isNimBase(root))return null;
  const cached=root.userData.characterDNAAppearance;if(cached)return cached;
  const headBone=boneByName(root,'head');if(!headBone)return null;
  const sourceHead=root.getObjectByName('head-mesh'),rpm=String(root.userData.characterAssetId||'').startsWith('rpm-base'),rpm2=isRPMV2(root),robot=isGalaxyRobot(root),metrics=rpm2?rpmBlueprintMetrics(root):null;
  const group=new THREE.Group();group.name='character-dna-head';if(isGalaxyPremiumRoot(root))group.rotation.y=Math.PI;
  const skinMaterials=[],faceMaterials=[];let face=null,skinMaterial=null;
  if(rpm2&&sourceHead&&!robot){
    sourceHead.visible=true;sourceHead.traverse(node=>{if(!(node.isMesh||node.isSkinnedMesh)||!node.material)return;const cloneMat=m=>{const c=m.clone();(String(c.name||'').includes('rpm_face')?faceMaterials:skinMaterials).push(c);return c};if(Array.isArray(node.material))node.material=node.material.map(cloneMat);else node.material=cloneMat(node.material)});
  }else{
    if(sourceHead)sourceHead.visible=false;if(rpm&&!robot)group.scale.set(.88,.82,.88);
    if(!robot){skinMaterial=new THREE.MeshStandardMaterial({color:0xf0c6a4,roughness:.92});face=new THREE.Mesh(new THREE.SphereGeometry(rpm?.164:.158,18,12),skinMaterial);face.position.set(0,.16,0);face.scale.set(rpm?1.02:.92,rpm?.91:1,rpm?.96:.92);group.add(face)}
  }
  let panel=null,panelMaterial=null;
  if(rpm&&!isRPMV3(root)){
    panelMaterial=new THREE.MeshStandardMaterial({color:0xf3c9a7,roughness:.94});
    if(rpm2&&metrics){
      panel=new THREE.Mesh(new THREE.CircleGeometry(1,40),panelMaterial);panel.position.set(0,metrics.headCenterY-metrics.H*.03,metrics.headHalfD+metrics.panelD);panel.scale.set(metrics.panelW/2,metrics.panelH/2,1);group.add(panel);
    }else{panel=new THREE.Mesh(new THREE.SphereGeometry(.116,20,12),panelMaterial);panel.position.set(0,.154,.133);panel.scale.set(.90,.76,.07);group.add(panel)}
  }
  const hair=new THREE.Group();hair.name='character-dna-hair';group.add(hair);const features=new THREE.Group();features.name='character-dna-face-features';group.add(features);headBone.add(group);
  const refs={group,face,panel,panelMaterial,hair,features,skinMaterial,skinMaterials,faceMaterials,sourceHead,rpm,rpm2,metrics};root.userData.characterDNAAppearance=refs;return refs;
}

function headProfileShellGeometry(metrics,spec={}){
  const sections=metrics.bp?.cross_sections?.head||[],H=metrics.H,carrier=metrics.bp?.rig?.carrier_rest_model||{},headBase=Number(carrier.head_head_z||.34325),line=Number(spec.hairline_z_h||2.6),scale=Number(spec.shell_scale||1.04),depthScale=Number(spec.depth_scale||scale),exp=Number(spec.exponent||2.1),segments=40;
  const src=sections.filter(sec=>Number(sec.z)>=line).map(sec=>({...sec}));
  if(!src.length)return new THREE.BufferGeometry();
  if(Number(src[0].z)>line&&sections.length>1){
    let lo=null,hi=null;for(let i=0;i<sections.length-1;i++){const a=sections[i],b=sections[i+1];if(Number(a.z)<=line&&Number(b.z)>=line){lo=a;hi=b;break}}
    if(lo&&hi){const t=(line-Number(lo.z))/(Number(hi.z)-Number(lo.z));src.unshift({z:line,width:Number(lo.width)+(Number(hi.width)-Number(lo.width))*t,depth:Number(lo.depth)+(Number(hi.depth)-Number(lo.depth))*t})}
  }
  const vertices=[];const rings=[];
  for(const sec of src){const base=vertices.length/3,r=[];const a=H*Number(sec.width)*scale/2,b=H*Number(sec.depth)*depthScale/2,y=H*Number(sec.z)-headBase;for(let i=0;i<segments;i++){const t=2*Math.PI*i/segments,c=Math.cos(t),q=Math.sin(t),x=a*Math.sign(c||1)*Math.pow(Math.abs(c),2/exp),z=b*Math.sign(q||1)*Math.pow(Math.abs(q),2/exp);vertices.push(x,y,z);r.push(base+i)}rings.push(r)}
  const topSec=src[src.length-1],topY=H*(Number(topSec.z)+Number(spec.top_extra_h||.05))-headBase,top=vertices.length/3;vertices.push(0,topY,0);
  const indices=[];for(let r=0;r<rings.length-1;r++){const a=rings[r],b=rings[r+1];for(let i=0;i<segments;i++){const j=(i+1)%segments;indices.push(a[i],b[j],a[j],a[i],b[i],b[j])}}
  const last=rings[rings.length-1];for(let i=0;i<segments;i++){const j=(i+1)%segments;indices.push(last[i],top,last[j])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

function rebuildHair(refs,style,color){
  if(!refs)return;
  disposeOwnedGroup(refs.hair);
  if(style==='none')return;
  const material=new THREE.MeshStandardMaterial({color,roughness:.86,side:THREE.DoubleSide});
  const add=(geometry,x,y,z,sx=1,sy=1,sz=1)=>{const mesh=new THREE.Mesh(geometry,material.clone());mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);refs.hair.add(mesh);return mesh};
  if(refs.rpm2&&refs.metrics){
    const m=refs.metrics,hair=m.bp?.hair_modules||{},spec=hair[style]||{},y=m.headCenterY+m.H*Number(spec.center_y_offset_h||0),z=0;
    const cap=(cfg=spec,theta=.34)=>m.bp?.cross_sections?.head?.length?add(headProfileShellGeometry(m,cfg),0,0,0):add(new THREE.SphereGeometry(m.headHalfW*Number(cfg.radius_scale||1.06),36,18,0,Math.PI*2,0,Math.PI*Number(cfg.theta_pi||theta)),0,y,z,1,1,Number(cfg.depth_scale||1.04)*m.headHalfD/m.headHalfW);
    const profileCap=(hairline,scale=1.085,depthScale=scale,topExtra=.065,exponent=2.0)=>add(headProfileShellGeometry(m,{hairline_z_h:hairline,shell_scale:scale,depth_scale:depthScale,top_extra_h:topExtra,exponent}),0,0,0);
    if(style==='galaxy-short-flat')profileCap(2.50,1.085,1.085,.055,2.0);
    else if(style==='galaxy-short-rounded')profileCap(2.61,1.09,1.09,.105,1.95);
    else if(style==='galaxy-curly-compact'){
      profileCap(2.54,1.09,1.09,.075,2.0);const R=m.H*.145;for(const [x0,y0,z0,k] of [[-.34,.30,.02,.94],[-.17,.40,-.02,1],[0,.43,-.04,1.04],[.17,.40,-.02,1],[.34,.30,.02,.94],[-.35,.18,.09,.86],[.35,.18,.09,.86]])add(new THREE.SphereGeometry(R*k,14,9),m.H*x0,m.headCenterY+m.H*y0,m.H*z0);
    }else if(style==='galaxy-bun-tucked'){
      profileCap(2.56,1.085,1.085,.065,2.0);add(new THREE.SphereGeometry(m.H*.205,18,12),0,m.headCenterY+m.H*.46,-m.H*.48,1,.92,.88);
    }else if(style==='buzz')cap(spec,.30);
    else if(style==='short'){
      // v3 short hair is a single head-profile shell. Do not add floating forelock blobs:
      // the approved art reads as one continuous cap with an integrated hairline.
      cap(spec,.40);
    }else if(style==='curly'){
      if(spec.hairline_z_h)cap(spec,.42);
      const R=m.H*Number(spec.radius_h||.19),points=Array.isArray(spec.curl_points)?spec.curl_points:[[-.34,.34,.02,1],[-.12,.43,-.02,1.06],[.12,.43,-.02,1.06],[.34,.34,.02,1],[-.38,.18,.12,.92],[.38,.18,.12,.92]];
      for(const [x0,y0,z0,k] of points)add(new THREE.SphereGeometry(R*Number(k||1),14,9),m.H*Number(x0),m.headCenterY+m.H*Number(y0),m.H*Number(z0));
    }else if(style==='bun'){
      cap(spec,.44);add(new THREE.SphereGeometry(m.H*Number(spec.bun_radius_h||.22),16,10),0,m.headCenterY+m.H*Number(spec.bun_y_h||.48),m.H*Number(spec.bun_back_h??-.10));
    }
    return;
  }
  if(style==='buzz')add(new THREE.SphereGeometry(.164,refs.rpm?24:14,refs.rpm?12:8,0,Math.PI*2,0,Math.PI*(refs.rpm?.30:.40)),0,refs.rpm?.192:.165,-(refs.rpm?.006:0),.94,.94,.94);
  else if(style==='short')add(new THREE.SphereGeometry(.168,refs.rpm?24:14,refs.rpm?12:8,0,Math.PI*2,0,Math.PI*(refs.rpm?.38:.46)),0,refs.rpm?.184:.165,-(refs.rpm?.008:0),.96,.96,.96);
  else if(style==='curly'){add(new THREE.SphereGeometry(.154,12,8,0,Math.PI*2,0,Math.PI*.43),0,.168,0,.98,1,.98);for(const [x,z] of [[-.10,-.02],[-.05,-.10],[.03,-.11],[.10,-.03],[.08,.07],[-.07,.08]])add(new THREE.SphereGeometry(.055,8,6),x,.285,z)}
  else if(style==='bun'){add(new THREE.SphereGeometry(.163,14,8,0,Math.PI*2,0,Math.PI*.42),0,.166,0,.96,1,.96);add(new THREE.SphereGeometry(.072,10,7),0,.325,.045)}
}

function faceVariantForKey(key){
  let h=2166136261;
  for(const ch of String(key||'character')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}
  const unit=n=>(((h>>>n)&255)/255)-.5;
  return Object.freeze({eyeSpacing:.052+unit(0)*.010,eyeScale:1+unit(8)*.14,eyeY:.192+unit(16)*.010,browY:.226+unit(4)*.010,noseScale:1+unit(12)*.18,mouthScale:1+unit(20)*.18});
}
function rebuildFaceFeatures(root,refs,skinColor,hairColor,emotion='NEUTRAL',emotionLevel=null,variant=root.userData.characterFaceVariant){
  if(!refs?.features)return;
  disposeOwnedGroup(refs.features);
  const state=normalizeCharacterEmotion(emotion,emotionLevel),mood=state.id,intensity=state.intensity,rpm=isRPMBase(root),rpm2=isRPMV2(root),galaxy=isRPMCandidateV33(root),robot=isGalaxyRobot(root),mouthVisible=robot?GALAXY_ROBOT_VISUAL_STYLE.face.mouthVisible:!galaxy,eyeScale=robot?GALAXY_ROBOT_VISUAL_STYLE.face.eyeScale:(galaxy?1.36:1),eyeSpacingScale=robot?GALAXY_ROBOT_VISUAL_STYLE.face.eyeSpacingScale:(galaxy?1.08:1),happyArc=galaxy&&mood==='FELIZ',eyeShape=happyArc?'happy-arc':robot&&mood==='MOLESTO'?'robot-angry':'vertical';
  const eyeMat=robot?new THREE.MeshStandardMaterial({color:0x74efff,emissive:0x16859c,emissiveIntensity:1.45,roughness:.32,metalness:.08}):new THREE.MeshStandardMaterial({color:0x172126,roughness:.82});
  const browMat=new THREE.MeshStandardMaterial({color:new THREE.Color(hairColor||0x3a281d).lerp(new THREE.Color(0x241a18),.45),roughness:.88});
  const mouthMat=new THREE.MeshStandardMaterial({color:0x5f3633,roughness:.9});
  const v=variant||faceVariantForKey('character');
  if(rpm2&&refs.metrics){
    const m=refs.metrics,face=m.bp?.face||{},panelY=m.headCenterY,spacing=(robot?GALAXY_ROBOT_VISUAL_STYLE.facePlate.eyeSpacing:m.H*Number(face.eye_spacing_h??(m.panelW/m.H*.20)))*eyeSpacingScale;
    const eyeRadius=m.H*Number(face.eye_radius_h??.050),eyeY=robot?GALAXY_ROBOT_VISUAL_STYLE.facePlate.eyeY:panelY+m.H*Number(face.eye_y_offset_h??.08),eyeLift=happyArc?m.H*.010*intensity:0;
    for(const x of [-spacing,spacing]){const z=robot?galaxyHeadSurfaceZ(x,eyeY,GALAXY_ROBOT_VISUAL_STYLE,GALAXY_ROBOT_VISUAL_STYLE.facePlate.eyeSurfaceOffset):m.headHalfD+m.panelD*.70;if(happyArc){const eye=new THREE.Mesh(new THREE.TorusGeometry(eyeRadius*.78*eyeScale,eyeRadius*.14*eyeScale,6,16,Math.PI),eyeMat.clone());eye.name='character-face-eye';eye.position.set(x,eyeY+eyeLift,z);if(robot)eye.rotation.y=x<0?-.12:.12;refs.features.add(eye)}else{const eye=new THREE.Mesh(new THREE.SphereGeometry(eyeRadius,14,9),eyeMat.clone());eye.name='character-face-eye';eye.position.set(x,eyeY,z);eye.scale.set(.58*eyeScale,1.45*eyeScale,robot?.055:.18);if(robot)eye.rotation.y=x<0?-.12:.12;if(robot&&mood==='MOLESTO')eye.rotation.z=x<0?-.28:.28;refs.features.add(eye)}}
    const frontZ=m.headHalfD+m.panelD*.70;if(mood==='MOLESTO'&&!robot)for(const [x,sign] of [[-spacing,1],[spacing,-1]]){const brow=new THREE.Mesh(new THREE.BoxGeometry(m.H*.11,m.H*.018,m.H*.018),browMat.clone());brow.position.set(x,eyeY+m.H*.11,frontZ+m.H*.004);brow.rotation.z=-.20*intensity*sign;refs.features.add(brow)}
    const mouthY=panelY+m.H*Number(face.mouth_y_offset_h??-.20),tilt=mood==='FELIZ'?-0.20*intensity:mood==='MOLESTO'?0.18*intensity:0;
    if(mouthVisible)for(const [x,sign] of [[-m.H*.055,1],[m.H*.055,-1]]){const lip=new THREE.Mesh(new THREE.BoxGeometry(m.H*.11,m.H*.018,m.H*.018),mouthMat.clone());lip.name='character-face-mouth';lip.position.set(x,mouthY,frontZ+m.H*.004);lip.rotation.z=tilt*sign;refs.features.add(lip)}
  }else{
    const eyeEmotionScale=mood==='FELIZ'?1+.055*intensity:mood==='MOLESTO'?1-.045*intensity:1;
    for(const x of [-v.eyeSpacing*eyeSpacingScale,v.eyeSpacing*eyeSpacingScale]){const eye=new THREE.Mesh(new THREE.SphereGeometry(rpm?.022:.014,10,7),eyeMat.clone());eye.name='character-face-eye';eye.position.set(x*(rpm?1.04:1),rpm?v.eyeY-.004:v.eyeY,rpm?.151:.143);eye.scale.set((rpm?.62:.82)*v.eyeScale*eyeEmotionScale*eyeScale,(rpm?1.34:1)*v.eyeScale*eyeEmotionScale*eyeScale,rpm?.28:.38);refs.features.add(eye)}
    const mouthTilt=mood==='FELIZ'?-.17*intensity:mood==='MOLESTO'?.145*intensity:0,mouthY=(rpm?.105:.112)+(mood==='FELIZ'?.003*intensity:mood==='MOLESTO'?-.002*intensity:0);
    if(mouthVisible)for(const [x,sign] of [[-.018,1],[.018,-1]]){const lip=new THREE.Mesh(new THREE.BoxGeometry((rpm?.030:.037)*v.mouthScale,.005,.005),mouthMat.clone());lip.name='character-face-mouth';lip.position.set(x*v.mouthScale,mouthY,rpm?.153:.146);lip.rotation.z=mouthTilt*sign;refs.features.add(lip)}
  }
  root.userData.characterFaceExpression=mood;root.userData.characterEmotionLevel=state.level;root.userData.characterEmotionIntensity=state.intensity;root.userData.characterMouthVisible=mouthVisible;root.userData.characterEyeScale=eyeScale;root.userData.characterEyeSpacingScale=eyeSpacingScale;root.userData.characterEyeShape=eyeShape;
}

function applyDNAAppearance(root,traits,fingerprint){
  const refs=ensureDNAAppearance(root);
  if(!refs)return;
  if(refs.skinMaterial)refs.skinMaterial.color.set(traits.skin);
  for(const material of refs.skinMaterials||[])material.color.set(traits.skin);
  const integratedFaceColor=new THREE.Color(traits.skin).lerp(new THREE.Color(0xffffff),Number(refs.metrics?.bp?.face?.lighten_mix??.10));
  for(const material of refs.faceMaterials||[])material.color.copy(integratedFaceColor);
  if(refs.panelMaterial){const panelColor=new THREE.Color(traits.skin).lerp(new THREE.Color(0xffffff),refs.rpm2?.03:.10);refs.panelMaterial.color.copy(panelColor)}
  const look=isRPMCandidateV33(root)?resolveCharacterLook(root.userData.characterPresentationPresetId||'base',root.userData.characterPresentation?.look||{}):null;
  const hairStyle=isGalaxyRobot(root)?'none':look?(CHARACTER_HAIR_MODULES[look.hairId]?.style||'none'):traits.hairStyle;rebuildHair(refs,hairStyle,traits.hairColor);
  root.userData.characterLastHairColor=traits.hairColor;
  root.userData.characterFaceVariant=faceVariantForKey(isRPMCandidateV33(root)?CHARACTER_BASE_AVATAR_ID:fingerprint);
  rebuildFaceFeatures(root,refs,traits.skin,traits.hairColor,root.userData.characterPresentationEmotion||'NEUTRAL',root.userData.characterPresentationEmotionLevel,root.userData.characterFaceVariant);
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
    propRightGroup:bind(boneByName(root,'hand-right')?'hand-right':'arm-right','character-presentation-prop-right'),
    costumeHeadGroup:bind('head','character-costume-head'),
    costumeTorsoGroup:bind('torso','character-costume-torso'),
    costumeHandLeftGroup:bind(boneByName(root,'hand-left')?'hand-left':'arm-left','character-costume-hand-left'),
    costumeHandRightGroup:bind(boneByName(root,'hand-right')?'hand-right':'arm-right','character-costume-hand-right'),
    costumeLegLeftGroup:bind('leg-left','character-costume-leg-left'),
    costumeLegRightGroup:bind('leg-right','character-costume-leg-right'),
    costumePropLeftGroup:bind(boneByName(root,'hand-left')?'hand-left':'arm-left','character-costume-prop-left')
  };
  if(isGalaxyPremiumRoot(root))for(const group of Object.values(refs))if(group?.isGroup)group.rotation.y=Math.PI;
  if(String(root.userData.characterAssetId||'').startsWith('rpm-base')){
    refs.headGroup.scale.setScalar(.94);
    refs.torsoGroup.scale.setScalar(.92);
    refs.armLeftGroup.scale.setScalar(.90);refs.armRightGroup.scale.setScalar(.90);
    refs.legLeftGroup.scale.setScalar(.90);refs.legRightGroup.scale.setScalar(.90);
    refs.costumeHeadGroup.scale.setScalar(.94);refs.costumeTorsoGroup.scale.setScalar(.92);
    refs.costumeHandLeftGroup.scale.setScalar(.90);refs.costumeHandRightGroup.scale.setScalar(.90);
    refs.costumeLegLeftGroup.scale.setScalar(.90);refs.costumeLegRightGroup.scale.setScalar(.90);refs.costumePropLeftGroup.scale.setScalar(.90);
  }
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
function addFlatTrapezoid(group,topWidth,bottomWidth,height,pos,material){
  const geometry=new THREE.BufferGeometry();
  const h=height/2,vertices=new Float32Array([-
    topWidth/2,h,0, topWidth/2,h,0,
    -bottomWidth/2,-h,0, bottomWidth/2,-h,0
  ]);
  geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));geometry.setIndex([0,2,1,1,2,3]);geometry.computeVertexNormals();
  const mat=material.clone();mat.side=THREE.DoubleSide;
  const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(...pos);group.add(mesh);return mesh;
}
function addTrapezoidPanel(group,topWidth,bottomWidth,height,thickness,pos,material){
  const h=height/2,d=Math.max(.0005,thickness/2),geometry=new THREE.BufferGeometry();
  const vertices=new Float32Array([
    -topWidth/2,h,d, topWidth/2,h,d, -bottomWidth/2,-h,d, bottomWidth/2,-h,d,
    -topWidth/2,h,-d, topWidth/2,h,-d, -bottomWidth/2,-h,-d, bottomWidth/2,-h,-d
  ]);
  geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
  geometry.setIndex([0,2,1,1,2,3, 5,6,4,5,7,6, 4,0,5,5,0,1, 2,6,3,3,6,7, 4,6,0,0,6,2, 1,3,5,5,3,7]);
  geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,material.clone());mesh.position.set(...pos);group.add(mesh);return mesh;
}
function addCurvedProfilePanel(group,rows,thickness,wrap,pos,material,segments=8){
  const d=Math.max(.0005,thickness/2),n=Math.max(4,segments|0),vertices=[],faces=[],last=rows.length-1;
  const idx=(layer,row,i)=>layer*(rows.length*(n+1))+row*(n+1)+i;
  for(let layer=0;layer<2;layer++)for(let row=0;row<rows.length;row++)for(let i=0;i<=n;i++){
    const u=-1+2*i/n;vertices.push(u*rows[row].width/2,rows[row].y,-Math.abs(wrap)*u*u+(layer===0?d:-d));
  }
  for(let row=0;row<last;row++)for(let i=0;i<n;i++){
    const j=i+1;faces.push(idx(0,row,i),idx(0,row+1,i),idx(0,row,j),idx(0,row,j),idx(0,row+1,i),idx(0,row+1,j));
    faces.push(idx(1,row,j),idx(1,row+1,i),idx(1,row,i),idx(1,row+1,j),idx(1,row+1,i),idx(1,row,j));
  }
  for(let i=0;i<n;i++){
    const j=i+1;faces.push(idx(0,0,i),idx(0,0,j),idx(1,0,i),idx(1,0,i),idx(0,0,j),idx(1,0,j));
    faces.push(idx(0,last,j),idx(0,last,i),idx(1,last,i),idx(0,last,j),idx(1,last,i),idx(1,last,j));
  }
  for(let row=0;row<last;row++)for(const i of [0,n]){
    const edge=[idx(0,row,i),idx(1,row,i),idx(0,row+1,i),idx(0,row+1,i),idx(1,row,i),idx(1,row+1,i)];if(i===n)edge.reverse();faces.push(...edge);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(faces);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,material.clone());mesh.position.set(...pos);group.add(mesh);return mesh;
}
function addCurvedTrapezoidPanel(group,topWidth,bottomWidth,height,thickness,wrap,pos,material,segments=8){
  return addCurvedProfilePanel(group,[{y:height/2,width:topWidth},{y:-height/2,width:bottomWidth}],thickness,wrap,pos,material,segments);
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
function paletteColor(preset,key,skinColor){
  if(key==='skin')return new THREE.Color(skinColor);
  const value=preset?.palette?.[key];
  return new THREE.Color(value??skinColor);
}
function isRPMBase(root){return String(root?.userData?.characterAssetId||'').startsWith('rpm-base-')}
function isNimBase(root){const id=String(root?.userData?.characterAssetId||'');return id===NIM_BASE_ASSET_ID||id===NIM_CANON_ASSET_ID}
function isRPMCandidateV33(root){return String(root?.userData?.characterAssetId||'')===RPM_CANDIDATE_ASSET_ID}
function isGalaxyRobot(root){return root?.userData?.characterVisualVariant===GALAXY_ROBOT_VARIANT_ID}
function isGalaxyPremiumRoot(root){return isGalaxyRobot(root)&&root?.userData?.characterPremiumBase===true}
function installGalaxyPremiumJaguarPayload(root,template){
  if(!isGalaxyPremiumRoot(root)||!template?.scene)return false;
  template.scene.updateMatrixWorld(true);const mounted=[],errors=[],local=new THREE.Matrix4(),inv=new THREE.Matrix4();
  template.scene.traverse(source=>{
    if(!source.isMesh||!String(source.name||'').startsWith('PREMIUM_JAGUAR_'))return;
    const binding=source.userData?.rpmxBoneBinding,sourceBone=binding?boneByName(template.scene,binding):null,targetBone=binding?boneByName(root,binding):null;
    if(!binding||!sourceBone||!targetBone){errors.push(`${source.name}:${binding||'unbound'}`);return}
    source.updateWorldMatrix(true,false);sourceBone.updateWorldMatrix(true,false);inv.copy(sourceBone.matrixWorld).invert();local.multiplyMatrices(inv,source.matrixWorld);
    const clone=source.clone(false);clone.geometry=source.geometry;clone.material=Array.isArray(source.material)?source.material.map(m=>m.clone()):source.material?.clone?.()||source.material;
    local.decompose(clone.position,clone.quaternion,clone.scale);clone.visible=false;clone.userData={...source.userData,rpmxPremiumJaguar:true};clone.castShadow=source.castShadow;clone.receiveShadow=source.receiveShadow;targetBone.add(clone);mounted.push(clone);
  });
  root.userData.characterPremiumJaguarMeshes=mounted;root.userData.characterPremiumJaguarMeshCount=mounted.length;root.userData.characterPremiumJaguarSource='blender-glb';
  root.userData.characterPremiumJaguarAvailable=mounted.length>=40&&errors.length===0;root.userData.characterPremiumJaguarError=errors.length?errors.join('; '):null;root.userData.characterPremiumJaguarActive=false;
  return root.userData.characterPremiumJaguarAvailable;
}
function canonicalCandidateDNA(dna){return customizeCharacterDNA(dna,CHARACTER_CANONICAL_BODY_OVERRIDES)}
function rpmRolePalette(preset){
  const base=preset?.palette;if(!base)return base;
  if(preset.id==='cook-v4')return {...base,top:0xf4f1e9,trim:0xe4e4dc,apron:0x174a42,accent:0x2d6a5f,trousers:0x262c31,shoe:0x15191d};
  if(preset.id==='waiter-v1')return {...base,top:0xf1eee6,trim:0xdfe3dd,apron:0x174a42,accent:0x245b52,trousers:0x242a2f,shoe:0x15191d};
  if(preset.id==='busser-v1')return {...base,top:0x315846,trim:0xdfe4dd,apron:0x243f35,accent:0x596e5d,trousers:0x29322f,shoe:0x171b19,prop:0xe6e1d7};
  if(preset.id==='dishwasher-v1')return {...base,top:0x30383b,trim:0xd7d9d4,apron:0xf0eee8,accent:0x2e776c,trousers:0x252b2f,shoe:0x15191d,glove:0x3b9d8f};
  return base;
}
function updateRPMBodyMaterials(root,preset,skinColor){
  const refs=ensurePresentationOverlay(root),body=root.getObjectByName('body-mesh');if(!body||!preset?.palette)return false;
  if(!refs.rpmMaterialRecords){
    refs.rpmMaterialRecords=[];body.traverse(node=>{if(node.isMesh||node.isSkinnedMesh)refs.rpmMaterialRecords.push({mesh:node,original:node.material})});
  }
  const p=rpmRolePalette(preset),resolve=name=>{const n=String(name||'').toLowerCase();return n.includes('shirt')?p.top:n.includes('pants')?p.trousers:n.includes('shoe')?p.shoe:n.includes('hand')?(p.glove??skinColor):skinColor};
  if(refs.rpmPresentationMaterials)for(const m of refs.rpmPresentationMaterials)m?.dispose?.();
  refs.rpmPresentationMaterials=[];
  for(const record of refs.rpmMaterialRecords){const source=record.original;if(!source)continue;const m=source.clone();m.color.set(resolve(source.name));m.roughness=.9;record.mesh.material=m;refs.rpmPresentationMaterials.push(m)}
  return refs.rpmMaterialRecords.length>0;
}
function updatePresentationBodyPalette(root,preset,skinColor){
  if(isRPMBase(root)&&updateRPMBodyMaterials(root,preset,skinColor))return;
  const refs=ensurePresentationOverlay(root),body=ensurePresentationBodyPalette(root,refs);if(!body||!preset?.palette)return;
  const source=refs.bodyOriginalGeometry,position=source.attributes.position,color=refs.presentationGeometry.attributes.color,zones=preset.bodyZones||{};
  for(let i=0;i<position.count;i++){
    const bone=dominantBoneName(body,i),x=position.getX(i),y=position.getY(i);let zone='skin';
    if(bone==='torso')zone=zones.torso||'skin';
    else if(bone==='arm-left'||bone==='arm-right')zone=Math.abs(x)<.232?(zones.upperArm||'skin'):(zones.forearm||'skin');
    else if(bone==='leg-left'||bone==='leg-right')zone=y<.045?(zones.feet||'skin'):(zones.legs||'skin');
    const c=paletteColor(preset,zone,skinColor);color.setXYZ(i,c.r,c.g,c.b);
  }
  color.needsUpdate=true;
}
function restoreBaseBodyPalette(root){
  const refs=root.userData.characterPresentationOverlay,body=root.getObjectByName('body-mesh');
  if(refs?.rpmMaterialRecords){if(refs.rpmPresentationMaterials)for(const m of refs.rpmPresentationMaterials)m?.dispose?.();for(const record of refs.rpmMaterialRecords)record.mesh.material=record.original;refs.rpmPresentationMaterials=null}
  if(body&&refs?.bodyOriginalGeometry){body.geometry=refs.bodyOriginalGeometry;body.material=refs.bodyOriginalMaterial}
}
function hasAttachment(preset,id){return Array.isArray(preset?.attachments)&&preset.attachments.includes(id)}
function buildRPMRoleAttachments(root,refs,preset,p){
  const bp=root?.userData?.rpmBlueprint,all=bp?.presentation_modules,mod=all?.[preset.id];if(!bp||!mod)return;
  const H=Number(bp.model?.head_unit)||.24,carrier=bp.rig?.carrier_rest_model||{},front=H*Number(all.front_offset_h||.42);
  const yHead=z=>H*Number(z)-Number(carrier.head_head_z||.34325),yTorso=z=>H*Number(z)-Number(carrier.torso_head_z||.17625),yArm=z=>H*Number(z)-Number(carrier.arm_head_z||.28775);
  const top=presentationMaterial(p.top,.93),trim=presentationMaterial(p.trim??p.top,.93),apron=presentationMaterial(p.apron??p.top,.91),accent=presentationMaterial(p.accent??p.trim??p.top,.88),button=presentationMaterial(p.button??p.trim??p.top,.84);
  const garment=bp.garment_contract?.apron||{};
  const panel=(topW,bottomW,height,thickness,wrap,pos,material)=>String(garment.shell_type||'').startsWith('curved_')?addCurvedTrapezoidPanel(refs.torsoGroup,topW,bottomW,height,thickness,wrap,pos,material):addTrapezoidPanel(refs.torsoGroup,topW,bottomW,height,thickness,pos,material);
  const box=(group,w,h,y,material=apron,z=front)=>addBox(group,[H*w,H*h,H*.045],[0,y,z],material);
  const belt=(spec)=>box(refs.torsoGroup,spec.width,H?0.055:0.055,yTorso(spec.belt_z),accent);
  const skirt=(spec,material=apron)=>panel(H*(spec.width*.94),H*spec.width,H*spec.height,H*Number(spec.panel_thickness_h||garment.thickness_h||.035),H*Number(spec.curve_wrap_h||garment.curve_wrap_h||0),[0,yTorso(spec.center_z),front+H*.015],material);
  const collar=(z,spec)=>{for(const sign of [-1,1])addBox(refs.torsoGroup,[H*spec.width,H*spec.height,H*.035],[sign*H*spec.gap_x,yTorso(z),front],trim,[0,0,sign*.38])};
  if(preset.id==='cook-v4'){
    const h=mod.chef_hat;const brim=addCylinder(refs.headGroup,H*h.brim_radius,H*h.brim_radius*1.03,H*h.brim_height,[0,yHead(h.brim_z),0],top,24);brim.scale.z=.92;
    for(const x of h.puff_x)addSphere(refs.headGroup,H*h.puff_radius,[H*x,yHead(h.puff_z),0],top,1,.86,.92);
    collar(mod.collar_z,mod.collar_piece);for(const z of mod.buttons_z)for(const sign of [-1,1])addSphere(refs.torsoGroup,H*mod.button.radius,[sign*H*mod.button.x,yTorso(z),front+H*.01],button,.8,.8,.5);
    belt(mod.apron);skirt(mod.apron);box(refs.torsoGroup,mod.apron.pocket_width,mod.apron.pocket_height,yTorso(mod.apron.center_z),accent,front+H*.035);return;
  }
  if(preset.id==='waiter-v1'){
    collar(mod.collar_z,mod.collar_piece);const bow=mod.bow;for(const sign of [-1,1])addBox(refs.torsoGroup,[H*bow.wing_width,H*bow.wing_height,H*.04],[sign*H*bow.gap_x,yTorso(mod.bow_z),front+H*.015],accent,[0,0,sign*.50]);addSphere(refs.torsoGroup,H*bow.knot_radius,[0,yTorso(mod.bow_z),front+H*.02],accent,.85,.85,.55);
    for(const z of mod.buttons_z)addSphere(refs.torsoGroup,H*mod.button.radius,[0,yTorso(z),front+H*.01],button,.75,.75,.45);belt(mod.apron);skirt(mod.apron);return;
  }
  if(preset.id==='busser-v1'){
    collar(mod.collar_z,mod.collar_piece);belt(mod.apron);skirt(mod.apron);const pw=mod.apron.pocket_width,ph=mod.apron.pocket_height;for(const sign of [-1,1])addBox(refs.torsoGroup,[H*pw,H*ph,H*.035],[sign*H*.22,yTorso(mod.apron.center_z),front+H*.03],accent);
    const tw=mod.towel;addBox(refs.torsoGroup,[H*tw.width,H*tw.height,H*.025],[H*tw.x,yTorso(mod.towel_z),front+H*.025],presentationMaterial(p.prop??0xe6e1d7,.94),[0,0,.10]);return;
  }
  if(preset.id==='dishwasher-v1'){
    const c=mod.cap,capMat=presentationMaterial(0x252b2f,.94);
    if(c.shape==='head_profile_shell'){
      // Blueprint coordinates are head-bone local; cancel the legacy overlay scale.
      const headwear=new THREE.Group();headwear.name='rpm-headwear';
      headwear.scale.set(1/refs.headGroup.scale.x,1/refs.headGroup.scale.y,1/refs.headGroup.scale.z);refs.headGroup.add(headwear);
      const crown=new THREE.Mesh(headProfileShellGeometry(rpmBlueprintMetrics(root),{...c,hairline_z_h:c.base_z_h}),capMat.clone());crown.name='rpm-cap-crown';headwear.add(crown);
      addBox(headwear,[H*c.brim_width,H*c.brim_height,H*c.brim_depth],[0,yHead(c.brim_z),H*c.brim_front_h],capMat,[.06,0,0]).name='rpm-cap-brim';
    }else{
      const crown=addSphere(refs.headGroup,H*c.radius,[0,yHead(c.crown_z),0],capMat,1,c.height_scale,1);crown.rotation.x=.02;addBox(refs.headGroup,[H*c.brim_width,H*c.brim_height,H*c.brim_depth],[0,yHead(c.brim_z),H*Number(c.brim_front_h||.38)],capMat,[.06,0,0]);
    }
    const ap=mod.apron,apFront=H*Number(ap.front_offset_h||all.front_offset_h||.42),apThickness=H*Number(ap.panel_thickness_h||garment.thickness_h||.035),apWrap=H*Number(ap.curve_wrap_h||garment.curve_wrap_h||0);const apronRows=[
      {y:yTorso(ap.bib_center_z+ap.bib_height/2),width:H*ap.bib_width*.90},
      {y:yTorso(ap.bib_center_z-ap.bib_height/2),width:H*ap.bib_width},
      {y:yTorso(ap.skirt_center_z+ap.skirt_height/2),width:H*ap.skirt_width*.94},
      {y:yTorso(ap.skirt_center_z-ap.skirt_height/2),width:H*ap.skirt_width}
    ];
    addCurvedProfilePanel(refs.torsoGroup,apronRows,apThickness,apWrap,[0,0,apFront],apron).name='rpm-apron-front';
    addBox(refs.torsoGroup,[H*ap.skirt_width,H*.055,apThickness],[0,yTorso(ap.belt_z),apFront+apThickness],accent);for(const sign of [-1,1])addBox(refs.torsoGroup,[H*Number(ap.strap_width||.055),H*Number(ap.strap_height||.22),apThickness],[sign*H*Number(ap.strap_x||.25),yTorso(ap.strap_center_z||1.76),apFront-H*.015],apron,[0,0,sign*Number(ap.strap_angle||.10)]);
    return;
  }
}
function buildRPMModularLook(root,refs,preset,look,p){
  const bp=root?.userData?.rpmBlueprint,all=bp?.presentation_modules;if(!bp||!all)return;
  const H=Number(bp.model?.head_unit)||.24,carrier=bp.rig?.carrier_rest_model||{},front=H*Number(all.front_offset_h||.42),garment=bp.garment_contract?.apron||{};
  const yHead=z=>H*Number(z)-Number(carrier.head_head_z||.34325),yTorso=z=>H*Number(z)-Number(carrier.torso_head_z||.17625);
  const top=presentationMaterial(p.top,.93),trim=presentationMaterial(p.trim??p.top,.93),apron=presentationMaterial(p.apron??p.top,.91),accent=presentationMaterial(p.accent??p.trim??p.top,.88),button=presentationMaterial(p.button??p.trim??p.top,.84);
  const collar=(spec,z)=>{for(const sign of [-1,1])addBox(refs.torsoGroup,[H*spec.width,H*spec.height,H*.035],[sign*H*spec.gap_x,yTorso(z),front],trim,[0,0,sign*.38])};
  const belt=spec=>addBox(refs.torsoGroup,[H*spec.width,H*.055,H*.045],[0,yTorso(spec.belt_z),front],accent);
  const skirt=spec=>addCurvedTrapezoidPanel(refs.torsoGroup,H*(spec.width*.94),H*spec.width,H*spec.height,H*Number(spec.panel_thickness_h||garment.thickness_h||.035),H*Number(spec.curve_wrap_h||garment.curve_wrap_h||0),[0,yTorso(spec.center_z),front+H*.015],apron);
  const headwear=CHARACTER_HEADWEAR_MODULES[look.headwearId];
  if(headwear?.kind==='chef-hat-v2'){
    const g=new THREE.Group();g.name='rpm-headwear-chef-v2';refs.headGroup.add(g);
    const band=addCylinder(g,H*.53,H*.55,H*.12,[0,yHead(2.98),0],top,28);band.name='rpm-chef-band';band.scale.z=.94;
    const crown=addCylinder(g,H*.58,H*.49,H*.30,[0,yHead(3.18),0],top,28);crown.name='rpm-chef-crown';crown.scale.z=.93;
    const dome=addSphere(g,H*.57,[0,yHead(3.34),0],top,1,.28,.93);dome.name='rpm-chef-dome';
  }else if(headwear?.kind==='dishwasher-cap-v2'){
    const c=all['dishwasher-v1']?.cap;if(c){const g=new THREE.Group();g.name='rpm-headwear-dishwasher-v2';g.scale.set(1/refs.headGroup.scale.x,1/refs.headGroup.scale.y,1/refs.headGroup.scale.z);refs.headGroup.add(g);
      const crown=new THREE.Mesh(headProfileShellGeometry(rpmBlueprintMetrics(root),{...c,hairline_z_h:c.base_z_h}),presentationMaterial(0x252b2f,.94));crown.name='rpm-cap-crown';g.add(crown);
      addBox(g,[H*c.brim_width,H*c.brim_height,H*c.brim_depth],[0,yHead(c.brim_z),H*c.brim_front_h],presentationMaterial(0x252b2f,.94),[.06,0,0]).name='rpm-cap-brim';}
  }
  const apronMod=CHARACTER_APRON_MODULES[look.apronId];
  if(apronMod?.kind==='cook-waist'){const spec=all['cook-v4'].apron;belt(spec);skirt(spec);addBox(refs.torsoGroup,[H*spec.pocket_width,H*spec.pocket_height,H*.045],[0,yTorso(spec.center_z),front+H*.035],accent);}
  else if(apronMod?.kind==='waiter-waist'){const spec=all['waiter-v1'].apron;belt(spec);skirt(spec);}
  else if(apronMod?.kind==='busser-short'){const spec=all['busser-v1'].apron;belt(spec);skirt(spec);for(const sign of [-1,1])addBox(refs.torsoGroup,[H*spec.pocket_width,H*spec.pocket_height,H*.035],[sign*H*.22,yTorso(spec.center_z),front+H*.03],accent);}
  else if(apronMod?.kind==='dishwasher-water'){
    const ap=all['dishwasher-v1'].apron,apFront=H*Number(ap.front_offset_h||all.front_offset_h||.42),th=H*Number(ap.panel_thickness_h||garment.thickness_h||.035),wrap=H*Number(ap.curve_wrap_h||garment.curve_wrap_h||0);
    const rows=[{y:yTorso(ap.bib_center_z+ap.bib_height/2),width:H*ap.bib_width*.90},{y:yTorso(ap.bib_center_z-ap.bib_height/2),width:H*ap.bib_width},{y:yTorso(ap.skirt_center_z+ap.skirt_height/2),width:H*ap.skirt_width*.94},{y:yTorso(ap.skirt_center_z-ap.skirt_height/2),width:H*ap.skirt_width}];
    addCurvedProfilePanel(refs.torsoGroup,rows,th,wrap,[0,0,apFront],apron).name='rpm-apron-front';addBox(refs.torsoGroup,[H*ap.skirt_width,H*.055,th],[0,yTorso(ap.belt_z),apFront+th],accent);
    for(const sign of [-1,1])addBox(refs.torsoGroup,[H*Number(ap.strap_width||.055),H*Number(ap.strap_height||.22),th],[sign*H*Number(ap.strap_x||.25),yTorso(ap.strap_center_z||1.76),apFront-H*.015],apron,[0,0,sign*Number(ap.strap_angle||.10)]);
  }
  const accessory=CHARACTER_ACCESSORY_MODULES[look.accessoryId];
  if(accessory?.kind==='cook-details'){const m=all['cook-v4'];collar(m.collar_piece,m.collar_z);for(const z of m.buttons_z)for(const sign of [-1,1])addSphere(refs.torsoGroup,H*m.button.radius,[sign*H*m.button.x,yTorso(z),front+H*.01],button,.8,.8,.5);}
  else if(accessory?.kind==='waiter-bowtie'){const m=all['waiter-v1'];collar(m.collar_piece,m.collar_z);const b=m.bow;for(const sign of [-1,1])addBox(refs.torsoGroup,[H*b.wing_width,H*b.wing_height,H*.04],[sign*H*b.gap_x,yTorso(m.bow_z),front+H*.015],accent,[0,0,sign*.50]);addSphere(refs.torsoGroup,H*b.knot_radius,[0,yTorso(m.bow_z),front+H*.02],accent,.85,.85,.55);}
  else if(accessory?.kind==='busser-towel'){const m=all['busser-v1'];collar(m.collar_piece,m.collar_z);const tw=m.towel;addBox(refs.torsoGroup,[H*tw.width,H*tw.height,H*.025],[H*tw.x,yTorso(m.towel_z),front+H*.025],presentationMaterial(0xe6e1d7,.94),[0,0,.10]);}
  if(CHARACTER_GLOVE_MODULES[look.glovesId]?.kind==='dishwasher')for(const armGroup of [refs.armLeftGroup,refs.armRightGroup])addCylinder(armGroup,H*.18,H*.18,H*.06,[0,-H*.48,0],presentationMaterial(p.glove,.86),12);
}
function galaxyRobotMaterial(color,roughness=.42,metalness=.12,emissive=0,clearcoat=.12){return new THREE.MeshPhysicalMaterial({color,roughness,metalness,clearcoat,clearcoatRoughness:.08,emissive,emissiveIntensity:emissive?1.15:0})}
function galaxyHeadSurfaceZ(x,y,style=GALAXY_ROBOT_VISUAL_STYLE,offset=0){
  const h=style.head,xr=h.radius*h.scale[0],yr=h.radius*h.scale[1],zr=h.radius*h.scale[2],dy=y-h.positionY;
  const q=1-(x*x)/(xr*xr)-(dy*dy)/(yr*yr);return zr*Math.sqrt(Math.max(0,q))+offset;
}
function galaxyFacePlateGeometry(style=GALAXY_ROBOT_VISUAL_STYLE){
  const f=style.facePlate,segments=48,rings=10,vertices=[0,f.centerY,galaxyHeadSurfaceZ(0,f.centerY,style,f.surfaceOffset)],indices=[];
  for(let r=1;r<=rings;r++){const u=r/rings;for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments,x=Math.cos(a)*f.halfWidth*u,y=f.centerY+Math.sin(a)*f.halfHeight*u;vertices.push(x,y,galaxyHeadSurfaceZ(x,y,style,f.surfaceOffset))}}
  for(let i=0;i<segments;i++)indices.push(0,1+i,1+(i+1)%segments);
  for(let r=2;r<=rings;r++){const inner=1+(r-2)*segments,outer=1+(r-1)*segments;for(let i=0;i<segments;i++){const n=(i+1)%segments,a=inner+i,b=inner+n,c=outer+i,d=outer+n;indices.push(a,c,d,a,d,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function addBoneLink(parent,child,radius,material,name){
  if(!parent||!child)return null;const v=child.position.clone(),len=v.length();if(len<.001)return null;
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*.94,len,12),material.clone());mesh.name=name;mesh.position.copy(v).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());parent.add(mesh);return mesh;
}
function ensureGalaxyRobotShell(root){
  if(!isGalaxyRobot(root))return null;if(root.userData.characterRobotShell)return root.userData.characterRobotShell;
  if(isGalaxyPremiumRoot(root)){
    for(const eyeName of ['PREMIUM_EYE_0','PREMIUM_EYE_1']){const eye=root.getObjectByName(eyeName);if(eye)eye.visible=false}
    const premiumMeshes=[];root.traverse(node=>{if(node.isMesh&&String(node.name||'').startsWith('PREMIUM_')){if(node.material)node.material=Array.isArray(node.material)?node.material.map(m=>m.clone()):node.material.clone();premiumMeshes.push(node)}});
    const refs={groups:[],meshes:premiumMeshes,premium:true};
    const style=GALAXY_ROBOT_VISUAL_STYLE;root.userData.characterRobotVisualProfile={version:style.version,language:style.language,facePlate:{...style.facePlate},face:{...style.face},visor:{...style.facePlate},torso:{...style.torso},detail:{...style.detail},premiumBase:true,source:'blender-glb'};
    root.userData.characterFacePlateIntegrated=true;root.userData.characterRobotShell=refs;root.userData.characterRobotSkeletonPreserved=true;root.userData.characterPremiumBaseSource='blender-glb';return refs;
  }
  const body=root.getObjectByName('body-mesh'),headMesh=root.getObjectByName('head-mesh');if(body)body.visible=false;if(headMesh)headMesh.visible=false;
  const dna=root.userData.characterDNAAppearance;if(dna){if(dna.face)dna.face.visible=false;if(dna.panel)dna.panel.visible=false;if(dna.hair)dna.hair.visible=false}
  const style=GALAXY_ROBOT_VISUAL_STYLE,h=style.head,v=style.facePlate,t=style.torso,l=style.limbs;
  const white=galaxyRobotMaterial(0xf2f5f2,.31,.11,0,.18),dark=galaxyRobotMaterial(0x07161d,.18,.28,0,.36),accent=galaxyRobotMaterial(0x2aa89b,.33,.14,0,.16),joint=galaxyRobotMaterial(0xc6d1cf,.38,.13,0,.08);
  const refs={groups:[],meshes:[]},bind=(boneName,name)=>{const g=new THREE.Group();g.name=name;boneByName(root,boneName)?.add(g);refs.groups.push(g);return g},mesh=(g,geometry,material,name,pos=[0,0,0],scale=[1,1,1])=>{const m=new THREE.Mesh(geometry,material.clone());m.name=name;m.position.set(...pos);m.scale.set(...scale);g.add(m);refs.meshes.push(m);return m};
  const head=bind('head','galaxy-robot-head');
  mesh(head,new THREE.SphereGeometry(h.radius,28,18),white,'robot-head-shell',[0,h.positionY,0],h.scale);
  const facePlate=mesh(head,galaxyFacePlateGeometry(style),dark,'robot-face-plate');facePlate.material.side=THREE.DoubleSide;
  const torso=bind('torso','galaxy-robot-torso');mesh(torso,new THREE.SphereGeometry(t.radius,22,16),white,'robot-torso-shell',[0,t.positionY,0],t.scale);mesh(torso,new THREE.TorusGeometry(.034,.007,8,24),accent,'robot-chest-ring',[0,.050,.137],[1,1,.38]);
  const al=boneByName(root,'arm-left'),ar=boneByName(root,'arm-right'),fl=boneByName(root,'forearm-left'),fr=boneByName(root,'forearm-right'),hl=boneByName(root,'hand-left'),hr=boneByName(root,'hand-right');
  addBoneLink(al,fl,l.upperArmRadius,white,'robot-upper-arm-left');addBoneLink(ar,fr,l.upperArmRadius,white,'robot-upper-arm-right');addBoneLink(fl,hl,l.forearmRadius,white,'robot-forearm-left');addBoneLink(fr,hr,l.forearmRadius,white,'robot-forearm-right');
  for(const [b,n] of [[hl,'left'],[hr,'right']])if(b)mesh(b,new THREE.SphereGeometry(l.handRadius,14,10),joint,`robot-hand-${n}`,[0,-.010,0],[.82,.88,.76]);
  for(const [boneName,label] of [['leg-left','left'],['leg-right','right']]){const g=bind(boneName,`galaxy-robot-leg-${label}`);mesh(g,new THREE.CylinderGeometry(.056,.061,l.legHeight,14),white,`robot-leg-shell-${label}`,[0,-.060,0]);mesh(g,new THREE.SphereGeometry(l.footRadius,16,10),white,`robot-foot-shell-${label}`,[0,-.132,.028],[.92,.54,1.16]);mesh(g,new THREE.SphereGeometry(.048,14,9),dark,`robot-sole-${label}`,[0,-.150,.042],[.92,.24,1.0])}
  root.userData.characterRobotVisualProfile={version:style.version,language:style.language,facePlate:{...style.facePlate},face:{...style.face},visor:{...style.facePlate},torso:{...style.torso},detail:{...style.detail}};root.userData.characterFacePlateIntegrated=true;
  root.userData.characterRobotShell=refs;root.userData.characterRobotSkeletonPreserved=true;return refs;
}
function applyGalaxyRobotRolePalette(root,palette,presetId){
  if(!isGalaxyRobot(root))return;
  const top=new THREE.Color(presetId==='base'?0xf2f5f2:(palette?.top??0xf2f5f2)),accent=new THREE.Color(palette?.accent??0x2aa89b);
  for(const name of ['robot-torso-shell','robot-upper-arm-left','robot-upper-arm-right','PREMIUM_TORSO','PREMIUM_UPPER_ARM_L','PREMIUM_UPPER_ARM_R']){const mesh=root.getObjectByName(name);if(mesh?.material?.color)mesh.material.color.copy(top)}
  for(const name of ['robot-chest-ring','PREMIUM_CHEST_RING']){const ring=root.getObjectByName(name);if(ring?.material?.color)ring.material.color.copy(accent)}
}
function buildRoleAttachments(root,refs,preset){
  if(!preset?.palette)return;
  const p=isRPMBase(root)?rpmRolePalette(preset):preset.palette;
  if(isRPMBase(root)){buildRPMRoleAttachments(root,refs,preset,p);return}
  const top=presentationMaterial(p.top,.93),trim=presentationMaterial(p.trim??p.top,.93),apron=presentationMaterial(p.apron??p.top,.9),accent=presentationMaterial(p.accent??p.trim??p.top,.88),button=presentationMaterial(p.button??p.trim??p.top,.84);
  if(hasAttachment(preset,'chefHat')){
    const brim=addCylinder(refs.headGroup,.128,.134,.030,[0,isRPMBase(root)?.302:.333,0],top,16);brim.scale.z=.92;
    const puffY=isRPMBase(root)?.347:.381;for(const [x,z,s] of [[-.058,0,1],[0,-.003,1.03],[.058,0,1]])addSphere(refs.headGroup,.058,[x,puffY,z],top,s,.86,.90);
  }
  if(hasAttachment(preset,'chefCollar')||hasAttachment(preset,'serviceCollar')){
    addBox(refs.torsoGroup,[.060,.018,.010],[-.032,.148,.111],trim,[0,0,-.42]);
    addBox(refs.torsoGroup,[.060,.018,.010],[.032,.148,.111],trim,[0,0,.42]);
  }
  if(hasAttachment(preset,'chefButtons')||hasAttachment(preset,'serviceButtons'))for(const y of [.094,.050,.006]){
    addSphere(refs.torsoGroup,.007,[-.025,y,.119],button,.80,.80,.50);
    addSphere(refs.torsoGroup,.007,[.025,y,.119],button,.80,.80,.50);
  }
  if(hasAttachment(preset,'apronStraps')&&!(isRPMBase(root)&&preset.id==='cook-v4')){
    addBox(refs.torsoGroup,[.014,.105,.005],[-.050,.091,.136],accent,[0,0,-.17]);
    addBox(refs.torsoGroup,[.014,.105,.005],[.050,.091,.136],accent,[0,0,.17]);
  }
  if(hasAttachment(preset,'apronBib')&&!(isRPMBase(root)&&preset.id==='cook-v4'))addFlatTrapezoid(refs.torsoGroup,.112,.145,.094,[0,.047,.139],apron);
  if(hasAttachment(preset,'apronSkirt')&&!(isRPMBase(root)&&preset.id==='cook-v4')){
    addBox(refs.torsoGroup,[.218,.012,.006],[0,-.006,.138],accent);
    addFlatTrapezoid(refs.torsoGroup,.215,.235,.112,[0,-.070,.139],apron);
    addFlatTrapezoid(refs.torsoGroup,.070,.080,.034,[0,-.072,.143],accent);
  }
  if(isRPMBase(root)&&preset.id==='cook-v4'){
    addBox(refs.torsoGroup,[.235,.014,.008],[0,-.030,.140],accent);
    addFlatTrapezoid(refs.torsoGroup,.228,.242,.095,[0,-.084,.142],apron);
    addFlatTrapezoid(refs.torsoGroup,.074,.082,.032,[0,-.084,.147],accent);
  }
  if(hasAttachment(preset,'cuffs'))for(const armGroup of [refs.armLeftGroup,refs.armRightGroup])addCylinder(armGroup,.056,.054,.012,[0,-.105,0],trim,9);
  if(isRPMBase(root)&&preset.id==='waiter-v1'){
    addBox(refs.torsoGroup,[.050,.028,.012],[-.028,.116,.137],apron,[0,0,-.55]);
    addBox(refs.torsoGroup,[.050,.028,.012],[.028,.116,.137],apron,[0,0,.55]);
    addSphere(refs.torsoGroup,.014,[0,.116,.141],accent,.85,.85,.55);
  }
  if(isRPMBase(root)&&preset.id==='busser-v1'){
    addBox(refs.torsoGroup,[.052,.040,.008],[-.064,-.048,.143],accent);
    addBox(refs.torsoGroup,[.052,.040,.008],[.064,-.048,.143],accent);
  }
  if(isRPMBase(root)&&preset.id==='dishwasher-v1'){
    const capMat=presentationMaterial(p.apron??0x263039,.94);
    const crown=addSphere(refs.headGroup,.118,[0,.300,-.004],capMat,1.0,.62,1.0);crown.rotation.x=.03;
    addBox(refs.headGroup,[.140,.020,.052],[0,.275,.090],capMat,[.08,0,0]);
  }
  if(hasAttachment(preset,'waistApron')){
    addBox(refs.torsoGroup,[.225,.012,.006],[0,-.005,.138],accent);
    addFlatTrapezoid(refs.torsoGroup,.225,.245,.098,[0,-.061,.139],apron);
  }
  if(hasAttachment(preset,'nameTag'))addBox(refs.torsoGroup,[.050,.025,.006],[.065,.080,.131],accent);
  if(hasAttachment(preset,'shortApron')){
    addBox(refs.torsoGroup,[.215,.011,.006],[0,-.006,.138],accent);
    addFlatTrapezoid(refs.torsoGroup,.210,.225,.075,[0,-.050,.139],apron);
  }
  if(hasAttachment(preset,'towelLoop'))addBox(refs.torsoGroup,[.040,.090,.007],[-.105,-.055,.133],accent,[0,0,.10]);
  if(hasAttachment(preset,'waterApron')){
    addFlatTrapezoid(refs.torsoGroup,.145,.165,.120,[0,.028,.139],apron);
    addBox(refs.torsoGroup,[.225,.012,.006],[0,-.038,.138],accent);
    addFlatTrapezoid(refs.torsoGroup,.220,.245,.120,[0,-.105,.139],apron);
  }
  if(hasAttachment(preset,'gloves'))for(const armGroup of [refs.armLeftGroup,refs.armRightGroup])addSphere(armGroup,.058,[0,-.165,0],presentationMaterial(p.glove??0xe6c447,.86),1.0,.88,1.0);
}
function buildActivityProp(root,refs,preset,activity){
  const group=refs.propRightGroup;
  disposeOwnedGroup(group);group.matrixAutoUpdate=true;group.position.set(0,0,0);group.quaternion.identity();group.scale.setScalar(1);
  const prop=preset?.activityProps?.[activity]||null;
  group.userData.presentationProp=prop;
  if(prop)buildCharacterHandProp(root,group,preset,prop);
}
function applyCharacterPresentation(root,presentation={}){
  const refs=ensurePresentationOverlay(root),preset=resolveCharacterPresentationPreset(presentation),activity=String(presentation?.activity||'idle').toLowerCase(),propActivity=String(presentation?.propActivity||activity).toLowerCase();
  const emotion=String(presentation?.emotion||'NEUTRAL').toUpperCase(),modular=isRPMCandidateV33(root);let look=modular?resolveCharacterLook(preset.id,presentation?.look||{}):null;if(look&&isGalaxyRobot(root))look={...look,hairId:'hair-none'};const lookKey=look?characterLookFingerprint(look):null;
  const requestedCostume=isGalaxyRobot(root)?characterCostumeDefinition(presentation?.costumeId||CHARACTER_COSTUME_NONE).id:CHARACTER_COSTUME_NONE;
  const presetChanged=root.userData.characterPresentationPresetId!==preset.id||root.userData.characterLookFingerprint!==lookKey||root.userData.characterCostumeId!==requestedCostume;
  if(presetChanged){
    for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);
    restoreBaseBodyPalette(root);
    const dnaHair=root.getObjectByName('character-dna-hair'),dnaRefs=root.userData.characterDNAAppearance;
    if(modular){
      const hair=CHARACTER_HAIR_MODULES[look.hairId],headwear=CHARACTER_HEADWEAR_MODULES[look.headwearId],palette={...(preset.palette||{}),...characterLookPalette(look)},modularPreset={...preset,id:'modular-look',palette};
      if(dnaRefs)rebuildHair(dnaRefs,isGalaxyRobot(root)?'none':(hair?.style||'none'),root.userData.characterLastHairColor||'#3a281d');
      if(dnaHair)dnaHair.visible=!isGalaxyRobot(root)&&headwear?.hairPolicy!=='hide_hair';
      buildRPMModularLook(root,refs,preset,look,palette);updatePresentationBodyPalette(root,modularPreset,root.userData.characterLastSkin||'#f0c6a4');applyGalaxyRobotRolePalette(root,palette,preset.id);
      root.userData.characterPresentationRole=preset.roleId;root.userData.characterPresentationUniform=preset.uniformId;root.userData.characterOutfitId=`galaxy:${look.topId}:${look.apronId}`;
      root.userData.characterLook=look;root.userData.characterLookFingerprint=lookKey;root.userData.characterBaseAvatarId=look.baseAvatarId;
      if(isGalaxyRobot(root))renderCharacterCostume(root,refs,requestedCostume);
    }else{
      const hideHair=isRPMBase(root)?!!root.userData.rpmBlueprint?.presentation_modules?.[preset.id]?.cap?.covers_hair:!!preset.hideHair;if(dnaHair)dnaHair.visible=!hideHair;
      if(preset.id!=='base'){
        buildRoleAttachments(root,refs,preset);updatePresentationBodyPalette(root,preset,root.userData.characterLastSkin||'#f0c6a4');
        root.userData.characterPresentationRole=preset.roleId;root.userData.characterPresentationUniform=preset.uniformId;root.userData.characterOutfitId=isRPMBase(root)?`rpm-${preset.id}`:preset.outfitId;
      }else{root.userData.characterPresentationRole=null;root.userData.characterPresentationUniform=null;root.userData.characterOutfitId=null}
      root.userData.characterLook=null;root.userData.characterLookFingerprint=null;root.userData.characterBaseAvatarId=null;
    }
    if(!isGalaxyRobot(root)){root.userData.characterCostumeId=CHARACTER_COSTUME_NONE;root.userData.characterCostumeSlots={};root.userData.characterCostumeRenderable=false}
    root.userData.characterPresentationPresetId=preset.id;root.userData.characterAnimationBlend=preset.animationBlend||.14;
  }
  if(presetChanged||root.userData.characterPresentationPropActivity!==propActivity){buildActivityProp(root,refs,preset,propActivity);root.userData.characterPresentationPropActivity=propActivity;}
  root.userData.characterPresentationActivity=activity;
  const emotionState=normalizeCharacterEmotion(emotion,presentation?.emotionLevel);
  if(root.userData.characterPresentationEmotion!==emotionState.id||root.userData.characterPresentationEmotionLevel!==emotionState.level){
    root.userData.characterPresentationEmotion=emotionState.id;root.userData.characterPresentationEmotionLevel=emotionState.level;
    if(isNimBase(root))applyNimEyeExpression(root,emotionState);
    else{const dnaRefs=root.userData.characterDNAAppearance;if(dnaRefs)rebuildFaceFeatures(root,dnaRefs,root.userData.characterLastSkin||'#f0c6a4',root.userData.characterLastHairColor||'#3a281d',emotionState.id,emotionState.level)}
  }
  root.userData.characterEmotionPose=characterEmotionPose(emotionState.id,emotionState.level,activity);
  const prop=refs.propRightGroup.userData.presentationProp||null;root.userData.characterPresentationProp=prop;
  root.userData.characterPresentationCarryPose=prop?(preset?.propCarryPoses?.[prop]||{contact:'grip',stabilize:prop==='towel'}):null;
}

const EMOTION_X_AXIS=new THREE.Vector3(1,0,0),EMOTION_Z_AXIS=new THREE.Vector3(0,0,1),EMOTION_Q=new THREE.Quaternion();
function applyNimEyeExpression(root,state){
  const left=root.getObjectByName('EYE_L'),right=root.getObjectByName('EYE_R');
  if(!left||!right)return;
  for(const eye of [left,right]){
    if(!eye.userData.nimBaseScale)eye.userData.nimBaseScale=eye.scale.clone();
    eye.scale.copy(eye.userData.nimBaseScale);eye.rotation.set(0,0,0);
  }
  const game=root.userData.characterVisualVariant==='nim-canon-v5-game';
  const height=game?'y':'z',tilt=game?'z':'y';
  let shape='vertical';
  if(state.id==='FELIZ'){
    left.scale[height]*=.22;right.scale[height]*=.22;left.scale.x*=1.36;right.scale.x*=1.36;
    left.rotation[tilt]=game ? .32 : -.32;right.rotation[tilt]=-left.rotation[tilt];shape='happy-squint';
  }else if(state.id==='MOLESTO'){
    left.scale[height]*=.74;right.scale[height]*=.74;left.scale.x*=1.05;right.scale.x*=1.05;left.rotation[tilt]=.28;right.rotation[tilt]=-.28;shape='focused-tilt';
  }
  if(game){
    // Turn each eye toward the normal of the curved face.
    for(const eye of [left,right])eye.rotation.set(0,Math.sign(eye.position.x)*.45,eye.rotation.z,'YXZ');
  }
  root.userData.characterFaceExpression=state.id;root.userData.characterEmotionLevel=state.level;root.userData.characterEmotionIntensity=state.intensity;
  root.userData.characterMouthVisible=false;root.userData.characterEyeScale=1;root.userData.characterEyeSpacingScale=1;root.userData.characterEyeShape=shape;root.userData.characterNimEyeState={shape,leftScale:left.scale.toArray(),rightScale:right.scale.toArray(),leftRotationY:left.rotation.y,rightRotationY:right.rotation.y};
}
function applyEmotionBodyLanguage(root){
  const pose=root.userData.characterEmotionPose;if(!pose)return;
  const torso=boneByName(root,'torso'),head=boneByName(root,'head'),left=boneByName(root,'arm-left'),right=boneByName(root,'arm-right');
  if(torso&&Math.abs(pose.torsoX)>.0001){EMOTION_Q.setFromAxisAngle(EMOTION_X_AXIS,pose.torsoX);torso.quaternion.multiply(EMOTION_Q)}
  if(head&&Math.abs(pose.headX)>.0001){EMOTION_Q.setFromAxisAngle(EMOTION_X_AXIS,pose.headX);head.quaternion.multiply(EMOTION_Q)}
  if(left&&Math.abs(pose.armOpen)>.0001){EMOTION_Q.setFromAxisAngle(EMOTION_Z_AXIS,-pose.armOpen);left.quaternion.multiply(EMOTION_Q)}
  if(right&&Math.abs(pose.armOpen)>.0001){EMOTION_Q.setFromAxisAngle(EMOTION_Z_AXIS,pose.armOpen);right.quaternion.multiply(EMOTION_Q)}
}

function applyDNAProportions(root,dna){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  if(isNimBase(root)){
    root.scale.setScalar(1);
    root.userData.characterRenderedProportions={height:1,shoulders:1,torso:1,legs:1,head:1,canon:'nim-base-v4'};
    root.userData.characterDNAFingerprint=characterDNAFingerprint(dna);root.userData.characterDNATraitsApplied=[];root.userData.characterLastSkin='#F4EFE6';
    return;
  }
  const t=dna.traits,rpm=isRPMBase(root),rpm2=isRPMV2(root),towardOne=(value,weight)=>1+(Number(value)-1)*weight,clamp=(value,min,max)=>Math.min(max,Math.max(min,Number(value)||1));
  let height,shoulders,torsoScale,legs,headScale;
  if(rpm2){
    height=clamp(t.height,.95,1.05);shoulders=clamp(t.shoulders,.96,1.04);torsoScale=clamp(t.torso,.96,1.04);legs=clamp(t.legs,.96,1.04);headScale=clamp(t.head,.97,1.03);
  }else{
    height=rpm?towardOne(t.height,.48):t.height;shoulders=rpm?towardOne(t.shoulders,.52):t.shoulders;torsoScale=rpm?towardOne(t.torso,.50):t.torso;legs=rpm?towardOne(t.legs,.52):t.legs;headScale=rpm?towardOne(t.head,.42):t.head;
  }
  const baseScale=rpm2?1:HUMANOID_BASE_SCALE;
  root.scale.set(baseScale,baseScale*height,baseScale);
  const torso=boneByName(root,'torso'),leftLeg=boneByName(root,'leg-left'),rightLeg=boneByName(root,'leg-right'),head=boneByName(root,'head');
  if(torso)torso.scale.set(shoulders,torsoScale,1);
  if(leftLeg)leftLeg.scale.y=legs;if(rightLeg)rightLeg.scale.y=legs;if(head)head.scale.setScalar(headScale);
  root.userData.characterRenderedProportions={height,shoulders,torso:torsoScale,legs,head:headScale,blueprint:rpm2?(root.userData.rpmBlueprint?.schema||null):null};
  const fingerprint=characterDNAFingerprint(dna);applyDNAAppearance(root,t,fingerprint);root.userData.characterLastSkin=t.skin;
  const activePreset=resolveCharacterPresentationPreset({uniformId:root.userData.characterPresentationPresetId});
  if(activePreset.id!=='base'){const look=isRPMCandidateV33(root)?resolveCharacterLook(activePreset.id,root.userData.characterPresentation?.look||{}):null,palettePreset=look?{...activePreset,id:'modular-look',palette:{...(activePreset.palette||{}),...characterLookPalette(look)}}:activePreset;updatePresentationBodyPalette(root,palettePreset,t.skin)}
  root.userData.characterDNAFingerprint=fingerprint;root.userData.characterDNATraitsApplied=[...HUMANOID_SUPPORTED_TRAITS];
}

function clipByAlias(clips,alias){
  const name=HUMANOID_ANIMATION_ALIASES[alias]||alias;
  return clips.find(clip=>clip.name===name)||null;
}
function retargetRPMArmClips(clips,contract,poses){
  if(!contract?.rotation_reference_clip)return clips;
  const reference=clips.find(clip=>clip.name===contract.rotation_reference_clip),corrections=new Map();
  if(!reference)throw new Error('RPM arm reference clip is missing');
  for(const [bone,{rest}] of poses){
    if(!['arm-left','arm-right'].includes(bone.name))continue;
    const name=bone.name+'.quaternion',track=reference.tracks.find(track=>track.name===name);
    if(!track)throw new Error('RPM arm reference rotation is missing: '+bone.name);
    corrections.set(name,new THREE.Quaternion().fromArray(track.values).normalize().invert().multiply(rest.quaternion));
  }
  return clips.map(source=>{
    const clip=source.clone(),rotation=new THREE.Quaternion();
    for(const track of clip.tracks){const correction=corrections.get(track.name);if(!correction)continue;
      for(let offset=0;offset<track.values.length;offset+=4)rotation.fromArray(track.values,offset).multiply(correction).normalize().toArray(track.values,offset);
    }
    return clip;
  });
}
async function createInstanceFromTemplate(template,assetId,{dna,presentation=null,visualVariant=null,premiumBase=false,premiumCostumeTemplate=null,premiumCostumeError=null,idlePhase=0,reduced=false}={}){
  const root=cloneSkeleton(template.scene);
  root.name='character-humanoid-visual';root.userData.characterAssetId=assetId;if(visualVariant)root.userData.characterVisualVariant=visualVariant;if(premiumBase){root.userData.characterPremiumBase=true;root.userData.characterPremiumBaseVersion=1;root.userData.characterPremiumBaseSource='blender-glb';root.rotation.y=Math.PI}
  root.userData.characterPresentation=presentation;
  if(template.rpmBlueprint)root.userData.rpmBlueprint=template.rpmBlueprint;
  captureCharacterHandRig(root);
  // The mixer owns the raw animation pose; DNA and presentation never feed back into it.
  const poses=new Map(),copyPose=node=>({position:node.position.clone(),quaternion:node.quaternion.clone(),scale:node.scale.clone()});
  root.traverse(bone=>{if(bone.isBone)poses.set(bone,{rest:copyPose(bone),animated:copyPose(bone),dnaScale:new THREE.Vector3(1,1,1)})});
  const restorePose=key=>{for(const [bone,state] of poses){const pose=state[key];bone.position.copy(pose.position);bone.quaternion.copy(pose.quaternion);bone.scale.copy(pose.scale)}};
  const captureAnimation=()=>{for(const [bone,{animated}] of poses){animated.position.copy(bone.position);animated.quaternion.copy(bone.quaternion);animated.scale.copy(bone.scale)}};
  const captureDNA=()=>{for(const [bone,state] of poses)state.dnaScale.copy(bone.scale).divide(state.rest.scale)};
  const armMotion=root.userData.rpmBlueprint?.motion_contract?.arm_chain||null,armPivots=new Map();
  if(armMotion?.fixed_visual_pivot&&!isGalaxyPremiumRoot(root)){
    const bp=root.userData.rpmBlueprint,section=bp.arm_parts.skin_sections[0],H=bp.model.head_unit,body=root.getObjectByName('body-mesh');
    root.updateMatrixWorld(true);
    for(const [name,sign] of [['arm-left',1],['arm-right',-1]]){
      const bone=boneByName(root,name),world=body.localToWorld(new THREE.Vector3(sign*H*section.center_x,H*section.z,0));
      armPivots.set(bone,{local:bone.worldToLocal(world.clone()),parent:bone.parent.worldToLocal(world.clone())});
    }
  }
  applyDNAProportions(root,dna);captureDNA();if(isGalaxyRobot(root))ensureGalaxyRobotShell(root);
  if(isGalaxyPremiumRoot(root)){if(premiumCostumeTemplate)installGalaxyPremiumJaguarPayload(root,premiumCostumeTemplate);else{root.userData.characterPremiumJaguarAvailable=false;root.userData.characterPremiumJaguarMeshCount=0;root.userData.characterPremiumJaguarSource=null;root.userData.characterPremiumJaguarError=premiumCostumeError?String(premiumCostumeError?.message||premiumCostumeError):'premium Jaguar payload unavailable';root.userData.characterPremiumJaguarActive=false}}
  applyCharacterPresentation(root,presentation);restorePose('animated');
  const clips=retargetRPMArmClips(template.animations||[],armMotion,poses),mixer=new THREE.AnimationMixer(root);
  const armBlendQ=new THREE.Quaternion(),pivotOffset=new THREE.Vector3();
  const applyRPMArmChainContract=alias=>{
    if(!armMotion)return;
    const swing=Math.min(1,Math.max(0,Number(armMotion.walk_rotation_scale??.58)));
    for(const name of ['arm-left','arm-right']){
      const bone=boneByName(root,name),base=bone?poses.get(bone)?.rest:null;if(!base)continue;
      bone.position.copy(base.position);
      if(alias==='walk'){armBlendQ.copy(bone.quaternion);bone.quaternion.copy(base.quaternion).slerp(armBlendQ,swing)}
    }
  };
  let currentAction=null,currentAlias=null;
  const composePresentation=()=>{
    for(const [bone,state] of poses)bone.scale.multiply(state.dnaScale);
    applyRPMArmChainContract(currentAlias);applyEmotionBodyLanguage(root);applyCharacterHandPose(root);
    // Keep the visual upper-arm anchor inside the torso-owned sleeve after every layer.
    // The carrier's original joint is lower than the RPM shoulder; this is a fixed pivot,
    // not free animation translation. All clips/roles share the same constraint.
    for(const [bone,pivot] of armPivots){pivotOffset.copy(pivot.local).multiply(bone.scale).applyQuaternion(bone.quaternion);bone.position.copy(pivot.parent).sub(pivotOffset)}
    updateCharacterHandProp(root);
  };
  const play=alias=>{
    if(alias===currentAlias)return true;
    if((isRPMV2(root)||isNimBase(root))&&visualVariant!=='nim-canon-v5-game'&&alias==='idle'){
      restorePose('animated');mixer.stopAllAction();restorePose('rest');captureAnimation();currentAction=null;currentAlias='idle';composePresentation();return true;
    }
    const clip=clipByAlias(clips,alias);if(!clip)return false;
    // PropertyMixer captures original values when an action starts. Supply unlayered values.
    restorePose('animated');const next=mixer.clipAction(clip);next.reset().play();
    if(visualVariant==='nim-canon-v5-game'&&alias==='idle'){
      next.time=idlePhase*clip.duration;
      next.timeScale=reduced?0:1;
    }
    const blend=Math.max(.05,Number(root.userData.characterAnimationBlend)||.14);
    if(currentAction&&currentAction!==next)currentAction.fadeOut(blend);
    next.fadeIn(blend);currentAction=next;currentAlias=alias;composePresentation();return true;
  };
  const tick=dt=>{
    // Restore the prior raw sample, not rest pose: Three may skip unchanged track values.
    restorePose('animated');mixer.update(Math.max(0,Number(dt)||0));
    if(isRPMV2(root)&&currentAlias==='idle')restorePose('rest');
    captureAnimation();composePresentation();
  };
  const updateDNA=nextDNA=>{
    restorePose('rest');applyDNAProportions(root,nextDNA);captureDNA();restorePose('animated');composePresentation();
  };
  play('idle');
  if(isGalaxyRobot(root)||isNimBase(root))configureCharacterShadowRoot(root);
  return {root,mixer,clips,play,tick,updateDNA,get animation(){return currentAlias}};
}
export async function createHumanoidInstance(options={}){return createInstanceFromTemplate(await loadTemplate(),HUMANOID_ASSET_ID,options)}
export async function createRPMBaseInstance(options={}){return createInstanceFromTemplate(await loadRPMTemplate(),RPM_BASE_ASSET_ID,options)}
export async function createRPMCandidateInstance(options={}){const dna=canonicalCandidateDNA(options.dna);return createInstanceFromTemplate(await loadRPMCandidateTemplate(),RPM_CANDIDATE_ASSET_ID,{...options,dna})}
export async function createNimInstance(options={}){
  const instance=await createInstanceFromTemplate(await loadNimTemplate(),NIM_BASE_ASSET_ID,{...options,visualVariant:NIM_VISUAL_VARIANT_ID});
  instance.root.rotation.y=Math.PI;instance.root.userData.characterNimCanon=true;instance.root.userData.characterNimVersion=4;instance.root.userData.characterSkeletonPreserved=true;
  return instance;
}
export async function createNimCanonInstance(options={}){
  const instance=await createInstanceFromTemplate(await loadNimCanonTemplate(),NIM_CANON_ASSET_ID,{...options,visualVariant:NIM_CANON_VISUAL_VARIANT_ID});
  instance.root.rotation.y=Math.PI;instance.root.userData.characterNimCanon=true;instance.root.userData.characterNimVersion=5;instance.root.userData.characterNimRuntimeRevision='v5';instance.root.userData.characterSkeletonPreserved=true;instance.root.userData.characterAuthoringBase='base_v1';
  return instance;
}
export async function createNimGameInstance(options={}){
  if(!nimGameTemplatePromise)nimGameTemplatePromise=Promise.all([
    new GLTFLoader().loadAsync(NIM_GAME_MODEL_URL),
    import('./nim-game-motion.js?v=2')
  ]).then(([template,{buildNimGameClips}])=>({
    ...template,animations:buildNimGameClips(template.scene,template.animations)
  })).catch(error=>{nimGameTemplatePromise=null;throw error});
  const instance=await createInstanceFromTemplate(await nimGameTemplatePromise,NIM_CANON_ASSET_ID,{...options,visualVariant:'nim-canon-v5-game'});
  // Runtime NIM faces +Z, the forward vector used by the restaurant actor.
  instance.root.userData.characterNimCanon=true;
  instance.root.userData.characterNimVersion=5;
  instance.root.userData.characterNimRuntimeRevision='v5-game';
  instance.root.userData.characterSkeletonPreserved=true;
  return instance;
}
export async function createGalaxyRobotInstance(options={}){
  const dna=canonicalCandidateDNA(options.dna),premiumRequested=options.premiumBase??galaxyPremiumBaseEnabled(options.storage,options.search);
  if(premiumRequested){
    try{
      const premiumTemplate=await loadGalaxyPremiumTemplate();let premiumCostumeTemplate=null,premiumCostumeError=null;
      try{premiumCostumeTemplate=await loadGalaxyPremiumJaguarTemplate()}catch(error){premiumCostumeError=error}
      const instance=await createInstanceFromTemplate(premiumTemplate,RPM_CANDIDATE_ASSET_ID,{...options,dna,visualVariant:GALAXY_ROBOT_VARIANT_ID,premiumBase:true,premiumCostumeTemplate,premiumCostumeError});instance.root.userData.characterPremiumBaseRequested=true;instance.root.userData.characterPremiumBaseFallback=false;return instance;
    }catch(error){const instance=await createInstanceFromTemplate(await loadRPMCandidateTemplate(),RPM_CANDIDATE_ASSET_ID,{...options,dna,visualVariant:GALAXY_ROBOT_VARIANT_ID,premiumBase:false});instance.root.userData.characterPremiumBaseRequested=true;instance.root.userData.characterPremiumBase=false;instance.root.userData.characterPremiumBaseFallback=true;instance.root.userData.characterPremiumBaseSource=null;instance.root.userData.characterPremiumBaseError=String(error?.message||error);return instance}
  }
  const instance=await createInstanceFromTemplate(await loadRPMCandidateTemplate(),RPM_CANDIDATE_ASSET_ID,{...options,dna,visualVariant:GALAXY_ROBOT_VARIANT_ID,premiumBase:false});instance.root.userData.characterPremiumBaseRequested=false;instance.root.userData.characterPremiumBase=false;instance.root.userData.characterPremiumBaseFallback=false;return instance;
}

export function applyHumanoidDNA(instance,dna){
  if(!instance?.root)throw new Error('humanoid instance required');
  const next=isRPMCandidateV33(instance.root)?canonicalCandidateDNA(dna):dna;if(instance.updateDNA)instance.updateDNA(next);else applyDNAProportions(instance.root,next);
  return instance;
}
export function applyHumanoidPresentation(instance,presentation={}){
  if(!instance?.root)throw new Error('humanoid instance required');
  instance.root.userData.characterPresentation=presentation;
  applyCharacterPresentation(instance.root,presentation);
  return instance;
}

function nimAuthoredPresentationId(presentation={}){
  const costume=String(presentation.costumeId||'').toLowerCase();
  if(presentation.costumeExplicit===true){
    for(const id of ['jaguar','rain','explorer','player','tourist','inspector','delivery','local']){
      if(costume.includes(id))return id;
    }
  }
  const role=String(presentation.roleId||'').toLowerCase();
  const uniform=String(presentation.uniformId||'').toLowerCase();
  const raw=role||uniform;
  if(raw.startsWith('cook'))return 'cook';
  if(raw.startsWith('waiter'))return 'waiter';
  if(raw.startsWith('busser'))return 'cleaner';
  if(raw.startsWith('dishwasher'))return 'cleaner';
  if(raw.startsWith('cleaner'))return 'cleaner';
  if(raw.startsWith('hostess'))return 'hostess';
  if(raw.startsWith('cashier'))return 'cashier';
  if(raw.startsWith('local'))return 'local';
  if(raw.startsWith('rain'))return 'rain';
  if(raw.startsWith('explorer'))return 'explorer';
  if(raw.startsWith('player'))return 'player';
  if(raw.startsWith('tourist'))return 'tourist';
  if(raw.startsWith('inspector'))return 'inspector';
  if(raw.startsWith('delivery'))return 'delivery';
  return 'base';
}
function nimBodyPresentation(presentation={}){
  return {...presentation,roleId:null,uniformId:null,costumeId:null,propActivity:'idle',look:null};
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

export const nimCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,
  mode:'humanoid',providerId:'nim',
  async mount(input){
    const check=validateCharacterVisualMount(input);if(!check.ok)throw new Error(check.errors.join('; '));
    const bodyPresentation=nimBodyPresentation(input.presentation);
    const instance=await createNimInstance({dna:input.dna,presentation:bodyPresentation});
    input.actorRoot.add(instance.root);
    const authoredPresentationId=nimAuthoredPresentationId(input.presentation);
    await applyAuthoredPresentation(instance.root,'nim',authoredPresentationId);
    instance.root.userData.characterNimRuntime=true;
    instance.root.userData.characterNimAuthoredPresentation=authoredPresentationId;
    return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:input.dna,presentation:input.presentation,authoredPresentationId};
  },
  update(handle,{dna=null,presentation=null}={}){
    if(!handle?.instance)throw new Error('nim handle required');
    if(dna){applyHumanoidDNA(handle.instance,dna);handle.dna=dna}
    if(presentation){
      handle.presentation=presentation;
      applyHumanoidPresentation(handle.instance,nimBodyPresentation(presentation));
      const activity=String(presentation.activity||'idle').toLowerCase();
      handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?activity:'idle');
      const nextId=nimAuthoredPresentationId(presentation);
      if(nextId!==handle.authoredPresentationId){
        handle.authoredPresentationId=nextId;
        handle.instance.root.userData.characterNimAuthoredPresentation=nextId;
        handle.pendingAuthored=applyAuthoredPresentation(handle.instance.root,'nim',nextId).catch(error=>{handle.error=error});
      }
    }
  },
  tick(handle,dt){handle?.instance?.tick?.(dt)},
  dispose(handle){
    if(!handle?.instance)return;
    clearAuthoredPresentation(handle.instance.root);
    const root=handle.instance.root,refs=root.userData.characterPresentationOverlay;
    handle.instance.mixer.stopAllAction();handle.instance.mixer.uncacheRoot(root);
    if(refs)for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);
    root.removeFromParent();
  }
});

export const rpmCandidateCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,
  mode:'humanoid',providerId:'rpm33',
  async mount(input){
    const check=validateCharacterVisualMount(input);if(!check.ok)throw new Error(check.errors.join('; '));
    const instance=await createRPMCandidateInstance({dna:input.dna,presentation:input.presentation});input.actorRoot.add(instance.root);
    return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:canonicalCandidateDNA(input.dna),presentation:input.presentation};
  },
  update(handle,{dna=null,presentation=null}={}){
    if(!handle?.instance)throw new Error('rpm33 handle required');
    if(dna){const next=canonicalCandidateDNA(dna);applyHumanoidDNA(handle.instance,next);handle.dna=next}
    if(presentation){handle.presentation=presentation;applyHumanoidPresentation(handle.instance,presentation);const activity=String(presentation.activity||'idle').toLowerCase();handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?activity:'idle')}
  },
  tick(handle,dt){handle?.instance?.tick?.(dt)},
  dispose(handle){
    if(!handle?.instance)return;const root=handle.instance.root,refs=root.userData.characterPresentationOverlay;handle.instance.mixer.stopAllAction();handle.instance.mixer.uncacheRoot(root);
    if(refs)for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);root.removeFromParent();
  }
});

export const galaxyRobotCharacterVisualAdapter=Object.freeze({
  contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,mode:'humanoid',providerId:'rpm34',
  async mount(input){const check=validateCharacterVisualMount(input);if(!check.ok)throw new Error(check.errors.join('; '));const instance=await createGalaxyRobotInstance({dna:input.dna,presentation:input.presentation,storage:input.storage});input.actorRoot.add(instance.root);return {actorRoot:input.actorRoot,characterId:String(input.characterId),instance,dna:canonicalCandidateDNA(input.dna),presentation:input.presentation}},
  update(handle,{dna=null,presentation=null}={}){if(!handle?.instance)throw new Error('rpm34 handle required');if(dna){const next=canonicalCandidateDNA(dna);applyHumanoidDNA(handle.instance,next);handle.dna=next}if(presentation){handle.presentation=presentation;applyHumanoidPresentation(handle.instance,presentation);const activity=String(presentation.activity||'idle').toLowerCase();handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?activity:'idle')}},
  tick(handle,dt){handle?.instance?.tick?.(dt)},
  dispose(handle){if(!handle?.instance)return;const root=handle.instance.root,refs=root.userData.characterPresentationOverlay;handle.instance.mixer.stopAllAction();handle.instance.mixer.uncacheRoot(root);if(refs)for(const [key,group] of Object.entries(refs))if(key.endsWith('Group'))disposeOwnedGroup(group);for(const group of root.userData.characterRobotShell?.groups||[])disposeOwnedGroup(group);if(root.userData.characterRobotShell?.premium)for(const mesh of root.userData.characterRobotShell.meshes||[]){const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials)material?.dispose?.()}for(const mesh of root.userData.characterPremiumJaguarMeshes||[]){const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials)material?.dispose?.()}root.removeFromParent()}
});
