export const CHARACTER_CAST_VERSION=1;

export const CHARACTER_CAST=Object.freeze([
  Object.freeze({
    characterId:'employee-cook',roleId:'cook',label:'COCINERO',
    seed:'rpmx:employee-cook:v1',presentationId:'cook-v4'
  }),
  Object.freeze({
    characterId:'employee-waiter',roleId:'waiter',label:'MESERO',
    seed:'rpmx:employee-waiter:v1',presentationId:'waiter-v1'
  }),
  Object.freeze({
    characterId:'employee-busser',roleId:'busser',label:'GARROTERO',
    seed:'rpmx:employee-busser:v10',presentationId:'busser-v1'
  }),
  Object.freeze({
    characterId:'employee-dishwasher',roleId:'dishwasher',label:'LAVAPLATOS',
    seed:'rpmx:employee-dishwasher:v1',presentationId:'dishwasher-v1'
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
    if(ids.has(member.characterId))errors.push(`duplicate characterId ${member.characterId}`);ids.add(member.characterId);
    if(seeds.has(member.seed))errors.push(`duplicate seed ${member.seed}`);seeds.add(member.seed);
    if(roles.has(member.roleId))errors.push(`duplicate role ${member.roleId}`);roles.add(member.roleId);
  }
  return {ok:errors.length===0,errors};
}
