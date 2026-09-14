import assert from 'node:assert/strict';
import {
  CHARACTER_STORAGE_KEY,
  CHARACTER_ACTIVE_DNA_KEY,
  CHARACTER_ACTIVE_PROVIDER_KEY,
  CHARACTER_DEFAULT_PROVIDER,
  generateCharacterDNA,
  customizeCharacterDNA,
  serializeCharacterLabState,
  deserializeCharacterLabState,
  saveCharacterLabState,
  loadCharacterLabState,
  saveActiveCharacterDNA,
  loadActiveCharacterDNA,
  loadActiveCharacterVisualProvider,
  saveActiveCharacterVisualProvider,
  normalizeCharacterVisualProvider,
  randomizeCharacterDNA
} from './character-system.js';

const dna=generateCharacterDNA('42');
const custom=customizeCharacterDNA(dna,{height:1.01});
const state={dna:custom,locks:['height','skin','unknown']};
const decoded=deserializeCharacterLabState(serializeCharacterLabState(state));
assert.deepEqual(decoded.locks,['height','skin']);
assert.deepEqual(decoded.dna,custom);

const values=new Map();
const storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)??null};
saveCharacterLabState(storage,state);
assert.ok(values.has(CHARACTER_STORAGE_KEY));
assert.deepEqual(loadCharacterLabState(storage).dna,custom);
saveActiveCharacterDNA(storage,custom);
assert.ok(values.has(CHARACTER_ACTIVE_DNA_KEY));
assert.deepEqual(loadActiveCharacterDNA(storage),custom);
assert.equal(loadActiveCharacterVisualProvider(storage),CHARACTER_DEFAULT_PROVIDER);
assert.equal(saveActiveCharacterVisualProvider(storage,'quaternius'),'quaternius');
assert.equal(values.get(CHARACTER_ACTIVE_PROVIDER_KEY),'quaternius');
assert.equal(loadActiveCharacterVisualProvider(storage),'quaternius');
assert.equal(normalizeCharacterVisualProvider('invalid-provider'),CHARACTER_DEFAULT_PROVIDER);
const rerolled=randomizeCharacterDNA(custom,['height','skin'],'reroll-1');
assert.equal(rerolled.traits.height,custom.traits.height);
assert.equal(rerolled.traits.skin,custom.traits.skin);
const rerolledAgain=randomizeCharacterDNA(custom,['height','skin'],'reroll-1');
assert.deepEqual(rerolledAgain,rerolled);
assert.notDeepEqual(rerolled.traits,dna.traits);
console.log(JSON.stringify({ok:true,storageRoundTrip:true,locks:['height','skin'],randomizeLocks:true,deterministicReroll:true,providerStorage:true}));