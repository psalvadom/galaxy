import {CHARACTER_RUNTIME} from './tools/asset-versions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('./app.js','utf8');
const required=[
  "from '"+CHARACTER_RUNTIME+"'",
  "g.userData.primitiveVisualNodes=[body,head]",
  "person.userData.primitiveVisualNodes.push(m)",
  'const sharedCharacterDNA=customizeCharacterDNA',
  'function syncCookCharacterVisual()',
  'function syncWaiterCharacterVisual()',
  'function syncBusserCharacterVisual()',
  'function syncDishwasherCharacterVisual()',
  'tickCharacterVisualRuntime(visualDt)',
  'window.__rpmxCharacterDebug',
  'window.__rpmxPartyRuntimeDebug',
  'BREAK_EVEN_COVERS'
];
for(const token of required)assert.ok(app.includes(token),`missing ${token}`);
for(const role of ['cook','waiter','busser','dishwasher'])assert.ok(app.includes(`mountExperimentalCharacter({actorRoot:${role},characterId:'${role}'`),`missing ${role} runtime mount`);
assert.equal((app.match(/mountExperimentalCharacter\(\{/g)||[]).length,4);
assert.ok(!app.includes("mountExperimentalCharacter({actorRoot:ownerPerson"));
for(const uniform of ['cook-v4','waiter-v1','busser-v1','dishwasher-v1'])assert.ok(app.includes(`uniformId:'${uniform}'`),`missing ${uniform}`);

const immutableFiles=['game-domain-engine.js','staff-roster-engine.js','world-engine.js'];
for(const file of immutableFiles)assert.ok(fs.existsSync(file),`${file} missing`);
for(const token of ['characterDNA.energy','characterDNA.jobs','characterDNA.skills','characterDNA.navigation'])assert.ok(!app.includes(token));

console.log(JSON.stringify({
  ok:true,target:'cook+waiter+busser+dishwasher',sharedBaseDNA:true,
  stableActorRoot:true,primitiveNodesTracked:true,runtimeTickWired:true,
  diagnostics:true,partyRuntimePreserved:true
}));
