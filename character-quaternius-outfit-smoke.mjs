import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {QUATERNIUS_COOK_OUTFIT_ID,QUATERNIUS_COOK_OUTFIT_URL} from './character-outfit-quaternius.js';

const root='./character-assets/third-party/quaternius/outfits/male-peasant';
const gltfPath=`${root}/Male_Peasant.gltf`,binPath=`${root}/Male_Peasant.bin`;
const sha=path=>crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const gltf=JSON.parse(fs.readFileSync(gltfPath,'utf8'));
assert.equal(gltf.skins.length,1);
const joints=gltf.skins[0].joints.map(index=>gltf.nodes[index].name);
assert.equal(joints.length,65);
assert.deepEqual(joints.slice(0,7),['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']);
assert.equal(gltf.buffers[0].uri,'Male_Peasant.bin');
assert.equal(fs.existsSync(binPath),true);
assert.equal((gltf.images||[]).length,0);
assert.equal((gltf.textures||[]).length,0);
const meshNames=gltf.meshes.map(mesh=>mesh.name);
for(const name of ['Male_Peasant_Arms','Male_Peasant_Body','Male_Peasant_Feet','Male_Peasant_Legs'])assert.ok(meshNames.includes(name),`missing ${name}`);
const manifest=JSON.parse(fs.readFileSync('./character-assets/manifest.json','utf8'));
const entry=manifest.assets.find(asset=>asset.id===QUATERNIUS_COOK_OUTFIT_ID);
assert.ok(entry);
assert.equal(entry.license,'CC0-1.0');
assert.equal(entry.commercial_use,true);
assert.equal(entry.model.sha256,sha(gltfPath));
assert.equal(entry.model.binary_sha256,sha(binPath));
assert.equal(entry.rig,'65-joint humanoid; same Quaternius Universal rig');
assert.equal(QUATERNIUS_COOK_OUTFIT_URL.endsWith('/Male_Peasant.gltf'),true);

console.log(JSON.stringify({
  ok:true,
  asset:entry.id,
  joints:joints.length,
  parts:meshNames,
  textureDependencies:0,
  runtimeMaterials:true,
  license:entry.license
}));
