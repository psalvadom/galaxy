export async function runCharacterHandPropsSmoke(origin,rpmVariant='rpm'){
  const url=name=>new URL(name,origin).href;
  const [P,C,R,T]=await Promise.all([import(url('character-asset-pipeline.js?v=21')),import(url('character-contracts.js')),import(url('character-presentation-presets.js')),import(url('vendor/three.module.js'))]);
  const require=(ok,data)=>{if(!ok)throw new Error(JSON.stringify(data))};
  const roles=['cook-v4','waiter-v1','busser-v1','dishwasher-v1'],aliases=Object.keys(P.HUMANOID_ANIMATION_ALIASES),rpmFactory=rpmVariant==='rpm34'?'createGalaxyRobotInstance':rpmVariant==='rpm33'?'createRPMCandidateInstance':'createRPMBaseInstance';
  const base=C.generateCharacterDNA('42'),dnas=[base,C.customizeCharacterDNA(base,{height:.90,shoulders:.90,torso:.90,legs:.90,head:1.1}),C.customizeCharacterDNA(base,{height:1.1,shoulders:1.1,torso:1.1,legs:1.1,head:.92})];
  const stats={ok:false,rpmVariant,cases:0,frames:0,maxSupportGap:0,maxGripCenterError:0,maxLevelError:0,maxFrozenDelta:0,props:[],providers:['rpm','kenney']};
  const worldVerts=mesh=>{const a=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++)a.push(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld));return a};
  const triangleGap=(mesh,verts,point)=>{let best=Infinity;const index=mesh.geometry.index,tri=new T.Triangle(),closest=new T.Vector3();for(let i=0;i<index.count;i+=3){tri.set(verts[index.getX(i)],verts[index.getX(i+1)],verts[index.getX(i+2)]);tri.closestPointToPoint(point,closest);best=Math.min(best,point.distanceTo(closest))}return best};
  const volume=mesh=>{const verts=worldVerts(mesh);return {mesh,verts,bounds:new T.Box3().setFromPoints(verts)}};
  const inside=(v,p)=>{
    if(!v.bounds.containsPoint(p))return false;
    const ray=new T.Ray(p,new T.Vector3(.973,.163,.127).normalize()),index=v.mesh.geometry.index,hits=[],at=new T.Vector3();
    for(let i=0;i<index.count;i+=3)if(ray.intersectTriangle(v.verts[index.getX(i)],v.verts[index.getX(i+1)],v.verts[index.getX(i+2)],false,at))hits.push(p.distanceTo(at));
    const unique=hits.sort((a,b)=>a-b).filter((x,i,a)=>x>1e-5&&(i===0||x-a[i-1]>1e-5));return unique.length%2===1;
  };
  for(const provider of stats.providers)for(const [dnaIndex,dna] of dnas.entries())for(const role of roles){
    const instance=await P[provider==='rpm'?rpmFactory:'createHumanoidInstance']({dna,presentation:R.presentationForPresetId(role)});
    const root=instance.root,handMeshes=[],solids=[];root.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='rpm_hand')handMeshes.push(m);if(m.isSkinnedMesh&&(m.material.name==='rpm_base_shirt'||m.name==='head-mesh'))solids.push(m)});if(root.getObjectByName('rpm-apron-front'))solids.push(root.getObjectByName('rpm-apron-front'));
    for(const activity of role==='waiter-v1'?['tray','serve']:['interact'])for(const alias of aliases)for(const emotion of ['NEUTRAL','FELIZ','MOLESTO']){
      const ctx={provider,dnaIndex,role,activity,alias,emotion};
      P.applyHumanoidPresentation(instance,{...R.presentationForPresetId(role,alias,emotion),propActivity:activity});instance.play(alias);
      const prop=root.userData.characterPresentationProp;require(prop,{...ctx,error:'missing prop'});if(!stats.props.includes(prop))stats.props.push(prop);
      const group=root.getObjectByName('character-presentation-prop-right'),contact=root.getObjectByName('character-prop-contact');
      const duration=instance.clips.find(c=>c.name===P.HUMANOID_ANIMATION_ALIASES[alias]).duration;
      for(let frame=0;frame<16;frame++){
        instance.tick(duration/16);root.updateMatrixWorld(true);root.traverse(m=>{if(m.isSkinnedMesh)m.skeleton.update()});
        const at=contact.getWorldPosition(new T.Vector3());require(at.toArray().every(Number.isFinite),{...ctx,error:'invalid contact'});
        const service=prop==='tray'||prop==='plate',normal=new T.Vector3(0,1,0).transformDirection(group.matrixWorld);
        if(service){const error=normal.distanceTo(new T.Vector3(0,1,0));stats.maxLevelError=Math.max(stats.maxLevelError,error);require(error<1e-6,{...ctx,error:'dish tilts',tilt:error})}
        if(provider==='rpm'){
          const mesh=handMeshes[0],all=worldVerts(mesh),ids=[];
          const a=mesh.geometry.attributes;
          for(let i=0;i<a.position.count;i++)if(mesh.skeleton.bones[a.skinIndex.getX(i)]?.name==='hand-right')ids.push(i);
          const bounds=new T.Box3().setFromPoints(ids.map(i=>all[i]));
          if(service){const gap=triangleGap(mesh,all,at);stats.maxSupportGap=Math.max(stats.maxSupportGap,gap);require(gap<.0025,{...ctx,frame,error:'dish floats above hand',gap});require(Math.abs(at.y-bounds.max.y)<.0025,{...ctx,frame,error:'hand not beneath dish'})}
          else {const error=at.distanceTo(bounds.getCenter(new T.Vector3()));stats.maxGripCenterError=Math.max(stats.maxGripCenterError,error);require(error<.003,{...ctx,frame,error:'grip misses hand',distance:error})}
        }else{
          const rig=root.userData.characterHandRig,expected=rig.center.clone().applyMatrix4(rig.hand.matrixWorld);
          if(!service)require(at.distanceTo(expected)<1e-7,{...ctx,error:'legacy grip slipped'});
        }
        if(provider==='rpm'){
          const shapes=solids.map(volume);
          group.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position,at=new T.Vector3();
            for(let i=0;i<a.count;i++){at.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);for(const shape of shapes)require(!inside(shape,at),{...ctx,frame,error:'prop intersects body or apron',propPart:m.name,body:shape.mesh.name,at:at.toArray()})}
          });
        }
        stats.frames++;
      }
      const before=group.matrixWorld.toArray();for(let n=0;n<240;n++)instance.tick(0);
      root.updateMatrixWorld(true);const delta=Math.max(...before.map((v,i)=>Math.abs(v-group.matrixWorld.elements[i])));stats.maxFrozenDelta=Math.max(stats.maxFrozenDelta,delta);require(delta<1e-6,{...ctx,error:'prop accumulates pose',delta});
      stats.cases++;
    }
    P.applyHumanoidPresentation(instance,R.presentationForPresetId('base','idle','NEUTRAL'));instance.play('idle');instance.tick(1);
    require(!root.userData.characterPresentationProp&&root.getObjectByName('character-presentation-prop-right').children.length===0,{provider,role,error:'prop leaked after role change'});
    if(provider==='rpm')require(root.getObjectByName('forearm-right').quaternion.angleTo(root.userData.characterHandRig.forearmRest)<1e-5,{role,error:'elbow stayed bent without prop'});
  }
  stats.bodyAndApronVertexProbesPassed=true;stats.propReleasePassed=true;stats.ok=true;return stats;
}
