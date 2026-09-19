import * as THREE from './vendor/three.module.js';
import {mergeVertices} from './character-assets/vendor/utils/BufferGeometryUtils.js';
import {NIM_PARAMETRIC_SPEC,NIM_PARAMETRIC_SPEC_VERSION} from './nim-parametric-spec.js';

const EPS=1e-6;
const TETRA=[
  [0,1,2,6],[0,2,3,6],[0,3,7,6],
  [0,7,4,6],[0,4,5,6],[0,5,1,6]
];
const TETRA_EDGES=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]];
const TRI_TABLE=[
  [],[[0,3,2]],[[0,1,4]],[[1,4,2],[2,4,3]],
  [[1,2,5]],[[0,3,5],[0,5,1]],[[0,2,5],[0,5,4]],[[5,4,3]],
  [[3,4,5]],[[4,5,0],[5,2,0]],[[1,5,0],[5,3,0]],[[5,2,1]],
  [[3,4,2],[2,4,1]],[[4,1,0]],[[2,3,0]],[]
];

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smoothMin=(a,b,k)=>{
  if(!Number.isFinite(a))return b;
  if(!Number.isFinite(b))return a;
  if(k<=0)return Math.min(a,b);
  const h=clamp(.5+.5*(b-a)/k,0,1);
  return mix(b,a,h)-k*h*(1-h);
};
function sdEllipsoid(x,y,z,c,r){
  const px=x-c[0],py=y-c[1],pz=z-c[2];
  const k0=Math.hypot(px/r[0],py/r[1],pz/r[2]);
  const k1=Math.hypot(px/(r[0]*r[0]),py/(r[1]*r[1]),pz/(r[2]*r[2]));
  return k1>EPS?k0*(k0-1)/k1:k0-1;
}
function chainLoftDistance(x,y,z,points){
  const top=points[0],bottom=points.at(-1);
  const descending=top.p[1]>=bottom.p[1];
  const yTop=descending?top.p[1]:bottom.p[1],yBottom=descending?bottom.p[1]:top.p[1];

  if(y>yTop){
    const q=descending?top:bottom;
    const next=descending?points[1]:points.at(-2);
    const capY=Math.max(.012,Math.abs(q.p[1]-next.p[1])*.48);
    return sdEllipsoid(x,y,z,q.p,[q.r[0],capY,q.r[2]]);
  }
  if(y<yBottom){
    const q=descending?bottom:top;
    const prev=descending?points.at(-2):points[1];
    const capY=Math.max(.012,Math.abs(q.p[1]-prev.p[1])*.48);
    return sdEllipsoid(x,y,z,q.p,[q.r[0],capY,q.r[2]]);
  }

  let a=points[0],b=points[1];
  for(let i=0;i<points.length-1;i++){
    const p0=points[i],p1=points[i+1];
    const hi=Math.max(p0.p[1],p1.p[1]),lo=Math.min(p0.p[1],p1.p[1]);
    if(y>=lo&&y<=hi){a=p0;b=p1;break}
  }
  const dy=b.p[1]-a.p[1];
  const t=Math.abs(dy)>EPS?clamp((y-a.p[1])/dy,0,1):0;
  const cx=mix(a.p[0],b.p[0],t),cz=mix(a.p[2],b.p[2],t);
  const rx=mix(a.r[0],b.r[0],t),rz=mix(a.r[2],b.r[2],t);
  const q=Math.sqrt(((x-cx)*(x-cx))/(rx*rx)+((z-cz)*(z-cz))/(rz*rz))-1;
  return q*Math.min(rx,rz);
}
function torsoDistance(x,y,z,sections){
  const minY=sections[0].y,maxY=sections[sections.length-1].y;
  if(y<minY)return sdEllipsoid(x,y,z,[0,minY,0],[sections[0].rx,.055,sections[0].rz]);
  if(y>maxY)return sdEllipsoid(x,y,z,[0,maxY,0],[sections.at(-1).rx,.080,sections.at(-1).rz]);
  let a=sections[0],b=sections[1];
  for(let i=0;i<sections.length-1;i++){
    if(y>=sections[i].y&&y<=sections[i+1].y){a=sections[i];b=sections[i+1];break}
  }
  const t=(y-a.y)/Math.max(EPS,b.y-a.y),rx=mix(a.rx,b.rx,t),rz=mix(a.rz,b.rz,t);
  const q=Math.sqrt((x*x)/(rx*rx)+(z*z)/(rz*rz))-1;
  return q*Math.min(rx,rz);
}
function bodyField(x,y,z,spec){
  let d=torsoDistance(x,y,z,spec.torso);
  for(const side of ['left','right']){
    const arm=spec.arms[side],last=arm.at(-1);
    const handEnd={p:[last.p[0],last.p[1]+spec.arms.hand.endYOffset,last.p[2]],r:spec.arms.hand.r};
    const armWithHand=[...arm,handEnd];
    const armD=chainLoftDistance(x,y,z,armWithHand);
    const sign=side==='left'?-1:1;
    const shoulderBridgeD=sdEllipsoid(x,y,z,[sign*.175,.458,.0015],[.078,.072,.086]);
    const shoulderArmD=smoothMin(shoulderBridgeD,armD,spec.smooth.shoulders);
    d=smoothMin(d,shoulderArmD,spec.smooth.shoulders);
  }
  for(const side of ['left','right']){
    d=smoothMin(d,chainLoftDistance(x,y,z,spec.legs[side]),spec.smooth.pelvis);
    const leg=spec.legs[side],footX=leg.at(-1).p[0];
    d=smoothMin(d,sdEllipsoid(x,y,z,[footX,spec.legs.foot.centerY,spec.legs.foot.centerZ],spec.legs.foot.r),spec.smooth.feet);
  }
  return Math.max(d,-y);
}
function gradient(field,x,y,z,h=.0008){
  return new THREE.Vector3(
    field(x+h,y,z)-field(x-h,y,z),
    field(x,y+h,z)-field(x,y-h,z),
    field(x,y,z+h)-field(x,y,z-h)
  ).normalize();
}
function interpolateIso(pa,pb,va,vb){
  const t=clamp(va/(va-vb),0,1);
  return new THREE.Vector3(
    mix(pa.x,pb.x,t),
    mix(pa.y,pb.y,t),
    mix(pa.z,pb.z,t)
  );
}
function pushTriangle(out,a,b,c,field){
  const center=new THREE.Vector3().addVectors(a,b).add(c).multiplyScalar(1/3);
  const n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a));
  const g=gradient(field,center.x,center.y,center.z);
  if(n.dot(g)<0){const t=b;b=c;c=t}
  out.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
}
function polygonizeTetra(points,values,out,field){
  let mask=0;
  for(let i=0;i<4;i++)if(values[i]<0)mask|=(1<<i);
  const tris=TRI_TABLE[mask];
  if(!tris.length)return;
  const edgePoint=new Array(6);
  for(const tri of tris){
    const vv=[];
    for(const ei of tri){
      if(!edgePoint[ei]){
        const [ia,ib]=TETRA_EDGES[ei];
        edgePoint[ei]=interpolateIso(points[ia],points[ib],values[ia],values[ib]);
      }
      vv.push(edgePoint[ei].clone());
    }
    pushTriangle(out,vv[0],vv[1],vv[2],field);
  }
}
function orientIndexedGeometry(geometry){
  const idx=geometry.index,faceCount=idx.count/3,edges=new Map();
  const key=(a,b)=>a<b?a+':'+b:b+':'+a;
  for(let f=0;f<faceCount;f++){
    const tri=[idx.getX(f*3),idx.getX(f*3+1),idx.getX(f*3+2)];
    for(const [u,v] of [[tri[0],tri[1]],[tri[1],tri[2]],[tri[2],tri[0]]]){
      const k=key(u,v),arr=edges.get(k)||[];arr.push({f,u,v});edges.set(k,arr);
    }
  }
  const adj=Array.from({length:faceCount},()=>[]);
  for(const arr of edges.values()){
    if(arr.length!==2)continue;
    const [a,b]=arr,same=a.u===b.u&&a.v===b.v;
    adj[a.f].push([b.f,same?1:0]);adj[b.f].push([a.f,same?1:0]);
  }
  const flip=new Int8Array(faceCount);flip.fill(-1);
  for(let seed=0;seed<faceCount;seed++){
    if(flip[seed]!==-1)continue;
    flip[seed]=0;const q=[seed];
    while(q.length){
      const f=q.pop();
      for(const [n,parity] of adj[f]){
        const want=flip[f]^parity;
        if(flip[n]===-1){flip[n]=want;q.push(n)}
      }
    }
  }
  for(let f=0;f<faceCount;f++)if(flip[f]){
    const b=idx.getX(f*3+1),c=idx.getX(f*3+2);idx.setX(f*3+1,c);idx.setX(f*3+2,b);
  }
  const p=geometry.getAttribute('position'),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),cr=new THREE.Vector3();
  let volume=0;
  for(let f=0;f<faceCount;f++){
    A.fromBufferAttribute(p,idx.getX(f*3));B.fromBufferAttribute(p,idx.getX(f*3+1));C.fromBufferAttribute(p,idx.getX(f*3+2));
    volume+=A.dot(cr.crossVectors(B,C))/6;
  }
  if(volume<0)for(let f=0;f<faceCount;f++){
    const b=idx.getX(f*3+1),c=idx.getX(f*3+2);idx.setX(f*3+1,c);idx.setX(f*3+2,b);
  }
  idx.needsUpdate=true;return geometry;
}

export function buildNimBodyGeometry(spec=NIM_PARAMETRIC_SPEC){
  const [xmin,xmax,nx]=spec.grid.x,[ymin,ymax,ny]=spec.grid.y,[zmin,zmax,nz]=spec.grid.z;
  const dx=(xmax-xmin)/(nx-1),dy=(ymax-ymin)/(ny-1),dz=(zmax-zmin)/(nz-1);
  const field=(x,y,z)=>bodyField(x,y,z,spec);
  const values=new Float32Array(nx*ny*nz);
  const idx=(i,j,k)=>(k*ny+j)*nx+i;
  for(let k=0;k<nz;k++){
    const z=zmin+k*dz;
    for(let j=0;j<ny;j++){
      const y=ymin+j*dy;
      for(let i=0;i<nx;i++)values[idx(i,j,k)]=field(xmin+i*dx,y,z);
    }
  }
  const cubeOffsets=[
    [0,0,0],[1,0,0],[1,1,0],[0,1,0],
    [0,0,1],[1,0,1],[1,1,1],[0,1,1]
  ];
  const positions=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const p=new Array(8),v=new Array(8);
    for(let q=0;q<8;q++){
      const [ox,oy,oz]=cubeOffsets[q],ii=i+ox,jj=j+oy,kk=k+oz;
      p[q]=new THREE.Vector3(xmin+ii*dx,ymin+jj*dy,zmin+kk*dz);
      v[q]=values[idx(ii,jj,kk)];
    }
    let inside=0;for(const x of v)if(x<0)inside++;
    if(inside===0||inside===8)continue;
    for(const tet of TETRA)polygonizeTetra(tet.map(q=>p[q]),tet.map(q=>v[q]),positions,field);
  }
  let geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry=mergeVertices(geometry,1e-6);
  orientIndexedGeometry(geometry);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
function scaledSphereGeometry(scale,segments=48,rings=32){
  const g=new THREE.SphereGeometry(1,segments,rings);
  g.scale(scale[0],scale[1],scale[2]);g.computeVertexNormals();return g;
}
function nimHeadGeometry(scale,shape={verticalExponent:.56,horizontalExponent:.78}){
  const g=new THREE.SphereGeometry(1,64,40),p=g.getAttribute('position');
  const ev=shape.verticalExponent??.56,eh=shape.horizontalExponent??.78;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const ring=Math.hypot(x,z);
    const sy=Math.sign(y)*Math.pow(Math.abs(y),ev);
    let sx=0,sz=0;
    if(ring>1e-8){
      const radial=Math.pow(ring,ev),ux=x/ring,uz=z/ring;
      sx=radial*Math.sign(ux)*Math.pow(Math.abs(ux),eh);
      sz=radial*Math.sign(uz)*Math.pow(Math.abs(uz),eh);
    }
    p.setXYZ(i,sx*scale[0],sy*scale[1],sz*scale[2]);
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();return g;
}
export function createNimParametricInstance({spec=NIM_PARAMETRIC_SPEC}={}){
  const root=new THREE.Group();root.name='NIM_PARAMETRIC_V3_DESIGN_SPACE';
  const skin=new THREE.MeshStandardMaterial({
    name:'NIM_SKIN_PARAMETRIC',color:spec.material.skin,
    roughness:spec.material.roughness,metalness:spec.material.metalness
  });
  const eyeMat=new THREE.MeshStandardMaterial({
    name:'NIM_EYE_PARAMETRIC',color:spec.material.eyes,
    roughness:.34,metalness:0
  });
  const bodyGeometry=buildNimBodyGeometry(spec);
  const body=new THREE.Mesh(bodyGeometry,skin);body.name='BODY_SKIN';root.add(body);
  const hg=nimHeadGeometry(spec.head.scale,spec.head.superellipsoid);
  const head=new THREE.Mesh(hg,skin);head.name='NIM_HEAD';head.position.fromArray(spec.head.center);root.add(head);
  for(let i=0;i<spec.head.eyes.length;i++){
    const e=spec.head.eyes[i],eye=new THREE.Mesh(scaledSphereGeometry(e.scale,32,24),eyeMat);
    eye.name=i===0?'EYE_L':'EYE_R';eye.position.fromArray(e.center);root.add(eye);
  }
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const pos=bodyGeometry.getAttribute('position');
  root.userData.nimParametric={
    version:NIM_PARAMETRIC_SPEC_VERSION??1,
    runtimeReady:false,noRigBinding:true,
    bodyVertices:pos.count,
    bodyTriangles:bodyGeometry.index?bodyGeometry.index.count/3:pos.count/3,
    indexed:!!bodyGeometry.index,
    material:spec.material.skin,
    source:'direct-threejs-sdf-marching-tetrahedra',sheetVersion:spec.sheetVersion??null,designSpaceHeight:1,worldScale:null
  };
  return {root,body,head,eyes:root.children.filter(x=>x.name.startsWith('EYE_')),diagnostics:root.userData.nimParametric};
}
export function nimParametricField(x,y,z,spec=NIM_PARAMETRIC_SPEC){return bodyField(x,y,z,spec)}
