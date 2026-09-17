export const WALL_BAR_VERSION=1;
export const WALL_BAR_SEAT_SEMANTICS_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const rotate=(x,z,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return {x:x*c-z*s,z:x*s+z*c}};
const dot=(a,b)=>a.x*b.x+a.z*b.z;

export const WALL_BAR_GEOMETRY=Object.freeze({
 halfLength:.88,
 frontClearance:.70,
 islandRearClearance:.70,
 wallRearClearance:.27,
 rearTopEdge:.21,
 snapDistance:.48,
 serviceOffset:.98
});

export function barRearVector(rotation=0){return rotate(0,1,finite(rotation))}
export function barOpenVector(rotation=0){return rotate(0,-1,finite(rotation))}

export function resolveWallBarSeatSlots({mode='island',assignedSlots=[0,1,2,3],openSlots=[0,1],maxSeats=4,wallSeatLimit=2}={}){
 const limit=Math.max(0,Math.floor(finite(maxSeats,4))),assigned=[...new Set((Array.isArray(assignedSlots)?assignedSlots:[]).map(x=>Math.floor(finite(x,-1))).filter(x=>x>=0&&x<limit))].sort((a,b)=>a-b);
 if(String(mode)!=='wall')return assigned;
 const open=[...new Set((Array.isArray(openSlots)?openSlots:[]).map(x=>Math.floor(finite(x,-1))).filter(x=>x>=0&&x<limit))],count=Math.min(assigned.length,Math.max(0,Math.floor(finite(wallSeatLimit,2))),open.length);
 return open.slice(0,count);
}

export function resolveWallBarAttachment({seatType='table',x=0,z=0,rotation=0,walls=[],geometry=WALL_BAR_GEOMETRY}={}){
 const base={mode:'island',wallId:null,x:finite(x),z:finite(z),rear:barRearVector(rotation),open:barOpenVector(rotation)};
 if(String(seatType)!=='bar')return base;
 let best=null;
 for(const wall of walls){
  const outward={x:finite(wall?.outward?.x),z:finite(wall?.outward?.z)};
  if(dot(base.rear,outward)<.985)continue;
  const tangentAxis=wall?.tangentAxis==='x'?'x':'z',tangent=base[tangentAxis];
  if(tangent<finite(wall?.tangentMin,-Infinity)||tangent>finite(wall?.tangentMax,Infinity))continue;
  const current=outward.x*base.x+outward.z*base.z,target=finite(wall?.plane)-geometry.rearTopEdge;
  const delta=target-current;if(Math.abs(delta)>geometry.snapDistance)continue;
  const candidate={...base,mode:'wall',wallId:String(wall?.id||'wall'),wallLabel:String(wall?.label||wall?.id||'PARED'),x:base.x+outward.x*delta,z:base.z+outward.z*delta,distance:Math.abs(delta)};
  if(!best||candidate.distance<best.distance)best=candidate;
 }
 return best??base;
}
export function wallBarFootprintBounds({x=0,z=0,rotation=0,mode='island',geometry=WALL_BAR_GEOMETRY}={}){
 const rear=mode==='wall'?geometry.wallRearClearance:geometry.islandRearClearance;
 const corners=[[-geometry.halfLength,-geometry.frontClearance],[geometry.halfLength,-geometry.frontClearance],[geometry.halfLength,rear],[-geometry.halfLength,rear]]
  .map(([lx,lz])=>{const p=rotate(lx,lz,rotation);return {x:finite(x)+p.x,z:finite(z)+p.z}});
 return {minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};
}

export function wallBarServicePoint({x=0,z=0,rotation=0,geometry=WALL_BAR_GEOMETRY}={}){
 const open=barOpenVector(rotation);return {x:finite(x)+open.x*geometry.serviceOffset,z:finite(z)+open.z*geometry.serviceOffset};
}

export function boundsOverlap(a,b,pad=0){
 const p=Math.max(0,finite(pad));
 return a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
}
