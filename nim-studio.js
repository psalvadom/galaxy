import * as THREE from './vendor/three.module.js';
import {yumKaaxNimAdapter} from './yum-kaax-nim-wardrobe.js?v=5';
import {generateCharacterDNA} from './character-contracts.js';
const canvas=document.querySelector('#stage'),status=document.querySelector('#status');
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.01,30),actor=new THREE.Group();scene.add(actor);
scene.add(new THREE.HemisphereLight(0xffefda,0x82b3aa,2.1));
const key=new THREE.DirectionalLight(0xffe8c9,3.0);key.position.set(-1.4,2,1.8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=key.shadow.camera.bottom=-1.3;key.shadow.camera.right=key.shadow.camera.top=1.3;key.shadow.normalBias=.001;scene.add(key);
const rim=new THREE.DirectionalLight(0x91e5d1,2);rim.position.set(1,.8,-1);scene.add(rim);
function mesh(g,c,y){const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.78}));m.position.y=y;m.receiveShadow=true;scene.add(m);return m}
mesh(new THREE.CylinderGeometry(.52,.55,.06,64),0xb78250,-.035);
mesh(new THREE.CylinderGeometry(.55,.56,.018,64),0x24746a,-.073);
const ring=mesh(new THREE.TorusGeometry(.46,.003,8,80),0xe2b979,-.003);ring.rotation.x=Math.PI/2;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.22}));floor.rotation.x=-Math.PI/2;floor.position.y=-.085;floor.receiveShadow=true;scene.add(floor);
const params=new URLSearchParams(location.search),profile=params.get('vista')==='perfil';
for(const [id,key] of [['role','rol'],['activity','movimiento']]){
 const input=document.getElementById(id),value=params.get(key);
 if([...input.options].some(option=>option.value===value))input.value=value;
}
let handle=null,revision=0,angle=profile ? -Math.PI/2 : params.get('vista')==='espalda'?Math.PI:-.45,distance=1.50,drag=null,last=performance.now();
const dna=generateCharacterDNA(42);
function presentation(){return {roleId:document.querySelector('#role').value,activity:document.querySelector('#activity').value,emotion:document.querySelector('#emotion').value}}
async function changeRole(){
 const rev=++revision,p=presentation();status.textContent='Cargando…';
 try{const next=await yumKaaxNimAdapter.mount({actorRoot:actor,characterId:'studio',dna,presentation:p});
  if(rev!==revision){yumKaaxNimAdapter.dispose(next);return}
  if(handle)yumKaaxNimAdapter.dispose(handle);handle=next;status.textContent='Modelo listo · arrastra para inspeccionar';
 }catch(e){status.textContent='No se pudo cargar el modelo';console.error(e)}
}
document.querySelector('#role').addEventListener('change',changeRole);
for(const id of ['activity','emotion'])document.querySelector('#'+id).addEventListener('change',()=>{if(handle)yumKaaxNimAdapter.update(handle,{presentation:presentation()})});
for(const b of document.querySelectorAll('[data-angle]'))b.addEventListener('click',()=>angle=Number(b.dataset.angle));
canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag===null)return;angle-=(e.clientX-drag)*.009;drag=e.clientX});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=THREE.MathUtils.clamp(distance+e.deltaY*.0015,.85,2.5)},{passive:false});
function frame(now){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h&&(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 camera.position.set(Math.sin(angle)*distance,.39+distance*.18,Math.cos(angle)*distance);camera.lookAt(0,.35,0);
 if(handle)yumKaaxNimAdapter.tick(handle,Math.min(.1,(now-last)/1000));last=now;
 renderer.render(scene,camera);requestAnimationFrame(frame);
}
changeRole();requestAnimationFrame(frame);
