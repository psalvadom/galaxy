import {buildNimBodyGeometry} from '../nim-parametric-mesh.js';
import {NIM_PARAMETRIC_SPEC as s} from '../nim-parametric-spec.js';

const g=buildNimBodyGeometry(s);
g.computeBoundingBox();
const bodyMin=g.boundingBox.min.y,bodyMax=g.boundingBox.max.y;
const headTop=s.head.center[1]+s.head.scale[1];
const headBase=s.head.center[1]-s.head.scale[1];
const normalizedMin=Math.min(0,bodyMin);
const normalizedMax=Math.max(headTop,bodyMax);
const checks=[
  {name:'sheetVersion',ok:s.sheetVersion==='1.0',actual:s.sheetVersion,expected:'1.0'},
  {name:'sole',ok:Math.abs(bodyMin-0)<=0.001,actual:bodyMin,expected:0},
  {name:'bodyToHeadBase',ok:Math.abs(bodyMax-headBase)<=0.002,actual:bodyMax,expected:headBase},
  {name:'headBase',ok:Math.abs(headBase-.640)<=1e-9,actual:headBase,expected:.640},
  {name:'headTop',ok:Math.abs(headTop-1.000)<=1e-9,actual:headTop,expected:1.000},
  {name:'totalHeight',ok:Math.abs((normalizedMax-normalizedMin)-1)<=0.001,actual:normalizedMax-normalizedMin,expected:1},
  {name:'designSpaceHeight',ok:Math.abs((normalizedMax-normalizedMin)-1)<=0.001,actual:normalizedMax-normalizedMin,expected:1},
  {name:'renderScaleAbsent',ok:s.renderScale==null,actual:s.renderScale??null,expected:null}
];
const failed=checks.filter(x=>!x.ok);
console.log(JSON.stringify({
  ok:failed.length===0,
  schema:'seis89.nim.sheet-envelope-gate.v1',
  bodyBounds:{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()},
  checks,failed
},null,2));
if(failed.length)process.exit(1);
console.log('NIM_PARAMETRIC_SHEET_ENVELOPE_GATE=PASS');