export const CHARACTER_PRESENTATION_PRESET_VERSION=1;

const BASE=Object.freeze({
  id:'base',version:CHARACTER_PRESENTATION_PRESET_VERSION,roleId:null,uniformId:null,
  label:'Base',palette:null,activityProps:Object.freeze({}),animationBlend:.14
});

const COOK_V3=Object.freeze({
  id:'cook-v3',version:CHARACTER_PRESENTATION_PRESET_VERSION,roleId:'cook',uniformId:'cook-v3',
  label:'Cocinero v3',
  palette:Object.freeze({
    jacket:0xf2f0e8,trim:0xd8ddd7,apron:0x24464d,apronAccent:0x8fc9bb,
    trousers:0x263039,shoe:0x171b20,button:0x263f48,prop:0xb8c8c2,propHandle:0x5d4032
  }),
  bodyZones:Object.freeze({
    torso:'jacket',upperArm:'jacket',forearm:'skin',legs:'trousers',feet:'shoe'
  }),
  attachments:Object.freeze(['chefHat','chefCollar','chefButtons','apronBib','apronSkirt','cuffs']),
  activityProps:Object.freeze({interact:'spatula'}),
  animationBlend:.16
});

export const CHARACTER_PRESENTATION_PRESETS=Object.freeze({base:BASE,'cook-v3':COOK_V3});

export function resolveCharacterPresentationPreset(presentation={}){
  const requested=String(presentation?.uniformId||'').toLowerCase();
  if(requested&&CHARACTER_PRESENTATION_PRESETS[requested])return CHARACTER_PRESENTATION_PRESETS[requested];
  const role=String(presentation?.roleId||'').toLowerCase();
  if(role==='cook')return COOK_V3;
  return BASE;
}

export function validateCharacterPresentationPreset(preset){
  const errors=[];
  if(!preset||typeof preset!=='object')errors.push('preset object required');
  if(Number(preset?.version)!==CHARACTER_PRESENTATION_PRESET_VERSION)errors.push('preset version mismatch');
  if(!String(preset?.id||'').trim())errors.push('preset id required');
  if(preset?.roleId!=null&&typeof preset.roleId!=='string')errors.push('roleId must be string or null');
  if(preset?.uniformId!=null&&typeof preset.uniformId!=='string')errors.push('uniformId must be string or null');
  if(preset?.palette!=null&&typeof preset.palette!=='object')errors.push('palette must be object or null');
  if(preset?.activityProps!=null&&typeof preset.activityProps!=='object')errors.push('activityProps must be object');
  return {ok:errors.length===0,errors};
}
