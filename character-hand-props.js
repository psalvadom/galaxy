import * as THREE from './vendor/three.module.js';

const bone=(root,name)=>{let result=null;root.traverse(n=>{if(n.isBone&&n.name===name)result=n});return result};
const isService=prop=>prop==='tray'||prop==='plate';
const WORLD_UP=new THREE.Vector3(0,1,0);

// Capture the actual hand surface before DNA, clips or presentation modify the bind pose.
export function captureCharacterHandRig(root){
  const arm=bone(root,'arm-right'),hand=bone(root,'hand-right')||arm,forearm=bone(root,'forearm-right');
  if(!arm||!hand)return null;
  root.updateMatrixWorld(true);
  const points=[],body=root.getObjectByName('body-mesh');
  body?.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    mesh.skeleton.update();
    const a=mesh.geometry.attributes;
    for(let i=0;i<a.position.count;i++){
      if(mesh.skeleton.bones[a.skinIndex.getX(i)]!==hand)continue;
      const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
      points.push(hand.worldToLocal(p));
    }
  });
  if(!points.length)return null;
  let surface=points;
  if(!forearm){
    // The legacy carrier has one rigid arm. Its distal quarter is the mitten hand.
    const bounds=new THREE.Box3().setFromPoints(points),size=bounds.getSize(new THREE.Vector3());
    const axis=['x','y','z'].sort((a,b)=>size[b]-size[a])[0],negative=Math.abs(bounds.min[axis])>Math.abs(bounds.max[axis]);
    surface=points.filter(p=>negative?p[axis]<bounds.min[axis]+size[axis]*.22:p[axis]>bounds.max[axis]-size[axis]*.22);
  }
  const bounds=new THREE.Box3().setFromPoints(surface);
  const rig={arm,hand,forearm,center:bounds.getCenter(new THREE.Vector3()),radii:bounds.getSize(new THREE.Vector3()).multiplyScalar(.5),
    armRest:arm.quaternion.clone(),forearmRest:forearm?.quaternion.clone(),surface,
    point:new THREE.Vector3(),world:new THREE.Vector3(),scale:new THREE.Vector3(),rotation:new THREE.Quaternion(),matrix:new THREE.Matrix4(),
    pose:new THREE.Quaternion(),euler:new THREE.Euler(),direction:new THREE.Vector3()};
  root.userData.characterHandRig=rig;return rig;
}

export function applyCharacterHandPose(root){
  const rig=root.userData.characterHandRig,prop=root.userData.characterPresentationProp;
  if(!rig||!prop)return;
  const {arm,forearm,pose,euler}=rig,contract=root.userData.rpmBlueprint?.motion_contract?.hand_props;
  if(isService(prop)){
    // Carrying owns the working arm; locomotion and emotion still move the rest of the body.
    pose.setFromEuler(euler.set(forearm?-.68:0,forearm?-.45:.85,forearm?-.28:.10));
    arm.quaternion.copy(rig.armRest).multiply(pose);
    if(forearm){pose.setFromEuler(euler.set(-Number(contract?.elbow_flexion_radians??1.22),0,0));forearm.quaternion.copy(rig.forearmRest).multiply(pose)}
  }else if(forearm){
    // Keep a small amount of the working clip while avoiding a tool sweep through the face.
    arm.quaternion.slerp(rig.armRest,.72);
    pose.setFromEuler(euler.set(-.12,0,-.10));arm.quaternion.multiply(pose);
    pose.setFromEuler(euler.set(-Number(contract?.tool_elbow_flexion_radians??.62),0,0));forearm.quaternion.copy(rig.forearmRest).multiply(pose);
  }
}

export function updateCharacterHandProp(root){
  const rig=root.userData.characterHandRig,group=root.userData.characterPresentationOverlay?.propRightGroup;
  const prop=root.userData.characterPresentationProp;if(!rig||!group||!prop)return;
  const {hand,center,radii,point,world,matrix,rotation,scale,direction}=rig;
  hand.updateWorldMatrix(true,false);
  if(isService(prop)||prop==='towel'){
    point.copy(center);
    if(isService(prop)){
      // Support of the transformed hand ellipsoid along world up, including nonuniform DNA scales.
      const e=hand.matrixWorld.elements,den=Math.hypot(radii.x*e[1],radii.y*e[5],radii.z*e[9]);
      if(den>1e-8)point.addScaledVector(world.set(radii.x*radii.x*e[1],radii.y*radii.y*e[5],radii.z*radii.z*e[9]),1/den);
    }
    point.applyMatrix4(hand.matrixWorld);
    root.getWorldQuaternion(rotation);direction.set(0,0,1).applyQuaternion(rotation);
    rotation.setFromAxisAngle(WORLD_UP,Math.atan2(direction.x,direction.z));
    root.getWorldScale(scale);scale.setScalar(Math.abs(scale.x));
    matrix.compose(point,rotation,scale);
    group.matrixAutoUpdate=false;group.matrix.copy(group.parent.matrixWorld).invert().multiply(matrix);group.matrixWorldNeedsUpdate=true;
  }else{
    group.matrixAutoUpdate=true;group.position.copy(center);group.rotation.set(1.0,-.10,.22);group.scale.setScalar(1);group.updateMatrix();
  }
  group.updateWorldMatrix(false,true);
}

export function buildCharacterHandProp(root,group,preset,prop){
  const compact=!!root.userData.rpmBlueprint,geometry=preset.propGeometry?.[prop]||{};
  const material=color=>new THREE.MeshStandardMaterial({color,roughness:.82,metalness:0});
  const metal=material(preset.palette?.prop??0xb8c8c2),handle=material(preset.palette?.propHandle??0x5d4032);
  const add=(shape,name,pos,mat=metal)=>{const mesh=new THREE.Mesh(shape,mat);mesh.name=name;mesh.position.set(...pos);group.add(mesh);return mesh};
  const box=(size,name,pos,mat)=>add(new THREE.BoxGeometry(...size),name,pos,mat);
  const scale=compact?1:1.3;
  if(prop==='spatula'||prop==='dishBrush'){
    const length=.115*scale;
    box([.014*scale,length,.014*scale],'character-prop-handle',[0,length*.26,0],handle);
    const blade=prop==='spatula'?[.058,.068,.010]:[.050,.050,.028];
    box(blade.map(x=>x*scale),'character-prop-tool-head',[0,length*.76+blade[1]*scale*.5,0]);
  }else if(isService(prop)){
    const radius=(Number(geometry.radius)||(prop==='tray'?.096:.064))*(compact?.82:1);
    const thickness=prop==='tray'?.012:.010;
    add(new THREE.CylinderGeometry(radius,radius,thickness,24),'character-prop-support-surface',[0,thickness/2,0],prop==='plate'?material(0xeee8dc):metal);
    const rim=add(new THREE.TorusGeometry(radius-.003,.003,6,24),'character-prop-rim',[0,thickness,0]);rim.rotation.x=Math.PI/2;
    if(prop==='tray'){
      const r=(Number(geometry.cupRadius)||.021)*(compact?.82:1),h=.040;
      add(new THREE.CylinderGeometry(r,r*.82,h,14),'character-prop-cup',[0,thickness+h/2,0],material(0xe7e0d4));
    }
  }else if(prop==='towel'){
    box([.052*scale,.090*scale,.009*scale],'character-prop-towel',[0,-.039*scale,0]);
  }
  const contact=new THREE.Object3D();contact.name='character-prop-contact';group.add(contact);
  // The contact is the handle grip, cloth pinch, or underside of a supported dish.
}
