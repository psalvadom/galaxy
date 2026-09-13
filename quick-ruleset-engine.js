export const QUICK_RULESET_VERSION=1;
export const QUICK_RULESET_LEVELS=Object.freeze([1,2,3]);

const LEVELS=Object.freeze({
  1:Object.freeze({label:'TRANQUILO',arrivalScale:1.05,patienceMultiplier:1.30,sizeWeights:{1:.14,2:.48,3:.30,4:.08},pressure:'baja'}),
  2:Object.freeze({label:'SERVICIO',arrivalScale:1,patienceMultiplier:1,sizeWeights:null,pressure:'base'}),
  3:Object.freeze({label:'PICO',arrivalScale:.74,patienceMultiplier:.78,sizeWeights:{1:.06,2:.28,3:.38,4:.28},pressure:'alta'})
});

const clone=value=>JSON.parse(JSON.stringify(value));
const finite=(value,label)=>{const n=Number(value);if(!Number.isFinite(n))throw new Error(`${label} must be finite`);return n};
function validateLevel(value){const level=Math.floor(finite(value,'quick level'));if(!QUICK_RULESET_LEVELS.includes(level))throw new Error('quick level must be 1, 2 or 3');return level}
function validateBaseline(source,dayDuration){
  if(!Array.isArray(source)||source.length<2)throw new Error('quick baseline requires at least two arrivals');
  const schedule=source.map((v,i)=>finite(v,`baseline[${i}]`));
  if(schedule.some((v,i)=>i>0&&v<=schedule[i-1]))throw new Error('quick baseline must be strictly increasing');
  if(schedule[0]<0||schedule[schedule.length-1]>=dayDuration)throw new Error('quick baseline must fit day duration');
  return schedule;
}
function scaleSchedule(source,scale,dayDuration){
  if(scale===1)return [...source];
  const first=source[0],lastAllowed=dayDuration-.25;
  const projected=source.map(v=>+(first+(v-first)*scale).toFixed(2));
  const overflow=Math.max(0,projected[projected.length-1]-lastAllowed);
  if(overflow>0){
    const span=Math.max(.01,projected[projected.length-1]-first);
    for(let i=1;i<projected.length;i++)projected[i]=+(projected[i]-overflow*((projected[i]-first)/span)).toFixed(2);
  }
  for(let i=1;i<projected.length;i++)if(projected[i]<=projected[i-1])projected[i]=+(projected[i-1]+.01).toFixed(2);
  return projected;
}

function normalizePartyPolicy(base={},cfg={},level=2){
  const policy=clone(base||{}),source=cfg.sizeWeights||policy.sizeWeights||{};
  policy.sizeWeights={...source};
  policy.authority='quick-ruleset-v1';
  policy.quickLevel=level;
  if(level!==2)policy.seedSalt=`${String(policy.seedSalt||'rpm-party')}:quick-l${level}`;
  return policy;
}

export function deriveQuickRuleset({level=2,baselineSchedule,dayDuration=96,basePartyPolicy={}}={}){
  const quickLevel=validateLevel(level),duration=Math.max(1,finite(dayDuration,'day duration'));
  const baseline=validateBaseline(baselineSchedule,duration),cfg=LEVELS[quickLevel];
  const schedule=scaleSchedule(baseline,cfg.arrivalScale,duration);
  const partyPolicy=normalizePartyPolicy(basePartyPolicy,cfg,quickLevel);
  const result={
    version:QUICK_RULESET_VERSION,id:`quick-level-${quickLevel}`,level:quickLevel,label:cfg.label,
    authority:'quick-session-only',pressure:cfg.pressure,
    persistence:{storyWrite:false,restaurantEconomyWrite:false,storyStateMutation:false,settlement:'none'},
    arrivals:{baselineCount:baseline.length,schedule,arrivalScale:cfg.arrivalScale,window:{start:schedule[0],end:schedule[schedule.length-1]}},
    guests:{patienceMultiplier:cfg.patienceMultiplier},partyPolicy,
    invariants:{preservesCoverCount:schedule.length===baseline.length,level2ArrivalParity:quickLevel!==2||JSON.stringify(schedule)===JSON.stringify(baseline),level2PartyParity:quickLevel!==2||JSON.stringify(partyPolicy.sizeWeights)===JSON.stringify(basePartyPolicy?.sizeWeights||{}),storyIsolated:true}
  };
  result.ok=Object.values(result.invariants).every(Boolean);
  return result;
}

export function quickRulesetDiagnostics(input={}){
  const rulesets=QUICK_RULESET_LEVELS.map(level=>deriveQuickRuleset({...input,level}));
  const baseline=rulesets[1],easy=rulesets[0],peak=rulesets[2];
  const invariants={
    exactLevels:JSON.stringify(rulesets.map(r=>r.level))==='[1,2,3]',
    level2IsBaseline:baseline.invariants.level2ArrivalParity&&baseline.invariants.level2PartyParity,
    easyMorePatient:easy.guests.patienceMultiplier>baseline.guests.patienceMultiplier,
    peakLessPatient:peak.guests.patienceMultiplier<baseline.guests.patienceMultiplier,
    peakEarlierWindow:peak.arrivals.window.end<baseline.arrivals.window.end,
    allStoryIsolated:rulesets.every(r=>r.persistence.storyWrite===false&&r.persistence.restaurantEconomyWrite===false&&r.persistence.storyStateMutation===false)
  };
  return {ok:Object.values(invariants).every(Boolean),version:QUICK_RULESET_VERSION,invariants,rulesets};
}
