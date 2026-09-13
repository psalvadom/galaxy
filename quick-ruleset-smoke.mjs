import assert from 'node:assert/strict';
import {deriveQuickRuleset,quickRulesetDiagnostics,QUICK_RULESET_VERSION,QUICK_RULESET_LEVELS} from './quick-ruleset-engine.js';

const baseline=[1,7,13,19,25,30,34,38,42,46,50,54,59,65,72,79,86,91];
const partyPolicy={version:1,seedSalt:'rpm-party-shadow-v2',minPartySize:1,maxPartySize:4,tableCapacity:4,arrivalAnchor:'source-mean',sizeWeights:{1:.16,2:.42,3:.27,4:.15},authority:'runtime-v1',demandBinCount:6};
const input={baselineSchedule:baseline,dayDuration:96,basePartyPolicy:partyPolicy};
const levels=QUICK_RULESET_LEVELS.map(level=>deriveQuickRuleset({...input,level}));
const [easy,service,peak]=levels;

assert.equal(QUICK_RULESET_VERSION,1);
assert.deepEqual(QUICK_RULESET_LEVELS,[1,2,3]);
assert.deepEqual(service.arrivals.schedule,baseline);
assert.deepEqual(service.partyPolicy.sizeWeights,partyPolicy.sizeWeights);
assert.equal(service.partyPolicy.seedSalt,partyPolicy.seedSalt);
assert.equal(easy.arrivals.schedule.length,baseline.length);
assert.equal(peak.arrivals.schedule.length,baseline.length);
assert.ok(easy.guests.patienceMultiplier>service.guests.patienceMultiplier);
assert.ok(peak.guests.patienceMultiplier<service.guests.patienceMultiplier);
assert.ok(peak.arrivals.window.end<service.arrivals.window.end);
for(const ruleset of levels){
  assert.equal(ruleset.ok,true);
  assert.equal(ruleset.authority,'quick-session-only');
  assert.deepEqual(ruleset.persistence,{storyWrite:false,restaurantEconomyWrite:false,storyStateMutation:false,settlement:'none'});
  assert.equal(ruleset.arrivals.schedule.every((v,i,a)=>i===0||v>a[i-1]),true);
  assert.equal(ruleset.arrivals.schedule.at(-1)<96,true);
  assert.equal(Object.values(ruleset.partyPolicy.sizeWeights).reduce((a,b)=>a+b,0)>0,true);
  assert.equal(JSON.stringify(ruleset),JSON.stringify(deriveQuickRuleset({...input,level:ruleset.level})));
}

const diagnostics=quickRulesetDiagnostics(input);
assert.equal(diagnostics.ok,true);
assert.equal(diagnostics.invariants.level2IsBaseline,true);
assert.equal(diagnostics.invariants.allStoryIsolated,true);
console.log(JSON.stringify({ok:true,version:QUICK_RULESET_VERSION,levels:levels.map(r=>({level:r.level,label:r.label,end:r.arrivals.window.end,patience:r.guests.patienceMultiplier,weights:r.partyPolicy.sizeWeights})),invariants:diagnostics.invariants}));
