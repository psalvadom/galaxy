import * as THREE from './vendor/three.module.js';

export const CHARACTER_RENDER_STANDARD_VERSION=1;
export const CHARACTER_RENDER_STANDARD=Object.freeze({
  toneMapping:'ACESFilmic',exposure:1.05,shadowType:'PCFSoftShadowMap',
  keyShadow:{desktopMapSize:1024,mobileMapSize:512,labExtent:2.2,gameExtent:6.0,near:.1,far:20,bias:-.00035,normalBias:.018,radius:4,intensity:.45}
});
export const GALAXY_MATERIAL_AUTHORITY=Object.freeze({
  white:Object.freeze({color:'f2f5f2',roughness:[.30,.34],metalness:[.08,.14],clearcoat:[.15,.20]}),
  face:Object.freeze({color:'07161d',roughness:[.16,.20],metalness:[.25,.30],clearcoat:[.30,.40]}),
  eyes:Object.freeze({color:'74efff',roughness:[.25,.32],metalness:[.04,.06]}),
  joint:Object.freeze({color:'c6d1cf',roughness:[.36,.40],metalness:[.10,.16]}),
  jaguarYellow:Object.freeze({color:'d99635',roughness:[.55,.62],metalness:[0,.001]}),
  jaguarCream:Object.freeze({color:'f3e3c2',roughness:[.58,.66],metalness:[0,.001]}),
  jaguarDark:Object.freeze({color:'3b281d',roughness:[.62,.70],metalness:[0,.001]}),
  jaguarFeather:Object.freeze({roughness:[.52,.60],metalness:[0,.001]}),
  jaguarShieldRim:Object.freeze({color:'cda04b',roughness:[.35,.45],metalness:[.10,.20]})
});

export function configureCharacterRenderer(renderer){
  if(!renderer)return null;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=CHARACTER_RENDER_STANDARD.exposure;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  return renderer;
}
export function configureCharacterKeyLight(light,{mobile=false,lab=false}={}){
  if(!light?.shadow)return light;
  const s=CHARACTER_RENDER_STANDARD.keyShadow;
  const size=mobile?s.mobileMapSize:s.desktopMapSize;
  const extent=lab?s.labExtent:s.gameExtent;
  light.castShadow=true;
  light.shadow.mapSize.set(size,size);
  light.shadow.camera.near=s.near;
  light.shadow.camera.far=s.far;
  light.shadow.camera.left=-extent;
  light.shadow.camera.right=extent;
  light.shadow.camera.top=extent;
  light.shadow.camera.bottom=-extent;
  light.shadow.bias=s.bias;
  light.shadow.normalBias=s.normalBias;
  light.shadow.radius=s.radius;
  light.shadow.intensity=s.intensity;
  light.shadow.camera.updateProjectionMatrix();
  return light;
}

export function configureCharacterShadowReceiver(mesh){
  if(mesh?.isMesh)mesh.receiveShadow=true;
  return mesh;
}

export function configureCharacterShadowRoot(root){
  let casters=0,receivers=0;
  root?.traverse?.(node=>{
    if(!(node.isMesh||node.isSkinnedMesh))return;
    node.castShadow=true;
    node.receiveShadow=true;
    casters++;receivers++;
  });
  if(root?.userData){
    root.userData.characterLightingStandardVersion=CHARACTER_RENDER_STANDARD_VERSION;
    root.userData.characterShadowCasterCount=casters;
    root.userData.characterShadowReceiverCount=receivers;
  }
  return {casters,receivers};
}

const round=value=>Number.isFinite(Number(value))?+Number(value).toFixed(4):null;
export function characterMaterialSnapshot(root){
  const seen=new Set(),materials=[];
  root?.traverse?.(node=>{
    if(!(node.isMesh||node.isSkinnedMesh)||!node.material)return;
    for(const material of (Array.isArray(node.material)?node.material:[node.material])){
      if(!material||seen.has(material.uuid))continue;
      seen.add(material.uuid);
      materials.push({name:String(material.name||''),type:String(material.type||''),color:material.color?.getHexString?.()??null,roughness:round(material.roughness),metalness:round(material.metalness),clearcoat:round(material.clearcoat),emissive:material.emissive?.getHexString?.()??null,emissiveIntensity:round(material.emissiveIntensity)});
    }
  });
  return materials;
}

export function characterRenderDiagnostics(renderer,keyLight,root=null){
  const shadow=keyLight?.shadow,s=CHARACTER_RENDER_STANDARD.keyShadow;
  return {
    version:CHARACTER_RENDER_STANDARD_VERSION,
    toneMapping:renderer?.toneMapping===THREE.ACESFilmicToneMapping?'ACESFilmic':String(renderer?.toneMapping??''),
    exposure:round(renderer?.toneMappingExposure),
    outputColorSpace:String(renderer?.outputColorSpace??''),
    shadowMapEnabled:!!renderer?.shadowMap?.enabled,
    shadowType:renderer?.shadowMap?.type===THREE.PCFSoftShadowMap?'PCFSoftShadowMap':String(renderer?.shadowMap?.type??''),
    keyCastShadow:!!keyLight?.castShadow,
    keyShadowMapSize:shadow?[shadow.mapSize.x,shadow.mapSize.y]:null,
    keyShadowBias:round(shadow?.bias),keyShadowNormalBias:round(shadow?.normalBias),keyShadowRadius:round(shadow?.radius),keyShadowIntensity:round(shadow?.intensity),
    authority:{exposure:CHARACTER_RENDER_STANDARD.exposure,bias:s.bias,normalBias:s.normalBias},
    root:root?{
      lightingVersion:root.userData?.characterLightingStandardVersion??null,
      casters:root.userData?.characterShadowCasterCount??0,
      receivers:root.userData?.characterShadowReceiverCount??0,
      materials:characterMaterialSnapshot(root)
    }:null
  };
}
