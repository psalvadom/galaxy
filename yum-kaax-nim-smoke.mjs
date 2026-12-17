import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from './vendor/three.module.js';
import {yumKaaxNimAdapter as adapter} from './yum-kaax-nim-wardrobe.js';
import {generateCharacterDNA} from './character-contracts.js';
import {createYumKaaxNim} from './yum-kaax-nim.js';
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
for(const roleId of ['cook','waiter','owner','busser','dishwasher','local','player','explorer','jaguar','base']){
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
  if(['cook','waiter','owner','dishwasher','busser'].includes(roleId))assert.ok(apron);
  if(apron){
    assert.equal(apron.parent.name,'torso');
    const a=apron.geometry.attributes.position,bib=[],belt=[];
    for(let i=0;i<a.count;i++){
      if(a.getY(i)>.30&&a.getY(i)<.33)bib.push(a.getZ(i));
      if(Math.abs(a.getY(i)-.25)<.015)belt.push(a.getZ(i));
    }
    assert.ok(Math.min(...bib)>.025&&Math.max(...bib)>.05,roleId+' bib faces forward');
    assert.ok(Math.min(...belt)<-.075&&Math.max(...belt)>.07,roleId+' belt wraps waist');
  }
  if(['waiter','owner'].includes(roleId))assert.equal(find('YUM_KAAX_TRAY').visible,false,'no tray at rest');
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
    if(['waiter','owner'].includes(roleId)&&['walk','interact'].includes(activity)){
      const tray=find('YUM_KAAX_TRAY');
      assert.ok(tray.visible&&position(tray).z>.09,'tray in front of waiter');
    }
    if(activity==='sit'){
      if(apron)assert.ok(apron.morphTargetInfluences[0]>.98,roleId+' seated fold');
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
console.log('NIM studio and restaurant orientation verified for all ten roles');

// Check the actual skinned surface. The hand bone origin alone missed the
// forearm twisting into the hips on the v5 rig.
const actor=new THREE.Group(),roleId='waiter';
const waiter=await adapter.mount({actorRoot:actor,characterId:roleId,dna,
  presentation:{roleId,activity:'idle',propActivity:'idle'}});
const visual=waiter.instance.root,skin=visual.getObjectByName('NIM_CANON_BODY_SKIN');
const tray=visual.getObjectByName('YUM_KAAX_TRAY');
const setPose=(activity,propActivity='idle',emotion='NEUTRAL')=>
  adapter.update(waiter,{presentation:{roleId,activity,propActivity,emotion}});
function advance(dt){
  adapter.tick(waiter,dt);
  actor.updateMatrixWorld(true);
  skin.skeleton.update();
}
function marker(x,y,z){
  const ref=new THREE.Vector3(x,y,z),pos=skin.geometry.attributes.position;
  let closest=Infinity,index=-1;
  for(let i=0;i<pos.count;i++){
    const distance=v.fromBufferAttribute(pos,i).distanceToSquared(ref);
    if(distance<closest){closest=distance;index=i}
  }
  return ()=>skin.getVertexPosition(index,new THREE.Vector3()).applyMatrix4(skin.matrixWorld);
}
const palms=[-1,1].map(s=>marker(s*.122,.135,-.015));
const toe=marker(-.08,.018,.07);
const cycle=waiter.instance.clips.find(c=>c.name==='walk').duration;
setPose('walk');
advance(cycle);
const first=palms.map(p=>p());
let minGap=Infinity,opposite=0;
for(let i=0;i<48;i++){
  advance(cycle/48);
  const [right,left]=palms.map(p=>p());
  minGap=Math.min(minGap,left.x-right.x);
  assert.ok(-right.x>.10&&left.x>.10,'both hands stay outside the hips');
  assert.equal(tray.visible,false,'no tray on an empty-handed walk');
  if(i===11||i===35){
    const sign=i===11?1:-1;
    if(sign*(right.z-left.z)>.09&&sign*(toe().z-.07)<-.04)opposite++;
  }
}
assert.equal(opposite,2,'arm swings opposite its own foot in both half-cycles');
palms.forEach((p,i)=>assert.ok(p().distanceTo(first[i])<.001,'seamless walk loop'));
let minHeight=Infinity,maxHeight=-Infinity;
for(const [action,prop,emotion] of [['walk','serve','FELIZ'],['interact','tray','MOLESTO']]){
  setPose(action,prop,emotion);
  advance(.3);
  for(let i=0;i<48;i++){
    actor.rotation.y=i/9;
    advance(cycle/48);
    assert.ok(tray.visible);
    const up=new THREE.Vector3(0,1,0).applyQuaternion(tray.getWorldQuaternion(new THREE.Quaternion()));
    assert.ok(up.y>.9999,'tray stays level through turns');
    const local=actor.worldToLocal(position(tray));
    assert.ok(local.z>.10&&local.x<-.09,'tray remains above the working hand');
    if(action==='walk'){
      minHeight=Math.min(minHeight,local.y);
      maxHeight=Math.max(maxHeight,local.y);
    }
  }
}
assert.ok(maxHeight-minHeight<.016,'bounded tray bounce');
actor.rotation.y=0;
advance(0);
const served=palms[0]();
setPose('idle');
advance(1/60);
assert.ok(palms[0]().distanceTo(served)<.04,'arm eases down instead of snapping to rest');
advance(.35);
assert.ok(!tray.visible&&palms[0]().z<.015,'cleared service returns to rest');
adapter.dispose(waiter);
console.log('NIM motion verified',{minGap,trayTravel:maxHeight-minHeight});

// Inspect two complete breathing cycles, including the independent blink.
for(const reduced of [false,true]){
  const saved=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:reduced});
  const actorRoot=new THREE.Group();
  const handle=await adapter.mount({actorRoot,characterId:'studio',dna,
    presentation:{roleId:'cook',activity:'idle',emotion:'NEUTRAL'}});
  if(saved)globalThis.matchMedia=saved;
  else delete globalThis.matchMedia;
  const find=name=>handle.instance.root.getObjectByName(name);
  const body=find('NIM_CANON_BODY_SKIN'),positions=body.geometry.attributes.position;
  const soles=[-1,1].map(sign=>{
    let idx=-1;
    for(let i=0;i<positions.count;i++){
      if(positions.getX(i)*sign>0&&(idx<0||positions.getY(i)<positions.getY(idx)))idx=i;
    }
    return ()=>body.getVertexPosition(idx,new THREE.Vector3()).applyMatrix4(body.matrixWorld);
  });
  const heights=[],depths=[],blink=[],feet=[];
  for(let i=0;i<=504;i++){
    adapter.tick(handle,i?1/60:0);
    actorRoot.updateMatrixWorld(true);
    body.skeleton.update();
    heights.push(position(find('head')).y);
    depths.push(find('torso').scale.z);
    blink.push(find('EYE_L').scale.y);
    soles.forEach((get,k)=>{
      if(i===0)feet.push(get());
      else assert.ok(feet[k].distanceTo(get())<.00001,'feet remain planted');
    });
  }
  const range=a=>Math.max(...a)-Math.min(...a);
  assert.ok(Math.abs(heights[0]-heights[504])<.00001,'seamless idle loop');
  if(reduced){
    assert.equal(range(heights)+range(depths)+range(blink),0);
  }else{
    assert.ok(range(heights)>.002&&range(heights)<.012,'subtle head lift');
    assert.ok(range(depths)>.02&&range(depths)<.03,'breathing chest');
    assert.ok(Math.min(...blink)<.20*blink[0]&&blink.at(-1)>.99*blink[0],'natural blink and recovery');
  }
  console.log('NIM idle verified',{reduced,lift:range(heights),expansion:range(depths)});
  adapter.dispose(handle);
}

// Measure the rendered vertices, not just the animation name or the nav point.
{
  const mesh=new THREE.Group();
  mesh.scale.setScalar(.92);
  const guest={mesh,state:'toTable',seatSlot:0,tableIndex:0};
  let cushion=.288;
  const pilot=createYumKaaxNim({workers:{},customers:[guest],dna,legacy:()=>null,
    changed:()=>{},seatHeight:()=>cushion});
  pilot.update();
  for(let i=0;i<100&&pilot.debug().pending.length;i++)await new Promise(r=>setImmediate(r));
  const state=pilot.get('guest-0');
  assert.ok(state,'guest mounted');
  const {handle}=state,root=handle.instance.root,skin=root.getObjectByName('NIM_CANON_BODY_SKIN');
  const points=skin.geometry.attributes.position;
  function advance(seconds){
    pilot.update();
    state.adapter.tick(handle,seconds);
    mesh.updateMatrixWorld(true);
    skin.skeleton.update();
  }
  advance(.3);
  for(const [height,anchorY,yaw] of [[.288,0,0],[.288,0,Math.PI/2],[.288,0,Math.PI],[.288,0,-Math.PI/2],[.36,0,0],[.425,.34,0]]){
    cushion=height;
    mesh.position.y=anchorY;
    mesh.rotation.y=yaw;
    guest.state='seated';
    advance(.07);
    const halfway=root.position.y;
    advance(.2);
    assert.ok(halfway>0&&halfway<root.position.y,'blend into seat');
    assert.equal(mesh.position.y,anchorY);
    assert.equal(mesh.rotation.y,yaw);
    assert.ok(position(root.getObjectByName('EYE_L')).y>.55,'face above tabletop');
    let hip=Infinity,heel=Infinity,sole=Infinity;
    for(let i=0;i<points.count;i++){
      if(points.getY(i)>.24||skin.geometry.attributes.nimArm.getX(i)>.1)continue;
      skin.getVertexPosition(i,v).applyMatrix4(skin.matrixWorld);
      const forward=v.x*Math.sin(yaw)+v.z*Math.cos(yaw);
      if(Math.abs(forward)<.1185)hip=Math.min(hip,v.y);
      if(points.getY(i)<.05){
        heel=Math.min(heel,forward);
        sole=Math.min(sole,v.y);
      }
    }
    assert.ok(Math.abs(hip-height)<.003,'hips rest on cushion at '+height);
    assert.ok(heel>.12&&sole>0&&sole<height-.035,'feet hang in front of cushion');
    guest.state='leaving';
    mesh.position.y=0;
    advance(.07);
    assert.ok(root.position.y>0,'blend out of seat');
    advance(.2);
    assert.equal(root.position.y,0);
    assert.equal(root.position.z,0);
    assert.equal(skin.morphTargetInfluences[0],0);
    assert.equal(handle.instance.animation,'walk');
  }
  pilot.dispose();
  assert.equal(mesh.children.length,0);
  console.log('NIM guest seating and departure verified on four sides and three seat heights');
}
