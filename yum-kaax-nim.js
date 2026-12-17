import {mountExperimentalCharacter,disposeExperimentalCharacter,updateExperimentalCharacter} from './character-runtime.js?v=32';
import {yumKaaxNimAdapter} from './yum-kaax-nim-wardrobe.js?v=5';
import * as THREE from './vendor/three.module.js';

// The game rig has a single joint per leg. Give guests one shared knee fold
// in bind space, before skinning. Keep sleeves, costume coordinates, staff
// and the original studio geometry intact.
const seatedGeometry=new WeakMap();
function guestGeometry(source){
  if(seatedGeometry.has(source))return seatedGeometry.get(source);
  const geometry=source.clone();
  const {position,nimArm}=geometry.attributes;
  const fold=position.clone();
  const knee=.075,axisZ=-.017;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    if(y>=.18||nimArm.getX(i)>.1)continue;
    // The sit clip turns the entire leg forward 75 degrees. Bend the
    // lower leg back down past the front of the cushion, rounding the knee.
    const angle=1.27*(1-THREE.MathUtils.smoothstep(y,.044,.108));
    const extension=1-THREE.MathUtils.smoothstep(y,knee,.18);
    const c=Math.cos(angle),s=Math.sin(angle),dy=y-knee,dz=position.getZ(i)-axisZ;
    fold.setY(i,knee+c*dy-s*dz-.098*extension);
    fold.setZ(i,axisZ+s*dy+c*dz+.041*extension);
  }
  geometry.setAttribute('position',fold);
  geometry.computeVertexNormals();
  geometry.morphAttributes={position:[fold],normal:[geometry.attributes.normal]};
  geometry.setAttribute('position',position);
  geometry.setAttribute('normal',source.attributes.normal);
  geometry.computeBoundingSphere();
  seatedGeometry.set(source,geometry);
  return geometry;
}

function seatedGuest(guest,seatHeight){
  return {
    ...yumKaaxNimAdapter,
    async mount(input){
      const handle=await yumKaaxNimAdapter.mount(input);
      const {root,mixer,clips}=handle.instance;
      const body=root.getObjectByName('NIM_CANON_BODY_SKIN');
      body.geometry=guestGeometry(body.geometry);
      body.updateMorphTargets();
      handle.seat={body,action:mixer.clipAction(clips.find(c=>c.name==='sit')),lift:0};
      return handle;
    },
    tick(handle,dt){
      yumKaaxNimAdapter.tick(handle,dt);
      const {seat,actorRoot,instance}=handle;
      const weight=seat.action.isRunning()?seat.action.getEffectiveWeight():0;
      // Cache support through fade-out, even after the seat is released.
      if(guest.state==='seated'){
        seat.lift=(seatHeight(guest)-actorRoot.position.y)/actorRoot.scale.y+.0012;
      }
      seat.body.morphTargetInfluences[0]=weight;
      instance.root.position.y=seat.lift*weight;
      instance.root.position.z=.022*weight;
    }
  };
}

// The pilot owns its mounts. Gameplay continues to own transforms and hit targets.
export function createYumKaaxNim({workers,customers,dna,legacy,changed,seatHeight}){
  const mounted=new Map(),failed=new Set(),pending=new Set();
  const staff=Object.entries(workers).map(([id,w])=>({id,root:w.mesh,role:id,worker:w}));
  const guests=customers.map((c,i)=>({id:'guest-'+i,root:c.mesh,role:i%3===0?'local':i%3===1?'player':'base',guest:c}));
  const entries=[...staff,...guests];
  let disposed=false,loading=false;
  function suppress(e){
    const previous=legacy(e.id);
    if(previous?.handle?.instance?.root)previous.handle.instance.root.visible=false;
    for(const node of e.root.userData.primitiveVisualNodes||[])node.visible=false;
  }
  function presentation(e){
    const g=e.guest,w=e.worker;
    let activity='idle';
    if(g){
      if(['toTable','leaving','abandoning','returning'].includes(g.state)||(g.state==='waiting'&&g.mesh.position.distanceTo(g.target)>.06))activity='walk';
      else if(['seated'].includes(g.state))activity='sit';
    }
    return {roleId:e.role,activity,emotion:g?.emotion??w?.emotion??'NEUTRAL',emotionLevel:g?.emotionLevel??w?.emotionLevel??2};
  }
  function restore(e){
    const previous=legacy(e.id);
    if(previous?.handle?.instance?.root){
      previous.handle.instance.root.visible=true;
      for(const node of e.root.userData.primitiveVisualNodes||[])node.visible=false;
    }
  }
  async function mount(e){
    pending.add(e.id);loading=true;
    try{
      const state=await mountExperimentalCharacter({actorRoot:e.root,characterId:e.id,dna,
        presentation:presentation(e),provider:'nim',adapter:e.guest?seatedGuest(e.guest,seatHeight):yumKaaxNimAdapter,explicitVisual:true});
      if(disposed){
        if(state.mode==='humanoid')disposeExperimentalCharacter(state);
        restore(e);return;
      }
      if(state.mode!=='humanoid'){failed.add(e.id);console.warn('NIM pilot fallback',e.id,state.error);return}
      state.pauseWhenHidden=true;mounted.set(e.id,state);suppress(e);changed(e.id);
    }catch(error){failed.add(e.id);console.warn('NIM pilot fallback',e.id,error)}
    finally{pending.delete(e.id);loading=false}
  }
  return {
    get:id=>mounted.get(id),
    update(){
      if(disposed)return;
      for(const e of entries){
        const state=mounted.get(e.id);
        if(!state)continue;
        suppress(e);
        if(e.guest){
          const p=presentation(e),key=JSON.stringify(p);
          if(key!==e.key){updateExperimentalCharacter(state,{presentation:p});e.key=key}
        }
      }
      if(!loading){
        const available=e=>!mounted.has(e.id)&&!pending.has(e.id)&&!failed.has(e.id);
        const next=entries.find(e=>e.root.visible&&available(e))||entries.find(e=>e.guest&&available(e));
        if(next)void mount(next);
      }
    },
    debug:()=>({mounted:[...mounted.keys()],pending:[...pending],failed:[...failed]}),
    dispose(){
      disposed=true;
      for(const e of entries){
        const state=mounted.get(e.id);
        if(state)disposeExperimentalCharacter(state);
        restore(e);changed(e.id);
      }
      mounted.clear();
    }
  };
}
