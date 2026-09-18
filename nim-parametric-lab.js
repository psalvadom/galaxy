import * as THREE from './vendor/three.module.js';
import {configureCharacterRenderer} from './character-render-standard.js';
import {createNimParametricInstance} from './nim-parametric-mesh.js';
import {NIM_PARAMETRIC_SPEC} from './nim-parametric-spec.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),status=$('status');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
renderer.autoClear=false;renderer.setScissorTest(true);configureCharacterRenderer(renderer);

const scene=new THREE.Scene();scene.background=new THREE.Color(0xe9eceb);
scene.add(new THREE.HemisphereLight(0xffffff,0xaeb8b2,2.25));
const key=new THREE.DirectionalLight(0xfff2da,3.15);key.position.set(2.5,4,3.5);scene.add(key);
const fill=new THREE.DirectionalLight(0xd9efff,1.15);fill.position.set(-3,1.8,2);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffffff,1.1);rim.position.set(0,2.5,-3);scene.add(rim);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),new THREE.MeshStandardMaterial({color:0xf5f5f3,roughness:.92}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.002;floor.receiveShadow=true;scene.add(floor);

const target=new THREE.Vector3(0,.320,0),ortho=.72;
function cameraAt(x,y,z){
  const c=new THREE.OrthographicCamera(-ortho/2,ortho/2,ortho/2,-ortho/2,.01,10);
  c.position.set(x,y,z);c.lookAt(target);return c;
}
const cameras=[cameraAt(0,.32,1.6),cameraAt(1.1,.38,1.1),cameraAt(1.6,.32,0),cameraAt(0,.32,-1.6)];
let active=null,renderQueued=false;
let orbitAngle=Math.PI/4,orbitDragging=false,orbitLastX=0;
const orbitRadius=1.56;
function updateOrbitCamera(){
  const cam=cameras[1];
  cam.position.set(Math.sin(orbitAngle)*orbitRadius,.38,Math.cos(orbitAngle)*orbitRadius);
  cam.lookAt(target);cam.updateMatrixWorld();
}
function cloneSpec(){return JSON.parse(JSON.stringify(NIM_PARAMETRIC_SPEC))}
function currentSpec(){
  const s=cloneSpec();
  const headWidth=+$('headWidth').value,headDepth=+$('headDepth').value;
  const armSpan=+$('armSpan').value,handScale=+$('handScale').value;
  const footDepth=+$('footDepth').value,smooth=+$('smooth').value;
  s.head.scale[0]*=headWidth;s.head.scale[2]*=headDepth;
  for(const e of s.head.eyes){e.center[0]*=headWidth;e.center[2]*=headDepth}
  for(const side of ['left','right'])for(const q of s.arms[side])q.p[0]*=armSpan;
  s.arms.hand.r=s.arms.hand.r.map(v=>v*handScale);
  s.legs.foot.r[2]*=footDepth;s.legs.foot.centerZ*=footDepth;
  s.smooth.body*=smooth;s.smooth.limbs*=smooth;s.smooth.pelvis*=smooth;
  return s;
}
function syncOutputs(){
  for(const id of ['headWidth','headDepth','armSpan','handScale','footDepth','smooth']){
    $(id+'Out').textContent=(+$(id).value).toFixed(2)+'×';
  }
}
function disposeRoot(root){
  root?.traverse?.(o=>{
    if(o.geometry)o.geometry.dispose();
    if(o.material){
      const mats=Array.isArray(o.material)?o.material:[o.material];
      for(const m of mats)m.dispose();
    }
  });
  if(root)scene.remove(root);
}
async function rebuild(){
  syncOutputs();$('rebuildBtn').disabled=true;status.textContent='Generando superficie paramétrica…';
  await new Promise(r=>requestAnimationFrame(()=>r()));
  const t=performance.now();
  try{
    const next=createNimParametricInstance({spec:currentSpec()});
    disposeRoot(active?.root);active=next;scene.add(next.root);
    const ms=performance.now()-t,d=next.diagnostics;
    status.textContent='READY · '+Math.round(ms)+' ms · '+d.bodyVertices.toLocaleString()+' verts · '+Math.round(d.bodyTriangles).toLocaleString()+' tris · sin rig';
    window.__nimParametricQA={ok:true,ms:+ms.toFixed(1),diagnostics:d,spec:currentSpec()};
  }catch(error){
    console.error(error);status.textContent='ERROR · '+error.message;
    window.__nimParametricQA={ok:false,error:String(error?.stack||error)};
  }finally{$('rebuildBtn').disabled=false;renderQueued=true}
}
function resize(){
  const rect=canvas.getBoundingClientRect(),w=Math.max(2,Math.floor(rect.width)),h=Math.max(2,Math.floor(rect.height));
  const pr=renderer.getPixelRatio();
  if(canvas.width!==Math.floor(w*pr)||canvas.height!==Math.floor(h*pr))renderer.setSize(w,h,false);
}
function render(){
  resize();
  const w=canvas.width,h=canvas.height,hw=Math.floor(w/2),hh=Math.floor(h/2);
  const cells=[[0,hh,hw,h-hh],[hw,hh,w-hw,h-hh],[0,0,hw,hh],[hw,0,w-hw,hh]];
  renderer.setScissorTest(true);
  for(let i=0;i<4;i++){
    const [x,y,cw,ch]=cells[i],cam=cameras[i],aspect=cw/ch;
    cam.left=-ortho*aspect/2;cam.right=ortho*aspect/2;cam.top=ortho/2;cam.bottom=-ortho/2;cam.updateProjectionMatrix();
    renderer.setViewport(x,y,cw,ch);renderer.setScissor(x,y,cw,ch);renderer.clear();renderer.render(scene,cam);
  }
}
function loop(){if(renderQueued){renderQueued=false;render()}requestAnimationFrame(loop)}
$('rebuildBtn').addEventListener('click',rebuild);
$('resetBtn').addEventListener('click',()=>{
  for(const id of ['headWidth','headDepth','armSpan','handScale','footDepth','smooth'])$(id).value='1';
  rebuild();
});
for(const id of ['headWidth','headDepth','armSpan','handScale','footDepth','smooth']){
  $(id).addEventListener('input',syncOutputs);
  $(id).addEventListener('change',rebuild);
}
addEventListener('resize',()=>{renderQueued=true});

canvas.addEventListener('pointerdown',event=>{
  const r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
  if(x<r.width/2||y>r.height/2)return;
  orbitDragging=true;orbitLastX=event.clientX;canvas.setPointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  if(!orbitDragging)return;
  const dx=event.clientX-orbitLastX;orbitLastX=event.clientX;
  orbitAngle-=dx*.009;updateOrbitCamera();renderQueued=true;
});
const endOrbit=event=>{orbitDragging=false;try{canvas.releasePointerCapture?.(event.pointerId)}catch{}};
canvas.addEventListener('pointerup',endOrbit);
canvas.addEventListener('pointercancel',endOrbit);

updateOrbitCamera();syncOutputs();rebuild();loop();
