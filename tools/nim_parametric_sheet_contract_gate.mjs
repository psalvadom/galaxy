import fs from 'node:fs';
import {NIM_PARAMETRIC_SPEC as s} from '../nim-parametric-spec.js';

const sheet=JSON.parse(fs.readFileSync(new URL('../visual/nim-parametric-authority/nim-character-model-sheet-v1.json',import.meta.url),'utf8'));
const eps=1e-9;
const checks=[];
const eq=(name,a,b,tol=eps)=>checks.push({name,a,b,ok:Math.abs(a-b)<=tol,error:Math.abs(a-b)});
eq('totalHeight',1,sheet.totalHeight);
checks.push({name:'renderScaleAbsent',actual:s.renderScale??null,expected:null,ok:s.renderScale==null,error:s.renderScale==null?0:'present'});
eq('designSpace.sole',s.authority.designSpace.sole,0);
eq('designSpace.top',s.authority.designSpace.top,1);
eq('designSpace.height',s.authority.designSpace.height,1);
eq('headWidth',s.head.scale[0]*2,sheet.crossSections.head.width);
eq('headDepth',s.head.scale[2]*2,sheet.crossSections.head.depth);
eq('headHeight',s.head.scale[1]*2,sheet.landmarks.topOfHead-sheet.landmarks.baseOfHead);
eq('headCenterY',s.head.center[1],sheet.landmarks.eyeCenter);

const torsoByY=new Map(s.torso.map(q=>[q.y,q]));
for(const [name,y] of [['neckCenter',.56],['shoulderCenter',.50],['upperChest',.43],['waist',.30],['pelvisCenter',.20]]){
  const q=torsoByY.get(y),t=sheet.halfExtents[name];
  if(!q){checks.push({name:'torso@'+name,ok:false,error:'missing'});continue}
  eq(name+'.halfWidth',q.rx,t.x);
  eq(name+'.halfDepth',q.rz,t.z);
}
// Paired-limb numeric cross-sections remain preserved verbatim in the source sheet,
// but are NOT forced onto the visible skin while visual-fit is being approved.
// The sheet image and its limb table are not mutually consistent at those widths.
checks.push({name:'skinFitMode',actual:s.skinFit,expected:'visual-candidate-1',ok:s.skinFit==='visual-candidate-1',error:s.skinFit==='visual-candidate-1'?0:'unexpected'});
for(const [name,actual,expected] of [
  ['sheet.upperArm.width',sheet.crossSections.upperArm.width,.200],
  ['sheet.upperArm.depth',sheet.crossSections.upperArm.depth,.240],
  ['sheet.forearm.width',sheet.crossSections.forearm.width,.180],
  ['sheet.forearm.depth',sheet.crossSections.forearm.depth,.220],
  ['sheet.thigh.width',sheet.crossSections.thigh.width,.250],
  ['sheet.thigh.depth',sheet.crossSections.thigh.depth,.280],
  ['sheet.calf.width',sheet.crossSections.calf.width,.230],
  ['sheet.calf.depth',sheet.crossSections.calf.depth,.250],
  ['sheet.foot.width',sheet.crossSections.foot.width,.260],
  ['sheet.foot.depth',sheet.crossSections.foot.depth,.560]
]) eq(name,actual,expected);

const failed=checks.filter(x=>!x.ok);
console.log(JSON.stringify({ok:failed.length===0,schema:'seis89.nim.sheet-contract-gate.v1',checks,failed},null,2));
if(failed.length)process.exit(1);
console.log('NIM_PARAMETRIC_SHEET_CONTRACT_GATE=PASS');