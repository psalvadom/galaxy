import assert from 'node:assert/strict';
import {STAFF_ASSIGNMENT_VERSION,STAFF_ASSIGNMENT_ROLES,createStaffAssignments,clearStaffAssignments,staffAssignmentDiagnostics} from './staff-assignment-engine.js';

assert.equal(STAFF_ASSIGNMENT_VERSION,1);
assert.deepEqual([...STAFF_ASSIGNMENT_ROLES],['waiter','busser','dishwasher']);
const jobs=createStaffAssignments({waiter:{kind:'bill',phase:'toCashier',tableIndex:1}});
assert.equal(jobs.waiter.kind,'bill');
assert.equal(jobs.busser,null);assert.equal(jobs.dishwasher,null);
let diagnostics=staffAssignmentDiagnostics(jobs);
assert.equal(diagnostics.authority,'staff-assignment-runtime');
assert.equal(diagnostics.active.waiter.kind,'bill');
assert.equal(diagnostics.invariants.knownRolesOnly,true);
assert.equal(diagnostics.invariants.rolesPresent,true);
jobs.busser={kind:'clean',phase:'toTable',tableIndex:2};
assert.equal(staffAssignmentDiagnostics(jobs).active.busser.kind,'clean');
clearStaffAssignments(jobs);
assert.deepEqual(Object.values(jobs),[null,null,null]);
console.log('staff-assignment-smoke PASS');
