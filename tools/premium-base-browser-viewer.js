import * as THREE from '/vendor/three.module.js';
import {GLTFLoader} from '/character-assets/vendor/loaders/GLTFLoader.js';

const canvas=document.querySelector('#qaCanvas');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.setSize(innerWidth,innerHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x07191d);
const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.01,10);
camera.position.set(0,.98,-1.88); camera.lookAt(0,.39,0);

const hemi=new THREE.HemisphereLight(0xcaf5ff,0x263327,1.7); scene.add(hemi);
const key=new THREE.DirectionalLight(0xffe6b8,3.0); key.position.set(3,5,-4); key.castShadow=true; scene.add(key);
const rim=new THREE.DirectionalLight(0x4eb6df,1.25); rim.position.set(-4,2,3); scene.add(rim);
key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=-1; key.shadow.camera.right=1;
key.shadow.camera.top=1; key.shadow.camera.bottom=-1; key.shadow.bias=-.0004;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(5,5),new THREE.MeshStandardMaterial({color:0x17383b,roughness:.88,metalness:0}));
floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
let root=null,mixer=null,currentAction=null,ready=false;
let clips=[]; const errors=[];
const clock=new THREE.Clock();

function bounds(){
  if(!root)return null; const b=new THREE.Box3().setFromObject(root),s=new THREE.Vector3(),c=new THREE.Vector3();
  b.getSize(s); b.getCenter(c); return {min:b.min.toArray(),max:b.max.toArray(),size:s.toArray(),center:c.toArray()};
}
function normalizeRoot(){
  const b=new THREE.Box3().setFromObject(root),c=new THREE.Vector3(); b.getCenter(c);
  root.position.x-=c.x; root.position.z-=c.z; root.position.y-=b.min.y;
  root.updateMatrixWorld(true);
}
function setAngle(name='front'){
  const deg={front:0,threeQuarter:41.25,side:90,back:180}[name]??0;
  if(root)root.rotation.y=THREE.MathUtils.degToRad(deg);
  return deg;
}
function setAnimation(alias='none'){
  if(!mixer)return false;
  if(currentAction){currentAction.stop();currentAction=null;}
  if(alias==='none'){mixer.stopAllAction();return true;}
  const clip=clips.find(c=>c.name.toLowerCase().startsWith(alias.toLowerCase()+'_')||c.name.toLowerCase().includes(alias.toLowerCase()));
  if(!clip)return false;
  currentAction=mixer.clipAction(clip); currentAction.reset().play(); return true;
}
function debug(){
  const names=[]; root?.traverse(o=>{if(o.isMesh)names.push(o.name)});
  const pos={},parents={},bones={}; for(const n of ['PREMIUM_HAND_L','PREMIUM_HAND_R','PREMIUM_FOOT_L','PREMIUM_FOOT_R']){const o=root?.getObjectByName(n);if(o){const v=new THREE.Vector3();o.getWorldPosition(v);pos[n]=v.toArray();parents[n]={parent:o.parent?.name||null,parentIsBone:!!o.parent?.isBone};}} for(const n of ['hand-right','hand-left','leg-right','leg-left']){const o=root?.getObjectByName(n);if(o){const v=new THREE.Vector3(),q=new THREE.Quaternion();o.getWorldPosition(v);o.getWorldQuaternion(q);bones[n]={position:v.toArray(),quaternion:q.toArray()};}}
  const walkClip=clips.find(c=>c.name==='walk'||c.name.toLowerCase().includes('walk'));
  return {ready,errors:[...errors],animations:clips.map(c=>c.name),walkTracks:(walkClip?.tracks||[]).map(t=>t.name),meshNames:names,bounds:bounds(),pose:pos,parents,bones,
    carrierArt:names.filter(n=>n==='body-mesh'||n==='head-mesh'),premiumMeshes:names.filter(n=>n.startsWith('PREMIUM_')).length};
}
function advance(seconds=.2){if(!mixer)return false;mixer.update(Math.max(0,Number(seconds)||0));root?.updateMatrixWorld(true);return true;}
window.__premiumBaseQA={debug,setAngle,setAnimation,advance};

new GLTFLoader().load('/visual/premium-base/exports/galaxy-robot-v1-premium-base.glb',gltf=>{
  root=gltf.scene; clips=gltf.animations||[];
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  normalizeRoot(); scene.add(root); mixer=new THREE.AnimationMixer(root); ready=true;
},undefined,e=>{errors.push(String(e));console.error(e)});
function frame(){
  requestAnimationFrame(frame); const dt=Math.min(clock.getDelta(),.05); if(mixer)mixer.update(dt); renderer.render(scene,camera);
}
frame();
addEventListener('resize',()=>{
  renderer.setSize(innerWidth,innerHeight,false); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
});
