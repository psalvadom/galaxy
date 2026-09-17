export const WALL_BAR_VERSION=3;
export const WALL_BAR_SEAT_SEMANTICS_VERSION=3;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const rotate=(x,z,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return {x:x*c+z*s,z:-x*s+z*c}};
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

export function resolveWallBarOpenSign({x=0,z=0,rotation=0,bounds=null,probeDistance=.68,preferredSign=-1}={}){
 const b=bounds??{},distance=Math.max(.01,Math.abs(finite(probeDistance,.68))),score=sign=>{const p=rotate(0,sign*distance,rotation),wx=finite(x)+p.x,wz=finite(z)+p.z;return Math.min(wx-finite(b.xMin,-Infinity),finite(b.xMax,Infinity)-wx,wz-finite(b.zMin,-Infinity),finite(b.zMax,Infinity)-wz)};
 const neg=score(-1),pos=score(1);if(Math.abs(pos-neg)<1e-9)return finite(preferredSign,-1)>=0?1:-1;return pos>neg?1:-1;
}

export function resolveWallBarSeatSlots({mode='island',assignedSlots=[0,1,2,3],openSlots=[0,1,2,3],maxSeats=4,wallSeatLimit=4}={}){
 const limit=Math.max(0,Math.floor(finite(maxSeats,4))),assigned=[...new Set((Array.isArray(assignedSlots)?assignedSlots:[]).map(x=>Math.floor(finite(x,-1))).filter(x=>x>=0&&x<limit))].sort((a,b)=>a-b);
 if(String(mode)!=='wall')return assigned;
 const open=[...new Set((Array.isArray(openSlots)?openSlots:[]).map(x=>Math.floor(finite(x,-1))).filter(x=>x>=0&&x<limit))],count=Math.min(assigned.length,Math.max(0,Math.floor(finite(wallSeatLimit,2))),open.length);
 return open.slice(0,count);
}

export function wallBarGeometryForSeats({seatCount=2,geometry=WALL_BAR_GEOMETRY}={}){
 const count=Math.max(0,Math.min(4,Math.floor(finite(seatCount,2)))),halfLength=count>=4?1.22:count===3?1.05:geometry.halfLength;
 return {...geometry,halfLength};
}

export function resolveWallBarAttachment({seatType='table',x=0,z=0,rotation=0,walls=[],geometry=WALL_BAR_GEOMETRY}={}){
 const positive=barRearVector(rotation),negative=barOpenVector(rotation),base={mode:'island',wallId:null,x:finite(x),z:finite(z),rear:positive,open:negative,wallLocalSign:null,openSign:-1};
 if(String(seatType)!=='bar')return base;
 let best=null;
 for(const wall of walls){
  const outward={x:finite(wall?.outward?.x),z:finite(wall?.outward?.z)},positiveDot=dot(positive,outward),negativeDot=dot(negative,outward),wallLocalSign=positiveDot>=.985?1:negativeDot>=.985?-1:0;
  if(!wallLocalSign)continue;
  const tangentAxis=wall?.tangentAxis==='x'?'x':'z',tangent=base[tangentAxis],tangentMargin=Math.max(0,finite(geometry?.halfLength));
  if(tangent<finite(wall?.tangentMin,-Infinity)+tangentMargin||tangent>finite(wall?.tangentMax,Infinity)-tangentMargin)continue;
  const current=outward.x*base.x+outward.z*base.z,target=finite(wall?.plane)-geometry.rearTopEdge;
  const delta=target-current;if(Math.abs(delta)>geometry.snapDistance)continue;
  const openSign=-wallLocalSign,open=rotate(0,openSign,rotation),wallVector=rotate(0,wallLocalSign,rotation),candidate={...base,mode:'wall',wallId:String(wall?.id||'wall'),wallLabel:String(wall?.label||wall?.id||'PARED'),x:base.x+outward.x*delta,z:base.z+outward.z*delta,distance:Math.abs(delta),wallLocalSign,openSign,open,wall:wallVector};
  if(!best||candidate.distance<best.distance)best=candidate;
 }
 return best??base;
}
export function wallBarFootprintBounds({x=0,z=0,rotation=0,mode='island',openSign=-1,geometry=WALL_BAR_GEOMETRY}={}){
 const sign=finite(openSign,-1)>=0?1:-1;let localMinZ=-geometry.frontClearance,localMaxZ=geometry.islandRearClearance;
 if(String(mode)==='wall'){const openEdge=sign*geometry.frontClearance,wallEdge=-sign*geometry.wallRearClearance;localMinZ=Math.min(openEdge,wallEdge);localMaxZ=Math.max(openEdge,wallEdge)}
 const corners=[[-geometry.halfLength,localMinZ],[geometry.halfLength,localMinZ],[geometry.halfLength,localMaxZ],[-geometry.halfLength,localMaxZ]]
  .map(([lx,lz])=>{const p=rotate(lx,lz,rotation);return {x:finite(x)+p.x,z:finite(z)+p.z}});
 return {minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};
}

export function wallBarServicePoint({x=0,z=0,rotation=0,openSign=-1,geometry=WALL_BAR_GEOMETRY}={}){
 const sign=finite(openSign,-1)>=0?1:-1,open=rotate(0,sign,rotation);return {x:finite(x)+open.x*geometry.serviceOffset,z:finite(z)+open.z*geometry.serviceOffset};
}

export function boundsOverlap(a,b,pad=0){
 const p=Math.max(0,finite(pad));
 return a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
}
