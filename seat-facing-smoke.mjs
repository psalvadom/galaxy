import assert from 'node:assert/strict';
import {SEAT_FACING_VERSION,deriveSeatFacingYaw,seatFacingError} from './seat-facing-engine.js';

const near=(a,b,eps=1e-9)=>assert.ok(seatFacingError(a,b)<eps,`${a} != ${b}`);
assert.equal(SEAT_FACING_VERSION,1);
near(deriveSeatFacingYaw({seatType:'table',localSeat:[.57,0]}),-Math.PI/2);
near(deriveSeatFacingYaw({seatType:'table',localSeat:[-.57,0]}),Math.PI/2);
near(deriveSeatFacingYaw({seatType:'table',localSeat:[0,.57]}),Math.PI);
near(deriveSeatFacingYaw({seatType:'table',localSeat:[0,-.57]}),0);
near(deriveSeatFacingYaw({seatType:'table',localSeat:[.57,0],surfaceRotation:Math.PI/2}),Math.PI);
for(const localSeat of [[-.54,-.52],[-.18,-.52],[.18,-.52],[.54,-.52]])near(deriveSeatFacingYaw({seatType:'bar',localSeat}),0);
for(const localSeat of [[-.54,-.52],[.54,-.52]])near(deriveSeatFacingYaw({seatType:'bar',localSeat,surfaceRotation:Math.PI/2}),-Math.PI/2);
console.log('seat-facing-smoke PASS');
