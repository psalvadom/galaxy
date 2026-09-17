import assert from 'node:assert/strict';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('./visual/premium-jaguar/premium-jaguar-manifest-v1.json',import.meta.url),'utf8'));
assert.equal(manifest.ok,true);assert.equal(manifest.schema,'rpmx.galaxy.premium-jaguar.v1');
assert.equal(manifest.costumeId,'costume.jaguar-warrior.v1');assert.equal(manifest.profile,'structural-shell-v1');
assert(manifest.parts>=50);assert.equal(manifest.hood.trueShell,true);assert(manifest.hood.rearClearanceM>=.008);
assert.equal(manifest.spotCount,6);assert.equal(manifest.featherCount,5);assert.equal(manifest.facePlateOwned,false);
assert.deepEqual(manifest.basePartsOwned,['head-shell','hands','feet']);assert.equal(manifest.gates.allPartsBoneBound,true);assert.equal(manifest.gates.rearClearance,true);
console.log('character-premium-jaguar-smoke PASS',JSON.stringify({parts:manifest.parts,rearClearanceM:+manifest.hood.rearClearanceM.toFixed(4),spots:manifest.spotCount,feathers:manifest.featherCount}));
