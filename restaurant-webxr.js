// Galaxy WebXR RC01: opt-in visitor walkthrough; no game-state mutations.
import * as THREE from './vendor/three.module.js';

export const XR_SCALE = .48;
export const ROOM_BOUNDS = {minX:-3.28,maxX:3.28,minZ:-2.56,maxZ:2.24};
const RADIUS=.12, DEADZONE=.2, SPEED=.48, TURN=Math.PI/6;
export function blocked(x,z,obstacles,b=ROOM_BOUNDS){
  if(x<b.minX+RADIUS||x>b.maxX-RADIUS||z<b.minZ+RADIUS||z>b.maxZ-RADIUS)return true;
  return obstacles.some(o=>o.kind==='circle'
    ? Math.hypot(x-o.x,z-o.z)<o.r+RADIUS
    : x>o.x1-RADIUS&&x<o.x2+RADIUS&&z>o.z1-RADIUS&&z<o.z2+RADIUS);
}
export function findSpawn(preferred,obstacles){
  let best=null,d=Infinity;
  for(let x=-3.1;x<=3.1;x+=.15)for(let z=-2.4;z<=2.05;z+=.15){
    if(blocked(x,z,obstacles))continue;
    const n=Math.hypot(x-preferred.x,z-preferred.z);
    if(n<d){d=n;best={x,z};}
  }
  return best;
}
export function slideMove(x,z,dx,dz,obstacles){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
  for(let i=0;i<steps;i++){
    if(!blocked(x+dx/steps,z,obstacles))x+=dx/steps;
    if(!blocked(x,z+dz/steps,obstacles))z+=dz/steps;
  }
  return {x,z};
}
function axes(source){
  const a=source?.gamepad?.axes||[];
  return a.length>=4?[a[2]||0,a[3]||0]:[a[0]||0,a[1]||0];
}
function dead(v){return Math.abs(v)<DEADZONE?0:Math.sign(v)*(Math.abs(v)-DEADZONE)/(1-DEADZONE);}
export function createRestaurantXR({renderer,scene,canEnter,getObstacles,getPreferred,onEnd}){
  const rig=new THREE.Group();rig.name='restaurantXRVisitor';rig.scale.setScalar(XR_SCALE);scene.add(rig);
  const camera=new THREE.PerspectiveCamera(65,1,.025,90);rig.add(camera);
  const button=document.createElement('button');
  button.type='button';button.textContent='Comprobando VR…';
  button.setAttribute('aria-label','Entrar al restaurante en realidad virtual');
  Object.assign(button.style,{position:'fixed',right:'16px',top:'max(80px, env(safe-area-inset-top))',zIndex:'9999',background:'#153d34',color:'white',padding:'12px 16px',border:'1px solid #a8d5bf',borderRadius:'8px',font:'600 15px system-ui',display:'none'});
  document.body.appendChild(button);
  let supported=false,pending=false,session=null,last=0,turnReady=true,error='',ending=false;
  const forward=new THREE.Vector3(),right=new THREE.Vector3(),head=new THREE.Vector3(),q=new THREE.Quaternion();
  const getHead=pose=>{const p=pose.transform.position;return head.set(p.x,0,p.z).multiplyScalar(XR_SCALE).applyAxisAngle(THREE.Object3D.DEFAULT_UP,rig.rotation.y).add(rig.position);};
  const sync=()=>{button.style.display=canEnter()&&!session?'block':'none';button.disabled=!supported||pending;button.textContent=pending?'Abriendo VR…':supported?'Entrar en VR':error?'VR no disponible':'Comprobando VR…';button.title=error||'Exploración: mando izquierdo caminar, derecho girar 30°';};
  const end=()=>{session=null;pending=false;ending=false;last=0;turnReady=true;rig.position.set(0,0,0);rig.rotation.set(0,0,0);sync();onEnd?.();};
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
  renderer.xr.setFramebufferScaleFactor(.8);
  if(navigator.xr&&window.isSecureContext)navigator.xr.isSessionSupported('immersive-vr').then(v=>{supported=v;if(!v)error='Este navegador no ofrece WebXR inmersivo.';sync();}).catch(e=>{error=String(e);sync();});
  else{error='Se necesita un navegador WebXR y HTTPS.';sync();}
  button.addEventListener('click',async()=>{
    if(!supported||pending||session||!canEnter())return;
    const start=findSpawn(getPreferred(),getObstacles());
    if(!start){error='No hay espacio libre para entrar.';button.title=error;return;}
    pending=true;sync();
    let next=null;
    try{
      next=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});
      if(!canEnter()){await next.end();pending=false;sync();return;}
      rig.position.set(start.x,0,start.z);rig.rotation.y=Math.PI;last=0;turnReady=true;
      session=next;next.addEventListener('end',end,{once:true});await renderer.xr.setSession(next);
    }catch(e){error=String(e);if(next)try{await next.end();}catch{}end();button.title=error;}
    finally{pending=false;sync();}
  });
  function update(ms,frame){
    sync();
    if(!session||!renderer.xr.isPresenting||!frame)return;
    if(!canEnter()){if(!ending){ending=true;session.end().catch(()=>{ending=false;});}return;}
    const dt=last?Math.min(.05,Math.max(0,(ms-last)/1000)):0;last=ms;
    const space=renderer.xr.getReferenceSpace(),pose=space&&frame.getViewerPose(space);if(!pose)return;
    const sources=Array.from(session.inputSources),left=sources.find(s=>s.handedness==='left'),rightSource=sources.find(s=>s.handedness==='right');
    const [ax,ay]=axes(left),[tx]=axes(rightSource);
    const obstacles=getObstacles(),p=getHead(pose).clone();
    // Snap turn around tracked head, not the room origin.
    if(Math.abs(tx)>.7&&turnReady){
      rig.rotation.y-=Math.sign(tx)*TURN;const after=getHead(pose);
      rig.position.x+=p.x-after.x;rig.position.z+=p.z-after.z;turnReady=false;
    }else if(Math.abs(tx)<.25)turnReady=true;
    const o=pose.transform.orientation;q.set(o.x,o.y,o.z,o.w);
    forward.set(0,0,-1).applyQuaternion(q).applyAxisAngle(THREE.Object3D.DEFAULT_UP,rig.rotation.y);
    forward.y=0;if(forward.lengthSq()<1e-5)forward.set(0,0,-1);forward.normalize();
    right.set(-forward.z,0,forward.x);
    let mx=dead(ax),my=-dead(ay),mag=Math.hypot(mx,my);if(mag>1){mx/=mag;my/=mag;}
    const dx=(forward.x*my+right.x*mx)*SPEED*dt,dz=(forward.z*my+right.z*mx)*SPEED*dt;
    const moved=slideMove(p.x,p.z,dx,dz,obstacles);
    rig.position.x+=moved.x-p.x;rig.position.z+=moved.z-p.z;
  }
  return {camera,update,diagnostics:()=>({supported,pending,presenting:renderer.xr.isPresenting,error,scale:XR_SCALE,position:{x:rig.position.x,z:rig.position.z},mode:'visitor',controls:'left move / right snap turn'})};
}
