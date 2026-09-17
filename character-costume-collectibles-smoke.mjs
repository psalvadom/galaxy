import assert from 'node:assert/strict';
import {collectibleCatalog,collectibleCatalogCheck} from './collectible-catalog.js';
import {CHARACTER_COSTUME_NONE,characterCostumeDefinition,characterCostumeRegistryCheck,defaultCharacterCostumeInventory,equipCharacterCostume,normalizeCharacterCostumeInventory} from './character-costume-registry.js';

const catalogCheck=collectibleCatalogCheck();assert.equal(catalogCheck.ok,true,catalogCheck.errors.join('; '));assert.equal(catalogCheck.count,6);
const registryCheck=characterCostumeRegistryCheck();assert.equal(registryCheck.ok,true,registryCheck.errors.join('; '));assert.equal(registryCheck.count,7);
const costumes=collectibleCatalog({type:'costume'});assert.equal(costumes.length,6);assert.equal(new Set(costumes.map(x=>x.id)).size,6);
for(const entry of costumes)assert.equal(entry.gameplay.cosmeticOnly,true,`${entry.id} must be cosmetic-only`);
const jaguar=characterCostumeDefinition('costume.jaguar-warrior.v1');assert.equal(jaguar.renderable,true);assert.deepEqual(jaguar.hideBaseParts,['headwear']);assert.deepEqual(Object.keys(jaguar.slots).sort(),['accessory','back','feet','hands','head','torso']);
assert.equal(characterCostumeDefinition('costume.eagle-warrior.v1').renderable,false);

const initial=defaultCharacterCostumeInventory();assert.deepEqual(initial.ownedIds,['costume.jaguar-warrior.v1']);assert.equal(initial.equippedCostumeId,'costume.jaguar-warrior.v1');
const none=equipCharacterCostume(initial,CHARACTER_COSTUME_NONE);assert.equal(none.equippedCostumeId,CHARACTER_COSTUME_NONE);
const jaguarOn=equipCharacterCostume(none,'costume.jaguar-warrior.v1');assert.equal(jaguarOn.equippedCostumeId,'costume.jaguar-warrior.v1');
assert.throws(()=>equipCharacterCostume(initial,'costume.eagle-warrior.v1'),/not owned/);
assert.equal(normalizeCharacterCostumeInventory({ownedIds:['bad'],unlockedIds:['bad'],equippedCostumeId:'bad'}).equippedCostumeId,CHARACTER_COSTUME_NONE);
console.log('character-costume-collectibles-smoke PASS',JSON.stringify({catalog:catalogCheck.count,registry:registryCheck.count,equipped:jaguarOn.equippedCostumeId}));
