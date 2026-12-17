// Visual layer for the fixed Yum Kaax quick-service layout. Units match the simulation.
// Static pieces share a draw call. All picks still go to the original game meshes.
import * as THREE from './vendor/three.module.js';

const tau = 2 * Math.PI;
const ink = 0x163f42, jade = 0x27857a, honey = 0xc17b41, oak = 0x77452e;
const cream = 0xffebbf, brass = 0xefad56, clay = 0xca5935;
const ignorePick = () => {};

// Flatten colored primitives at build time, including their local rotations.
// The buffer has no material groups, so a row of slats costs no extra draws.
function batch() {
  const positions = [], normals = [], colors = [], indices = [];
  const color = new THREE.Color(), offset = new THREE.Vector3(), scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  const normal = new THREE.Matrix3(), vector = new THREE.Vector3();
  const cube = new THREE.BoxGeometry(), ball = new THREE.SphereGeometry(1, 6, 4);
  function add(geo, tint, x, y, z, w, h, d, rx=0, ry=0, rz=0) {
    const start = positions.length / 3;
    rotation.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    matrix.compose(offset.set(x,y,z), rotation, scale.set(w,h,d));
    normal.getNormalMatrix(matrix);
    color.setHex(tint);
    const attr = geo.attributes;
    for (let i=0; i<attr.position.count; i++) {
      vector.fromBufferAttribute(attr.position,i).applyMatrix4(matrix);
      positions.push(vector.x, vector.y, vector.z);
      vector.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);
      normals.push(vector.x, vector.y, vector.z);
      colors.push(color.r, color.g, color.b);
    }
    for (const i of geo.index.array) indices.push(start+i);
  }
  function build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    return geometry;
  }
  return {
    box: (...args) => add(cube,...args),
    oval: (...args) => add(ball,...args),
    pot: (c,x,y,z,r1,r2,h,n=12) => add(new THREE.CylinderGeometry(r1,r2,h,n>16?n:Math.max(6,n-4)),c,x,y,z,1,1,1),
    build
  };
}

function canvasMap(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size/1024, size/1024);
  paint(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
function pool(ctx,x,y,w,h,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,h);
  const fade = ctx.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,color);
  fade.addColorStop(1,'transparent');
  ctx.fillStyle = fade;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}
function diamond(ctx,x,y,r,c) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.PI/4);
  ctx.fillStyle=c;
  ctx.fillRect(-r,-r,2*r,2*r);
  ctx.restore();
}

function tileFloor(ctx,tables) {
  // BoxGeometry's upward face has +Z down the canvas.
  ctx.scale(1024/7.1,1024/5.7);
  ctx.translate(3.55,3.1);
  ctx.fillStyle='#a68b73';
  ctx.fillRect(-3.55,-3.1,7.1,5.7);
  const tiles=['#ebcca2','#f0d3ad','#f3dab9','#efd2a9','#efd1a4','#e7c8a2'];
  const step=.45;
  for(let i=-8;i<8;i++) for(let j=-7;j<6;j++) {
    const x=i*step,z=j*step;
    ctx.fillStyle=tiles[(i*i+17*j*j+i*j+4*i+120)%tiles.length];
    ctx.fillRect(x+.004,z+.004,step-.008,step-.008);
    ctx.fillStyle='#fff1cc70';
    ctx.fillRect(x+.006,z+.006,step-.015,.009);
    diamond(ctx,x,z,.031,'#956448');
    diamond(ctx,x,z,.021,'#477465');
  }
  // Painted cement tile border along the open sides.
  for(const side of [-1,1]) {
    ctx.save();
    if(side===1)ctx.rotate(Math.PI/2);
    const z=side===1?-3.23:-2.83;
    ctx.fillStyle='#31766c';ctx.fillRect(-3.55,z-.102,7.1,.204);
    for(let i=-18;i<=18;i++){
      diamond(ctx,i*.20,z,.061,'#f7d499');
      diamond(ctx,i*.20,z,.031,'#ae5434');
    }
    ctx.restore();
  }
  // Soft afternoon shade along the arcade, angled away from the open edge.
  const light=ctx.createLinearGradient(-3.4,0,3.45,-1.4);
  light.addColorStop(0,'#43263166');
  light.addColorStop(.6,'#6b423316');
  light.addColorStop(1,'#fffbb843');
  ctx.fillStyle=light;
  ctx.fillRect(-3.55,-3.1,7.1,5.7);
  // Baked contact shade is valid only in this fixed, non-buildable scenario.
  for(const t of tables) {
    const {x,z}=t.group.position;
    pool(ctx,x-.14,z+.13,.87,.79,'#492110a3');
    pool(ctx,x-.245,z+.218,.557,.557,'#47302578');
    pool(ctx,x,z,.37,.35,'#32170ce3');
    for(const c of t.chairs) if(c.visible) {
      const cx=x+c.position.x,cz=z+c.position.z;
      pool(ctx,cx-.035,cz+.045,.29,.27,'#341d15af');
      for(const a of [-.10,.10]) for(const b of [-.10,.10])
        pool(ctx,cx+a,cz+b,.058,.058,'#341d15b0');
    }
  }
  for(const [x,z,w,d] of [[1.8,1.74,1.9,.7],[-2.18,1.53,1.09,.75],[-3,-1.1,.34,.85]])
    pool(ctx,x,z,w,d,'#281f18e6');
  for(let i=0;i<5;i++)pool(ctx,3.37,-1.8+i*.85,.48,.51,'#46290ecc');
  for(const z of [2.42,-3.46])pool(ctx,0,z,8,.51,'#5a34229c');
  pool(ctx,-3.45,-.2,.52,7,'#422914a6');
}

function timber(ctx){
  ctx.fillStyle='#fff2dc';
  ctx.fillRect(0,0,1024,1024);
  for(let i=0;i<6;i++){
    const y=i*171;
    ctx.fillStyle=['#f3e0ca','#fff6e8','#fff0d8'][i%3];
    ctx.fillRect(0,y,1024,168);
    ctx.fillStyle='#a16d51';ctx.fillRect(0,y,1024,5);
    for(let j=0;j<15;j++){
      ctx.strokeStyle=j%3?'#90562b24':'#fff7cd60';ctx.lineWidth=1+j%4;
      ctx.beginPath();
      const v=y+j*10+10;
      ctx.moveTo(0,v);ctx.bezierCurveTo(300,v+30*Math.sin(j+i*5),610,v-24,1024,v+3);
      ctx.stroke();
    }
  }
}

const seatHeight=.288;
function furniture(b,table) {
  const {x,z}=table.group.position;
  // Tiny glazed bud vase, clear of the plate, cup and bill.
  b.pot(0x286963,x-.188,.596,z+.223,.039,.058,.105,8);
  b.pot(cream,x-.188,.652,z+.223,.041,.041,.019,8);
  for(const k of [-1,1]){
    b.oval(0x619438,x-.188+k*.022,.702,z+.221,.021,.072,.028,0,0,-k*.51);
    b.oval(k===1?0xffb338:0xe95731,x-.188+k*.033,.762,z+.219,.032,.033,.03);
  }
  b.pot(ink,x,.052,z,.125,.221,.094);
  b.pot(brass,x,.078,z,.135,.153,.026);
  b.pot(ink,x,.245,z,.076,.084,.35);
  b.pot(oak,x,.428,z,.326,.28,.078,24);
  b.pot(honey,x,.473,z,.45,.422,.048,32);
  b.pot(0xeaa460,x,.519,z,.441,.45,.045,32);
  // Set the back rail on the outside, relative to the real chair anchor.
  for(const chair of table.chairs) {
    if(!chair.visible)continue;
    const {x:dx,z:dz}=chair.position;
    const yaw=Math.atan2(dx,dz), s=Math.sin(yaw), c=Math.cos(yaw);
    function piece(color,u,y,v,w,h,d,lean=0){
      b.box(color,x+dx+c*u+s*v,y,z+dz-s*u+c*v,w,h,d,lean,yaw);
    }
    for(const a of [-1,1]) {
      piece(ink,a*.101,.131,-.101,.033,.248,.033);
      piece(ink,a*.101,.271,.106,.034,.525,.038,.075);
      piece(0x368478,a*.103,.15,0,.023,.028,.22);
    }
    piece(ink,0,.243,0,.277,.043,.259);
    piece(0xebb076,0,seatHeight-.016,0,.249,.032,.237);
    piece(jade,0,.48,.125,.284,.092,.038,.095);
    piece(0x429c87,0,.533,.13,.286,.022,.042);
    for(const a of [-1,0,1])piece(0x306e65,a*.051,.362,.112,.023,.151,.021,.08);
  }
}

function planter(b,x,y,z,size,detail) {
  b.pot(0x994026,x,y+size*.145,z,size*.182,size*.116,size*.29);
  b.pot(clay,x,y+size*.281,z,size*.207,size*.195,size*.07);
  b.pot(0x472f24,x,y+size*.319,z,size*.178,size*.178,size*.009);
  b.pot(0xf2ac68,x,y+size*.215,z,size*.172,size*.167,size*.022);
  const leaf=[0x19644a,0x388d53,0x7cb54e,0x23785a,0x4d9e4f];
  for(let i=0;i<(detail?11:7);i++){
    const a=i*2.4+x, f=(i%4)/3;
    const height=(.35+.28*f)*size, tilt=1.1-.87*f;
    const r=height*.44*Math.sin(tilt);
    b.oval(leaf[i%5],x+Math.sin(a)*r,y+.31*size+height*.47*Math.cos(tilt),z+Math.cos(a)*r,
      size*.085,height*.56,size*.032,tilt,a);
  }
}

function fixtures(b,ctx) {
  // Plaster, hardwood cap rails, painted wainscot and an open side loggia.
  b.box(oak,0,1.514,2.43,7.08,.064,.175);
  b.box(ink,0,.195,2.346,7,.39,.05);
  b.box(honey,0,.393,2.325,7,.042,.091);
  b.box(oak,-3.5,1.11,-.25,.165,.07,5.57);
  b.box(ink,-3.42,.147,-.25,.055,.295,5.53);
  b.box(honey,-3.4,.315,-.25,.07,.033,5.53);
  for(const x of [-3.39,-1.44,.525,3.385])b.box(oak,x,.773,2.324,.092,1.545,.11);
  for(let i=0;i<3;i++) {
    const z=-2.11+i*1.83;
    b.box(oak,-3.45,1.389,z,.135,.6,.093);
    b.box(honey,-3.45,1.685,z,.205,.06,1.87);
    for(let j=0;j<6;j++)b.box(j%2?jade:cream,-3.354,1.6,z+j*.29-.74,.35,.027,.29,0,0,-.39);
  }
  // Full-height shelving and contrasting, fluted payment counter.
  b.box(ink,-2.39,.873,2.344,1.72,.893,.068);
  for(const y of [.56,.904,1.263]){
    b.box(honey,-2.39,y,2.23,1.81,.048,.206);
    if(y>1.2)continue;
    for(let i=0;i<8;i++){
      const x=-3.11+i*.207,h=.121+.063*((i+y*6)%2),c=[jade,cream,clay,0x83b5a0][i%4];
      b.pot(c,x,y+.026+h/2,2.21,.054,.057,h,8);
      b.pot(c,x,y+.048+h,2.21,.022,.025,.057,8);
      b.pot(cream,x,y+.026+h*.45,2.21,.058,.058,.051,8);
    }
  }
  b.box(oak,-2.18,.08,1.58,1.2,.121,.61);
  for(let j=0;j<14;j++)b.box(jade,-2.712+j*.082,.498,1.295,.048,.754,.041);
  b.box(honey,-2.18,.935,1.58,1.26,.074,.692);
  b.box(brass,-2.18,.87,1.284,1.145,.034,.032);
  b.box(ink,-2.18,1.128,1.59,.336,.199,.059,-.24);
  b.box(0x81cdb9,-2.18,1.127,1.551,.293,.14,.017,-.24);
  planter(b,-2.59,.96,1.48,.44,!ctx.mobile);
  // Frame the staff board without changing its screen-space hit target.
  for(const dy of [-.35,.35])b.box(honey,-2.974,.72+dy,-1.1,.066,.048,.982);
  for(const dz of [-.456,.456])b.box(oak,-2.974,.72,-1.1+dz,.066,.734,.043);
  for(let i=0;i<3;i++){
    b.box(i===1?0xffc567:cream,-2.97,.76,-1.38+i*.274,.022,.334,.207,0,0,0);
    b.oval(clay,-2.951,.9,-1.38+i*.274,.012,.022,.022);
  }
  for(let i=0;i<5;i++)planter(b,3.396,0,-1.8+i*.85,[1.04,1.36,.93,1.22,1.04][i],!ctx.mobile);
  planter(b,-3.023,0,.49,1.04,!ctx.mobile);
  planter(b,-3.05,0,-2.43,.83,!ctx.mobile);
  // Framed corn-gold entrance runner.
  for(const z of [-2.548,-2.132])b.box(0xf2ba6f,0,.033,z,1.36,.006,.025);
  for(let i=-4;i<=4;i++)b.box(i%2?0x7dbca1:cream,.145*i,.034,-2.34,.085,.005,.085,0,.785);
}

function kitchen(b) {
  // Cobalt tile range, brushed steel doors and a copper stockpot.
  b.box(0x315963,1.862,.115,1.505,2.351,.141,.067);
  for(let j=0;j<4;j++){
    const x=.97+.586*j;
    b.box(j===2?0x236b67:0x93a5a2,x,.46,1.493,.559,.566,.037);
    b.box(0x405956,x,.677,1.453,.277,.032,.052);
    if(j===2){
      b.box(0x162f39,x,.415,1.462,.438,.253,.026);
      b.box(0x4b6360,x,.419,1.444,.384,.204,.015);
      for(let i=-1;i<=1;i++)b.oval(brass,x+i*.151,.6,1.45,.027,.027,.019);
    }
  }
  b.box(0xc2c5b4,1.86,.809,1.817,2.404,.046,.662);
  b.box(oak,1.75,.889,1.182,1.303,.086,.043);
  for(let i=0;i<12;i++)for(let j=0;j<4;j++){
    const x=.677+i*.224;
    b.box([0x258887,0x338887,0x427879,0x68ac9e][(j*7+i*3)%4],x,.62+j*.216,2.311,.214,.207,.021);
  }
  b.box(ink,1.856,1.344,2.178,2.59,.094,.37);
  b.box(honey,1.856,1.394,2.178,2.65,.048,.394);
  for(let i=0;i<3;i++){
    const x=2.35+i*.194;
    b.pot([clay,cream,0xd99a3b][i],x,1.511,2.18,.066,.077,.19);
    b.pot(oak,x,1.615,2.18,.075,.075,.021);
  }
  b.pot(0x243335,1.827,.846,1.855,.189,.185,.033);
  b.pot(clay,1.827,.961,1.855,.154,.141,.197);
  b.pot(0xf0b16c,1.827,1.069,1.855,.104,.161,.043);
  b.pot(ink,1.827,1.106,1.855,.031,.031,.037);
  b.box(oak,1.827,1.01,1.855,.408,.032,.034);
  for(let i=0;i<4;i++) b.pot(cream,2.77,.854+i*.031,1.826,.145,.125,.032);
  for(let i=0;i<5;i++) b.oval(i%2?clay:0x86af36,.921+.067*i,.89,1.79+.057*(i%2),.043,.051,.047);
}

function lights(b,bulbs) {
  // Reed shades hang at the perimeter to keep sight lines to table tags open.
  for(const x of [-2.75,-1.56,.852,2.98]){
    b.box(oak,x,1.79,2.139,.047,.041,.572);
    b.box(oak,x,1.642,2.393,.045,.329,.049);
    b.pot(ink,x,1.692,1.88,.009,.009,.19,6);
    b.pot(0xe6a158,x,1.537,1.88,.064,.16,.15,14);
    b.pot(oak,x,1.47,1.88,.158,.161,.019,14);
    bulbs.pot(0xffe9ac,x,1.455,1.88,.15,.142,.024,14);
    bulbs.oval(0xffe2a0,x,1.432,1.88,.062,.06,.062);
  }
  // A strand of bulbs just above the sill on the open side.
  const y = i=>1.535-.245*Math.abs(Math.sin(i*Math.PI/8));
  for(let i=0;i<24;i++){
    const z=-2.802+.213*i;
    b.box(ink,-3.115,(y(i)+y(i+1))/2,z+.1065,.008,.008,.236,
      Math.atan2(y(i)-y(i+1),.213));
    if(i%2===0)bulbs.oval(0xffc971,-3.112,y(i)-.03,z,.032,.041,.032);
  }
}

// Small details follow the primitive rig and disappear automatically if its
// authored replacement loads. No change to actor roots, hit volumes or jobs.
function characterTrim(role,index) {
  const b=batch(), hair=[0x3d2c22,0x6e3921,0x814525,0x27252a][index%4];
  if(role!=='cook'&&role!=='busser'){
    b.oval(hair,0,.405,-.015,.107,.072,.103);
    b.oval(hair,0,.353,-.066,.09,.074,.054);
    if(index%3===1)b.oval(hair,0,.429,-.087,.069,.072,.068);
  }
  for(const side of [-1,1]){
    b.oval(0x39271d,.038*side,.348,.087,.011,.018,.009);
    b.oval(0x293837,.055*side,-.303,.012,.049,.036,.075);
    b.oval(0x374844,.05*side,-.231,0,.045,.075,.05);
    b.oval(0xe0a277,.124*side,-.007,0,.036,.085,.038);
    b.oval(role?cream:0xf5c476,.116*side,.091,0,.048,.07,.055);
  }
  if(role){
    const bib=role==='cook'?clay:role==='waiter'?ink:jade;
    b.box(bib,0,-.008,.103,.175,.238,.033);
    b.box(brass,0,.004,.124,.178,.024,.01);
    b.box(bib,0,-.03,-.103,.174,.19,.024);
  }
  return b.build();
}

// Estimate sustained draw cadence. A long pause or a
// hidden tab must not permanently lower quality. Only the WebGL buffer
// changes size. The camera, input coordinates, HUD and simulation keep their units.
export function createRoomResolution(mobile) {
  let anchor, previous, frames=0, scale=1, fastWindows=0;
  const budget=mobile?35:20;
  return now=>{
    if(previous===undefined||now-previous>500||now<=previous){
      frames=fastWindows=0;
      anchor=previous=now;
      return scale;
    }
    previous=now;
    frames++;
    const duration=now-anchor;
    if(duration<1500||frames<8)return scale;
    const ms=duration/frames;
    if(ms>budget*1.18)scale=ms>budget*2 ? .74 : Math.max(.74,scale-.13);
    if(ms<budget*.91)fastWindows++;else fastWindows=0;
    if(fastWindows>=3){
      scale=Math.min(1,scale+.13);
      fastWindows=0;
    }
    frames=0;
    anchor=now;
    return scale;
  };
}

function decorate(ctx, scope) {
  const {floor,backWall,sideWall,entryRug,featureWall,roomPalms,kitchenCounter,kitchenTop,
    kitchenBack,cashierCounter,staffBoard,passShelf,hemi,rim,sun,tables,workers,customers,mobile}=ctx;
  const {own,replace,attach}=scope;
  const root=attach(ctx.dioramaRoot,new THREE.Group());
  root.name='Yum Kaax';
  const paint=(mesh,color,settings={})=>{
    const mat=own(mesh.material.clone());
    mat.color.set(color);
    Object.assign(mat,settings);
    replace(mesh,'material',mat);
    return mat;
  };
  const lit=own(new THREE.MeshLambertMaterial({vertexColors:true}));
  function mesh(parent,geometry,material=lit) {
    const m=new THREE.Mesh(own(geometry),material);
    m.raycast=ignorePick;
    return attach(parent,m);
  }
  const boards=own(canvasMap(256,timber));
  const tile=own(canvasMap(mobile?512:1024,c=>tileFloor(c,tables)));
  const ground=own(new THREE.MeshLambertMaterial({map:tile}));
  replace(floor,'material',ground);
  paint(backWall,0xffdfb5);
  const mural=own(canvasMap(512,c=>{
    c.fillStyle='#f9deb2';c.fillRect(0,0,1024,1024);
    c.fillStyle='#ed8c45';
    c.beginPath();c.ellipse(278,385,56,278,0,0,tau);c.fill();
    for(const [i,color] of ['#9cb69a','#4f9989','#216568'].entries()){
      c.fillStyle=color;c.beginPath();
      for(let x=0;x<1030;x+=3)c.lineTo(x,413+92*i+75*Math.sin(x*.019+2*i)+55*Math.sin(x*.007+i));
      c.lineTo(1024,1024);c.lineTo(0,1024);c.fill();
    }
  }));
  paint(sideWall,0xffffff,{map:mural});
  paint(featureWall,0xbe5934);
  paint(staffBoard,0x225457);
  paint(entryRug,0x15695f);
  paint(cashierCounter,ink);
  paint(kitchenCounter,0x445952);
  paint(passShelf,0x805539);
  paint(kitchenTop,0xadbab8,{roughness:.38,metalness:.25});
  paint(kitchenBack,0x4a6462);
  for(const palm of roomPalms)replace(palm,'visible',false);
  const room=batch(), counter=batch(), glow=batch();
  fixtures(room,ctx);
  kitchen(counter);
  lights(room,glow);
  const invisible=own(new THREE.MeshBasicMaterial({visible:false}));
  const food=batch();
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    food.oval([0xee6a32,0x95c535,0xfadb63,0xbb5421,0x78a63b][i],.061*Math.cos(a),.023,
      .06*Math.sin(a),.046,.031,.035,0,-a);
  }
  const garnish=food.build();
  for(const t of tables){
    furniture(room,t);
    for(const chair of t.chairs)replace(chair,'material',invisible);
    // Material color and emissive are owned by the service/urgency system.
    paint(t.top,t.top.material.color,{map:boards,roughness:.69});
    mesh(t.food,garnish);
  }
  mesh(root,room.build());
  const appliances=mesh(root,counter.build());
  const bulbMaterial=own(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  mesh(root,glow.build(),bulbMaterial);

  const trims=new Map();
  const people=[...Object.values(workers).map(w=>w.mesh),...customers.map(c=>c.mesh)];
  people.forEach((actor,i)=>{
    const role=actor.userData.uniformRole, key=role||i%12;
    if(!trims.has(key))trims.set(key,characterTrim(role,i));
    mesh(actor.userData.body,trims.get(key));
  });
  // A single transparent instanced plane follows active feet, behind selection rings.
  const shade=own(canvasMap(64,c=>pool(c,512,512,512,512,'#21180feb')));
  const shadow=own(new THREE.InstancedMesh(own(new THREE.PlaneGeometry(.51,.41)),
    own(new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.78})),people.length));
  shadow.raycast=ignorePick;
  shadow.frustumCulled=false;
  shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  attach(root,shadow);
  const transform=new THREE.Matrix4().makeRotationX(-Math.PI/2);

  // A baked pool of amber light replaces per-table point lights at dusk.
  const glowMap=own(canvasMap(256,c=>{
    c.fillStyle='black';c.fillRect(0,0,1024,1024);
    c.scale(1024/7.1,1024/5.7);c.translate(3.55,3.1);
    for(const t of tables)pool(c,t.group.position.x,t.group.position.z,1.65,1.65,'#ffecaf');
    pool(c,1.78,1.61,1.95,1.2,'#ffc785');
    pool(c,-2.18,1.44,1.18,1.07,'#ffdb9a');
  }));

  ground.emissiveMap=glowMap;
  ground.emissive.setHex(0xffb966);
  const aura=own(canvasMap(64,c=>pool(c,512,512,512,512,'#ffb041d9')));
  const lampGlow=own(new THREE.SpriteMaterial({map:aura,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false}));
  for(const x of [-2.75,-1.56,.852,2.98]){
    const light=attach(root,new THREE.Sprite(lampGlow));
    light.position.set(x,1.442,1.836);
    light.scale.set(.91,.83,1);
    light.raycast=ignorePick;
  }
  for(const light of [sun,hemi,rim]){
    replace(light,'color',light.color.clone());
    replace(light,'intensity',light.intensity);
  }
  replace(hemi,'groundColor',new THREE.Color(0x926954));
  const daylight=new THREE.Color(0xffedce), dusk=new THREE.Color(0xffc488);
  const sky=new THREE.Color(0xc7eafa), moon=new THREE.Color(0x82a6fb);
  const resolution=createRoomResolution(mobile);
  let lastScale=1;
  return (progress,now)=>{
    if(ctx.autoResolution){
      const scale=resolution(now);
      if(scale!==lastScale){
        lastScale=scale;
        ctx.setScale(scale);
      }
    }
    const night=THREE.MathUtils.smoothstep(progress,.52,.81);
    // Shift time, not machine speed, drives the sun. Freeze it during pauses.
    sun.position.set(3.7-2.7*progress,5.7-2.1*night,-3.6);
    sun.color.copy(daylight).lerp(dusk,night);
    sun.intensity=2.47-1.15*night;
    hemi.intensity=1.85-night*.61;
    hemi.color.copy(sky).lerp(moon,night);
    rim.color.setHex(0xffc37f);
    rim.intensity=.65+night*.12;
    ground.emissiveIntensity=night*.79;
    lampGlow.opacity=.13+.85*night;
    appliances.visible=![kitchenCounter,kitchenTop,kitchenBack,passShelf].some(o=>o.userData.selectionFaded);
    let count=0;
    for(const actor of people){
      if(!actor.visible)continue;
      const {x,z}=actor.position;
      const onRug=Math.abs(x)<.7&&Math.abs(z+2.34)<.24;
      shadow.setMatrixAt(count++,transform.setPosition(x,onRug ? .039 : .006,z));
    }
    shadow.count=count;
    shadow.instanceMatrix.needsUpdate=true;
  };
}

export function createYumKaaxRoom(ctx) {
  const resources=new Set(), undo=[];
  const scope={
    own(resource){resources.add(resource);return resource},
    replace(target,key,value){
      const prior=target[key];
      undo.push(()=>{target[key]=prior});
      target[key]=value;
    },
    attach(parent,node){
      parent.add(node);
      undo.push(()=>node.removeFromParent());
      return node;
    }
  };
  function dispose(){
    while(undo.length)undo.pop()();
    for(const resource of resources)resource.dispose();
    resources.clear();
  }
  try{return {update:decorate(ctx,scope),dispose,seatHeight}}
  catch(error){dispose();throw error}
}
