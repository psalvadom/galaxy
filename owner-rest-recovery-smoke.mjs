import {readFileSync} from 'node:fs';
const appSource=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const config=JSON.parse(readFileSync(new URL('./config/world-engine.json',import.meta.url),'utf8'));
function test(appSource,config){

const getLine=(prefix)=>{const line=appSource.split('\n').find(x=>x.startsWith(prefix));if(!line)throw Error('Missing '+prefix);return line};
const policyLine=getLine('const FALLBACK_HUMAN_CAPACITY=');
const durationLine=getLine('function ownerRestSeconds(');
const startLine=getLine('function startOwnerTask(');
const updateLine=getLine('function updateOwnerOperator(');
const moveLine=getLine('function updateManualStaffMoves(');
const tickLine=appSource.split('\n').find(x=>x.includes('const manualMoves=updateManualStaffMoves(dt)'));
if(!tickLine?.includes("if(ownerJob?.kind==='rest'||!manualMoves.has('owner'))updateOwnerOperator(dt)"))throw Error('Rest is not prioritized in simulation tick');
const fixture = new Function('worldEngineConfig',policyLine+'\n'+getLine('function humanCapacityPolicy(')+'\n'+durationLine+'\n'+startLine+'\n'+updateLine+'\n'+moveLine+'\n'+`
let gameMode='career',mode='restaurant',dayClosed=false,dayPreparing=false,serviceClosed=false,ownerJob=null,ownerOperator={energy:10,fatigue:90,stress:80},staffManualMoves=new Map(),finished=0;
const clampPct=v=>Math.max(0,Math.min(100,v));
const clearManualStaffMove=key=>staffManualMoves.delete(key);
const showCommandAck=()=>{},updateManagementSurface=()=>{},markSelectable=()=>{},refreshTask=()=>{},deriveOwnerEmotion=()=>{};
const finishOwnerJob=()=>{ownerJob=null;finished++};
return {actor:ownerOperator,reset:(e,f,s)=>{Object.assign(ownerOperator,{energy:e,fatigue:f,stress:s});ownerJob=null;finished=0;staffManualMoves.clear()},rest:()=>startOwnerTask('rest'),tick:dt=>updateOwnerOperator(dt),move:()=>staffManualMoves.set('owner',{}),moves:()=>updateManualStaffMoves(1/60),state:()=>({job:ownerJob,finished,route:staffManualMoves.has('owner')})};
`)(config);
const check=(v,m)=>{if(!v)throw Error(m)};
const results=[];
for(const [energy,fatigue,stress] of [[10,90,80],[0,100,100],[100,90,80],[100,0,0]]){
fixture.reset(energy,fatigue,stress);fixture.move();fixture.rest();check(!fixture.state().route,'Pending move not cancelled');fixture.move();check(!fixture.moves().has('owner')&&!fixture.state().route,'Stale move not cancelled');let ticks=0;while(fixture.state().job&&ticks<1800){fixture.tick(1/60);ticks++}const a=fixture.actor;check(!fixture.state().job&&fixture.state().finished===1,'Rest did not finish exactly once');check(a.energy>=99.999&&a.energy<=100,'Energy not recovered');check(a.fatigue<=35.00001&&a.fatigue>=0,'Fatigue not recovered');check(a.stress<=45.00001&&a.stress>=0,'Stress not recovered');results.push({start:{energy,fatigue,stress},end:{...a},seconds:ticks/60});
}
return results;

}
console.log(JSON.stringify({pass:true,cases:test(appSource,config)},null,2));
