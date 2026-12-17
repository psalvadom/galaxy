import {mountExperimentalCharacter,disposeExperimentalCharacter,updateExperimentalCharacter} from './character-runtime.js?v=30';
import {yumKaaxNimAdapter} from './yum-kaax-nim-wardrobe.js?v=2';

// The pilot owns its mounts. Gameplay continues to own transforms and hit targets.
export function createYumKaaxNim({workers,customers,dna,legacy,changed}){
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
        presentation:presentation(e),provider:'nim',adapter:yumKaaxNimAdapter,explicitVisual:true});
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
