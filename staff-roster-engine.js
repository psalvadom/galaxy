export const STAFF_ROSTER_SHADOW_VERSION=1;

const ROLE_ORDER=['owner','waiter','cook','busser','dishwasher'];
const n=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const point=value=>Array.isArray(value)&&value.length>=2&&Number.isFinite(Number(value[0]))&&Number.isFinite(Number(value[1]))
  ? {x:Number(value[0]),z:Number(value[1])}:null;

export function deriveStaffRosterShadow(input={}){
  const employees=Array.isArray(input.employees)?input.employees:[];
  const legacyWorkers=input.legacyWorkers&&typeof input.legacyWorkers==='object'?input.legacyWorkers:{};
  const staffHomes=input.staffHomes&&typeof input.staffHomes==='object'?input.staffHomes:{};
  const legacyAnchors=input.legacyAnchors&&typeof input.legacyAnchors==='object'?input.legacyAnchors:{};
  const roster=[];
  if(input.owner){
    roster.push({employeeId:'owner-operator',roleId:'owner',ordinal:1,status:'active',legacyBindingKey:'owner',shadowOnly:false,
      energy:n(input.owner.energy,100),fatigue:n(input.owner.fatigue),busy:!!input.owner.busy,load:n(input.owner.load),
      home:point(staffHomes['owner-operator'])||point(legacyAnchors.owner)});
  }
  const ordinals=new Map();
  for(const employee of employees){
    if(!employee?.id||!employee?.role)continue;
    const roleId=String(employee.role),ordinal=(ordinals.get(roleId)||0)+1;ordinals.set(roleId,ordinal);
    const legacy=legacyWorkers[roleId]||null;
    const first=ordinal===1;
    roster.push({employeeId:String(employee.id),roleId,ordinal,status:String(employee.status||'active'),
      legacyBindingKey:first&&legacy?roleId:null,shadowOnly:!(first&&legacy),energy:n(employee.energy,100),fatigue:n(employee.fatigue),
      busy:first&&legacy?!!legacy.busy:false,load:first&&legacy?n(legacy.load):0,
      position:first&&legacy?point(legacy.position):null,home:point(staffHomes[employee.id])||(first?point(legacyAnchors[roleId]):null)});
  }
  const roles={};
  for(const member of roster){
    if(!roles[member.roleId])roles[member.roleId]=[];
    roles[member.roleId].push(member.employeeId);
  }
  const duplicateRoles=Object.entries(roles).filter(([,ids])=>ids.length>1).map(([roleId,ids])=>({roleId,count:ids.length,employeeIds:[...ids]}));
  const ids=roster.map(x=>x.employeeId),uniqueIds=new Set(ids);
  const roleKeys=[...new Set([...ROLE_ORDER,...Object.keys(roles)])].filter(roleId=>roles[roleId]?.length);
  const assignmentAuthority=input.assignmentAuthority?.authority==='staff-assignment-runtime'?input.assignmentAuthority:null;
  return {version:STAFF_ROSTER_SHADOW_VERSION,authority:assignmentAuthority?.authority||'legacy-role-runtime',altersOperation:!!assignmentAuthority,altersStaffing:false,
    roster,roles,roleOrder:roleKeys,duplicateRoles,
    invariants:{uniqueEmployeeIds:uniqueIds.size===ids.length,preservesEmployees:roster.length===employees.length+(input.owner?1:0),
      legacySingletonsBound:Object.entries(roles).every(([roleId,ids])=>roleId==='owner'||ids.length!==1||roster.find(x=>x.employeeId===ids[0])?.legacyBindingKey===roleId)}};
}

function distance(candidate,target){
  const p=candidate.position||candidate.home;
  return p&&target?Math.hypot(p.x-target.x,p.z-target.z):4;
}

export function rankStaffCandidates(rosterInput,task={}){
  const roster=Array.isArray(rosterInput)?rosterInput:rosterInput?.roster||[];
  const roleId=String(task.roleId||''),target=point(task.target),manualId=task.employeeId?String(task.employeeId):null;
  const candidates=roster.filter(x=>x.roleId===roleId&&x.status!=='inactive');
  const eligible=candidates.filter(x=>!x.busy&&x.energy>5);
  const scored=eligible.map(candidate=>{
    const d=distance(candidate,target),energyPenalty=(100-Math.max(0,Math.min(100,candidate.energy)))/100;
    const fatiguePenalty=Math.max(0,Math.min(100,candidate.fatigue))/100,load=Math.max(0,candidate.load||0);
    const score=d*.58+energyPenalty*1.25+fatiguePenalty*.75+load*1.4;
    return {employeeId:candidate.employeeId,roleId:candidate.roleId,score:+score.toFixed(4),distance:+d.toFixed(3),manual:manualId===candidate.employeeId};
  }).sort((a,b)=>a.score-b.score||a.employeeId.localeCompare(b.employeeId));
  if(manualId){
    const exists=candidates.find(x=>x.employeeId===manualId);
    const manual=scored.find(x=>x.employeeId===manualId)||null;
    return {roleId,manualEmployeeId:manualId,eligibleCount:scored.length,selected:manual,
      selectionMode:manual?'manual':exists?'manual-unavailable':'manual-missing',ranked:scored};
  }
  return {roleId,manualEmployeeId:null,eligibleCount:scored.length,
    selected:scored[0]||null,selectionMode:scored.length?'best-candidate':'none',ranked:scored};
}

export function staffRosterDiagnostics(shadow){
  const roster=shadow?.roster||[];
  const byRole={};
  for(const member of roster){
    if(!byRole[member.roleId])byRole[member.roleId]={count:0,bound:0,shadowOnly:0,missingHome:0};
    const row=byRole[member.roleId];row.count+=1;if(member.legacyBindingKey)row.bound+=1;if(member.shadowOnly)row.shadowOnly+=1;if(!member.home)row.missingHome+=1;
  }
  return {version:shadow?.version??0,authority:shadow?.authority??null,altersOperation:!!shadow?.altersOperation,
    total:roster.length,roles:byRole,duplicates:shadow?.duplicateRoles||[],invariants:{...(shadow?.invariants||{})}};
}
