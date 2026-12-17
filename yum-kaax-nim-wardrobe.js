import * as THREE from './vendor/three.module.js';
import {createNimGameInstance,applyHumanoidPresentation,HUMANOID_ANIMATION_ALIASES} from './character-asset-pipeline.js?v=50';

const wardrobeVersion='yum-kaax-nim-3';
const palettes={
 cook:['#f4e9d2','#174d4b','#c47a43'],
 waiter:['#f0dfbe','#173e43','#d28b45'],
 busser:['#67a99b','#26645d','#e8ae65'],
 dishwasher:['#d8e5df','#256b73','#d39753'],
 local:['#d27d59','#557b76','#e3b778'],
 player:['#63a8a6','#bc835b','#efd29b'],
 explorer:['#c8a574','#6c8066','#d89b50'],
 jaguar:['#e3a84e','#715033','#f1ca78'],
 base:['#b2aa78','#587a73','#db9b60']
};
const materials=new Map();
function clothMaterial(role){
 const key='cloth-'+role;
 if(materials.has(key))return materials.get(key);
 const [shirt,apron,accent]=(palettes[role]||palettes.base).map(c=>new THREE.Color(c));
 if(role==='cook')shirt.set('#c5ded5');
 if(role==='waiter')shirt.set('#dfb879');
 const material=new THREE.MeshStandardMaterial({roughness:.86,metalness:0});
 const uniform=['cook','waiter','busser','dishwasher'].includes(role);
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{nimSkin:{value:new THREE.Color('#f4efe6')},nimShirt:{value:shirt},
   nimApron:{value:apron},nimAccent:{value:accent},nimShoe:{value:new THREE.Color('#544638')},
   nimUniform:{value:uniform?1:0},nimCook:{value:role==='cook'?1:0},nimJaguar:{value:role==='jaguar'?1:0}});
  shader.vertexShader='varying vec3 vNimRest;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvNimRest=position;');
  shader.fragmentShader=`
   varying vec3 vNimRest;
   uniform vec3 nimSkin,nimShirt,nimApron,nimAccent,nimShoe;
   uniform float nimUniform,nimCook,nimJaguar;
   vec2 nimHash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
   float nimEdge(float x){float w=max(fwidth(x),0.00035);return smoothstep(-w,w,x);}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   float nx=abs(vNimRest.x),ny=vNimRest.y,nz=vNimRest.z;
   vec3 fabric=nimSkin;
   float torso=nimEdge(ny-.182)*nimEdge(.363-ny)*nimEdge(.102-nx);
   float sleeve=nimEdge(ny-.277)*nimEdge(.347-ny)*nimEdge(nx-.075)*nimEdge(.139-nx)*nimUniform;
   fabric=mix(fabric,nimShirt,max(torso,sleeve));
   float apronWidth=mix(.080,.055,smoothstep(.28,.326,ny));
   float apron=nimEdge(ny-.207)*nimEdge(.326-ny)*nimEdge(nz-.025)*nimEdge(apronWidth-nx)*nimUniform;
   float straps=nimEdge(ny-.29)*nimEdge(.358-ny)*nimEdge(nx-.047)*nimEdge(.064-nx)*nimEdge(nz-.002)*nimUniform;
   fabric=mix(fabric,nimApron,max(apron,straps));
   float trim=nimEdge(ny-.238)*nimEdge(.247-ny)*nimEdge(nz-.035)*nimEdge(.073-nx)*nimUniform;
   float pocket=nimEdge(ny-.255)*nimEdge(.282-ny)*nimEdge(.040-nx)*nimEdge(nz-.035)*nimUniform;
   float pocketLine=nimEdge(.0018-abs(ny-.278))*pocket;
   fabric=mix(fabric,nimAccent,max(trim,pocketLine));
   fabric=mix(fabric,nimApron,pocket*.35);
   float buttons=0.0;
   for(int i=0;i<3;i++){
    float by=.335+float(i)*.009;
    buttons=max(buttons,nimEdge(.0025-length(vec2(nx-.020,ny-by)))*nimEdge(nz-.035));
   }
   fabric=mix(fabric,nimAccent,buttons*nimCook);
   float guestStripe=nimEdge(sin((ny-.18)*105.0)-.75)*torso*(1.0-nimUniform);
   fabric=mix(fabric,nimAccent,guestStripe*.52);
   fabric=mix(fabric,nimShoe,nimEdge(.054-ny));
   if(nimJaguar>0.5){
    vec2 uv=vec2(atan(vNimRest.x,vNimRest.z)*.10,ny)*38.0;
    vec2 cell=floor(uv),f=fract(uv);float d=2.0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 off=vec2(float(i),float(j)),h=nimHash(cell+off);
     d=min(d,length(off+.18+.64*h-f));
    }
    float spot=nimEdge(.31-d)*(.45+.55*nimEdge(d-.105));
    vec3 fur=mix(nimShirt,nimApron,spot);
    float face=nimEdge(1.0-length(vec2(vNimRest.x/.084,(ny-.504)/.089)))*nimEdge(nz-.055);
    fabric=mix(fur,nimSkin,face);
   }
   diffuseColor.rgb=fabric;
  `);
 };
 material.customProgramCacheKey=()=> 'yum-kaax-nim-cloth-v3';
 materials.set(key,material);return material;
}
function mat(color){
 if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));
 return materials.get(color);
}
function shape(group,geometry,color,x,y,z,sx=1,sy=1,sz=1){
 const m=new THREE.Mesh(geometry,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);
 m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
}
function attachAtRootCoordinates(root,boneName,group){
 let bone=null;root.traverse(n=>{if(n.isBone&&n.name===boneName)bone=n});
 if(!bone)return false;
 root.updateWorldMatrix(true,true);
 group.matrix.copy(bone.matrixWorld).invert().multiply(root.matrixWorld);
 group.matrixAutoUpdate=false;bone.add(group);return true;
}
function dress(root,role){
 const body=root.getObjectByName('NIM_CANON_BODY_SKIN');
 if(body)body.material=clothMaterial(role);
 if(['cook','waiter','busser','dishwasher'].includes(role)){
  const apron=new THREE.Group();apron.name='YUM_KAAX_APRON';
  const widths=[.091,.082,.064,.052],ys=[.142,.204,.27,.325];
  function panel(yValues,halfWidths,zOffset,color){
   const vertices=[],indices=[],n=16;
   for(let row=0;row<yValues.length;row++)for(let col=0;col<=n;col++){
    // Follow the same surface for the bib, edging and pocket.
    const y=yValues[row],x=(col/n*2-1)*halfWidths[row];
    const t=THREE.MathUtils.clamp((y-.27)/.055,0,1);
    const z=.075-.015*t-(6.5+4*t)*x*x;
    vertices.push(x,y,z+zOffset);
   }
   for(let row=0;row<yValues.length-1;row++)for(let col=0;col<n;col++){
    const a=row*(n+1)+col,b=a+n+1;indices.push(a,a+1,b,a+1,b+1,b);
   }
   const geo=new THREE.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
   const m=new THREE.Mesh(geo,mat(color));m.material.side=THREE.DoubleSide;m.castShadow=true;m.receiveShadow=true;apron.add(m);
  }
  panel(ys,widths,0,palettes[role][1]);
  panel([.205,.210],[.081,.080],.0015,palettes[role][2]);
  panel([.228,.258],[.036,.036],.003,palettes[role][2]);
  panel([.231,.254],[.032,.032],.004,palettes[role][1]);
  attachAtRootCoordinates(root,'torso',apron);
 }
 const headwear=new THREE.Group();headwear.name='YUM_KAAX_HEADWEAR';
 if(role==='cook'){
  shape(headwear,new THREE.CylinderGeometry(.086,.083,.035,24),'#eee1c7',0,.623,.006);
  shape(headwear,new THREE.CylinderGeometry(.087,.087,.008,24),'#22716a',0,.612,.006);
  const puff=new THREE.SphereGeometry(1,16,12);
  shape(headwear,puff,'#fff0d9',0,.664,.006,.086,.044,.080);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5;
   shape(headwear,puff,'#fff0d9',Math.cos(a)*.049,.670+Math.sin(a)*.005,.006-Math.sin(a)*.045,.041,.043,.039);
  }
 }else if(role==='jaguar'){
  const sphere=new THREE.SphereGeometry(1,18,12);
  for(const x of [-.076,.076]){
   shape(headwear,sphere,'#d59a47',x,.609,.005,.033,.038,.026);
   shape(headwear,sphere,'#57412c',x,.615,.025,.020,.024,.009);
  }
 }else if(role==='explorer'){
  shape(headwear,new THREE.CylinderGeometry(.13,.13,.012,32),'#ae8957',0,.609,.008);
  shape(headwear,new THREE.CylinderGeometry(.073,.091,.057,24),'#c49b65',0,.639,.008);
  shape(headwear,new THREE.CylinderGeometry(.091,.092,.009,24),'#55766b',0,.618,.008);
 }else if(role==='busser'||role==='player'||role==='dishwasher'){
  const color=role==='player'?'#d38b4e':'#347a71';
  shape(headwear,new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),color,0,.591,.005,.104,.052,.099);
  shape(headwear,new THREE.SphereGeometry(1,18,8),color,0,.596,.096,.084,.009,.063);
 }
 if(headwear.children.length)attachAtRootCoordinates(root,'head',headwear);
 if(role==='jaguar'){
  const tail=new THREE.Group();tail.name='YUM_KAAX_TAIL';
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.20,-.045),new THREE.Vector3(.035,.15,-.12),new THREE.Vector3(.095,.17,-.17),new THREE.Vector3(.11,.23,-.16)]);
  shape(tail,new THREE.TubeGeometry(curve,24,.015,10,false),'#d89a42',0,0,0);
  shape(tail,new THREE.SphereGeometry(.016,14,10),'#57412c',.11,.23,-.16);
  attachAtRootCoordinates(root,'torso',tail);
 }
 let prop=null,hand=null,palm=null;
 if(role==='waiter'){
  prop=new THREE.Group();prop.name='YUM_KAAX_TRAY';
  shape(prop,new THREE.CylinderGeometry(.092,.084,.012,24),'#ad7847',0,0,0);
  shape(prop,new THREE.CylinderGeometry(.044,.038,.009,20),'#f4dfb9',0,.010,0);
  shape(prop,new THREE.CylinderGeometry(.020,.015,.035,16),'#4c948a',0,.030,0);
  // Grip follows the mitten. Keep the tray level in actor space, even on a turn.
  hand=root.getObjectByName('hand-right');
  palm=hand.worldToLocal(root.localToWorld(new THREE.Vector3(-.122,.158,-.011)));
  root.add(prop);prop.visible=false;
 }
 return {headwear,prop,hand,palm};
}
export const yumKaaxNimAdapter=Object.freeze({
 providerId:'nim',mode:'humanoid',
 async mount({actorRoot,characterId,dna,presentation}){
  const instance=await createNimGameInstance({dna,presentation:{activity:'idle',emotion:presentation?.emotion}});
  actorRoot.add(instance.root);
  const role=String(presentation?.roleId||'base');
  let wardrobe;
  try{wardrobe=dress(instance.root,role)}catch(error){instance.mixer.stopAllAction();instance.root.removeFromParent();throw error}
  instance.root.userData.characterWardrobeVersion=wardrobeVersion;
  instance.root.userData.characterWardrobeRole=role;
  const handle={actorRoot,characterId,instance,role,wardrobe,presentation};
  this.update(handle,{presentation});return handle;
 },
 update(handle,{presentation}={}){
  if(!presentation)return;
  handle.presentation=presentation;
  applyHumanoidPresentation(handle.instance,{activity:presentation.activity,emotion:presentation.emotion,emotionLevel:presentation.emotionLevel});
  const activity=String(presentation.activity||'idle').toLowerCase();
  // The studio previews service. In the restaurant only actual orders use a tray.
  const serving=presentation.propActivity==null||['serve','tray'].includes(presentation.propActivity);
  handle.carrying=!!handle.wardrobe.prop&&serving&&(activity==='interact'||activity==='walk');
  const clip=handle.carrying?(activity==='walk'?'carry-walk':'carry-serve'):activity;
  handle.instance.play(HUMANOID_ANIMATION_ALIASES[activity]?clip:'idle');
  if(handle.wardrobe.prop&&!handle.carrying)handle.wardrobe.prop.visible=false;
 },
 tick(handle,dt){
  if(!handle?.instance)return;
  handle.instance.tick(dt);
  if(!handle.carrying)return;
  const {prop,hand,palm}=handle.wardrobe;
  handle.instance.root.worldToLocal(hand.localToWorld(prop.position.copy(palm)));
  prop.position.y+=.039;prop.position.z+=.027;
  prop.visible=prop.position.z>.095;
 },
 dispose(handle){
  if(!handle?.instance)return;
  const {root,mixer}=handle.instance;
  mixer.stopAllAction();mixer.uncacheRoot(root);root.removeFromParent();
 }
});
