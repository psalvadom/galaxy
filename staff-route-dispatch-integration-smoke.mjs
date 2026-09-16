import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
for(const token of [
 "from './staff-route-dispatch-engine.js?v=1'",
 'function staffRouteCheck(',
 'function selectRouteEligibleCandidate(',
 "selectRouteEligibleCandidate('waiter',waiterCandidates())",
 "selectRouteEligibleCandidate('busser',busserCandidates())",
 "markStaffRouteBlocked(actorKey,stalledTask,'STALL')",
 'function staffRecoveryPoint(',
 'closerWaypoint',
 'routeIndex:-1',
 'window.__rpmxRouteDispatchDebug=staffRouteDispatchDiagnostics'
])assert(app.includes(token),`missing route-dispatch integration: ${token}`);
const start=app.slice(app.indexOf('function startWaiterCandidate('),app.indexOf('function chooseWaiterJob('));
assert(start.indexOf("staffRouteCheck('waiter',next)")<start.indexOf("record.state='serving'"),'route preflight must precede waiter claim mutation');
const stalled=app.slice(app.indexOf('function releaseStalledStaffTransit('),app.indexOf('function staffRouteProgress('));
assert(stalled.indexOf('markStaffRouteBlocked')<stalled.indexOf('releaseWorkerJobForExhaustion'),'stall lockout must precede job release');
const move=app.slice(app.indexOf('function moveStaffTowardFloor('),app.indexOf('function staffTransitDiagnostics('));
assert(!move.includes('moved>.018'),'arbitrary lateral movement must not count as route progress');
console.log('staff-route-dispatch-integration-smoke PASS');
