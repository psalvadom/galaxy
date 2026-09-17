import assert from 'node:assert/strict';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('./visual/premium-jaguar/premium-jaguar-manifest-v1.json',import.meta.url),'utf8'));
assert.equal(manifest.ok,true);assert.equal(manifest.schema,'rpmx.galaxy.premium-jaguar.v1');
assert.equal(manifest.costumeId,'costume.jaguar-warrior.v1');assert.equal(manifest.profile,'structural-shell-v2-360-sculpt');
assert(manifest.parts>=54);assert.equal(manifest.hood.trueShell,true);assert.equal(manifest.hood.replacementShell,true);assert(manifest.hood.rearFrontDepthRatio<=.90);
assert.equal(manifest.spotCount,10);assert.equal(manifest.featherCount,5);assert.equal(manifest.facePlateOwned,false);
assert.deepEqual(manifest.basePartsOwned,['head-shell','hands','feet']);assert.equal(manifest.gates.allPartsBoneBound,true);assert.equal(manifest.gates.rearDepthRatio,true);assert.equal(manifest.gates.baseOwnership,true);
console.log('character-premium-jaguar-smoke PASS',JSON.stringify({parts:manifest.parts,rearFrontDepthRatio:+manifest.hood.rearFrontDepthRatio.toFixed(4),spots:manifest.spotCount,feathers:manifest.featherCount}));
