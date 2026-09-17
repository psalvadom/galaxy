import * as THREE from './vendor/three.module.js';
import {CHARACTER_COSTUME_NONE,characterCostumeDefinition} from './character-costume-registry.js?v=1';

const material=(color,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const mesh=(group,geometry,mat,name,pos=[0,0,0],scale=[1,1,1],rotation=null)=>{
  const node=new THREE.Mesh(geometry,mat.clone());node.name=name;node.position.set(...pos);node.scale.set(...scale);if(rotation)node.rotation.set(...rotation);group.add(node);return node;
};
const sphere=(group,radius,pos,mat,scale=[1,1,1],name='costume-part')=>mesh(group,new THREE.SphereGeometry(radius,16,10),mat,name,pos,scale);
const box=(group,size,pos,mat,rotation=null,name='costume-part')=>mesh(group,new THREE.BoxGeometry(...size),mat,name,pos,[1,1,1],rotation);
const cone=(group,radius,height,pos,mat,rotation=[0,0,0],name='costume-part')=>mesh(group,new THREE.ConeGeometry(radius,height,10),mat,name,pos,[1,1,1],rotation);
const spot=(group,radius,pos,mat,scale=[1,.85,.15])=>sphere(group,radius,pos,mat,scale,'costume-jaguar-spot');

export function renderCharacterCostume(root,refs,costumeId){
  const requested=characterCostumeDefinition(costumeId),costume=requested.renderable?requested:characterCostumeDefinition(CHARACTER_COSTUME_NONE);
  root.userData.characterCostumeId=costume.id;root.userData.characterCostumeSlots={...costume.slots};root.userData.characterCostumeRenderable=!!costume.renderable;
  if(refs.headGroup)refs.headGroup.visible=!costume.hideBaseParts?.includes('headwear');
  if(costume.id===CHARACTER_COSTUME_NONE)return costume.id;
  if(costume.id!=='costume.jaguar-warrior.v1')return CHARACTER_COSTUME_NONE;
  renderJaguar(refs);return costume.id;
}

function renderJaguar(refs){
  const jaguar=material(0xd79332,.70),dark=material(0x39251a,.80),cream=material(0xf1dfba,.74),red=material(0xa34231,.78),green=material(0x48633d,.80),gold=material(0xc79b43,.66,.04);
  const head=refs.costumeHeadGroup,torso=refs.costumeTorsoGroup;
  sphere(head,.205,[0,.17,-.020],jaguar,[1.08,.96,.79],'costume-jaguar-hood');
  for(const spec of [[-.115,.225,.112,.025],[.115,.225,.112,.025],[-.075,.315,.060,.021],[.065,.322,.066,.018],[-.150,.160,.020,.020],[.145,.155,.018,.021]])spot(head,spec[3],spec.slice(0,3),dark);
  for(const sign of [-1,1]){
    sphere(head,.060,[sign*.132,.318,-.012],jaguar,[.72,1,.52],'costume-jaguar-ear');
    sphere(head,.034,[sign*.132,.320,.016],dark,[.68,.88,.28],'costume-jaguar-inner-ear');
  }
  sphere(head,.052,[-.046,.275,.145],cream,[1.02,.68,.58],'costume-jaguar-muzzle');
  sphere(head,.052,[.046,.275,.145],cream,[1.02,.68,.58],'costume-jaguar-muzzle');
  sphere(head,.024,[0,.300,.165],dark,[1,.72,.62],'costume-jaguar-nose');
  for(const sign of [-1,1])cone(head,.014,.055,[sign*.070,.245,.175],cream,[0,0,Math.PI],'costume-jaguar-fang');
  const feathers=[[-.14,.350,-.105,.50,green],[-.075,.385,-.125,.24,red],[0,.402,-.135,0,cream],[.075,.385,-.125,-.24,green],[.14,.350,-.105,-.50,red]];
  for(const [x,y,z,rz,mat] of feathers)box(head,[.050,.145,.020],[x,y,z],mat,[0,0,rz],'costume-jaguar-feather');
  const collar=mesh(torso,new THREE.TorusGeometry(.145,.018,8,24),red,'costume-jaguar-collar',[0,.135,.020]);
  collar.rotation.x=.04;
  const medallion=mesh(torso,new THREE.CylinderGeometry(.030,.030,.014,18),gold,'costume-jaguar-medallion',[0,.085,.151]);medallion.rotation.x=Math.PI/2;
  for(const sign of [-2,-1,0,1,2])cone(torso,.010,.036,[sign*.034,.092-Math.abs(sign)*.006,.145],cream,[0,0,Math.PI],'costume-jaguar-collar-tooth');
  for(const [group,sign] of [[refs.costumeHandLeftGroup,-1],[refs.costumeHandRightGroup,1]]){
    sphere(group,.058,[0,-.012,.002],jaguar,[.94,.92,.88],'costume-jaguar-claw-glove');
    spot(group,.016,[sign*.020,.005,.045],dark,[.9,.8,.16]);
    for(const x of [-.022,0,.022])cone(group,.006,.022,[x,-.052,.035],cream,[Math.PI/2,0,0],'costume-jaguar-hand-claw');
  }
  for(const [group,sign] of [[refs.costumeLegLeftGroup,-1],[refs.costumeLegRightGroup,1]]){
    sphere(group,.073,[0,-.145,.030],jaguar,[.92,.56,1.22],'costume-jaguar-paw-boot');
    spot(group,.018,[sign*.020,-.136,.092],dark,[.9,.7,.14]);
    for(const x of [-.026,0,.026])cone(group,.007,.024,[x,-.158,.095],cream,[Math.PI/2,0,0],'costume-jaguar-foot-claw');
  }
  const tail=[[.08,-.02,-.12],[.14,-.05,-.15],[.18,-.10,-.16],[.20,-.16,-.14],[.19,-.21,-.10]];
  tail.forEach((pos,index)=>{
    sphere(torso,index===tail.length-1?.030:.035,pos,index===tail.length-1?dark:jaguar,[.75,1.15,.75],'costume-jaguar-tail');
    if(index===1||index===3)spot(torso,.014,[pos[0]+.006,pos[1],pos[2]+.023],dark,[.8,.8,.14]);
  });
  const shield=refs.costumePropLeftGroup;
  const disc=mesh(shield,new THREE.CylinderGeometry(.093,.093,.018,28),cream,'costume-jaguar-shield',[0,-.005,.072]);disc.rotation.x=Math.PI/2;
  mesh(shield,new THREE.TorusGeometry(.094,.010,8,28),gold,'costume-jaguar-shield-rim',[0,-.005,.083]);
  box(shield,[.071,.060,.012],[-.033,.018,.087],red,null,'costume-jaguar-shield-red');
  box(shield,[.071,.060,.012],[.033,-.020,.087],green,null,'costume-jaguar-shield-green');
}
