export const CHARACTER_CAST_VERSION=2;
export const CHARACTER_CAST_BASE_SEED='character:cast-base:v1';
export const CHARACTER_CAST_BASE_OVERRIDES=Object.freeze({height:1,shoulders:1,torso:1,legs:1,head:1,skin:'#d9a27e',hairStyle:'none',hairColor:'#3a281d'});

export const CHARACTER_CAST=Object.freeze([
  Object.freeze({
    characterId:'employee-cook',roleId:'cook',label:'COCINERO',
    seed:'rpmx:employee-cook:v1',presentationId:'cook-v4',previewEmotion:Object.freeze({emotion:'FELIZ',level:3})
  }),
  Object.freeze({
    characterId:'employee-waiter',roleId:'waiter',label:'MESERO',
    seed:'rpmx:employee-waiter:v1',presentationId:'waiter-v1',previewEmotion:Object.freeze({emotion:'NEUTRAL',level:2})
  }),
  Object.freeze({
    characterId:'employee-busser',roleId:'busser',label:'GARROTERO',
    seed:'rpmx:employee-busser:v10',presentationId:'busser-v1',previewEmotion:Object.freeze({emotion:'MOLESTO',level:1})
  }),
  Object.freeze({
    characterId:'employee-dishwasher',roleId:'dishwasher',label:'LAVAPLATOS',
    seed:'rpmx:employee-dishwasher:v1',presentationId:'dishwasher-v1',previewEmotion:Object.freeze({emotion:'FELIZ',level:3})
  })
]);

export function castMemberByRole(roleId){
  return CHARACTER_CAST.find(member=>member.roleId===String(roleId||''))||null;
}

export function validateCharacterCast(){
  const ids=new Set(),seeds=new Set(),roles=new Set();
  const errors=[];
  for(const member of CHARACTER_CAST){
    if(!member.characterId||!member.roleId||!member.seed||!member.presentationId)errors.push('missing field');
    if(!member.previewEmotion?.emotion||!Number.isFinite(member.previewEmotion?.level))errors.push(`missing previewEmotion ${member.characterId||'unknown'}`);
    if(ids.has(member.characterId))errors.push(`duplicate characterId ${member.characterId}`);ids.add(member.characterId);
    if(seeds.has(member.seed))errors.push(`duplicate seed ${member.seed}`);seeds.add(member.seed);
    if(roles.has(member.roleId))errors.push(`duplicate role ${member.roleId}`);roles.add(member.roleId);
  }
  return {ok:errors.length===0,errors};
}
