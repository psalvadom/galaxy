import assert from 'node:assert/strict';
import * as THREE from './vendor/three.module.js';
import {createRoomResolution,createYumKaaxRoom} from './yum-kaax-room.js';

for (const mobile of [false,true]) {
  let time=0, scale=1;
  const sample=createRoomResolution(mobile);
  function draw(count,ms){
    for(let i=0;i<count;i++)scale=sample(time+=ms);
    return scale;
  }
  assert.equal(draw(120,mobile?33:16.7),1);
  assert.equal(draw(1,2000),1);
  assert.equal(draw(50,90),.74);
  assert.equal(draw(10,17),.74);
  assert.equal(draw(730,17),1);
}

// Exercise real Three.js scene ownership. Canvas drawing is checked in Chromium.
const context = new Proxy({}, {
  get:(_,prop)=> prop==='createRadialGradient'||prop==='createLinearGradient'
    ? ()=>({addColorStop(){}}) : ()=>{}
});
globalThis.document={createElement:()=>({getContext:()=>context})};
const group=()=>new THREE.Group();
const box=()=>new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
function fixture(){
  const actor=group();
  actor.userData.body=box();
  actor.add(actor.userData.body);
  const table={group:group(),chairs:[box(),box(),box(),box()],top:box(),food:box()};
  table.chairs.forEach((chair,i)=>chair.position.set(i*.15,0,.57));
  return {
    dioramaRoot:group(),floor:box(),backWall:box(),sideWall:box(),entryRug:box(),featureWall:box(),
    staffBoard:box(),kitchenCounter:box(),kitchenTop:box(),kitchenBack:box(),cashierCounter:box(),
    roomPalms:[group()],passShelf:box(),hemi:new THREE.HemisphereLight(),sun:new THREE.DirectionalLight(),
    rim:new THREE.DirectionalLight(),tables:[table],workers:{waiter:{mesh:actor}},customers:[],mobile:false
  };
}
const ctx=fixture(), t=ctx.tables[0], body=ctx.workers.waiter.mesh.userData.body;
const originals=[ctx.floor,ctx.backWall,ctx.sideWall,t.top,...t.chairs].map(m=>[m,m.geometry,m.material]);
const light=ctx.hemi.color;
function verifyRestored(){
  for(const [m,g,mat] of originals){
    assert.equal(m.geometry,g);
    assert.equal(m.material,mat);
  }
  assert.equal(ctx.hemi.color,light);
  assert.equal(ctx.roomPalms[0].visible,true);
  assert.equal(ctx.dioramaRoot.children.length+body.children.length+t.food.children.length,0);
}
for(let i=0;i<3;i++){
  const room=createYumKaaxRoom(ctx);
  room.update(.1,0);
  const day=ctx.sun.intensity;
  room.update(.94,900);
  assert(ctx.sun.intensity<day);
  assert.equal(ctx.dioramaRoot.children.length,1);
  assert.equal(t.chairs[0].material.visible,false);
  assert(t.chairs[0].visible);
  assert.equal(body.children.length,1);
  let released=0;
  ctx.floor.material.map.addEventListener('dispose',()=>released++);
  room.dispose();
  room.dispose();
  assert.equal(released,1);
  verifyRestored();
}
assert.throws(()=>createYumKaaxRoom({...ctx,workers:null}));
verifyRestored();
console.log('Yum Kaax lighting, resolution, teardown and failed mount recovery passed');
