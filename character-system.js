export const CHARACTER_DNA_VERSION=1;
export const CHARACTER_STORAGE_KEY='rpmx.characterLab.v1';
export const CHARACTER_ACTIVE_DNA_KEY='rpmx.character.activeDNA.v1';
export const CHARACTER_FEATURE_KEY='rpmx.character.humanoid.v1';
export const CHARACTER_TARGET_KEY='rpmx.character.target.v1';

export const CHARACTER_TRAITS=Object.freeze({
  height:{type:'range',min:.90,max:1.10,step:.01,label:'Altura'},
  shoulders:{type:'range',min:.86,max:1.16,step:.01,label:'Hombros'},
  torso:{type:'range',min:.90,max:1.12,step:.01,label:'Torso'},
  legs:{type:'range',min:.90,max:1.12,step:.01,label:'Piernas'},
  head:{type:'range',min:.92,max:1.10,step:.01,label:'Cabeza'},
  skin:{type:'choice',label:'Piel',values:['#f0c6a4','#d9a27e','#b97a58','#8f5a3f','#623d2c']},
  hairStyle:{type:'choice',label:'Cabello',values:['short','buzz','curly','bun','none']},
  hairColor:{type:'choice',label:'Color cabello',values:['#171412','#3a281d','#6d4529','#9a6b3e','#d6c0a4','#2d2425']}
});

function xmur3(text){let h=1779033703^String(text).length;for(let i=0;i<String(text).length;i++){h=Math.imul(h^String(text).charCodeAt(i),3432918353);h=h<<13|h>>>19}return ()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^h>>>16)>>>0}}
function mulberry32(a){return ()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function round(v,n=3){const p=10**n;return Math.round(v*p)/p}
function pick(r,values){return values[Math.min(values.length-1,Math.floor(r()*values.length))]}

// character-system build marker
