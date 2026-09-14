import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync('./app.js','utf8');
const required=[
  "from './character-runtime.js?v=10'",
  "g.userData.primitiveVisualNodes=[body,head]",
  "person.userData.primitiveVisualNodes.push(m)",
  "mountExperimentalCharacter({actorRoot:cook,characterId:'cook'",
  'function syncCookCharacterVisual()',
  'function syncWaiterCharacterVisual()',
  "mountExperimentalCharacter({actorRoot:waiter,characterId:'waiter'",
  "uniformId:'waiter-v1'",
  "uniformId:'cook-v4'",
  'tickCharacterVisualRuntime(visualDt)',
  'window.__rpmxCharacterDebug',
  'window.__rpmxPartyRuntimeDebug',
  'BREAK_EVEN_COVERS'
];
for(const token of required)assert.ok(app.includes(token),`missing ${token}`);

assert.equal((app.match(/mountExperimentalCharacter\(\{/g)||[]).length,2);
assert.ok(app.includes("mountExperimentalCharacter({actorRoot:waiter"));
assert.ok(!app.includes("mountExperimentalCharacter({actorRoot:busser"));
assert.ok(!app.includes("mountExperimentalCharacter({actorRoot:dishwasher"));
assert.ok(!app.includes("mountExperimentalCharacter({actorRoot:ownerPerson"));

const immutableFiles=['game-domain-engine.js','staff-roster-engine.js','world-engine.js'];
for(const file of immutableFiles)assert.ok(fs.existsSync(file),`${file} missing`);
const forbiddenGameplayMutations=[
  'characterDNA.energy',
  'characterDNA.jobs',
  'characterDNA.skills',
  'characterDNA.navigation'
];
for(const token of forbiddenGameplayMutations)assert.ok(!app.includes(token));

console.log(JSON.stringify({
  ok:true,
  target:'cook+waiter',
  stableActorRoot:true,
  primitiveNodesTracked:true,
  runtimeTickWired:true,
  diagnostics:true,
  partyRuntimePreserved:true
}));
