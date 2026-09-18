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
const armUpper=s.arms.left[0].r,fore=s.arms.left.at(-2).r;
eq('upperArm.width',armUpper[0]*2,sheet.crossSections.upperArm.width);
eq('upperArm.depth',armUpper[2]*2,sheet.crossSections.upperArm.depth);
eq('forearm.width',fore[0]*2,sheet.crossSections.forearm.width);
eq('forearm.depth',fore[2]*2,sheet.crossSections.forearm.depth);

const thigh=s.legs.left[0].r,knee=s.legs.left[3].r,ankle=s.legs.left[4].r;
eq('thigh.width',thigh[0]*2,sheet.crossSections.thigh.width);
eq('thigh.depth',thigh[2]*2,sheet.crossSections.thigh.depth);
eq('knee.width',knee[0],sheet.halfExtents.kneeLevel.x);
eq('knee.depth',knee[2],sheet.halfExtents.kneeLevel.z);
eq('ankle.width',ankle[0],sheet.halfExtents.ankleLevel.x);
eq('ankle.depth',ankle[2],sheet.halfExtents.ankleLevel.z);
eq('foot.width',s.legs.foot.r[0]*2,sheet.crossSections.foot.width);
eq('foot.depth',s.legs.foot.r[2]*2,sheet.crossSections.foot.depth);
const failed=checks.filter(x=>!x.ok);
console.log(JSON.stringify({ok:failed.length===0,schema:'seis89.nim.sheet-contract-gate.v1',checks,failed},null,2));
if(failed.length)process.exit(1);
console.log('NIM_PARAMETRIC_SHEET_CONTRACT_GATE=PASS');