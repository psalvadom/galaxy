export const STAFF_ASSIGNMENT_VERSION=1;
export const STAFF_ASSIGNMENT_ROLES=Object.freeze(['waiter','busser','dishwasher']);

export function createStaffAssignments(seed={}){
  const jobs={};
  for(const roleId of STAFF_ASSIGNMENT_ROLES)jobs[roleId]=seed?.[roleId]??null;
  return jobs;
}

export function clearStaffAssignments(jobs){
  for(const roleId of STAFF_ASSIGNMENT_ROLES)jobs[roleId]=null;
  return jobs;
}

export function staffAssignmentDiagnostics(jobs={}){
  const active={};
  for(const roleId of STAFF_ASSIGNMENT_ROLES){
    const job=jobs?.[roleId]??null;
    active[roleId]=job?{kind:job.kind??null,phase:job.phase??null,tableIndex:Number.isInteger(job.tableIndex)?job.tableIndex:null,visitId:job.visitId??null}:null;
  }
  const unknown=Object.keys(jobs??{}).filter(roleId=>!STAFF_ASSIGNMENT_ROLES.includes(roleId));
  return {version:STAFF_ASSIGNMENT_VERSION,authority:'staff-assignment-runtime',active,unknownRoles:unknown,
    invariants:{knownRolesOnly:unknown.length===0,rolesPresent:STAFF_ASSIGNMENT_ROLES.every(roleId=>Object.hasOwn(jobs,roleId))}};
}
