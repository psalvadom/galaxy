import fs from 'node:fs';
import {buildNimBodyGeometry} from '../nim-parametric-mesh.js';
import {NIM_PARAMETRIC_SPEC as spec} from '../nim-parametric-spec.js';

const authority=JSON.parse(fs.readFileSync(new URL('../visual/nim-parametric-authority/nim-v6-target.json',import.meta.url),'utf8'));
const g=buildNimBodyGeometry(spec),p=g.getAttribute('position');
g.computeBoundingBox();
const top=spec.head.center[1]+spec.head.scale[1];
const bottom=Math.min(g.boundingBox.min.y,0);
const height=top-bottom;
const tol=(spec.grid.y[1]-spec.grid.y[0])/(spec.grid.y[2]-1)*1.35;
const fractions=Object.keys(authority.profileWidthOverHeight.front).map(Number).sort((a,b)=>a-b);

function headWidthAt(y,axis){
  const cy=spec.head.center[1],ry=spec.head.scale[1],d=(y-cy)/ry;
  if(Math.abs(d)>1)return 0;
  const r=axis==='x'?spec.head.scale[0]:spec.head.scale[2];
  return 2*r*Math.sqrt(Math.max(0,1-d*d));
}
function bodyWidthAt(y,axis){
  let lo=Infinity,hi=-Infinity,n=0;
  for(let i=0;i<p.count;i++){
    const py=p.getY(i);
    if(Math.abs(py-y)>tol)continue;
    const v=axis==='x'?p.getX(i):p.getZ(i);
    lo=Math.min(lo,v);hi=Math.max(hi,v);n++;
  }
  return n?hi-lo:0;
}
function ratioAt(f,axis){
  const y=top-f*height;
  return Math.max(headWidthAt(y,axis),bodyWidthAt(y,axis))/height;
}
const result={};
let ok=true;
for(const view of ['front','side','back']){
  const axis=view==='side'?'z':'x',target=authority.profileWidthOverHeight[view];
  const errors={};
  for(const f of fractions)errors[f]=ratioAt(f,axis)-target[String(f.toFixed(2))];
  const vals=Object.values(errors),mae=vals.reduce((s,v)=>s+Math.abs(v),0)/vals.length,max=Math.max(...vals.map(Math.abs));
  const viewOk=mae<=.03&&max<=.065;
  ok=ok&&viewOk;
  result[view]={ok:viewOk,mae:+mae.toFixed(5),maxError:+max.toFixed(5),errors:Object.fromEntries(Object.entries(errors).map(([k,v])=>[k,+v.toFixed(5)]))};
}
const payload={ok,schema:'rpmx.nim.parametric-silhouette.v1',height:+height.toFixed(5),toleranceY:+tol.toFixed(5),results:result};
console.log(JSON.stringify(payload,null,2));
if(!ok)process.exit(1);
console.log('NIM_PARAMETRIC_SILHOUETTE_GATE=PASS');