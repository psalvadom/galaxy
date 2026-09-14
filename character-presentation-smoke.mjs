import assert from 'node:assert/strict';
import {CHARACTER_PRESENTATION_PRESET_VERSION,CHARACTER_PRESENTATION_PRESETS,resolveCharacterPresentationPreset,validateCharacterPresentationPreset} from './character-presentation-presets.js';
import {generateCharacterDNA} from './character-contracts.js';

assert.equal(CHARACTER_PRESENTATION_PRESET_VERSION,1);
assert.equal(validateCharacterPresentationPreset(CHARACTER_PRESENTATION_PRESETS.base).ok,true);
assert.equal(validateCharacterPresentationPreset(CHARACTER_PRESENTATION_PRESETS['cook-v3']).ok,true);
const cook=resolveCharacterPresentationPreset({roleId:'cook',uniformId:'cook-v3',activity:'interact'});
assert.equal(cook.id,'cook-v3');
assert.equal(cook.roleId,'cook');
assert.equal(cook.activityProps.interact,'spatula');
assert.ok(cook.attachments.includes('apronBib'));
assert.ok(cook.attachments.includes('apronSkirt'));
assert.equal(resolveCharacterPresentationPreset({roleId:'waiter'}).id,'base');
const dna=generateCharacterDNA('presentation-separation');
assert.equal('roleId' in dna,false);
assert.equal('uniformId' in dna,false);
assert.equal('presentation' in dna,false);
console.log(JSON.stringify({ok:true,version:CHARACTER_PRESENTATION_PRESET_VERSION,cookPreset:cook.id,prop:cook.activityProps.interact,dnaEmploymentFree:true}));
