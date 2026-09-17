import assert from 'node:assert/strict';
import {WALL_BAR_VERSION,resolveWallBarAttachment,resolveWallBarOpenSign,wallBarGeometryForSeats,wallBarFootprintBounds,wallBarServicePoint,boundsOverlap} from './wall-bar-engine.js';

const walls=[
 {id:'back',label:'FONDO',outward:{x:0,z:1},plane:2.37,tangentAxis:'x',tangentMin:-2.62,tangentMax:2.62},
 {id:'left',label:'LATERAL',outward:{x:-1,z:0},plane:3.44,tangentAxis:'z',tangentMin:-2.14,tangentMax:1.64}
];
assert.equal(WALL_BAR_VERSION,3);
const geometry3=wallBarGeometryForSeats({seatCount:3}),geometry4=wallBarGeometryForSeats({seatCount:4});
assert.equal(+geometry3.halfLength.toFixed(2),1.05);assert.equal(+geometry4.halfLength.toFixed(2),1.22);
const longSide=resolveWallBarAttachment({seatType:'bar',x:-3,z:-.5,rotation:Math.PI/2,walls,geometry:geometry4});
assert.equal(longSide.mode,'wall');assert.equal(longSide.wallId,'left');
const tooCloseToEnd=resolveWallBarAttachment({seatType:'bar',x:-3,z:-1.5,rotation:Math.PI/2,walls,geometry:geometry4});assert.equal(tooCloseToEnd.mode,'island');
const back=resolveWallBarAttachment({seatType:'bar',x:0,z:2,rotation:0,walls});
assert.equal(back.mode,'wall');assert.equal(back.wallId,'back');assert(Math.abs(back.z-2.16)<1e-9);assert.equal(back.open.z,-1);
const side=resolveWallBarAttachment({seatType:'bar',x:-3,z:0,rotation:Math.PI/2,walls});
assert.equal(side.mode,'wall');assert.equal(side.wallId,'left');assert(Math.abs(side.x+3.23)<1e-9);assert(Math.abs(side.open.x-1)<1e-9);
const wrong=resolveWallBarAttachment({seatType:'bar',x:-3,z:0,rotation:0,walls});
assert.equal(wrong.mode,'island');
const far=resolveWallBarAttachment({seatType:'bar',x:0,z:0,rotation:0,walls});
assert.equal(far.mode,'island');
const islandBounds=wallBarFootprintBounds({x:0,z:0,rotation:0,mode:'island'});
const wallBounds=wallBarFootprintBounds({x:0,z:0,rotation:0,mode:'wall',openSign:-1});
const flippedBounds=wallBarFootprintBounds({x:0,z:0,rotation:0,mode:'wall',openSign:1});
assert.equal(+islandBounds.maxZ.toFixed(2),.70);assert.equal(+wallBounds.maxZ.toFixed(2),.27);
assert.equal(+wallBounds.minZ.toFixed(2),-.70);assert.equal(+wallBounds.minX.toFixed(2),-.88);assert.equal(+wallBounds.maxX.toFixed(2),.88);assert.equal(+flippedBounds.minZ.toFixed(2),-.27);assert.equal(+flippedBounds.maxZ.toFixed(2),.70);
const service=wallBarServicePoint({x:back.x,z:back.z,rotation:0,openSign:-1});
assert.equal(+service.z.toFixed(2),1.18);assert.equal(+service.x.toFixed(2),0);
const flippedService=wallBarServicePoint({x:back.x,z:back.z,rotation:0,openSign:1});assert.equal(+flippedService.z.toFixed(2),3.14);
const bounds={xMin:-3.35,xMax:3.35,zMin:-2.65,zMax:2.22};assert.equal(resolveWallBarOpenSign({x:-3.23,z:0,rotation:Math.PI/2,bounds}),1);assert.equal(resolveWallBarOpenSign({x:3.23,z:0,rotation:Math.PI/2,bounds}),-1);assert.equal(resolveWallBarOpenSign({x:0,z:2.16,rotation:0,bounds}),-1);assert.equal(resolveWallBarOpenSign({x:0,z:2.16,rotation:Math.PI,bounds}),1);
assert.equal(boundsOverlap({minX:0,maxX:1,minZ:0,maxZ:1},{minX:.9,maxX:2,minZ:.9,maxZ:2},0),true);
assert.equal(boundsOverlap({minX:0,maxX:1,minZ:0,maxZ:1},{minX:1.2,maxX:2,minZ:1.2,maxZ:2},0),false);
console.log('wall-bar-smoke PASS');
