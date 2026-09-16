export const CHARACTER_LOOK_VERSION=1;
export const CHARACTER_BASE_AVATAR_ID='rpm-shared-base-v1';
export const CHARACTER_CANONICAL_BODY_OVERRIDES=Object.freeze({height:1,shoulders:1,torso:1,legs:1,head:1});

const freezeMap=input=>Object.freeze(Object.fromEntries(Object.entries(input).map(([id,value])=>[id,Object.freeze({id,...value})])));
export const CHARACTER_HAIR_MODULES=freezeMap({
  'hair-none':{label:'Sin cabello',style:'none'},
  'hair-short-flat':{label:'Corto plano',style:'galaxy-short-flat'},
  'hair-short-rounded':{label:'Corto redondeado',style:'galaxy-short-rounded'},
  'hair-curly-compact':{label:'Rizado compacto',style:'galaxy-curly-compact'},
  'hair-bun-tucked':{label:'Recogido',style:'galaxy-bun-tucked'}
});

export const CHARACTER_HEADWEAR_MODULES=freezeMap({
  'headwear-none':{label:'Sin gorro',kind:'none',hairPolicy:'show_full_hair'},
  'headwear-chef-hat-v2':{label:'Toque chef v2',kind:'chef-hat-v2',hairPolicy:'hide_hair'},
  'headwear-dishwasher-cap-v2':{label:'Gorra lavado v2',kind:'dishwasher-cap-v2',hairPolicy:'hide_hair'}
});
export const CHARACTER_TOP_MODULES=freezeMap({
  'top-base-tee':{label:'Playera base',top:0xf1eee6,trim:0xdfe3dd,trousers:0x252b2f,shoe:0x15191d},
  'top-cook-v2':{label:'Filipina chef v2',top:0xf4f1e9,trim:0xe4e4dc,trousers:0x262c31,shoe:0x15191d},
  'top-waiter-v2':{label:'Camisa servicio v2',top:0xf1eee6,trim:0xdfe3dd,trousers:0x242a2f,shoe:0x15191d},
  'top-busser-v2':{label:'Polo apoyo v2',top:0x315846,trim:0xdfe4dd,trousers:0x29322f,shoe:0x171b19},
  'top-dishwasher-v2':{label:'Playera lavado v2',top:0x30383b,trim:0xd7d9d4,trousers:0x252b2f,shoe:0x15191d}
});
export const CHARACTER_APRON_MODULES=freezeMap({
  'apron-none':{label:'Sin mandil',kind:'none'},
  'apron-cook-waist-v2':{label:'Mandil chef corto',kind:'cook-waist',color:0x174a42,accent:0x2d6a5f},
  'apron-waiter-waist-v2':{label:'Mandil servicio',kind:'waiter-waist',color:0x174a42,accent:0x245b52},
  'apron-busser-short-v2':{label:'Mandil apoyo',kind:'busser-short',color:0x243f35,accent:0x596e5d},
  'apron-dishwasher-water-v2':{label:'Mandil lavado',kind:'dishwasher-water',color:0xf0eee8,accent:0x2e776c}
});
export const CHARACTER_ACCESSORY_MODULES=freezeMap({
  'accessory-none':{label:'Sin accesorio',kind:'none'},
  'accessory-cook-details-v2':{label:'Cuello + botones chef',kind:'cook-details'},
  'accessory-waiter-bowtie-v2':{label:'Moño servicio',kind:'waiter-bowtie'},
  'accessory-busser-towel-v2':{label:'Toalla apoyo',kind:'busser-towel'}
});
export const CHARACTER_GLOVE_MODULES=freezeMap({
  'gloves-none':{label:'Sin guantes',kind:'none'},
  'gloves-dishwasher-v2':{label:'Guantes lavado',kind:'dishwasher',color:0x3b9d8f}
});

export const CHARACTER_ROLE_LOOKS=Object.freeze({
  base:Object.freeze({hairId:'hair-short-flat',headwearId:'headwear-none',topId:'top-base-tee',apronId:'apron-none',accessoryId:'accessory-none',glovesId:'gloves-none'}),
  'cook-v4':Object.freeze({hairId:'hair-none',headwearId:'headwear-chef-hat-v2',topId:'top-cook-v2',apronId:'apron-cook-waist-v2',accessoryId:'accessory-cook-details-v2',glovesId:'gloves-none'}),
  'waiter-v1':Object.freeze({hairId:'hair-short-flat',headwearId:'headwear-none',topId:'top-waiter-v2',apronId:'apron-waiter-waist-v2',accessoryId:'accessory-waiter-bowtie-v2',glovesId:'gloves-none'}),
  'busser-v1':Object.freeze({hairId:'hair-short-rounded',headwearId:'headwear-none',topId:'top-busser-v2',apronId:'apron-busser-short-v2',accessoryId:'accessory-busser-towel-v2',glovesId:'gloves-none'}),
  'dishwasher-v1':Object.freeze({hairId:'hair-none',headwearId:'headwear-dishwasher-cap-v2',topId:'top-dishwasher-v2',apronId:'apron-dishwasher-water-v2',accessoryId:'accessory-none',glovesId:'gloves-dishwasher-v2'})
});

export const CHARACTER_LOOK_SLOTS=Object.freeze({
  hairId:CHARACTER_HAIR_MODULES,headwearId:CHARACTER_HEADWEAR_MODULES,topId:CHARACTER_TOP_MODULES,
  apronId:CHARACTER_APRON_MODULES,accessoryId:CHARACTER_ACCESSORY_MODULES,glovesId:CHARACTER_GLOVE_MODULES
});
export function resolveCharacterLook(presetId='base',overrides={}){
  const base=CHARACTER_ROLE_LOOKS[String(presetId||'').toLowerCase()]||CHARACTER_ROLE_LOOKS.base;
  const look={version:CHARACTER_LOOK_VERSION,baseAvatarId:CHARACTER_BASE_AVATAR_ID,...base,...(overrides||{})};
  for(const [slot,registry] of Object.entries(CHARACTER_LOOK_SLOTS))if(!registry[look[slot]])look[slot]=base[slot]||Object.keys(registry)[0];
  return Object.freeze(look);
}
export function validateCharacterLook(look){
  const errors=[];
  if(!look||typeof look!=='object')return {ok:false,errors:['look object required']};
  if(Number(look.version??CHARACTER_LOOK_VERSION)!==CHARACTER_LOOK_VERSION)errors.push('look version mismatch');
  if(String(look.baseAvatarId||CHARACTER_BASE_AVATAR_ID)!==CHARACTER_BASE_AVATAR_ID)errors.push('unsupported base avatar');
  for(const [slot,registry] of Object.entries(CHARACTER_LOOK_SLOTS))if(!registry[String(look[slot]||'')])errors.push(`unsupported ${slot}`);
  return {ok:errors.length===0,errors};
}
export function characterLookFingerprint(look){
  const resolved=resolveCharacterLook('base',look);
  return JSON.stringify(Object.fromEntries(['baseAvatarId',...Object.keys(CHARACTER_LOOK_SLOTS)].map(key=>[key,resolved[key]])));
}
export function characterLookPalette(look){
  const resolved=resolveCharacterLook('base',look),top=CHARACTER_TOP_MODULES[resolved.topId],apron=CHARACTER_APRON_MODULES[resolved.apronId],gloves=CHARACTER_GLOVE_MODULES[resolved.glovesId];
  return {top:top.top,trim:top.trim,trousers:top.trousers,shoe:top.shoe,apron:apron.color??top.top,accent:apron.accent??top.trim,button:top.trim,glove:gloves.color};
}
