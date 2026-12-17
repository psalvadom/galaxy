import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from './vendor/three.module.js';
import {yumKaaxNimAdapter as adapter} from './yum-kaax-nim-wardrobe.js';
import {generateCharacterDNA} from './character-contracts.js';
const file=readFileSync(new URL('./character-assets/rpm/nim-canon-v5-game.glb',import.meta.url));
assert.equal(file.toString('ascii',0,4),'glTF');
assert.equal(file.readUInt32LE(4),2);
assert.equal(file.readUInt32LE(8),file.length);
const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
assert.equal(json.skins.length,1);
const joints=json.skins[0].joints.map(i=>json.nodes[i].name);
for(const bone of ['root','torso','head','leg-left','leg-right','arm-left','arm-right','forearm-left','forearm-right','hand-left','hand-right'])assert.ok(joints.includes(bone),bone);
for(const name of ['idle','walk','sit','interact-right'])assert.ok(json.animations.some(a=>a.name===name),name);
assert.ok(json.nodes.some(n=>n.name==='EYE_L'));assert.ok(json.nodes.some(n=>n.name==='EYE_R'));
assert.ok(file.length<1500000,'runtime model size');
const body=json.meshes.find(m=>m.name==='NIM_CANON_BODY_V1');
assert.ok(body);
assert.ok(json.accessors[body.primitives[0].indices].count/3<25000);
console.log('NIM v5 runtime GLB: rig, eyes, animations and size verified');

// Exercise the same GLB loader and mounting path as the studio, without a server.
globalThis.ProgressEvent ??= class { constructor(type,init){Object.assign(this,init,{type})} };
globalThis.fetch=async request=>{
  const url=new URL(request.url??request);
  assert.equal(url.pathname,new URL('./character-assets/rpm/nim-canon-v5-game.glb',import.meta.url).pathname);
  return new Response(file,{headers:{'Content-Type':'model/gltf-binary'}});
};
const actorRoot=new THREE.Group(),dna=generateCharacterDNA(42);
const v=new THREE.Vector3();
const position=n=>n.getWorldPosition(new THREE.Vector3());
for(const roleId of ['cook','waiter','busser','dishwasher','local','player','explorer','jaguar','base']){
  const presentation={roleId,activity:'idle',emotion:'NEUTRAL'};
  const handle=await adapter.mount({actorRoot,characterId:roleId,dna,presentation});
  const root=handle.instance.root,find=name=>root.getObjectByName(name);
  const bodyMesh=find('NIM_CANON_BODY_SKIN');
  const sample=dt=>{
    adapter.tick(handle,dt);
    actorRoot.updateMatrixWorld(true);
    bodyMesh.skeleton.update();
  };
  sample(0);
  const apron=find('YUM_KAAX_APRON'),tail=find('YUM_KAAX_TAIL');
  if(['cook','waiter','dishwasher','busser'].includes(roleId))assert.ok(apron);
  if(apron)assert.ok(new THREE.Box3().setFromObject(apron).min.z>0,roleId+' apron');
  if(roleId==='waiter')assert.ok(position(find('YUM_KAAX_TRAY').children[0]).z>.04,'tray');
  if(roleId==='jaguar')assert.ok(new THREE.Box3().setFromObject(tail).max.z<0,'tail');
  if(['player','dishwasher','busser'].includes(roleId))assert.ok(position(find('YUM_KAAX_HEADWEAR').children[1]).z>.07,'cap bill');
  if(roleId==='cook'){
    const toes=[],ankles=[],edges=new Map(),indices=bodyMesh.geometry.index.array;
    for(let i=0;i<bodyMesh.geometry.attributes.position.count;i++){
      bodyMesh.getVertexPosition(i,v).applyMatrix4(bodyMesh.matrixWorld);
      if(v.y>.01&&v.y<.04)toes.push(v.z);
      if(v.y>.07&&v.y<.09)ankles.push(v.z);
    }
    const center=z=>(Math.min(...z)+Math.max(...z))/2;
    assert.ok(center(toes)>center(ankles)+.008,'feet point along +Z');
    // UV/normal splits can duplicate a position. Compare physical edges.
    const vertexIds=new Map(),ids=[];
    const pos=bodyMesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const xyz=v.fromBufferAttribute(pos,i).toArray().join(',');
      if(!vertexIds.has(xyz))vertexIds.set(xyz,vertexIds.size);
      ids.push(vertexIds.get(xyz));
    }
    for(let i=0;i<indices.length;i++){
      const a=ids[indices[i]],b=ids[indices[i%3===2?i-2:i+1]];
      const key=Math.min(a,b)*pos.count+Math.max(a,b);
      edges.set(key,(edges.get(key)||0)+1);
    }
    assert.ok([...edges.values()].every(n=>n===2),'body mesh has no open seams');
  }
  for(const activity of ['idle','walk','interact','sit']){
    adapter.update(handle,{presentation:{...presentation,activity}});
    for(const dt of [.25,.16,.18,.15]){
      sample(dt);
      for(const name of ['EYE_L','EYE_R']){
        const offset=position(find(name)).sub(position(find('head')));
        assert.ok(offset.z>.055,roleId+' '+activity+' '+name+' faces +Z');
      }
    }
    if(activity==='sit'){
      let front=-Infinity;
      for(let i=0;i<bodyMesh.geometry.attributes.position.count;i++){
        if(bodyMesh.geometry.attributes.position.getY(i)>.05)continue;
        front=Math.max(front,bodyMesh.getVertexPosition(i,v).applyMatrix4(bodyMesh.matrixWorld).z);
      }
      assert.ok(front>.11,roleId+' legs point forward when seated');
    }
  }
  adapter.dispose(handle);
}
console.log('NIM studio and restaurant orientation verified for all nine roles');
