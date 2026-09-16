import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './character-assets/vendor/utils/SkeletonUtils.js';

globalThis.self=globalThis;
const modelPath='./character-assets/third-party/kenney-mini/character-male-a.glb';
const texturePath='./character-assets/third-party/kenney-mini/Textures/colormap.png';
const sha=path=>crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
assert.equal(sha(modelPath),'77572792bfe2773b715b8cd8e18644b52b3e1f155fe10450254b50f9c364382a');
assert.equal(sha(texturePath),'0d4947d34ff32acf4a359c7f22ca784e057e7e72f622170a9a77b6fc88fdb70e');

const bytes=fs.readFileSync(modelPath);
const arrayBuffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const originalError=console.error;
console.error=()=>{};
const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(arrayBuffer,'',resolve,reject));
console.error=originalError;
assert.ok(gltf.scene);
assert.equal(gltf.animations.length,32);
const clips=new Map(gltf.animations.map(clip=>[clip.name,clip]));
for(const name of ['idle','walk','interact-right'])assert.ok(clips.has(name),`missing animation ${name}`);

let skinned=0,bones=0,vertices=0,triangles=0;
gltf.scene.traverse(node=>{
  if(node.isSkinnedMesh){skinned++;vertices+=node.geometry.attributes.position?.count||0;triangles+=node.geometry.index?node.geometry.index.count/3:(node.geometry.attributes.position?.count||0)/3}
  if(node.isBone)bones++;
});
assert.equal(skinned,2);
assert.equal(bones,7);
assert.equal(vertices,1259);
assert.equal(triangles,723);

const first=cloneSkeleton(gltf.scene),second=cloneSkeleton(gltf.scene);
assert.notEqual(first,second);
const firstBones=[],secondBones=[];
first.traverse(node=>{if(node.isBone)firstBones.push(node)});
second.traverse(node=>{if(node.isBone)secondBones.push(node)});
assert.equal(firstBones.length,7);
assert.equal(secondBones.length,7);
assert.notEqual(firstBones[0],secondBones[0]);

const mixer=new THREE.AnimationMixer(first);
let active=null;
for(const name of ['idle','walk','interact-right']){
  const action=mixer.clipAction(clips.get(name));
  action.reset().play();
  mixer.update(.05);
  assert.equal(action.isRunning(),true,`${name} did not run`);
  if(active&&active!==action)active.stop();
  active=action;
}

const manifest=JSON.parse(fs.readFileSync('./character-assets/manifest.json','utf8'));
assert.equal(manifest.version,1);
assert.equal(manifest.assets[0].license,'CC0-1.0');
assert.equal(manifest.assets[0].commercial_use,true);
assert.equal(manifest.assets[0].model.sha256,sha(modelPath));
assert.equal(manifest.assets[0].texture.sha256,sha(texturePath));

const pipeline=await import('./character-asset-pipeline.js');
assert.equal(pipeline.humanoidCharacterVisualAdapter.mode,'humanoid');
assert.equal(pipeline.humanoidCharacterVisualAdapter.contractVersion,1);
assert.equal(typeof pipeline.humanoidCharacterVisualAdapter.mount,'function');
const originalBodyGeometry=first.getObjectByName('body-mesh').geometry,originalBodyMaterial=first.getObjectByName('body-mesh').material;
const {generateCharacterDNA,customizeCharacterDNA}=await import('./character-contracts.js');
const initialDNA=generateCharacterDNA('42');pipeline.applyHumanoidDNA({root:first},initialDNA);
assert.ok(first.getObjectByName('character-dna-face-features')?.children.length>=4);
assert.equal(first.userData.characterFaceExpression,'NEUTRAL');
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'idle'});
assert.equal(first.userData.characterPresentationRole,'cook');
assert.equal(first.userData.characterPresentationPresetId,'cook-v4');
assert.ok(first.getObjectByName('character-presentation-head')?.children.length>=4);
assert.ok(first.getObjectByName('character-presentation-torso')?.children.length>=12);
assert.ok(first.getObjectByName('character-presentation-arm-left')?.children.length>=1);
assert.equal(first.getObjectByName('character-presentation-leg-left')?.children.length,0);
assert.equal(first.userData.characterPresentationUniform,'cook-v4');
assert.equal(first.userData.characterOutfitId,'kenney-cook-v4');
assert.equal(first.userData.characterPresentationProp,null);
assert.equal(first.getObjectByName('body-mesh')?.material?.vertexColors,true);
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'interact'});
assert.equal(first.userData.characterPresentationProp,'spatula');
assert.equal(first.userData.characterPresentationPropActivity,'interact');
assert.ok(first.getObjectByName('character-presentation-prop-right')?.children.length>=2);
pipeline.applyHumanoidPresentation({root:first},{roleId:null,activity:'idle'});
assert.equal(first.getObjectByName('body-mesh').geometry,originalBodyGeometry);
assert.equal(first.getObjectByName('body-mesh').material,originalBodyMaterial);
assert.equal(first.userData.characterPresentationProp,null);
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'idle'});
assert.equal(first.userData.characterPresentationProp,null);
for(const [role,uniform,prop] of [['waiter','waiter-v1','tray'],['busser','busser-v1','towel'],['dishwasher','dishwasher-v1','dishBrush']]){
  pipeline.applyHumanoidPresentation({root:first},{roleId:role,uniformId:uniform,activity:'interact',emotion:'FELIZ'});
  assert.equal(first.userData.characterPresentationPresetId,uniform);
  assert.equal(first.userData.characterPresentationProp,prop);
  assert.equal(first.userData.characterFaceExpression,'FELIZ');
}
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'idle',emotion:'MOLESTO',emotionLevel:1});
assert.equal(first.userData.characterFaceExpression,'MOLESTO');
assert.equal(first.userData.characterEmotionLevel,1);
assert.ok(first.userData.characterEmotionPose.torsoX>0);
pipeline.applyHumanoidPresentation({root:first},{roleId:'waiter',uniformId:'waiter-v1',activity:'walk',propActivity:'tray',emotion:'NEUTRAL',emotionLevel:2});
assert.equal(first.userData.characterPresentationActivity,'walk');
assert.equal(first.userData.characterPresentationPropActivity,'tray');
assert.equal(first.userData.characterPresentationProp,'tray');
pipeline.applyHumanoidPresentation({root:first},{roleId:'waiter',uniformId:'waiter-v1',activity:'walk',propActivity:'serve',emotion:'NEUTRAL',emotionLevel:2});
assert.equal(first.userData.characterPresentationProp,'plate');
assert.equal(first.userData.characterPresentationCarryPose.stabilize,true);
assert.equal(first.userData.characterPresentationCarryPose.contact,'palm-support');
const serviceContact=first.getObjectByName('character-prop-contact');
assert.ok(serviceContact);assert.ok(first.getObjectByName('character-prop-support-surface'));
assert.equal(serviceContact.position.length(),0); // The dish underside is authored at its contact origin.
assert.equal(first.userData.characterFaceExpression,'NEUTRAL');
assert.equal(first.userData.characterEmotionLevel,2);
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'idle',emotion:'FELIZ',emotionLevel:3});
assert.equal(first.userData.characterFaceExpression,'FELIZ');
assert.equal(first.userData.characterEmotionLevel,3);
assert.ok(first.userData.characterEmotionPose.torsoX<0);
pipeline.applyHumanoidPresentation({root:first},{roleId:'cook',uniformId:'cook-v4',activity:'idle',emotion:'MOLESTO',emotionLevel:1});
assert.equal(pipeline.HUMANOID_SUPPORTED_TRAITS.length,8);
const dna=customizeCharacterDNA(initialDNA,{skin:'#623d2c',hairStyle:'bun',hairColor:'#171412'});
pipeline.applyHumanoidDNA({root:first},dna);
assert.equal(first.getObjectByName('head-mesh').visible,false);
assert.ok(first.getObjectByName('character-dna-head'));
assert.ok(first.getObjectByName('character-dna-face-features')?.children.length>=4);
assert.equal(first.userData.characterFaceExpression,'MOLESTO');
assert.ok(first.getObjectByName('character-dna-hair').children.length>=2);
assert.equal(first.getObjectByName('character-dna-hair').visible,false); // cook hides hair contextually

assert.deepEqual(first.userData.characterDNATraitsApplied,pipeline.HUMANOID_SUPPORTED_TRAITS);

console.log(JSON.stringify({ok:true,asset:manifest.assets[0].id,skinned,bones,vertices,triangles,animations:gltf.animations.length,transitions:['idle','walk','interact-right'],independentInstances:true,dnaTraitsRendered:8,cookPresentationOverlay:true}));
