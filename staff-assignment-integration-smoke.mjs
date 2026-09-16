import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const roster=fs.readFileSync(new URL('./staff-roster-engine.js',import.meta.url),'utf8');
assert(app.includes("import {STAFF_ASSIGNMENT_VERSION,createStaffAssignments,clearStaffAssignments,staffAssignmentDiagnostics} from './staff-assignment-engine.js?v=1'"));
assert(app.includes('const staffJobs=createStaffAssignments();'));
for(const legacy of ['waiterJob','busserJob','dishwasherJob']){
 const withoutPublicKeys=app.replace(new RegExp(`\\b${legacy}\\s*:`, 'g'),'');
 assert(!new RegExp(`\\b${legacy}\\b`).test(withoutPublicKeys),`${legacy} may remain only as a public debug key`);
}
assert(app.includes('window.__rpmxStaffAssignments=()=>staffAssignmentDiagnostics(staffJobs)'));
assert(app.includes('assignmentAuthority=staffAssignmentDiagnostics(staffJobs)'));
assert(roster.includes("authority:assignmentAuthority?.authority||'legacy-role-runtime'"));
assert(roster.includes('altersOperation:!!assignmentAuthority'));
console.log('staff-assignment-integration-smoke PASS');
