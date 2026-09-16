export const SEAT_FACING_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const normalizeAngle=value=>{
 let a=finite(value);
 while(a>Math.PI)a-=Math.PI*2;
 while(a<=-Math.PI)a+=Math.PI*2;
 return a;
};

export function deriveSeatFacingYaw({seatType='table',localSeat=[0,-1],surfaceRotation=0}={}){
 const [sx,sz]=Array.isArray(localSeat)?localSeat:[0,-1];
 let lx=0,lz=1;
 if(seatType==='bar'){
  const sign=Math.sign(finite(sz,-1))||-1;
  lx=0;lz=-sign;
 }else{
  lx=-finite(sx);lz=-finite(sz);
  const len=Math.hypot(lx,lz);
  if(len<1e-6){lx=0;lz=1}else{lx/=len;lz/=len}
 }
 const r=finite(surfaceRotation),c=Math.cos(r),s=Math.sin(r);
 const wx=lx*c-lz*s,wz=lx*s+lz*c;
 return normalizeAngle(Math.atan2(wx,wz));
}

export function seatFacingError(actualYaw,expectedYaw){
 return Math.abs(normalizeAngle(finite(actualYaw)-finite(expectedYaw)));
}
