import assert from 'node:assert/strict';
import {WALL_BAR_SEAT_SEMANTICS_VERSION,resolveWallBarSeatSlots} from './wall-bar-engine.js';

assert.equal(WALL_BAR_SEAT_SEMANTICS_VERSION,3);
assert.deepEqual(resolveWallBarSeatSlots({mode:'island',assignedSlots:[0,1,2,3]}),[0,1,2,3]);
assert.deepEqual(resolveWallBarSeatSlots({mode:'island',assignedSlots:[0,2,3]}),[0,2,3]);
assert.deepEqual(resolveWallBarSeatSlots({mode:'wall',assignedSlots:[0,1,2,3]}),[0,1,2,3]);
assert.deepEqual(resolveWallBarSeatSlots({mode:'wall',assignedSlots:[2,3]}),[0,1]);
assert.deepEqual(resolveWallBarSeatSlots({mode:'wall',assignedSlots:[3]}),[0]);
assert.deepEqual(resolveWallBarSeatSlots({mode:'wall',assignedSlots:[]}),[]);
console.log('wall-bar-seat-semantics-smoke PASS');