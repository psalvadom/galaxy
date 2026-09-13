export const MARKET_CONTEXT_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const round=(value,digits=3)=>{const p=10**digits;return Math.round(finite(value)*p)/p};

export function haversineKm(a,b){
 const lat1=Number(a?.lat),lng1=Number(a?.lng),lat2=Number(b?.lat),lng2=Number(b?.lng);
 if(![lat1,lng1,lat2,lng2].every(Number.isFinite))return Infinity;
 const r=6371,toRad=Math.PI/180,dLat=(lat2-lat1)*toRad,dLng=(lng2-lng1)*toRad;
 const x=Math.sin(dLat/2)**2+Math.cos(lat1*toRad)*Math.cos(lat2*toRad)*Math.sin(dLng/2)**2;
 return 2*r*Math.asin(Math.min(1,Math.sqrt(x)));
}

function axisDistanceKm(location,lng){
 const lat=Number(location?.lat),from=Number(location?.lng),to=Number(lng);
 if(![lat,from,to].every(Number.isFinite))return null;
 return Math.abs((from-to)*111.32*Math.cos(lat*Math.PI/180));
}

function competitionBand(count,bands=[]){
 const n=Math.max(0,Math.floor(finite(count)));
 const sorted=[...bands].sort((a,b)=>finite(a.max,999)-finite(b.max,999));
 const hit=sorted.find(b=>n<=finite(b.max,999));
 return String(hit?.label||'MEDIA').toUpperCase();
}

export function deriveMarketContext({location,restaurants=[],policy={}}={}){
 const lat=Number(location?.lat),lng=Number(location?.lng);
 if(!Number.isFinite(lat)||!Number.isFinite(lng))return null;
 const radii=(Array.isArray(policy.radiiKm)&&policy.radiiKm.length?policy.radiiKm:[.3,.8,1.5]).map(Number).filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
 const rows=[];
 for(const entry of restaurants||[]){
   const geo=entry?.restaurant?.geo??entry?.geo??{},distanceKm=haversineKm({lat,lng},geo);
   if(!Number.isFinite(distanceKm))continue;
   rows.push({id:String(entry?.id??entry?.restaurant?.id??''),name:String(entry?.restaurant?.name??entry?.name??'Restaurante'),distanceKm:round(distanceKm)});
 }
 rows.sort((a,b)=>a.distanceKm-b.distanceKm||a.name.localeCompare(b.name,'es'));
 const counts={};for(const radius of radii)counts[String(radius)]=rows.filter(x=>x.distanceKm<=radius).length;
 const densityRadius=radii.find(x=>Math.abs(x-.8)<.001)??radii[Math.min(1,radii.length-1)]??.8,densityCount=counts[String(densityRadius)]??0;
 const coastDistanceKm=axisDistanceKm({lat,lng},policy?.reference?.coastLng),highwayDistanceKm=axisDistanceKm({lat,lng},policy?.reference?.highwayLng),coastalMax=Math.max(0,finite(policy?.zoneThresholds?.coastalMaxKm,.65)),townMax=Math.max(coastalMax,finite(policy?.zoneThresholds?.townMaxKm,5.5));
 const zone=coastDistanceKm!==null&&coastDistanceKm<=coastalMax?'coastal':coastDistanceKm!==null&&coastDistanceKm<=townMax?'pueblo':'inland',zoneLabel=String(policy?.zoneLabels?.[zone]??zone).toUpperCase();
 return {version:MARKET_CONTEXT_VERSION,model:String(policy.model||'rpm-market-context-v1'),source:String(policy.source||'rpm-directory-geography'),location:{source:String(location.source||'story-anchor-v1'),lat:round(lat,6),lng:round(lng,6)},zone,zoneLabel,distances:{coastKm:coastDistanceKm===null?null:round(coastDistanceKm,2),highwayKm:highwayDistanceKm===null?null:round(highwayDistanceKm,2)},density:{radiiKm:radii,counts,competitionRadiusKm:densityRadius,competitionCount:densityCount,competitionBand:competitionBand(densityCount,policy.competitionBands)},nearest:rows.slice(0,Math.max(1,Math.floor(finite(policy.nearestLimit,5)))),altersDemand:false,datasetPolicy:String(policy.datasetPolicy||'snapshot-ready')};
}
