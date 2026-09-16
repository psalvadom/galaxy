import assert from 'node:assert/strict';
import {SERVICE_SURFACE_ENGINE_VERSION,isSharedServiceSurface,serviceSurfaceKind,serviceVisitEntries,serviceVisitRecord,serviceVisitForParty,openServiceVisit,removeServiceVisit,clearServiceVisits,projectServiceSurface,serviceSurfaceDiagnostics} from './service-surface-engine.js';

assert.equal(SERVICE_SURFACE_ENGINE_VERSION,1);
const table={seatType:'table',state:'free',partyId:null,guestIndex:-1,guestIndexes:[],taskSince:0};
const normal=openServiceVisit(table,{partyId:'party-a',guestIndexes:[1,2],taskSince:4});
assert.equal(normal.visitId,null);assert.equal(normal.record,table);assert.equal(table.state,'reserved');
assert.deepEqual(table.guestIndexes,[1,2]);assert.equal(serviceVisitRecord(table),table);assert.equal(serviceVisitForParty(table,'party-a'),table);
assert.deepEqual(serviceVisitEntries(table),[{visitId:null,record:table}]);assert.equal(isSharedServiceSurface(table),false);assert.equal(serviceSurfaceKind(table),'table');
assert.equal(removeServiceVisit(table,null),null);assert.equal(clearServiceVisits(table),false);
const tableDiag=serviceSurfaceDiagnostics(table);assert.equal(tableDiag.visitCount,1);assert.equal(tableDiag.invariants.recordAddressable,true);

const bar={seatType:'bar',state:'free',barVisits:[],barVisitSequence:0};
const a=openServiceVisit(bar,{partyId:'party-a',guestIndexes:[3],seatSlots:[0],taskSince:5});
const b=openServiceVisit(bar,{partyId:'party-b',guestIndexes:[4,5],seatSlots:[1,2],taskSince:7});
assert.equal(a.visitId,'barvisit:party-a');assert.equal(b.visitId,'barvisit:party-b');assert.equal(bar.barVisitSequence,2);
assert.equal(serviceVisitRecord(bar,a.visitId),a.record);assert.equal(serviceVisitRecord(bar,null),null);assert.equal(serviceVisitForParty(bar,'party-b'),b.record);
assert.equal(serviceVisitEntries(bar).length,2);assert.equal(isSharedServiceSurface(bar),true);assert.equal(serviceSurfaceKind(bar),'shared-bar');
a.record.state='dirty';a.record.dishCount=2;a.record.cleanRemaining=.8;
b.record.state='ready';b.record.dishCount=1;b.record.order={total:900};b.record.taskSince=6;
projectServiceSurface(bar,{activeGuestIndexes:[3,4,5],now:9});
assert.equal(bar.state,'ready');assert.deepEqual(bar.guestIndexes,[3,4,5]);assert.equal(bar.guestIndex,3);assert.equal(bar.partyId,null);
assert.equal(bar.dishCount,3);assert.equal(bar.order,b.record.order);assert.equal(bar.taskSince,5);
const barDiag=serviceSurfaceDiagnostics(bar);assert.equal(barDiag.visitCount,2);assert.equal(barDiag.invariants.recordAddressable,true);assert.equal(barDiag.shared.invariants.uniqueIds,true);
assert.equal(removeServiceVisit(bar,b.visitId),b.record);projectServiceSurface(bar,{activeGuestIndexes:[3],now:9});
assert.equal(serviceVisitRecord(bar,null),a.record);assert.equal(bar.state,'dirty');assert.equal(bar.dishCount,2);assert.deepEqual(bar.guestIndexes,[3]);
assert.equal(clearServiceVisits(bar),true);projectServiceSurface(bar,{activeGuestIndexes:[],now:9});
assert.equal(bar.state,'free');assert.equal(bar.dishCount,0);assert.equal(bar.order,null);assert.deepEqual(serviceVisitEntries(bar),[]);
console.log('service-surface-smoke PASS');
