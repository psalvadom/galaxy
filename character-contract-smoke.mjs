import assert from 'node:assert/strict';
import {
  CHARACTER_DNA_VERSION,
  CHARACTER_DEFAULT_VISUAL_MODE,
  CHARACTER_EXPERIMENTAL_VISUAL_MODE,
  CHARACTER_SEED_ALGORITHM,
  CHARACTER_TRAIT_ORDER,
  customizeCharacterDNA,
  generateCharacterDNA,
  characterDNAFingerprint,
  resolveCharacterVisualMode,
  validateCharacterDNA
} from './character-contracts.js';
import {
  CHARACTER_PRESENTATION_VERSION,
  CHARACTER_VISUAL_ADAPTER_VERSION,
  assertCharacterVisualAdapter,
  createCharacterPresentation,
  createCharacterVisualRegistry,
  getCharacterVisualAdapter,
  getRegisteredCharacterVisualAdapter,
  registerCharacterVisualAdapter,
  unregisterCharacterVisualAdapter,
  validateCharacterPresentation,
  validateCharacterVisualMount
} from './character-visual-adapter.js';

assert.equal(CHARACTER_DNA_VERSION,1);
assert.equal(CHARACTER_SEED_ALGORITHM,'xmur3-mulberry32-v1');
assert.deepEqual(CHARACTER_TRAIT_ORDER,['height','shoulders','torso','legs','head','skin','hairStyle','hairColor']);

for(const seed of ['0','42','pablo','Puerto Morelos','character:owner-operator']){
  const a=generateCharacterDNA(seed),b=generateCharacterDNA(seed);
  assert.deepEqual(a,b,`seed ${seed} must be deterministic`);
  assert.equal(characterDNAFingerprint(a),characterDNAFingerprint(b));
  assert.equal(validateCharacterDNA(a).ok,true);
}

const seeded=generateCharacterDNA('42');
assert.deepEqual(seeded,{
  version:1,
  origin:'seeded',
  seed:'42',
  algorithm:'xmur3-mulberry32-v1',
  traits:{height:.93,shoulders:.94,torso:.94,legs:1.04,head:1.10,skin:'#f0c6a4',hairStyle:'buzz',hairColor:'#3a281d'}
},'seed 42 is a frozen v1 compatibility vector');
const tampered=structuredClone(seeded);tampered.traits.height=seeded.traits.height===1.10?1.09:1.10;
assert.equal(validateCharacterDNA(tampered).ok,false,'seeded DNA mutation must invalidate seed claim');
const custom=customizeCharacterDNA(seeded,{height:1.00});
assert.equal(custom.origin,'custom');
assert.equal(custom.seed,null);
assert.equal(custom.algorithm,null);
assert.equal(validateCharacterDNA(custom).ok,true);

assert.equal(resolveCharacterVisualMode({}),CHARACTER_DEFAULT_VISUAL_MODE);
assert.equal(resolveCharacterVisualMode({featureEnabled:true,targetCharacterId:'char-a',characterId:'char-b',humanoidAvailable:true}),CHARACTER_DEFAULT_VISUAL_MODE);
assert.equal(resolveCharacterVisualMode({featureEnabled:true,targetCharacterId:'char-a',characterId:'char-a',humanoidAvailable:false}),CHARACTER_DEFAULT_VISUAL_MODE);
assert.equal(resolveCharacterVisualMode({featureEnabled:true,targetCharacterId:'char-a',characterId:'char-a',humanoidAvailable:true}),CHARACTER_EXPERIMENTAL_VISUAL_MODE);

const primitive={contractVersion:CHARACTER_VISUAL_ADAPTER_VERSION,mode:'primitive',mount:()=>({}),update:()=>{},dispose:()=>{}};
assert.equal(assertCharacterVisualAdapter(primitive),primitive);
const registry=createCharacterVisualRegistry([primitive]);
assert.equal(getCharacterVisualAdapter(registry,'humanoid'),primitive,'missing humanoid adapter must fall back to primitive');
registerCharacterVisualAdapter(primitive);
assert.equal(getRegisteredCharacterVisualAdapter('humanoid'),primitive,'shared registry must preserve primitive fallback');
unregisterCharacterVisualAdapter('primitive');
assert.equal(getRegisteredCharacterVisualAdapter('humanoid'),null);
const presentation=createCharacterPresentation({roleId:'waiter',uniformId:'waiter-default',activity:'idle',emotion:'FELIZ'});
assert.equal(presentation.version,CHARACTER_PRESENTATION_VERSION);
assert.equal(validateCharacterVisualMount({actorRoot:{},characterId:'char-a',dna:seeded,presentation}).ok,true);


const contextualPresentation=createCharacterPresentation({roleId:'waiter',uniformId:'waiter-v1',activity:'walk',propActivity:'interact',emotion:'NEUTRAL',emotionLevel:2});
assert.equal(contextualPresentation.propActivity,'interact');
assert.equal(contextualPresentation.emotionLevel,2);
assert.equal(validateCharacterPresentation(contextualPresentation).ok,true);
console.log(JSON.stringify({ok:true,version:CHARACTER_DNA_VERSION,algorithm:CHARACTER_SEED_ALGORITHM,vector42:seeded}));
