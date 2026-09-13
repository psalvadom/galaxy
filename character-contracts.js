export const CHARACTER_DNA_VERSION=1;
export const CHARACTER_SEED_CONTRACT_VERSION=1;
export const CHARACTER_SEED_ALGORITHM='xmur3-mulberry32-v1';

export const CHARACTER_FEATURE_KEY='rpmx.character.humanoid.v1';
export const CHARACTER_TARGET_KEY='rpmx.character.target.v1';
export const CHARACTER_FEATURE_DEFAULT=false;

export const CHARACTER_VISUAL_MODES=Object.freeze(['primitive','humanoid']);
export const CHARACTER_DEFAULT_VISUAL_MODE='primitive';
export const CHARACTER_EXPERIMENTAL_VISUAL_MODE='humanoid';

export const CHARACTER_TRAIT_ORDER=Object.freeze([
  'height','shoulders','torso','legs','head','skin','hairStyle','hairColor'
]);

export const CHARACTER_TRAITS=Object.freeze({
  height:Object.freeze({type:'range',min:.90,max:1.10,step:.01,label:'Altura'}),
  shoulders:Object.freeze({type:'range',min:.86,max:1.16,step:.01,label:'Hombros'}),
  torso:Object.freeze({type:'range',min:.90,max:1.12,step:.01,label:'Torso'}),
  legs:Object.freeze({type:'range',min:.90,max:1.12,step:.01,label:'Piernas'}),
  head:Object.freeze({type:'range',min:.92,max:1.10,step:.01,label:'Cabeza'}),
  skin:Object.freeze({type:'choice',label:'Piel',values:Object.freeze(['#f0c6a4','#d9a27e','#b97a58','#8f5a3f','#623d2c'])}),
  hairStyle:Object.freeze({type:'choice',label:'Cabello',values:Object.freeze(['short','buzz','curly','bun','none'])}),
  hairColor:Object.freeze({type:'choice',label:'Color cabello',values:Object.freeze(['#171412','#3a281d','#6d4529','#9a6b3e','#d6c0a4','#2d2425'])})
});

const DNA_ROOT_KEYS=new Set(['version','origin','seed','algorithm','traits']);
const ORIGINS=new Set(['seeded','custom']);

function seedHash(text){
  let h=1779033703^text.length;
  for(let i=0;i<text.length;i++){
    h=Math.imul(h^text.charCodeAt(i),3432918353);
    h=h<<13|h>>>19;
  }
  return ()=>{
    h=Math.imul(h^h>>>16,2246822507);
    h=Math.imul(h^h>>>13,3266489909);
    return (h^h>>>16)>>>0;
  };
}

function seededRandom(a){
  return ()=>{
    let t=a+=0x6D2B79F5;
    t=Math.imul(t^t>>>15,t|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

function decimalPlaces(step){
  const text=String(step);
  const dot=text.indexOf('.');
  return dot<0?0:text.length-dot-1;
}

function round(value,places){
  const factor=10**places;
  return Math.round((value+Number.EPSILON)*factor)/factor;
}

function generateTrait(random,spec){
  if(spec.type==='choice')return spec.values[Math.min(spec.values.length-1,Math.floor(random()*spec.values.length))];
  const places=decimalPlaces(spec.step);
  const slots=Math.round((spec.max-spec.min)/spec.step);
  const index=Math.min(slots,Math.floor(random()*(slots+1)));
  return round(spec.min+index*spec.step,places);
}

function traitValueValid(key,value){
  const spec=CHARACTER_TRAITS[key];
  if(!spec)return false;
  if(spec.type==='choice')return spec.values.includes(value);
  if(!Number.isFinite(Number(value)))return false;
  const numeric=Number(value),places=decimalPlaces(spec.step),scaled=10**places;
  if(numeric<spec.min-Number.EPSILON||numeric>spec.max+Number.EPSILON)return false;
  const steps=(Math.round(numeric*scaled)-Math.round(spec.min*scaled))/Math.round(spec.step*scaled);
  return Number.isInteger(steps);
}

export function normalizeCharacterSeed(seed){
  const value=String(seed??'').trim();
  if(!value)throw new Error('character seed required');
  return value;
}

export function generateCharacterDNA(seed){
  const normalizedSeed=normalizeCharacterSeed(seed);
  const hash=seedHash(normalizedSeed);
  const random=seededRandom(hash());
  const traits={};
  for(const key of CHARACTER_TRAIT_ORDER)traits[key]=generateTrait(random,CHARACTER_TRAITS[key]);
  return {version:CHARACTER_DNA_VERSION,origin:'seeded',seed:normalizedSeed,algorithm:CHARACTER_SEED_ALGORITHM,traits};
}

export function customizeCharacterDNA(dna,traitPatch={}){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  const traits={...dna.traits,...traitPatch};
  const candidate={version:CHARACTER_DNA_VERSION,origin:'custom',seed:null,algorithm:null,traits};
  const next=validateCharacterDNA(candidate,{verifySeeded:false});
  if(!next.ok)throw new Error(`invalid CharacterDNA customization: ${next.errors.join('; ')}`);
  return candidate;
}

export function validateCharacterDNA(dna,{verifySeeded=true}={}){
  const errors=[];
  if(!dna||typeof dna!=='object'||Array.isArray(dna))return {ok:false,errors:['CharacterDNA object required']};
  for(const key of Object.keys(dna))if(!DNA_ROOT_KEYS.has(key))errors.push(`unsupported CharacterDNA field ${key}`);
  if(Number(dna.version)!==CHARACTER_DNA_VERSION)errors.push(`CharacterDNA version must be ${CHARACTER_DNA_VERSION}`);
  if(!ORIGINS.has(dna.origin))errors.push('CharacterDNA origin must be seeded or custom');
  const traits=dna.traits;
  if(!traits||typeof traits!=='object'||Array.isArray(traits))errors.push('CharacterDNA traits object required');
  else{
    for(const key of CHARACTER_TRAIT_ORDER)if(!traitValueValid(key,traits[key]))errors.push(`invalid CharacterDNA trait ${key}`);
    for(const key of Object.keys(traits))if(!CHARACTER_TRAIT_ORDER.includes(key))errors.push(`unsupported CharacterDNA trait ${key}`);
  }
  if(dna.origin==='seeded'){
    let seed=null;
    try{seed=normalizeCharacterSeed(dna.seed)}catch{errors.push('seeded CharacterDNA requires seed')}
    if(dna.algorithm!==CHARACTER_SEED_ALGORITHM)errors.push(`seeded CharacterDNA algorithm must be ${CHARACTER_SEED_ALGORITHM}`);
    if(verifySeeded&&seed&&traits&&typeof traits==='object'){
      const expected=generateCharacterDNA(seed);
      if(JSON.stringify(expected.traits)!==JSON.stringify(traits))errors.push('seeded CharacterDNA traits do not match seed');
    }
  }else if(dna.origin==='custom'){
    if(dna.seed!==null)errors.push('custom CharacterDNA seed must be null');
    if(dna.algorithm!==null)errors.push('custom CharacterDNA algorithm must be null');
  }
  return {ok:errors.length===0,errors};
}

export function characterDNAFingerprint(dna){
  const check=validateCharacterDNA(dna,{verifySeeded:false});
  if(!check.ok)throw new Error(`invalid CharacterDNA: ${check.errors.join('; ')}`);
  return JSON.stringify({version:CHARACTER_DNA_VERSION,origin:dna.origin,seed:dna.seed,algorithm:dna.algorithm,traits:Object.fromEntries(CHARACTER_TRAIT_ORDER.map(key=>[key,dna.traits[key]]))});
}

export function parseCharacterFeatureEnabled(value){
  return value===true||value===1||value==='1'||String(value??'').toLowerCase()==='true';
}

export function resolveCharacterVisualMode({featureEnabled=false,targetCharacterId=null,characterId=null,humanoidAvailable=false}={}){
  const enabled=parseCharacterFeatureEnabled(featureEnabled);
  const targeted=!!characterId&&String(targetCharacterId??'')===String(characterId);
  return enabled&&targeted&&humanoidAvailable?CHARACTER_EXPERIMENTAL_VISUAL_MODE:CHARACTER_DEFAULT_VISUAL_MODE;
}
