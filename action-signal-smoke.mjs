import assert from 'node:assert/strict';
import {deriveOperationalActionStates} from './operational-task-engine.js';
import {ACTION_SIGNAL_SYSTEM_VERSION,deriveActionSignalSystem} from './action-signal-engine.js';

const base={simTime:20,career:true,ownerCanWork:true,ownerJob:null,waiterJob:null,busserJob:null,dishwasherJob:null,cleanPlates:8,dirtyPlates:3,washBatchSize:4,seatingCandidates:[{partyId:'party-qa',size:3,targetTableIndex:4,urgency:.72}],tables:[
 {id:'table-1',state:'needsOrder',taskSince:16,partySize:2,serviceUnits:2,serviceDelivered:0},
 {id:'table-2',state:'ready',taskSince:10,partySize:4,serviceUnits:4,serviceDelivered:0},
 {id:'table-3',state:'needsBill',taskSince:15,partySize:2,serviceUnits:2,serviceDelivered:2},
 {id:'table-4',state:'dirty',taskSince:14,partySize:1,serviceUnits:1,serviceDelivered:1},
 {id:'table-5',state:'free',taskSince:0,partySize:1,serviceUnits:1,serviceDelivered:0}
]};
const operational=deriveOperationalActionStates(base),system=deriveActionSignalSystem(base,operational);
assert.equal(ACTION_SIGNAL_SYSTEM_VERSION,1);
assert.equal(system.diagnostics.ok,true);
assert.equal(system.primary.label,'SENTAR PARTY ×3');
assert.equal(system.groups.service.state,'available');
assert.equal(system.groups.service.availableCount,3);
assert.equal(system.groups.service.label,'SERVICIO · 3');
assert.equal(system.groups.clean.label,'LIMPIAR M4');
assert.equal(system.groups.wash.label,'LAVAR 3');
assert.ok(system.signals.some(s=>s.kind==='serve'&&s.label==='SERVIR 4 · M2'));

const coveredSnapshot={...base,waiterJob:{kind:'order',tableIndex:0},tables:base.tables.map((t,i)=>i===0?{...t,state:'takingOrder'}:t)};
const covered=deriveActionSignalSystem(coveredSnapshot,deriveOperationalActionStates(coveredSnapshot));
const coveredOrder=covered.signals.find(s=>s.kind==='order');
assert.equal(coveredOrder.state,'covered');
assert.equal(coveredOrder.pulse,false);

const acceptedSnapshot={...base,ownerJob:{kind:'service',serviceKind:'payment',tableIndex:2,phase:'toTable'},tables:base.tables.map((t,i)=>i===2?{...t,state:'processingPayment'}:t)};
const accepted=deriveActionSignalSystem(acceptedSnapshot,deriveOperationalActionStates(acceptedSnapshot));
const ownerSignal=accepted.signals.find(s=>s.kind==='payment');
assert.equal(ownerSignal.state,'inProgress');
assert.equal(ownerSignal.label,'EN CAMINO · M3');
assert.equal(accepted.primary.id,ownerSignal.id);

const dishwasherSnapshot={...base,dishwasherJob:{kind:'wash',phase:'toWash',plates:3}};
const dishwasher=deriveActionSignalSystem(dishwasherSnapshot,deriveOperationalActionStates(dishwasherSnapshot));
const wash=dishwasher.signals.find(s=>s.group==='wash');
assert.equal(wash.state,'covered');
assert.equal(wash.pulse,false);

const blockedSnapshot={...base,ownerCanWork:false,cleanPlates:0,seatingCandidates:[{partyId:'party-qa',size:3,targetTableIndex:-1,urgency:.9}]};
const blocked=deriveActionSignalSystem(blockedSnapshot,deriveOperationalActionStates(blockedSnapshot));
assert.ok(blocked.signals.filter(s=>s.group!=='seat').every(s=>s.state!=='available'));
assert.equal(blocked.signals.find(s=>s.group==='seat').state,'blocked');
console.log('action-signal-smoke PASS',JSON.stringify({version:system.version,primary:system.primary.label,service:system.groups.service.label,clean:system.groups.clean.label,wash:system.groups.wash.label}));
