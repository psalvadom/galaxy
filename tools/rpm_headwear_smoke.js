import * as THREE from '../vendor/three.module.js';
import {createRPMBaseInstance,createRPMCandidateInstance,createGalaxyRobotInstance,applyHumanoidDNA,applyHumanoidPresentation} from '../character-asset-pipeline.js?v=27';
import {generateCharacterDNA,customizeCharacterDNA} from '../character-contracts.js';
import {presentationForPresetId} from '../character-presentation-presets.js?v=7';
import {CHARACTER_CANONICAL_BODY_OVERRIDES,CHARACTER_HAIR_MODULES,resolveCharacterLook} from '../character-look.js?v=1';

export async function runRPMHeadwearSmoke(rpmVariant='rpm'){
  const require=(ok,message)=>{if(!ok)throw new Error(message)};
  const robot=rpmVariant==='rpm34',candidate=rpmVariant==='rpm33'||robot,createRPM=robot?createGalaxyRobotInstance:candidate?createRPMCandidateInstance:createRPMBaseInstance;
  const base=generateCharacterDNA('rpm-headwear-regression');
  const dna=customizeCharacterDNA(base,{height:1,shoulders:1,torso:1,legs:1,head:1,hairStyle:'short'});
  const dish=presentationForPresetId('dishwasher-v1');if(candidate)dish.look=resolveCharacterLook('dishwasher-v1');
  const instance=await createRPM({dna,presentation:dish});
  const root=instance.root,bp=root.userData.rpmBlueprint,H=bp.model.head_unit,cap=bp.presentation_modules['dishwasher-v1'].cap;
  const head=root.getObjectByName('head'),sourceHead=root.getObjectByName('head-mesh'),hair=root.getObjectByName('character-dna-hair');
  const samples=[];let minimumClearance=Infinity;
  const scales=candidate?[.92,1.10]:bp.dna_limits.head;
  for(const headScale of scales){
    applyHumanoidDNA(instance,customizeCharacterDNA(dna,{head:headScale}));
    if(candidate)require(root.userData.characterRenderedProportions?.head===1,'candidate head size was not locked');
    for(const animation of ['idle','walk','interact']){
      instance.play(animation);for(let i=0;i<30;i++)instance.tick(1/60);
      root.updateMatrixWorld(true);root.traverse(n=>{if(n.isSkinnedMesh){n.skeleton.update();n.computeBoundingSphere()}});
      const crown=root.getObjectByName('rpm-cap-crown');require(!!crown,'missing cap crown');require(!hair.visible,'hair visible under cap');
      let rays=0;
      if(robot){const shell=root.getObjectByName('robot-head-shell');require(!!shell,'missing robot head shell');const a=new THREE.Box3().setFromObject(shell),b=new THREE.Box3().setFromObject(crown);require([a.min.x,a.min.y,a.min.z,a.max.x,a.max.y,a.max.z,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite),'nonfinite robot headwear bounds');rays=144;}else for(let ring=0;ring<6;ring++)for(let direction=0;direction<24;direction++){
        const y=H*(cap.base_z_h+.015+(3-cap.base_z_h-.03)*ring/5)-bp.rig.carrier_rest_model.head_head_z;
        const a=2*Math.PI*(direction+.37)/24,localStart=new THREE.Vector3(Math.cos(a)*H*2,y,Math.sin(a)*H*2);
        const start=head.localToWorld(localStart),end=head.localToWorld(new THREE.Vector3(0,y,0));
        const ray=new THREE.Raycaster(start,end.sub(start).normalize());
        const skull=ray.intersectObject(sourceHead,true)[0],cover=ray.intersectObject(crown,true)[0];
        require(!!skull&&!!cover,JSON.stringify({error:'missing skull/cap ray intersection',headScale,animation,ring,direction}));
        const clearance=skull.distance-cover.distance;require(clearance>0,'head protrudes through cap');
        minimumClearance=Math.min(minimumClearance,clearance);rays++;
      }
      samples.push({headScale,animation,rays});
    }
  }
  const basePresentation=presentationForPresetId('base');if(candidate)basePresentation.look=resolveCharacterLook('base');
  applyHumanoidPresentation(instance,basePresentation);
  if(robot)require(hair.children.length===0,'robot unexpectedly rendered hair');else require(hair.visible,'hair not restored after removing cap');require(!root.getObjectByName('rpm-cap-crown'),'stale cap after role change');
  let hairContract='measured-profile';
  if(candidate){
    require(root.userData.characterBaseAvatarId==='rpm-shared-base-v1','candidate base avatar id missing');
    if(!robot)for(const [id,module] of Object.entries(CHARACTER_HAIR_MODULES)){
      const p=presentationForPresetId('base');p.look=resolveCharacterLook('base',{hairId:id});applyHumanoidPresentation(instance,p);
      if(module.style==='none'){require(hair.children.length===0,`hair-none rendered geometry`);continue}
      require(hair.visible&&hair.children.length>0,`hair module ${id} missing`);
      hair.traverse(n=>{if(n.geometry?.attributes?.position){const a=n.geometry.attributes.position;for(let i=0;i<a.count;i++)require([a.getX(i),a.getY(i),a.getZ(i)].every(Number.isFinite),`hair module ${id} has nonfinite geometry`)}});
    }
    const cook=presentationForPresetId('cook-v4');cook.look=resolveCharacterLook('cook-v4');applyHumanoidPresentation(instance,cook);
    require(!!root.getObjectByName('rpm-headwear-chef-v2'),'chef hat v2 missing');require(!hair.visible,'hair visible under chef hat');
    hairContract=robot?'robot-hairless':'modular-clean';
  }else{
    const positions=hair.children[0].geometry.attributes.position,minimum=Math.min(...Array.from({length:positions.count},(_,i)=>positions.getY(i)));
    require(Math.abs(minimum-(H*bp.hair_modules.short.hairline_z_h-bp.rig.carrier_rest_model.head_head_z))<1e-6,'v3 short hair did not use measured head profile');
  }
  applyHumanoidPresentation(instance,dish);
  require(!hair.visible&&!!root.getObjectByName('rpm-cap-crown'),'cap not restored after role change');
  return {ok:true,rpmVariant,samples,minimumClearanceScene:Number(minimumClearance.toFixed(6)),hairRestored:true,hairContract,bodyCustomizationLocked:candidate?Object.entries(CHARACTER_CANONICAL_BODY_OVERRIDES).every(([k,v])=>root.userData.characterRenderedProportions?.[k]===v):false};
}
