import assert from 'node:assert/strict';
import {GALAXY_ROBOT_VISUAL_STYLE,JAGUAR_VISUAL_STYLE} from './character-visual-style.js';

assert.equal(GALAXY_ROBOT_VISUAL_STYLE.version,2);
assert.equal(JAGUAR_VISUAL_STYLE.version,2);
const visor=GALAXY_ROBOT_VISUAL_STYLE.visor;
assert(visor.glassFrontZ<visor.bezelFrontZ,'visor glass must sit behind bezel lip');
assert(visor.eyeFrontZ<visor.bezelFrontZ,'eyes must stay inside bezel depth');
assert(visor.glassFrontZ-visor.shellFrontZ<=.001,'visor must remain flush with shell');
assert(visor.bezelFrontZ-visor.glassFrontZ>=.0007,'subtle inset lip required');
assert(visor.bezelFrontZ-visor.shellFrontZ<=.001,'bezel must not become a snout');
assert(GALAXY_ROBOT_VISUAL_STYLE.torso.scale[1]<=1.10,'torso must remain compact');
assert(GALAXY_ROBOT_VISUAL_STYLE.limbs.handRadius>=.05,'hands stay chunky/readable');
assert.equal(JAGUAR_VISUAL_STYLE.spots.budget,5);
assert.equal(JAGUAR_VISUAL_STYLE.feathers.budget,5);
assert.equal(JAGUAR_VISUAL_STYLE.feathers.shape,'rounded-leaf');
assert(JAGUAR_VISUAL_STYLE.muzzle.zScale<.5,'jaguar muzzle must stay shallow');
assert.equal(JAGUAR_VISUAL_STYLE.silhouette.tailSegments,5);
console.log('character-visual-consistency-smoke PASS',JSON.stringify({visorInset:+(visor.bezelFrontZ-visor.glassFrontZ).toFixed(5),spots:JAGUAR_VISUAL_STYLE.spots.budget,feathers:JAGUAR_VISUAL_STYLE.feathers.budget}));