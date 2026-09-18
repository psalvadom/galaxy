import * as THREE from '../vendor/three.module.js';
import {buildNimBodyGeometry} from '../nim-parametric-mesh.js';
import {NIM_PARAMETRIC_SPEC} from '../nim-parametric-spec.js';

const t0=performance.now();
const g=buildNimBodyGeometry(NIM_PARAMETRIC_SPEC);
const p=g.getAttribute('position'),idx=g.index;
if(!idx)throw new Error('NIM parametric geometry must be indexed');
const triCount=idx.count/3,edgeFaces=new Map(),parent=new Int32Array(p.count);
for(let i=0;i<parent.length;i++)parent[i]=i;
const find=a=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a};
const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a};
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
const faceNormals=new Array(triCount);
for(let f=0;f<triCount;f++){
  const a=idx.getX(f*3),b=idx.getX(f*3+1),c=idx.getX(f*3+2);
  join(a,b);join(b,c);join(c,a);
  const A=new THREE.Vector3().fromBufferAttribute(p,a),B=new THREE.Vector3().fromBufferAttribute(p,b),C=new THREE.Vector3().fromBufferAttribute(p,c);
  faceNormals[f]=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A)).normalize();
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
    const k=edgeKey(u,v),arr=edgeFaces.get(k)||[];arr.push(f);edgeFaces.set(k,arr);
  }
}
const comps=new Map();for(let i=0;i<p.count;i++){const r=find(i);comps.set(r,(comps.get(r)||0)+1)}
let boundary=0,nonmanifold=0,gt60=0,gt90=0,maxAngle=0;
for(const fs of edgeFaces.values()){
  if(fs.length===1)boundary++;
  else if(fs.length!==2)nonmanifold++;
  if(fs.length===2){
    const d=THREE.MathUtils.clamp(faceNormals[fs[0]].dot(faceNormals[fs[1]]),-1,1);
    const a=THREE.MathUtils.radToDeg(Math.acos(d));maxAngle=Math.max(maxAngle,a);
    if(a>60)gt60++;if(a>90)gt90++;
  }
}
g.computeBoundingBox();
const bad=[...Array(p.count).keys()].filter(i=>!Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).length;
const payload={
  ok:bad===0&&comps.size===1&&boundary===0&&nonmanifold===0&&gt90===0,
  ms:+(performance.now()-t0).toFixed(1),vertices:p.count,triangles:triCount,bad,
  components:comps.size,componentSizes:[...comps.values()].sort((a,b)=>b-a),
  boundaryEdges:boundary,nonmanifoldEdges:nonmanifold,normalEdgesGt60:gt60,normalEdgesGt90:gt90,maxNormalAngle:+maxAngle.toFixed(3),
  bounds:{min:g.boundingBox.min.toArray().map(v=>+v.toFixed(4)),max:g.boundingBox.max.toArray().map(v=>+v.toFixed(4))}
};
console.log(JSON.stringify(payload,null,2));
if(!payload.ok)process.exit(1);
console.log('NIM_PARAMETRIC_CORE_SMOKE=PASS');