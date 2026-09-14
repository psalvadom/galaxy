export const CHARACTER_PRESENTATION_PRESET_VERSION=1;

const freezePreset=input=>Object.freeze({
  version:CHARACTER_PRESENTATION_PRESET_VERSION,
  animationBlend:.16,
  activityProps:Object.freeze({}),
  propCarryPoses:Object.freeze({}),
  propGeometry:Object.freeze({}),
  attachments:Object.freeze([]),
  bodyZones:Object.freeze({}),
  hideHair:false,
  ...input
});

const BASE=freezePreset({
  id:'base',roleId:null,uniformId:null,outfitId:null,label:'Base',palette:null,animationBlend:.14
});

const COOK_V4=freezePreset({
  id:'cook-v4',roleId:'cook',uniformId:'cook-v4',outfitId:'kenney-cook-v4',label:'Cocinero v4',hideHair:true,
  palette:Object.freeze({top:0xf2f0e8,trim:0xd8ddd7,apron:0x24464d,accent:0x8fc9bb,trousers:0x263039,shoe:0x171b20,button:0x263f48,prop:0xb8c8c2,propHandle:0x5d4032}),
  bodyZones:Object.freeze({torso:'top',upperArm:'top',forearm:'skin',legs:'trousers',feet:'shoe'}),
  attachments:Object.freeze(['chefHat','chefCollar','chefButtons','apronStraps','apronBib','apronSkirt','cuffs']),
  activityProps:Object.freeze({interact:'spatula'})
});

const WAITER_V1=freezePreset({
  id:'waiter-v1',roleId:'waiter',uniformId:'waiter-v1',outfitId:'kenney-waiter-v1',label:'Mesero v1',
  palette:Object.freeze({top:0x315963,trim:0xd8e4df,apron:0x152f36,accent:0x9bd2c5,trousers:0x202a31,shoe:0x15191d,button:0xcbd9d5,prop:0x88999d,propHandle:0x49362b}),
  bodyZones:Object.freeze({torso:'top',upperArm:'top',forearm:'skin',legs:'trousers',feet:'shoe'}),
  attachments:Object.freeze(['serviceCollar','serviceButtons','waistApron','nameTag']),
  activityProps:Object.freeze({interact:'tray',serve:'plate',tray:'tray'}),
  propCarryPoses:Object.freeze({
    plate:Object.freeze({rightArmZ:-0.34,stabilize:true}),
    tray:Object.freeze({rightArmZ:-0.38,stabilize:true})
  }),
  propGeometry:Object.freeze({
    plate:Object.freeze({radius:.064,anchor:Object.freeze([-.285,.035,.018])}),
    tray:Object.freeze({radius:.096,anchor:Object.freeze([-.285,.052,.020]),cupRadius:.021})
  })
});
const BUSSER_V1=freezePreset({
  id:'busser-v1',roleId:'busser',uniformId:'busser-v1',outfitId:'kenney-busser-v1',label:'Garrotero v1',
  palette:Object.freeze({top:0x61705a,trim:0xd9dfd3,apron:0x37473d,accent:0xc8a96b,trousers:0x29322f,shoe:0x171b19,button:0xd7dfd8,prop:0xd7d1c1,propHandle:0x6b5942}),
  bodyZones:Object.freeze({torso:'top',upperArm:'top',forearm:'skin',legs:'trousers',feet:'shoe'}),
  attachments:Object.freeze(['serviceCollar','shortApron','towelLoop']),
  activityProps:Object.freeze({interact:'towel'})
});

const DISHWASHER_V1=freezePreset({
  id:'dishwasher-v1',roleId:'dishwasher',uniformId:'dishwasher-v1',outfitId:'kenney-dishwasher-v1',label:'Lavaplatos v1',
  palette:Object.freeze({top:0x6f9ea4,trim:0xd3e1df,apron:0x23464d,accent:0x73c5b3,trousers:0x28343a,shoe:0x151b1f,button:0xcbd7d5,glove:0xc4a84a,prop:0xaabfc0,propHandle:0x4c6e63}),
  bodyZones:Object.freeze({torso:'top',upperArm:'top',forearm:'glove',legs:'trousers',feet:'shoe'}),
  attachments:Object.freeze(['waterApron']),
  activityProps:Object.freeze({interact:'dishBrush'})
});

export const CHARACTER_PRESENTATION_PRESETS=Object.freeze({
  base:BASE,'cook-v4':COOK_V4,'waiter-v1':WAITER_V1,'busser-v1':BUSSER_V1,'dishwasher-v1':DISHWASHER_V1
});

export function resolveCharacterPresentationPreset(presentation={}){
  const requested=String(presentation?.uniformId||'').toLowerCase();
  if(requested&&CHARACTER_PRESENTATION_PRESETS[requested])return CHARACTER_PRESENTATION_PRESETS[requested];
  const role=String(presentation?.roleId||'').toLowerCase();
  if(role==='cook')return COOK_V4;
  if(role==='waiter')return WAITER_V1;
  if(role==='busser')return BUSSER_V1;
  if(role==='dishwasher')return DISHWASHER_V1;
  return BASE;
}
export function validateCharacterPresentationPreset(preset){
  const errors=[];
  if(!preset||typeof preset!=='object')errors.push('preset object required');
  if(Number(preset?.version)!==CHARACTER_PRESENTATION_PRESET_VERSION)errors.push('preset version mismatch');
  if(!String(preset?.id||'').trim())errors.push('preset id required');
  if(preset?.roleId!=null&&typeof preset.roleId!=='string')errors.push('roleId must be string or null');
  if(preset?.uniformId!=null&&typeof preset.uniformId!=='string')errors.push('uniformId must be string or null');
  if(preset?.outfitId!=null&&typeof preset.outfitId!=='string')errors.push('outfitId must be string or null');
  if(preset?.palette!=null&&typeof preset.palette!=='object')errors.push('palette must be object or null');
  if(preset?.bodyZones!=null&&typeof preset.bodyZones!=='object')errors.push('bodyZones must be object');
  if(!Array.isArray(preset?.attachments))errors.push('attachments must be array');
  if(preset?.activityProps!=null&&typeof preset.activityProps!=='object')errors.push('activityProps must be object');
  if(preset?.propCarryPoses!=null&&typeof preset.propCarryPoses!=='object')errors.push('propCarryPoses must be object');
  if(preset?.propGeometry!=null&&typeof preset.propGeometry!=='object')errors.push('propGeometry must be object');
  return {ok:errors.length===0,errors};
}

export function presentationForPresetId(id,activity='idle',emotion=null,emotionLevel=null){
  const preset=CHARACTER_PRESENTATION_PRESETS[String(id||'').toLowerCase()]||BASE;
  return {roleId:preset.roleId,uniformId:preset.uniformId,activity,emotion,emotionLevel};
}