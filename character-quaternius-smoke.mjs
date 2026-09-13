import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {GLTFLoader} from './character-assets/vendor/loaders/GLTFLoader.js';
import {prepareQuaterniusAnimationClip,QUATERNIUS_ANIMATION_ALIASES,QUATERNIUS_SUPPORTED_TRAITS,quaterniusCharacterVisualAdapter} from './character-asset-quaternius.js';

globalThis.self=globalThis;
const root='./character-assets/third-party/quaternius';
const basePath=`${root}/base/Superhero_Male_FullBody.gltf`;
const binPath=`${root}/base/Superhero_Male_FullBody.bin`;
const animPath=`${root}/animations/UAL1_Standard.glb`;
const sha=path=>crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');

const base=JSON.parse(fs.readFileSync(basePath,'utf8'));
assert.equal(base.skins.length,1);
const baseJointNames=base.skins[0].joints.map(index=>base.nodes[index].name);
assert.equal(baseJointNames.length,65);
assert.deepEqual(baseJointNames.slice(0,7),['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']);
assert.equal(base.buffers[0].uri,'Superhero_Male_FullBody.bin');
assert.equal(fs.existsSync(binPath),true);
for(const image of base.images||[])assert.equal(fs.existsSync(`${root}/base/${image.uri}`),true,`missing ${image.uri}`);
const bytes=fs.readFileSync(animPath);
const arrayBuffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const library=await new Promise((resolve,reject)=>new GLTFLoader().parse(arrayBuffer,'',resolve,reject));
assert.equal(library.animations.length,43);
const animationNames=new Set(library.animations.map(clip=>clip.name));
for(const name of Object.values(QUATERNIUS_ANIMATION_ALIASES))assert.equal(animationNames.has(name),true,`missing ${name}`);

const libraryJointNames=[];
library.scene.traverse(node=>{if(node.isBone)libraryJointNames.push(node.name)});
assert.equal(libraryJointNames.length,65);
assert.deepEqual(libraryJointNames,baseJointNames);

const prepared=library.animations.map(prepareQuaterniusAnimationClip);
assert.equal(prepared.length,43);
assert.equal(prepared.every(clip=>clip.tracks.every(track=>!track.name.endsWith('.scale'))),true);
assert.equal(prepared.some(clip=>clip.tracks.some(track=>track.name.endsWith('.quaternion'))),true);
assert.equal(QUATERNIUS_SUPPORTED_TRAITS.length,8);
assert.equal(quaterniusCharacterVisualAdapter.contractVersion,1);
assert.equal(quaterniusCharacterVisualAdapter.mode,'humanoid');
assert.equal(quaterniusCharacterVisualAdapter.providerId,'quaternius');
const manifest=JSON.parse(fs.readFileSync('./character-assets/manifest.json','utf8'));
const entry=manifest.assets.find(asset=>asset.id==='quaternius-universal-base-superhero-male-v1');
assert.ok(entry);
assert.equal(entry.license,'CC0-1.0');
assert.equal(entry.commercial_use,true);
assert.equal(entry.model.sha256,sha(basePath));
assert.equal(entry.model.binary_sha256,sha(binPath));
assert.equal(entry.animation_library.sha256,sha(animPath));
assert.equal(entry.animation_library.clips,43);
assert.equal(entry.rig,'65-joint humanoid; exact joint-name match with UAL Standard');
for(const item of entry.textures)assert.equal(item.sha256,sha(`./character-assets/${item.path}`));

console.log(JSON.stringify({
  ok:true,
  asset:entry.id,
  joints:baseJointNames.length,
  animations:library.animations.length,
  requiredAnimations:Object.values(QUATERNIUS_ANIMATION_ALIASES),
  scaleTracksFiltered:true,
  dnaTraits:QUATERNIUS_SUPPORTED_TRAITS.length,
  exactRigMatch:true,
  license:entry.license
}));
