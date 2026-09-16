import assert from 'node:assert/strict';
import {CHARACTER_BASE_AVATAR_ID,CHARACTER_CANONICAL_BODY_OVERRIDES,CHARACTER_LOOK_SLOTS,CHARACTER_ROLE_LOOKS,characterLookFingerprint,resolveCharacterLook,validateCharacterLook} from './character-look.js';
assert.equal(CHARACTER_BASE_AVATAR_ID,'rpm-shared-base-v1');
assert.deepEqual(CHARACTER_CANONICAL_BODY_OVERRIDES,{height:1,shoulders:1,torso:1,legs:1,head:1});
for(const id of ['base','cook-v4','waiter-v1','busser-v1','dishwasher-v1']){
  const look=resolveCharacterLook(id);assert.equal(validateCharacterLook(look).ok,true);assert.equal(look.baseAvatarId,CHARACTER_BASE_AVATAR_ID);
  for(const [slot,registry] of Object.entries(CHARACTER_LOOK_SLOTS))assert.ok(registry[look[slot]],`${id} ${slot}`);
}
const cook=resolveCharacterLook('cook-v4'),swap=resolveCharacterLook('cook-v4',{hairId:'hair-curly-compact',headwearId:'headwear-none'});
assert.notEqual(characterLookFingerprint(cook),characterLookFingerprint(swap));
assert.equal(swap.topId,CHARACTER_ROLE_LOOKS['cook-v4'].topId);
console.log(JSON.stringify({ok:true,baseAvatarId:CHARACTER_BASE_AVATAR_ID,roles:Object.keys(CHARACTER_ROLE_LOOKS),slots:Object.keys(CHARACTER_LOOK_SLOTS)},null,2));
