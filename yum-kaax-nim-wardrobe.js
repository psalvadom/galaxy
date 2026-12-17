import * as THREE from './vendor/three.module.js';
import {createNimGameInstance,applyHumanoidPresentation,HUMANOID_ANIMATION_ALIASES} from './character-asset-pipeline.js?v=51';

const wardrobeVersion='yum-kaax-nim-5';
const palettes={
 owner:['#efb749','#24455a','#ffcf73'],
 cook:['#fff4df','#155751','#e8ad62'],
 waiter:['#f7e0ba','#263e4d','#cc8556'],
 busser:['#67a99b','#26645d','#e8ae65'],
 dishwasher:['#d8e5df','#256b73','#d39753'],
 local:['#d27d59','#557b76','#e3b778'],
 player:['#63a8a6','#bc835b','#efd29b'],
 explorer:['#c8a574','#6c8066','#d89b50'],
 jaguar:['#e3a84e','#715033','#f1ca78'],
 base:['#b2aa78','#587a73','#db9b60']
};
const materials=new Map();
// The hands overlap the hip in the bind pose. Use skin weights to separate
// sleeves from the torso and trousers instead of clipping a box through both.
function markLimbs(mesh){
 const geo=mesh.geometry;
 if(geo.hasAttribute('nimArm'))return;
 const {position,skinIndex,skinWeight}=geo.attributes;
 const upper=mesh.skeleton.bones.map(b=>/^(arm|forearm|hand)-/.test(b.name));
 const weights=new Float32Array(position.count);
 for(let i=0;i<weights.length;i++){
  for(let j=0;j<4;j++)if(upper[skinIndex.getComponent(i,j)])weights[i]+=skinWeight.getComponent(i,j);
 }
 geo.setAttribute('nimArm',new THREE.BufferAttribute(weights,1));
}
function clothMaterial(role){
 const key='cloth-'+role;
 if(materials.has(key))return materials.get(key);
 const [shirt,apron,accent]=(palettes[role]||palettes.base).map(c=>new THREE.Color(c));
 const pants=new THREE.Color(({cook:'#3b4141',waiter:'#403a37',player:'#e7c69c',explorer:'#b89969',local:'#465965'})[role]||'#384d51');
 const material=new THREE.MeshStandardMaterial({roughness:.86,metalness:0});
 const uniform=['cook','waiter','busser','dishwasher','owner'].includes(role);
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{nimSkin:{value:new THREE.Color('#f4efe6')},nimShirt:{value:shirt},
   nimPants:{value:pants},nimApron:{value:apron},nimAccent:{value:accent},nimShoe:{value:new THREE.Color('#544638')},
   nimUniform:{value:uniform?1:0},nimCook:{value:role==='cook'?1:0},nimJaguar:{value:role==='jaguar'?1:0}});
  shader.vertexShader='attribute float nimArm; varying float vNimArm; varying vec3 vNimRest;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvNimRest=position;vNimArm=nimArm;');
  shader.fragmentShader=`
   varying vec3 vNimRest;varying float vNimArm;
   uniform vec3 nimSkin,nimShirt,nimApron,nimAccent,nimShoe,nimPants;
   uniform float nimUniform,nimCook,nimJaguar;
   vec2 nimHash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
   float nimEdge(float x){float w=max(fwidth(x),0.00035);return smoothstep(-w,w,x);}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   float nx=abs(vNimRest.x),ny=vNimRest.y,nz=vNimRest.z;
   float arm=nimEdge(vNimArm-.46);
   float cuff=.259+.32*(nx-.102);
   float neck=.391+.009*smoothstep(-.015,.015,-nz)-.012*(1.0-smoothstep(.0,.041,nx))*nimEdge(nz);
   float waist=mix(.222,.245,nimUniform);
   float top=nimEdge(neck-ny)*mix(nimEdge(ny-waist),nimEdge(ny-cuff),arm);
   vec3 fabric=mix(nimSkin,nimShirt,top);
   float lower=nimEdge(waist+.002-ny)*(1.0-arm);
   float pants=lower*nimEdge(ny-.052);
   fabric=mix(fabric,nimPants,pants);
   fabric=mix(fabric,nimPants*1.36,pants*nimEdge(.072-ny));
   fabric=mix(fabric,nimShoe,lower*nimEdge(.053-ny));
   fabric=mix(fabric,nimShoe*.54,lower*nimEdge(.004-ny));
   float rim=nimEdge(ny-neck+.009)*top;
   float sleeve=nimEdge(cuff+.016-ny)*arm*top;
   fabric=mix(fabric,mix(nimShirt,nimApron,.26),sleeve);
   fabric=mix(fabric,nimApron,top*nimEdge(.0018-abs(ny-cuff-.004))*arm+rim);
   if(nimUniform>.5){
    // Continue the front straps across the shoulders and cross them on the back.
    float front=nimEdge(nz+.009);
    float crossX=abs((ny-.321)*.74);
    float strapX=mix(crossX,.042+(.365-ny)*.065,front);
    float distanceX=abs(nx-strapX);
    float straps=nimEdge(.0085-distanceX)*nimEdge(ny-mix(.242,.309,front))*nimEdge(.395-ny);
    fabric=mix(fabric,nimApron,straps);
    fabric=mix(fabric,nimAccent,straps*nimEdge(.00085-abs(distanceX-.006))*.68);
    float buttons=0.0;
    for(int i=0;i<3;i++){
     float by=.335+float(i)*.014;
     buttons=max(buttons,nimEdge(.0036-length(vec2(nx-.018,ny-by))));
    }
    fabric=mix(fabric,nimApron,buttons*nimCook*nimEdge(nz-.026));
   }else{
    float stripe=nimEdge(sin((ny-.18)*115.0)-.80)*top*(1.0-arm);
    fabric=mix(fabric,nimAccent,stripe*.65);
   }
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
 material.customProgramCacheKey=()=> 'yum-kaax-nim-cloth-v4';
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
// Model-space patterns for the v5 body. All panels, piping and fasteners
// share a single indexed mesh and material across instances of a role.
const aprons=new Map();
const apronFabric=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9});
function apronGeometry(role){
 if(aprons.has(role))return aprons.get(role);
 const [,fabric,accent]=palettes[role],cloth=new THREE.Color(fabric),thread=new THREE.Color(accent);
 const hem=cloth.clone().multiplyScalar(1.38),shadow=cloth.clone().multiplyScalar(.64);
 const positions=[],colors=[],indices=[];
 function strip(rows,n,color,surface){
  const start=positions.length/3;
  for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
   const u=2*i/n-1;
   positions.push(...surface(rows[j],u));colors.push(color.r,color.g,color.b);
   if(i===n||j===rows.length-1)continue;
   const a=start+j*(n+1)+i,b=a+n+1;
   indices.push(a,a+1,b,a+1,b+1,b);
  }
 }
 // Height, half-angle, side radius, depth, center. The skirt wraps past
 // the side seam, leaving an opening in back for the walking stride.
 const pattern=[
  [.143,2.40,.099,.089,-.006],[.165,2.35,.096,.086,-.006],
  [.207,2.21,.088,.081,-.005],[.237,2.04,.080,.077,-.004],
  [.258,1.94,.075,.074,-.002]
 ];
 function curved(rows,n,color,offset=0){
  strip(rows,n,color,([y,angle,rx,rz,cz],u)=>[
   Math.sin(u*angle)*(rx+offset),y,cz+Math.cos(u*angle)*(rz+offset)]);
 }
 curved(pattern,36,cloth);
 curved([[.248,.96,.074,.076,-.002],[.277,.91,.071,.074,-.002],
         [.307,.85,.068,.070,-.004],[.326,.86,.067,.067,-.005]],20,cloth);
 curved([[.322,.86,.067,.068,-.005],[.327,.86,.067,.067,-.005]],20,hem,.001);
 curved([[.145,2.39,.099,.089,-.006],[.150,2.38,.098,.089,-.006]],36,hem,.001);
 curved([[.153,2.38,.098,.088,-.006],[.155,2.37,.098,.088,-.006]],36,thread,.001);
 curved([[.239,Math.PI,.082,.080,-.004],[.247,Math.PI,.081,.079,-.004],
         [.26,Math.PI,.078,.078,-.003]],48,shadow);
 curved([[.248,Math.PI,.082,.080,-.004],[.251,Math.PI,.081,.080,-.004]],48,thread);
 // A folded pocket with a piped rim.
 const pocket=(rows,color,depth)=>strip(rows,16,color,([y,w],u)=>{
  const x=w*u;
  return [x,y,.076+(y-.2)*-.075-5.5*x*x+depth];
 });
 pocket([[.171,.028],[.18,.043],[.224,.043]],shadow,.002);
 pocket([[.174,.027],[.182,.040],[.223,.04]],hem,.003);
 pocket([[.218,.043],[.225,.043]],thread,.004);
 // Rounded brass snaps and a tied sash at the back.
 function oval(x,y,z,rx,ry,rz,color){
  const lat=Array.from({length:9},(_,i)=>Math.PI*(i/8-.5));
  strip(lat,12,color,(a,u)=>[x+rx*Math.sin(u*Math.PI)*Math.cos(a),y+ry*Math.sin(a),z+rz*Math.cos(u*Math.PI)*Math.cos(a)]);
 }
 for(const side of [-1,1]){
  oval(side*.042,.314,.049,.005,.005,.004,thread);
  if(role==='waiter')oval(side*.016,.362,.049,.016,.013,.008,thread);
  // Two leaves embroidered on the pocket.
  strip([0,.2,.5,.8,1],3,thread,(t,u)=>[
   side*(.015*t-.0038*u*Math.sin(t*Math.PI)),.188+.013*t+.004*u*Math.sin(t*Math.PI),.082-.002*t]);
  strip([0,.3,.65,1],5,hem,(t,u)=>[
   side*(.008+t*.023)+.009*u,.249-t*(side<0?.059:.046)+side*u*.003,-.088+.018*t-.006*Math.sin(t*4)+.002*u*u]);
  oval(side*.019,.249,-.085,.019,.010,.008,hem);
 }
 oval(0,.248,-.092,.012,.012,.01,cloth);
 if(role==='waiter')oval(0,.362,.057,.008,.009,.006,shadow);
 const geo=new THREE.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 // Only the lower panel folds up over the knees. The upper bib remains fitted.
 const seated=positions.slice();
 for(let i=0;i<seated.length;i+=3){
  const depth=positions[i+2],y=positions[i+1];
  const fold=THREE.MathUtils.smoothstep(depth,-.015,.055)*THREE.MathUtils.smoothstep(.23-y,0,.081);
  seated[i+1]+=(.233-y)*fold;
  seated[i+2]+=.085*fold;
 }
 geo.morphAttributes.position=[new THREE.Float32BufferAttribute(seated,3)];
 geo.computeVertexNormals();
 aprons.set(role,geo);return geo;
}
function dress(root,role){
 const body=root.getObjectByName('NIM_CANON_BODY_SKIN');
 if(body){markLimbs(body);body.material=clothMaterial(role)}
 let apron=null;
 if(['cook','waiter','busser','dishwasher','owner'].includes(role)){
  apron=new THREE.Mesh(apronGeometry(role),apronFabric);apron.name='YUM_KAAX_APRON';
  apron.castShadow=true;apron.receiveShadow=true;
  attachAtRootCoordinates(root,'torso',apron);
 }
 const headwear=new THREE.Group();headwear.name='YUM_KAAX_HEADWEAR';
 if(role==='cook'){
  // Rounded band seated on the crown, topped by a softly pleated toque.
  const brim=[[.062,.588],[.086,.588],[.09,.591],[.091,.61],[.093,.624],[.09,.629],[.066,.63]];
  shape(headwear,new THREE.LatheGeometry(brim.map(([x,y])=>new THREE.Vector2(x,y)),40),'#f7ebd5',0,0,-.004);
  shape(headwear,new THREE.CylinderGeometry(.0913,.091,.006,40),'#22716a',0,.599,-.004);
  const puff=new THREE.SphereGeometry(1,56,18),v=puff.attributes.position;
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
   const pleat=Math.cos(7*Math.atan2(z,x))*(1-y*y);
   const width=.104*(1+.13*y+.085*pleat);
   v.setXYZ(i,x*width,.659+y*.055+.008*pleat+.008*x,z*width);
  }
  puff.computeVertexNormals();shape(headwear,puff,'#fff4e2',0,0,-.004);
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
 if(role==='waiter'||role==='owner'){
  prop=new THREE.Group();prop.name='YUM_KAAX_TRAY';
  shape(prop,new THREE.CylinderGeometry(.092,.084,.012,24),'#ad7847',0,0,0);
  shape(prop,new THREE.CylinderGeometry(.044,.038,.009,20),'#f4dfb9',0,.010,0);
  shape(prop,new THREE.CylinderGeometry(.020,.015,.035,16),'#4c948a',0,.030,0);
  // Grip follows the mitten. Keep the tray level in actor space, even on a turn.
  hand=root.getObjectByName('hand-right');
  palm=hand.worldToLocal(root.localToWorld(new THREE.Vector3(-.122,.158,-.011)));
  root.add(prop);prop.visible=false;
 }
 return {headwear,prop,hand,palm,apron};
}
export const yumKaaxNimAdapter=Object.freeze({
 providerId:'nim',mode:'humanoid',
 async mount({actorRoot,characterId,dna,presentation}){
  // Keep guests and staff from inhaling in unison. The studio begins at rest.
  const seed=String(characterId).split('').reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261);
  const idlePhase=characterId==='studio'?0:((Math.imul(seed,2654435761)>>>0)/4294967296);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
  const instance=await createNimGameInstance({dna,idlePhase:reduced?0:idlePhase,reduced,presentation:{activity:'idle',emotion:presentation?.emotion}});
  actorRoot.add(instance.root);
  const role=String(presentation?.roleId||'base');
  let wardrobe;
  try{wardrobe=dress(instance.root,role)}catch(error){instance.mixer.stopAllAction();instance.root.removeFromParent();throw error}
  instance.root.userData.characterWardrobeVersion=wardrobeVersion;
  instance.root.userData.characterWardrobeRole=role;
  const eyes=['EYE_L','EYE_R'].map(name=>instance.root.getObjectByName(name));
  const handle={actorRoot,characterId,instance,role,wardrobe,presentation,eyes,
   blinkTime:idlePhase*5.6,blinkPeriod:5.6+.9*idlePhase,blinkScale:1,reduced};
  this.update(handle,{presentation});return handle;
 },
 update(handle,{presentation}={}){
  if(!presentation)return;
  // Restore the expression before an emotion change or transition.
  for(const eye of handle.eyes)eye.scale.y/=handle.blinkScale;
  handle.blinkScale=1;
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
  if(!handle.reduced&&handle.instance.animation==='idle'){
   handle.blinkTime=(handle.blinkTime+Math.max(0,dt))%handle.blinkPeriod;
   const closure=1-THREE.MathUtils.smoothstep(Math.abs(handle.blinkTime-3.12),.014,.108);
   const scale=1-.91*closure;
   for(const eye of handle.eyes)eye.scale.y*=scale/handle.blinkScale;
   handle.blinkScale=scale;
  }
  const apron=handle.wardrobe.apron;
  if(apron){
   const fold=handle.instance.animation==='sit'?1:0;
   apron.morphTargetInfluences[0]=THREE.MathUtils.damp(apron.morphTargetInfluences[0],fold,21,Math.max(0,dt));
  }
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
