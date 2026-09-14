export const CHARACTER_EMOTION_PRESENTATION_VERSION=1;
export const CHARACTER_EMOTIONS=Object.freeze(['FELIZ','NEUTRAL','MOLESTO']);

const clamp=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));

export function normalizeCharacterEmotion(emotion='NEUTRAL',emotionLevel=null){
  const id=CHARACTER_EMOTIONS.includes(String(emotion||'').toUpperCase())?String(emotion).toUpperCase():'NEUTRAL';
  const fallback=id==='FELIZ'?3:id==='MOLESTO'?1:2;
  const level=emotionLevel==null?fallback:clamp(Math.round(emotionLevel),1,3);
  const intensity=id==='FELIZ'?clamp(level/3,.35,1):id==='MOLESTO'?clamp((4-level)/3,.35,1):.5;
  return Object.freeze({id,level,intensity});
}

export const CHARACTER_EMOTION_POSES=Object.freeze({
  FELIZ:Object.freeze({torsoX:-.018,headX:-.012,armOpen:.055}),
  NEUTRAL:Object.freeze({torsoX:0,headX:0,armOpen:0}),
  MOLESTO:Object.freeze({torsoX:.050,headX:.040,armOpen:-.050})
});

export function characterEmotionPose(emotion='NEUTRAL',emotionLevel=null,activity='idle'){
  const state=normalizeCharacterEmotion(emotion,emotionLevel),base=CHARACTER_EMOTION_POSES[state.id];
  const motionWeight=String(activity||'idle').toLowerCase()==='idle'?1:.45;
  const weight=state.id==='NEUTRAL'?1:state.intensity;
  return Object.freeze({emotion:state.id,level:state.level,intensity:state.intensity,
    torsoX:base.torsoX*weight*motionWeight,headX:base.headX*weight*motionWeight,
    armOpen:base.armOpen*weight*motionWeight,motionWeight});
}