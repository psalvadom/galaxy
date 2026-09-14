import assert from 'node:assert/strict';
import {CHARACTER_CAST,CHARACTER_CAST_VERSION,validateCharacterCast} from './character-cast.js';
import {generateCharacterDNA,characterDNAFingerprint} from './character-contracts.js';
import {CHARACTER_PRESENTATION_PRESETS} from './character-presentation-presets.js';

assert.equal(CHARACTER_CAST_VERSION,1);
assert.equal(validateCharacterCast().ok,true);
assert.equal(CHARACTER_CAST.length,4);
const fingerprints=new Set();
for(const member of CHARACTER_CAST){
  assert.ok(CHARACTER_PRESENTATION_PRESETS[member.presentationId],`missing preset ${member.presentationId}`);
  assert.ok(['FELIZ','NEUTRAL','MOLESTO'].includes(member.previewEmotion.emotion));
  assert.ok(member.previewEmotion.level>=1&&member.previewEmotion.level<=3);
  const first=generateCharacterDNA(member.seed),second=generateCharacterDNA(member.seed);
  assert.deepEqual(first,second,`${member.roleId} seed is not deterministic`);
  fingerprints.add(characterDNAFingerprint(first));
}
assert.equal(fingerprints.size,4);
console.log(JSON.stringify({ok:true,version:CHARACTER_CAST_VERSION,members:CHARACTER_CAST.map(x=>({role:x.roleId,seed:x.seed,preset:x.presentationId})),uniqueFingerprints:fingerprints.size,previewEmotions:Object.fromEntries(CHARACTER_CAST.map(x=>[x.roleId,x.previewEmotion.emotion]))}));
