import * as THREE from './vendor/three.module.js';
import {CHARACTER_COSTUME_NONE,characterCostumeDefinition} from './character-costume-registry.js?v=1';
import {JAGUAR_VISUAL_STYLE} from './character-visual-style.js?v=2';

const material=(color,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const mesh=(group,geometry,mat,name,pos=[0,0,0],scale=[1,1,1],rotation=null)=>{
  const node=new THREE.Mesh(geometry,mat.clone());node.name=name;node.position.set(...pos);node.scale.set(...scale);if(rotation)node.rotation.set(...rotation);group.add(node);return node;
};
const sphere=(group,radius,pos,mat,scale=[1,1,1],name='costume-part')=>mesh(group,new THREE.SphereGeometry(radius,16,10),mat,name,pos,scale);
const box=(group,size,pos,mat,rotation=null,name='costume-part')=>mesh(group,new THREE.BoxGeometry(...size),mat,name,pos,[1,1,1],rotation);
const cone=(group,radius,height,pos,mat,rotation=[0,0,0],name='costume-part')=>mesh(group,new THREE.ConeGeometry(radius,height,10),mat,name,pos,[1,1,1],rotation);
const spot=(group,radius,pos,mat,scale=[1,.85,.15])=>sphere(group,radius,pos,mat,scale,'costume-jaguar-spot');

const JAGUAR_BASE_OWNERSHIP_PARTS=Object.freeze([
  'PREMIUM_HEAD','PREMIUM_HAND_L','PREMIUM_HAND_R','PREMIUM_FOOT_L','PREMIUM_FOOT_R','PREMIUM_SOLE_L','PREMIUM_SOLE_R',
  'robot-head-shell','robot-hand-left','robot-hand-right','robot-foot-shell-left','robot-foot-shell-right','robot-sole-left','robot-sole-right'
]);
function setJaguarBaseOwnership(root,enabled){
  if(!root?.userData)return 0;
  const state=root.userData.characterJaguarBaseVisibility??={};let owned=0;
  for(const name of JAGUAR_BASE_OWNERSHIP_PARTS){const node=root.getObjectByName(name);if(!node)continue;owned++;if(enabled){if(!(name in state))state[name]=node.visible;node.visible=false}else if(name in state){node.visible=state[name]}}
  if(!enabled)root.userData.characterJaguarBaseVisibility={};
  root.userData.characterJaguarBaseOwnedHidden=!!enabled&&JAGUAR_BASE_OWNERSHIP_PARTS.every(name=>!root.getObjectByName(name)||root.getObjectByName(name).visible===false);
  return owned;
}
function setPremiumJaguarMode(root,enabled){
  const meshes=Array.isArray(root?.userData?.characterPremiumJaguarMeshes)?root.userData.characterPremiumJaguarMeshes:[];
  for(const node of meshes)node.visible=!!enabled;
  if(root?.userData){root.userData.characterPremiumJaguarActive=!!enabled&&meshes.length>0;root.userData.characterPremiumJaguarVisibleMeshes=enabled?meshes.filter(node=>node.visible).length:0;root.userData.characterPremiumJaguarBaseOwnedHidden=!!enabled&&root.userData.characterJaguarBaseOwnedHidden===true}
  return meshes.length;
}

export function renderCharacterCostume(root,refs,costumeId){
  const requested=characterCostumeDefinition(costumeId),costume=requested.renderable?requested:characterCostumeDefinition(CHARACTER_COSTUME_NONE);
  root.userData.characterCostumeId=costume.id;root.userData.characterCostumeSlots={...costume.slots};root.userData.characterCostumeRenderable=!!costume.renderable;
  if(refs.headGroup)refs.headGroup.visible=!costume.hideBaseParts?.includes('headwear');
  setPremiumJaguarMode(root,false);setJaguarBaseOwnership(root,false);
  if(costume.id===CHARACTER_COSTUME_NONE){root.userData.characterCostumeVisualProfile=null;return costume.id}
  if(costume.id!=='costume.jaguar-warrior.v1')return CHARACTER_COSTUME_NONE;
  setJaguarBaseOwnership(root,true);
  if(root.userData.characterPremiumJaguarAvailable&&setPremiumJaguarMode(root,true)>=40){
    root.userData.characterCostumeVisualProfile={version:5,language:'premium-structural-jaguar-v1',premiumStructural:true,trueHoodShell:true,rearLeakPrevented:true,baseOwnership:'head-hands-feet',faceFrame:{...JAGUAR_VISUAL_STYLE.faceFrame},spots:6,feathers:5};return costume.id;
  }
  renderJaguar(refs);root.userData.characterCostumeVisualProfile={version:JAGUAR_VISUAL_STYLE.version,language:JAGUAR_VISUAL_STYLE.language,faceFrame:{...JAGUAR_VISUAL_STYLE.faceFrame},spots:JAGUAR_VISUAL_STYLE.spots.budget,feathers:JAGUAR_VISUAL_STYLE.feathers.budget,premiumStructural:false,rearLeakPrevented:true,baseOwnership:'head-hands-feet'};return costume.id;
}

function renderJaguar(refs){
  const style=JAGUAR_VISUAL_STYLE;
  const jaguar=material(0xd99635,.59,0),dark=material(0x3b281d,.66,0),cream=material(0xf3e3c2,.62,0),red=material(0xa94936,.56,0),green=material(0x45633e,.58,0),gold=material(0xcda04b,.40,.15);
  const head=refs.costumeHeadGroup,torso=refs.costumeTorsoGroup,h=style.hood,cheek=style.cheek,muzzle=style.muzzle;
  sphere(head,h.radius,h.position,jaguar,h.scale,'costume-jaguar-hood');
  const spots=[[-.110,.235,.118,.023],[.105,.238,.116,.021],[-.070,.318,.055,.022],[.062,.322,.058,.018],[-.146,.178,.056,.019],[.144,.180,.054,.018]];
  for(const spec of spots)spot(head,spec[3],spec.slice(0,3),dark,[1,.86,.13]);
  for(const sign of [-1,1]){
    sphere(head,.060,[sign*.132,.318,-.006],jaguar,[.74,1,.58],'costume-jaguar-ear');
    sphere(head,.034,[sign*.132,.320,.018],dark,[.66,.86,.30],'costume-jaguar-inner-ear');
  }
  for(const sign of [-1,1])sphere(head,cheek.radius,[sign*cheek.x,cheek.y,cheek.z],cream,cheek.scale,'costume-jaguar-face-cheek');
  sphere(head,muzzle.radius,[-.044,muzzle.y,muzzle.z],cream,[1.04,.70,muzzle.zScale],'costume-jaguar-muzzle');
  sphere(head,muzzle.radius,[.044,muzzle.y,muzzle.z],cream,[1.04,.70,muzzle.zScale],'costume-jaguar-muzzle');
  sphere(head,.022,[0,.303,.150],dark,[1,.70,.50],'costume-jaguar-nose');
  for(const sign of [-1,1])cone(head,.012,.050,[sign*.070,.248,.171],cream,[0,0,Math.PI],'costume-jaguar-fang');
  const feathers=[[-.145,.354,-.106,.52,green],[-.076,.390,-.120,.25,red],[0,.408,-.126,0,cream],[.076,.390,-.120,-.25,green],[.145,.354,-.106,-.52,red]];
  for(const [x,y,z,rz,mat] of feathers){const feather=sphere(head,.074,[x,y,z],mat,[.28,1,.12],'costume-jaguar-feather');feather.rotation.z=rz}
  const collar=mesh(torso,new THREE.TorusGeometry(.142,.016,8,26),red,'costume-jaguar-collar',[0,.132,.030]);collar.rotation.x=.04;
  const medallion=mesh(torso,new THREE.CylinderGeometry(.029,.029,.012,20),gold,'costume-jaguar-medallion',[0,.086,.153]);medallion.rotation.x=Math.PI/2;
  for(const sign of [-2,-1,0,1,2])cone(torso,.009,.033,[sign*.033,.093-Math.abs(sign)*.005,.148],cream,[0,0,Math.PI],'costume-jaguar-collar-tooth');
  for(const [group,sign] of [[refs.costumeHandLeftGroup,-1],[refs.costumeHandRightGroup,1]]){
    sphere(group,.060,[0,-.012,.004],jaguar,[.96*style.silhouette.pawScale,.92*style.silhouette.pawScale,.90*style.silhouette.pawScale],'costume-jaguar-claw-glove');
    spot(group,.015,[sign*.020,.006,.047],dark,[.88,.78,.12]);
    for(const x of [-.022,0,.022])cone(group,.006,.021,[x,-.052,.036],cream,[Math.PI/2,0,0],'costume-jaguar-hand-claw');
  }
  for(const [group,sign] of [[refs.costumeLegLeftGroup,-1],[refs.costumeLegRightGroup,1]]){
    sphere(group,.075,[0,-.135,.030],jaguar,[.94*style.silhouette.pawScale,.58*style.silhouette.pawScale,1.20*style.silhouette.pawScale],'costume-jaguar-paw-boot');
    spot(group,.017,[sign*.020,-.128,.094],dark,[.88,.68,.12]);
    for(const x of [-.026,0,.026])cone(group,.007,.023,[x,-.150,.097],cream,[Math.PI/2,0,0],'costume-jaguar-foot-claw');
  }
  const tail=[[.08,-.02,-.12],[.14,-.05,-.15],[.18,-.10,-.16],[.20,-.16,-.14],[.19,-.21,-.10]];
  tail.forEach((pos,index)=>{sphere(torso,index===tail.length-1?.030:.035,pos,index===tail.length-1?dark:jaguar,[.75,1.15,.75],'costume-jaguar-tail');if(index===1||index===3)spot(torso,.014,[pos[0]+.006,pos[1],pos[2]+.023],dark,[.8,.8,.14])});
  const shield=refs.costumePropLeftGroup;
  const shieldR=.093*style.silhouette.shieldScale,disc=mesh(shield,new THREE.CylinderGeometry(shieldR,shieldR,.016,32),cream,'costume-jaguar-shield',[0,-.005,.074]);disc.rotation.x=Math.PI/2;
  mesh(shield,new THREE.TorusGeometry(shieldR+.001,.009,8,32),gold,'costume-jaguar-shield-rim',[0,-.005,.085]);
  box(shield,[.071,.060,.010],[-.033,.018,.087],red,null,'costume-jaguar-shield-red');
  box(shield,[.071,.060,.010],[.033,-.020,.087],green,null,'costume-jaguar-shield-green');
}
