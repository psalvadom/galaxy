import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';

export const AUTHORED_CHARACTER_SCHEMA='seis89.character.asset.v1';
const manifestCache=new Map();
const modelCache=new Map();

const manifestUrlFor=assetId=>new URL(
  `./character-assets/authored/${encodeURIComponent(assetId)}/asset-manifest.json`,
  import.meta.url
);

export function validateAuthoredCharacterManifest(manifest){
  const errors=[];
  if(!manifest||typeof manifest!=='object')errors.push('manifest object required');
  if(manifest?.schema!==AUTHORED_CHARACTER_SCHEMA)errors.push('asset schema mismatch');
  if(!String(manifest?.assetId||'').trim())errors.push('assetId required');
  if(!manifest?.base||typeof manifest.base!=='object')errors.push('base required');
  if(!manifest?.presentations||typeof manifest.presentations!=='object')errors.push('presentations required');
  if(!manifest?.pieces||typeof manifest.pieces!=='object')errors.push('pieces required');
  return {ok:errors.length===0,errors};
}
export async function loadAuthoredCharacterManifest(assetId,{refresh=false}={}){
  const key=String(assetId||'').trim();
  if(!key)return null;
  if(!refresh&&manifestCache.has(key))return manifestCache.get(key);
  const url=manifestUrlFor(key);
  const response=await fetch(url,{cache:'no-store'});
  if(response.status===404){manifestCache.set(key,null);return null}
  if(!response.ok)throw new Error(`character asset manifest HTTP ${response.status}`);
  const manifest=await response.json();
  const check=validateAuthoredCharacterManifest(manifest);
  if(!check.ok)throw new Error(`invalid character asset manifest: ${check.errors.join('; ')}`);
  const hydrated={...manifest,__baseUrl:new URL('./',url).href};
  manifestCache.set(key,hydrated);
  return hydrated;
}

export function authoredPresentationOptions(manifest){
  if(!manifest?.presentations)return [];
  return Object.entries(manifest.presentations).map(([id,preset])=>({
    id,
    label:String(preset?.label||id),
    type:String(preset?.type||'preset')
  }));
}
function findBone(root,name){
  if(!root||!name)return null;
  let found=null;
  root.traverse(node=>{
    if(!found&&node.isBone&&node.name===name)found=node;
  });
  return found;
}

function clearAuthoredGroup(root){
  const previous=root?.getObjectByName?.('AUTHORED_WEARABLES');
  if(previous)previous.removeFromParent();
  const mounted=root?.userData?.characterAuthoredNodes;
  if(Array.isArray(mounted))for(const node of mounted)node?.removeFromParent?.();
  if(root?.userData){
    root.userData.characterAuthoredPresentation=null;
    root.userData.characterAuthoredPieces=[];
    root.userData.characterAuthoredNodes=[];
  }
}

function runtimeBonesByName(root){
  const map=new Map();
  root?.traverse?.(node=>{if(node?.isBone&&node.name&&!map.has(node.name))map.set(node.name,node)});
  return map;
}
function rebindSkinnedNode(node,root,piece){
  const runtimeBones=runtimeBonesByName(root);
  const rebound=[];
  node.traverse?.(child=>{
    if(!child?.isSkinnedMesh||!child.skeleton)return;
    const sourceBones=child.skeleton.bones||[];
    const names=sourceBones.map(bone=>String(bone?.name||''));
    const missing=names.filter(name=>!runtimeBones.has(name));
    if(missing.length)throw new Error(`piece ${piece.id||'?'} missing runtime bones: ${missing.join(', ')}`);
    const bones=names.map(name=>runtimeBones.get(name));
    const inverses=(child.skeleton.boneInverses||[]).map(matrix=>matrix.clone());
    if(inverses.length!==bones.length)throw new Error(`piece ${piece.id||'?'} bone inverse count mismatch`);
    const skeleton=new THREE.Skeleton(bones,inverses);
    child.bind(skeleton,child.bindMatrix.clone());
    child.normalizeSkinWeights?.();
    child.frustumCulled=false;
    rebound.push({mesh:child.name||'SkinnedMesh',bones:names});
  });
  if(!rebound.length)throw new Error(`piece ${piece.id||'?'} attach.mode=skinned requires a SkinnedMesh`);
  node.userData.characterSkinnedRebind={skeletonId:piece.attach?.skeletonId||null,meshes:rebound.length};
  return rebound;
}

function applyTransform(node,spec={}){
  const pos=Array.isArray(spec.position)?spec.position:[0,0,0];
  const rot=Array.isArray(spec.rotationDeg)?spec.rotationDeg:[0,0,0];
  const scale=Array.isArray(spec.scale)?spec.scale:[1,1,1];
  node.position.set(...pos.map(Number));
  node.rotation.set(...rot.map(v=>THREE.MathUtils.degToRad(Number(v)||0)));
  node.scale.set(...scale.map(v=>Number(v)||1));
}
async function loadPieceTemplate(manifest,piece){
  if(!piece.model)throw new Error(`piece ${piece.id||'?'} model required`);
  const url=new URL(String(piece.model),manifest.__baseUrl);
  const revision=String(piece.revision||piece.version||'').trim();
  if(revision)url.searchParams.set('rev',revision);
  const absolute=url.href;
  if(!modelCache.has(absolute)){
    modelCache.set(absolute,new Promise((resolve,reject)=>{
      new GLTFLoader().load(absolute,gltf=>resolve(gltf.scene),undefined,reject);
    }));
  }
  return modelCache.get(absolute);
}

function pieceIdsForPresentation(preset){
  if(Array.isArray(preset?.pieces))return preset.pieces;
  if(preset?.pieces&&typeof preset.pieces==='object')return Object.values(preset.pieces).filter(Boolean);
  return [];
}

export async function applyAuthoredPresentation(root,assetId,presentationId){
  clearAuthoredGroup(root);
  const manifest=await loadAuthoredCharacterManifest(assetId,{refresh:true});
  const preset=manifest?.presentations?.[presentationId];
  if(!manifest||!preset||presentationId==='base')return {applied:false,count:0,presentationId:'base'};

  const group=new THREE.Group();
  group.name='AUTHORED_WEARABLES';
  root.add(group);
  const mounted=[];
  const mountedNodes=[];
  for(const pieceId of pieceIdsForPresentation(preset)){
    const piece=manifest.pieces?.[pieceId];
    if(!piece||piece.status!=='approved'||piece.runtimeReady!==true)continue;
    const template=await loadPieceTemplate(manifest,piece);
    const node=cloneSkeleton(template);
    node.name=`AUTHORED_${pieceId}`;
    applyTransform(node,piece.transform||{});

    const attach=piece.attach||{};
    if(attach.mode==='bone'&&attach.bone){
      const bone=findBone(root,attach.bone);
      if(bone)bone.add(node);else group.add(node);
    }else if(attach.mode==='skinned'){
      const skeletonId=String(attach.skeletonId||manifest.skeletonId||'');
      if(!skeletonId||skeletonId!==String(manifest.skeletonId||''))throw new Error(`piece ${pieceId} skeletonId mismatch`);
      rebindSkinnedNode(node,root,piece);
      group.add(node);
    }else{
      group.add(node);
    }
    mounted.push(pieceId);
    mountedNodes.push(node);
  }

  root.userData.characterAuthoredPresentation={
    assetId,
    presentationId,
    presetId:preset.presetId||presentationId,
    pieces:[...mounted],
    schema:manifest.schema
  };
  root.userData.characterAuthoredPieces=[...mounted];
  root.userData.characterAuthoredNodes=mountedNodes;
  return {applied:true,count:mounted.length,presentationId,pieces:mounted};
}

export function clearAuthoredPresentation(root){
  clearAuthoredGroup(root);
}
