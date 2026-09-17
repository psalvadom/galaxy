// Self-contained browser test; the runner can execute it against local or public assets.
export async function runCharacterAnimationSmoke(origin,rpmVariant='rpm'){
  const url=name=>new URL(name,origin).href;
  const [P,C,R,T]=await Promise.all([import(url('character-asset-pipeline.js?v=21')),import(url('character-contracts.js')),import(url('character-presentation-presets.js?v=6')),import(url('vendor/three.module.js'))]);
  const require=(ok,detail)=>{if(!ok)throw new Error(JSON.stringify(detail))};
  const snapshot=root=>{const values=[];root.traverse(n=>{if(n.isBone)values.push(...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray())});require(values.every(Number.isFinite),'nonfinite bone pose');return values};
  const difference=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
  const rpmFactory=rpmVariant==='rpm34'?'createGalaxyRobotInstance':rpmVariant==='rpm33'?'createRPMCandidateInstance':'createRPMBaseInstance';
  const make=(provider,role,alias,emotion)=>P[provider==='rpm'?rpmFactory:'createHumanoidInstance']({dna:C.generateCharacterDNA('42'),presentation:R.presentationForPresetId(role,alias,emotion)});
  const advance=(i,seconds,fps)=>{for(let n=0;n<Math.round(seconds*fps);n++)i.tick(1/fps)};
  const roles=['base','cook-v4','waiter-v1','busser-v1','dishwasher-v1'],aliases=Object.keys(P.HUMANOID_ANIMATION_ALIASES),cases=[];
  let maxFrozenPoseDelta=0;
  for(const provider of ['rpm','kenney'])for(const role of roles){
    const instance=await make(provider,role,'idle','NEUTRAL');
    for(const alias of aliases)for(const emotion of ['NEUTRAL','FELIZ','MOLESTO']){
      P.applyHumanoidPresentation(instance,R.presentationForPresetId(role,alias,emotion));require(instance.play(alias),{provider,alias,error:'missing supported animation'});advance(instance,.5,60);
      const before=snapshot(instance.root);for(let n=0;n<360;n++)instance.tick(0);
      const drift=difference(before,snapshot(instance.root));maxFrozenPoseDelta=Math.max(maxFrozenPoseDelta,drift);
      require(drift<1e-6,{provider,role,alias,emotion,error:'presentation accumulated on a frozen animation',drift});cases.push({provider,role,alias,emotion});
    }
  }
  const seams={cases:0,maxSleeveArm:0,maxArmHand:0};
  for(const role of roles){
    const instance=await make('rpm',role,'idle','NEUTRAL'),meshes=[];
    instance.root.getObjectByName('body-mesh').traverse(n=>{if(n.isSkinnedMesh)meshes.push(n)});
    const bp=instance.root.userData.rpmBlueprint,groups={};
    for(const [side,sign] of [['left',1],['right',-1]]){
      const sleeve=[],upper=[],skin=[],hand=[];
      for(const mesh of meshes){const attrs=mesh.geometry.attributes;for(let v=0;v<attrs.position.count;v++){
        const x=attrs.position.getX(v),y=attrs.position.getY(v);if(sign*x<=.10)continue;
        const bone=mesh.skeleton.bones[attrs.skinIndex.getX(v)]?.name,ref={mesh,v};
        if(bone==='torso'&&y>.30)sleeve.push(ref);
        if(['arm-','forearm-','hand-'].some(prefix=>bone===prefix+side)){if(y>.32)upper.push(ref);if(mesh.material.name==='rpm_skin')skin.push(ref);if(mesh.material.name==='rpm_hand')hand.push(ref)}
      }}
      require(sleeve.length&&upper.length&&skin.length&&hand.length,'missing arm seam samples');groups[side]={sleeve,upper,skin,hand};
    }
    const vertices=ids=>ids.map(({mesh,v})=>mesh.getVertexPosition(v,new T.Vector3()).applyMatrix4(mesh.matrixWorld));
    const gap=(a,b)=>{let best=Infinity;for(const x of a)for(const y of b)best=Math.min(best,x.distanceToSquared(y));return Math.sqrt(best)};
    for(const alias of aliases)for(const emotion of ['NEUTRAL','FELIZ','MOLESTO']){
      P.applyHumanoidPresentation(instance,R.presentationForPresetId(role,alias,emotion));instance.play(alias);advance(instance,.5,60);
      const duration=instance.clips.find(c=>c.name===P.HUMANOID_ANIMATION_ALIASES[alias])?.duration||1;
      for(let frame=0;frame<24;frame++){
        instance.tick(duration/24);instance.root.updateMatrixWorld(true);for(const mesh of meshes)mesh.skeleton.update();
        for(const group of Object.values(groups)){
          const shoulder=gap(vertices(group.sleeve),vertices(group.upper)),wrist=gap(vertices(group.skin),vertices(group.hand));
          seams.maxSleeveArm=Math.max(seams.maxSleeveArm,shoulder);seams.maxArmHand=Math.max(seams.maxArmHand,wrist);
          require(shoulder<=bp.motion_contract.arm_chain.max_sleeve_skin_seam_scene_units,{role,alias,emotion,frame,error:'sleeve/arm gap',shoulder});
          require(wrist<=bp.motion_contract.arm_chain.max_skin_hand_seam_scene_units,{role,alias,emotion,frame,error:'arm/hand gap',wrist});
        }
      }
      seams.cases++;
    }
  }
  const timing=[];
  for(const provider of ['rpm','kenney'])for(const role of ['cook-v4','waiter-v1'])for(const alias of ['sit','walk','interact']){
    const slow=await make(provider,role,alias,'FELIZ'),fast=await make(provider,role,alias,'FELIZ');slow.play(alias);fast.play(alias);advance(slow,2,30);advance(fast,2,120);
    const drift=difference(snapshot(slow.root),snapshot(fast.root));require(drift<1e-5,{provider,role,alias,error:'pose depends on frame rate',drift});timing.push({provider,role,alias,drift});
  }
  const neutral=await make('rpm','cook-v4','idle','NEUTRAL');neutral.tick(0);
  const neutralArms=['arm-left','arm-right'].map(name=>neutral.root.getObjectByName(name).quaternion.toArray());
  P.applyHumanoidPresentation(neutral,R.presentationForPresetId('cook-v4','sit','NEUTRAL'));neutral.play('sit');advance(neutral,1,60);
  for(const [index,name] of ['arm-left','arm-right'].entries())require(difference(neutralArms[index],neutral.root.getObjectByName(name).quaternion.toArray())<1e-6,'Sit applied the carrier arm rest angle twice');
  // The Quaternius reference has a separate rig; verify its exposed poses independently.
  const Q=await import(url('character-outfit-quaternius.js')),quaternius=[];
  for(const role of ['base','cook-v4']){
    const instance=await Q.createQuaterniusCookCapableInstance({dna:C.generateCharacterDNA('42'),presentation:R.presentationForPresetId(role)});
    for(const alias of ['idle','walk','interact','sit']){
      Q.applyQuaterniusCookPresentation(instance,R.presentationForPresetId(role,alias,'FELIZ'));require(instance.play(alias),{provider:'quaternius',alias,error:'missing animation'});advance(instance,1,60);
      const before=snapshot(instance.root);for(let n=0;n<360;n++)instance.tick(0);const drift=difference(before,snapshot(instance.root));require(drift<1e-6,{provider:'quaternius',role,alias,drift});quaternius.push({role,alias,drift});
    }
  }
  const sit=await make('rpm','cook-v4','sit','FELIZ');sit.play('sit');advance(sit,1,60);const seated=snapshot(sit.root);advance(sit,30,60);
  require(difference(seated,snapshot(sit.root))<1e-6,'Sit drifts over 30 seconds');
  const dna=C.customizeCharacterDNA(C.generateCharacterDNA('42'),{head:1.02,shoulders:1.03,torso:1.02,legs:.98,height:1.04});P.applyHumanoidDNA(sit,dna);advance(sit,1,60);
  const proportions=sit.root.userData.characterRenderedProportions||{};
  if(['rpm33','rpm34'].includes(rpmVariant)){
    for(const key of ['height','shoulders','torso','legs','head'])require(Math.abs(Number(proportions[key])-1)<1e-6,{error:'Galaxy base avatar accepted body customization',key,value:proportions[key]});
  }else{
    require(Math.abs(sit.root.getObjectByName('head').scale.x-1.02)<1e-6,'animation erased edited head proportion');
    require(Math.abs(sit.root.getObjectByName('torso').scale.x-1.03)<1e-6,'animation erased edited shoulder proportion');
  }
  P.applyHumanoidPresentation(sit,R.presentationForPresetId('cook-v4','idle','NEUTRAL'));sit.play('idle');sit.tick(0);
  const fresh=await P[rpmFactory]({dna,presentation:R.presentationForPresetId('cook-v4','idle','NEUTRAL')});fresh.tick(0);
  require(difference(snapshot(sit.root),snapshot(fresh.root))<1e-6,'return to idle restored stale DNA or pose');
  return {ok:true,rpmVariant,cases:cases.length,providers:['rpm','kenney'],roles,aliases,emotions:['NEUTRAL','FELIZ','MOLESTO'],maxFrozenPoseDelta,seams,timing,quaternius,neutralSitArmsAligned:true,seated30SecondsStable:true,dnaEditsPreserved:!['rpm33','rpm34'].includes(rpmVariant),bodyCustomizationLocked:['rpm33','rpm34'].includes(rpmVariant),idleRestored:true};
}
