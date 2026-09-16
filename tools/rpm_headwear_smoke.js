import * as THREE from '../vendor/three.module.js';
import {createRPMBaseInstance,createRPMCandidateInstance,applyHumanoidDNA,applyHumanoidPresentation} from '../character-asset-pipeline.js?v=21';
import {generateCharacterDNA,customizeCharacterDNA} from '../character-contracts.js';
import {presentationForPresetId} from '../character-presentation-presets.js?v=6';

// Run in a browser against the actual skinned GLB and generated garment meshes.
export async function runRPMHeadwearSmoke(rpmVariant='rpm'){
  const require=(ok,message)=>{if(!ok)throw new Error(message)};
  const createRPM=rpmVariant==='rpm33'?createRPMCandidateInstance:createRPMBaseInstance;
  const dna=customizeCharacterDNA(generateCharacterDNA('rpm-headwear-regression'),{height:1,shoulders:1,torso:1,legs:1,head:1,hairStyle:'short'});
  const instance=await createRPM({dna,presentation:presentationForPresetId('dishwasher-v1')});
  const root=instance.root,bp=root.userData.rpmBlueprint,H=bp.model.head_unit,cap=bp.presentation_modules['dishwasher-v1'].cap;
  const head=root.getObjectByName('head'),sourceHead=root.getObjectByName('head-mesh'),hair=root.getObjectByName('character-dna-hair');
  const samples=[];let minimumClearance=Infinity;
  for(const headScale of bp.dna_limits.head){
    applyHumanoidDNA(instance,customizeCharacterDNA(dna,{head:headScale}));
    for(const animation of ['idle','walk','interact']){
      instance.play(animation);for(let i=0;i<30;i++)instance.tick(1/60);
      root.updateMatrixWorld(true);root.traverse(n=>{if(n.isSkinnedMesh){n.skeleton.update();n.computeBoundingSphere()}});
      const crown=root.getObjectByName('rpm-cap-crown');require(!!crown,'missing cap crown');require(!hair.visible,'hair visible under cap');
      let rays=0;
      for(let ring=0;ring<6;ring++)for(let direction=0;direction<24;direction++){
        const y=H*(cap.base_z_h+.015+(3-cap.base_z_h-.03)*ring/5)-bp.rig.carrier_rest_model.head_head_z;
        // Offset samples from mesh edges to avoid floating-point ray/edge ambiguity.
        const a=2*Math.PI*(direction+.37)/24,localStart=new THREE.Vector3(Math.cos(a)*H*2,y,Math.sin(a)*H*2);
        const start=head.localToWorld(localStart),end=head.localToWorld(new THREE.Vector3(0,y,0));
        const ray=new THREE.Raycaster(start,end.sub(start).normalize());
        const skull=ray.intersectObject(sourceHead,true)[0],cover=ray.intersectObject(crown,true)[0];
        require(!!skull&&!!cover,JSON.stringify({error:'missing skull/cap ray intersection',headScale,animation,ring,direction,skull:!!skull,cover:!!cover}));
        const clearance=skull.distance-cover.distance;
        require(clearance>0,'head protrudes through cap');minimumClearance=Math.min(minimumClearance,clearance);rays++;
      }
      samples.push({headScale,animation,rays});
    }
  }
  applyHumanoidPresentation(instance,presentationForPresetId('base'));
  require(hair.visible,'hair not restored after removing cap');require(!root.getObjectByName('rpm-cap-crown'),'stale cap after role change');
  const hairPositions=hair.children[0].geometry.attributes.position;
  const hairMinY=Math.min(...Array.from({length:hairPositions.count},(_,i)=>hairPositions.getY(i)));
  require(Math.abs(hairMinY-(H*bp.hair_modules.short.hairline_z_h-bp.rig.carrier_rest_model.head_head_z))<1e-6,'v3 short hair did not use measured head profile');
  applyHumanoidPresentation(instance,presentationForPresetId('dishwasher-v1'));
  require(!hair.visible&&!!root.getObjectByName('rpm-cap-crown'),'cap not restored after role change');
  return {ok:true,rpmVariant,samples,minimumClearanceScene:Number(minimumClearance.toFixed(6)),hairRestored:true,hairUsesMeasuredProfile:true};
}
