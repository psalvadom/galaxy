import assert from 'node:assert/strict';
import {
 GUEST_EXIT_INTERVENTION_VERSION,
 deriveGuestWalkoutProfile,
 deriveGuestWalkoutCandidate,
 deriveGuestExitIntervention
} from './guest-exit-intervention-engine.js';

assert.equal(GUEST_EXIT_INTERVENTION_VERSION,1);
const profileA=deriveGuestWalkoutProfile({day:18,guestIndex:2,memberId:'party-3:m1'});
const profileB=deriveGuestWalkoutProfile({day:18,guestIndex:2,memberId:'party-3:m1'});
assert.deepEqual(profileA,profileB,'profile must be deterministic');

const quiet=deriveGuestWalkoutCandidate({day:18,guestIndex:2,memberId:'m1',guestState:'seated',satisfaction:72,tableState:'needsOrder',tableTaskAge:2});
assert.equal(quiet,null,'low pressure must not trigger');

const pressured=deriveGuestWalkoutCandidate({day:18,guestIndex:2,memberId:'m1',guestState:'seated',satisfaction:42,tableState:'needsOrder',tableTaskAge:18});
assert.ok(pressured,'service pressure should produce a candidate');
assert.equal(pressured.kind,'service_walkout');

const wrongPhase=deriveGuestWalkoutCandidate({day:18,guestIndex:2,memberId:'m1',guestState:'seated',satisfaction:20,tableState:'eating',tableTaskAge:30});
assert.equal(wrongPhase,null,'v1 walkout must stay pre-order');
const recoverable=deriveGuestExitIntervention({state:'abandoning',departureReason:'service_walkout',departureAge:1.2,returnTableIndex:1,recoverableSeconds:4.2});
assert.equal(recoverable.state,'available');
assert.equal(recoverable.actionable,true);
assert.equal(recoverable.pulse,true);
assert.equal(recoverable.label,'REGRESAR A M2');

const returning=deriveGuestExitIntervention({state:'returning',departureReason:'service_walkout',departureAge:2,returnTableIndex:1});
assert.equal(returning.state,'inProgress');
assert.equal(returning.pulse,false);
assert.equal(returning.label,'REGRESANDO A M2');

const committed=deriveGuestExitIntervention({state:'abandoning',departureReason:'service_walkout',departureAge:5,returnTableIndex:1,recoverableSeconds:4.2});
assert.equal(committed.state,'committed');
assert.equal(committed.actionable,false);
assert.equal(committed.pulse,false);

const paid=deriveGuestExitIntervention({state:'leaving',paid:true,returnTableIndex:1});
assert.equal(paid.state,'normalExit');
assert.equal(paid.actionable,false);
assert.equal(paid.pulse,false);
assert.equal(paid.label,'✓ PAGÓ · SE RETIRA');

console.log('guest-exit-intervention-smoke PASS',JSON.stringify({version:GUEST_EXIT_INTERVENTION_VERSION,recoverable:recoverable.label,committed:committed.label,paid:paid.label}));