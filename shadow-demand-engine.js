export const SHADOW_DEMAND_SCHEDULE_VERSION=1;

const finiteNumber=(value,label)=>{
 const n=Number(value);
 if(!Number.isFinite(n))throw new Error(`${label} must be finite`);
 return n;
};

export function deriveShadowDemandSchedule({baseline,index,dayDuration,minGap=3}){
 if(!Array.isArray(baseline)||baseline.length<2)throw new Error('baseline requires at least 2 arrivals');
 const source=baseline.map((value,i)=>finiteNumber(value,`baseline[${i}]`));
 if(source.some((value,i)=>i>0&&value<=source[i-1]))throw new Error('baseline must be strictly increasing');
 const demandIndex=finiteNumber(index,'index'),duration=finiteNumber(dayDuration,'dayDuration'),gap=Math.max(1,Math.round(finiteNumber(minGap,'minGap')));
 if(demandIndex<=0||duration<=source[source.length-1])throw new Error('invalid demand index or day duration');
 const first=source[0],last=source[source.length-1],maxCount=Math.floor((last-first)/gap)+1;
 const targetCount=Math.max(2,Math.min(maxCount,Math.round(source.length*demandIndex)));
 const schedule=Array.from({length:targetCount},(_,i)=>{
  const p=i*(source.length-1)/(targetCount-1),lo=Math.floor(p),hi=Math.ceil(p),mix=p-lo;
  return Math.round(source[lo]+(source[hi]-source[lo])*mix);
 });
 for(let i=1;i<schedule.length;i++)schedule[i]=Math.max(schedule[i],schedule[i-1]+gap);
 for(let i=schedule.length-2;i>=0;i--)schedule[i]=Math.min(schedule[i],schedule[i+1]-gap);
 if(schedule[0]<first||schedule[schedule.length-1]>last)throw new Error('shadow schedule exceeds baseline window');
 return {version:SHADOW_DEMAND_SCHEDULE_VERSION,index:demandIndex,baselineCount:source.length,targetCount,schedule,minGap:gap,window:{start:first,end:last},affectsSimulation:false};
}
