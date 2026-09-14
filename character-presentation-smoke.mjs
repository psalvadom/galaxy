import assert from 'node:assert/strict';
import {CHARACTER_PRESENTATION_PRESET_VERSION,CHARACTER_PRESENTATION_PRESETS,presentationForPresetId,resolveCharacterPresentationPreset,validateCharacterPresentationPreset} from './character-presentation-presets.js';
import {generateCharacterDNA} from './character-contracts.js';

assert.equal(CHARACTER_PRESENTATION_PRESET_VERSION,1);
for(const preset of Object.values(CHARACTER_PRESENTATION_PRESETS))assert.equal(validateCharacterPresentationPreset(preset).ok,true,preset.id);
const ids=['cook-v4','waiter-v1','busser-v1','dishwasher-v1'];
for(const id of ids){
  const preset=CHARACTER_PRESENTATION_PRESETS[id];
  assert.equal(resolveCharacterPresentationPreset({roleId:preset.roleId}).id,id);
  assert.equal(resolveCharacterPresentationPreset({uniformId:id}).id,id);
  assert.equal(presentationForPresetId(id,'interact','FELIZ',3).uniformId,id);
  assert.equal(presentationForPresetId(id,'interact','FELIZ',3).emotionLevel,3);
  assert.ok(preset.outfitId.startsWith('kenney-'));
  assert.ok(preset.activityProps.interact);
}
assert.equal(CHARACTER_PRESENTATION_PRESETS['cook-v4'].activityProps.interact,'spatula');
assert.equal(CHARACTER_PRESENTATION_PRESETS['waiter-v1'].activityProps.interact,'tray');
assert.equal(CHARACTER_PRESENTATION_PRESETS['waiter-v1'].activityProps.serve,'plate');
assert.equal(CHARACTER_PRESENTATION_PRESETS['waiter-v1'].activityProps.tray,'tray');
assert.equal(CHARACTER_PRESENTATION_PRESETS['busser-v1'].activityProps.interact,'towel');
assert.equal(CHARACTER_PRESENTATION_PRESETS['dishwasher-v1'].activityProps.interact,'dishBrush');
assert.equal(CHARACTER_PRESENTATION_PRESETS['cook-v4'].hideHair,true);
const dna=generateCharacterDNA('presentation-separation');
assert.equal('roleId' in dna,false);assert.equal('uniformId' in dna,false);assert.equal('presentation' in dna,false);
console.log(JSON.stringify({ok:true,version:1,presets:ids,props:Object.fromEntries(ids.map(id=>[id,CHARACTER_PRESENTATION_PRESETS[id].activityProps.interact])),dnaEmploymentFree:true}));