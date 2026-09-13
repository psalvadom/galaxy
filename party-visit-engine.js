export const PARTY_VISIT_SHADOW_VERSION=2;

const terminalGuestStates=new Set(['done','lost']);

function visitState(guestState='notArrived'){
  const map={
    notArrived:'scheduled',waiting:'waiting',toTable:'seating',seated:'seated',
    leaving:'departing',abandoning:'abandoning',done:'completed',lost:'lost'
  };
  return map[guestState]||'active';
}

function finiteOrNull(value){
  const n=Number(value);
  return Number.isFinite(n)?n:null;
}

function tableBinding(customers,tables,index){
  const direct=Number(customers[index]?.tableIndex);
  if(Number.isInteger(direct)&&direct>=0)return direct;
  const inferred=tables.findIndex(t=>Number(t?.guestIndex)===index);
  return inferred>=0?inferred:-1;
}

function hashSeed(text=''){
  let h=2166136261>>>0;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}
  return h>>>0;
}
function seededRandom(seed){
  let x=(seed||1)>>>0;
  return ()=>{
    x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;
    return x/4294967296;
  };
}

function normalizePolicy(raw={}){
  const tableCapacity=Math.max(1,Math.floor(Number(raw.tableCapacity)||4));
  const minPartySize=Math.max(1,Math.min(tableCapacity,Math.floor(Number(raw.minPartySize)||1)));
  const maxPartySize=Math.max(minPartySize,Math.min(tableCapacity,Math.floor(Number(raw.maxPartySize)||tableCapacity)));
  const sizeWeights={};
  for(let size=minPartySize;size<=maxPartySize;size++){
    sizeWeights[size]=Math.max(0,Number(raw.sizeWeights?.[size])||0);
  }
  const totalWeight=Object.values(sizeWeights).reduce((sum,v)=>sum+v,0);
  if(totalWeight<=0)sizeWeights[minPartySize]=1;
  return {
    version:Number(raw.version)||0,seedSalt:String(raw.seedSalt||'party-shadow'),
    minPartySize,maxPartySize,tableCapacity,sizeWeights,
    arrivalAnchor:String(raw.arrivalAnchor||'source-mean')
  };
}

function choosePartySize(policy,remaining,random){
  const allowed=[];let total=0;
  for(let size=policy.minPartySize;size<=policy.maxPartySize;size++){
    if(size>remaining)continue;
    const weight=Math.max(0,Number(policy.sizeWeights[size])||0);
    if(weight<=0)continue;
    total+=weight;allowed.push([size,total]);
  }
  if(!allowed.length)return Math.min(remaining,policy.maxPartySize);
  const target=random()*total;
  return (allowed.find(([,cumulative])=>target<cumulative)||allowed[allowed.length-1])[0];
}
function mean(values=[]){
  const finite=values.map(Number).filter(Number.isFinite);
  return finite.length?finite.reduce((a,b)=>a+b,0)/finite.length:null;
}

function demandBin(spawnAt,dayDuration,binCount){
  const t=Number(spawnAt);
  if(!Number.isFinite(t))return binCount-1;
  return Math.max(0,Math.min(binCount-1,Math.floor(Math.max(0,t)/dayDuration*binCount)));
}

function buildCandidatePlan(day,customers,rawPolicy={},dayDuration=96){
  const policy=normalizePolicy(rawPolicy),totalCovers=customers.length;
  const binCount=Math.max(1,Math.floor(Number(rawPolicy.demandBinCount)||1));
  const duration=Math.max(1,Number(dayDuration)||96);
  const seed=hashSeed(`${policy.seedSalt}:${day}:${totalCovers}`),random=seededRandom(seed);
  const parties=[],members=[],visits=[],covered=[];let partyNo=1;
  const sourceBins=Array.from({length:binCount},()=>[]);
  customers.forEach((customer,index)=>sourceBins[demandBin(customer?.spawnAt,duration,binCount)].push(index));

  for(let bin=0;bin<sourceBins.length;bin++){
    const indexes=sourceBins[bin];let cursor=0;
    while(cursor<indexes.length){
      const remaining=indexes.length-cursor,size=choosePartySize(policy,remaining,random);
      const sourceCustomerIndexes=indexes.slice(cursor,cursor+size);
      const partyId=`shadow-day-${day}:party-${partyNo}`;
      const memberIds=sourceCustomerIndexes.map((_,i)=>`${partyId}:member-${i+1}`);
      const times=sourceCustomerIndexes.map(i=>finiteOrNull(customers[i]?.spawnAt)).filter(Number.isFinite);
      const scheduledAt=policy.arrivalAnchor==='source-first'?(times[0]??null):mean(times);
      const sourceWindow=times.length?{start:Math.min(...times),end:Math.max(...times)}:{start:null,end:null};
      sourceCustomerIndexes.forEach((sourceCustomerIndex,i)=>{covered.push(sourceCustomerIndex);members.push({id:memberIds[i],partyId,sourceCustomerIndex})});
      parties.push({id:partyId,size,memberIds,sourceCustomerIndexes,demandBin:bin});
      visits.push({id:`shadow-day-${day}:visit-${partyNo}`,partyId,memberIds,sourceCustomerIndexes,state:'candidate',tableId:null,scheduledAt,demandBin:bin,sourceWindow,sourceWindowSpan:sourceWindow.start===null?null:sourceWindow.end-sourceWindow.start});
      cursor+=size;partyNo+=1;
    }
  }

  const histogram={};for(const p of parties)histogram[p.size]=(histogram[p.size]||0)+1;
  const legacyMean=mean(customers.map(c=>c?.spawnAt));
  const candidateWeightedMean=totalCovers?parties.reduce((sum,p,i)=>sum+(Number(visits[i].scheduledAt)||0)*p.size,0)/totalCovers:null;
  const legacyBins=sourceBins.map(bin=>bin.length),candidateBins=Array(binCount).fill(0);
  parties.forEach(p=>candidateBins[p.demandBin]+=p.size);
  const uniqueCovered=new Set(covered),maxSpan=Math.max(0,...visits.map(v=>Number(v.sourceWindowSpan)||0));
  const fingerprint=parties.map((p,i)=>`${p.size}@${Number(visits[i].scheduledAt??-1).toFixed(2)}#${p.demandBin}`).join('|');
  return {
    version:2,ready:true,authority:'candidate-shadow',replacesRuntime:false,
    policy:{...policy,demandBinCount:binCount},seed,fingerprint,parties,members,visits,
    metrics:{legacyArrivalCount:totalCovers,candidatePartyCount:parties.length,totalCovers,averagePartySize:parties.length?+(totalCovers/parties.length).toFixed(2):0,sizeHistogram:histogram,legacyArrivalMean:legacyMean,candidateCoverWeightedArrivalMean:candidateWeightedMean,arrivalMeanDelta:legacyMean===null||candidateWeightedMean===null?null:+(candidateWeightedMean-legacyMean).toFixed(4),maxSourceWindowSpan:maxSpan,legacyDemandBins:legacyBins,candidateDemandBins:candidateBins},
    invariants:{preservesCovers:members.length===totalCovers,coversUnique:uniqueCovered.size===totalCovers&&covered.length===totalCovers,sizesWithinPolicy:parties.every(p=>p.size>=policy.minPartySize&&p.size<=policy.maxPartySize),allPartiesFitTableCapacity:parties.every(p=>p.size<=policy.tableCapacity),preservesCoverWeightedArrivalMean:legacyMean===null||candidateWeightedMean===null||Math.abs(candidateWeightedMean-legacyMean)<1e-9,preservesDemandBins:legacyBins.every((v,i)=>v===candidateBins[i])}
  };
}

export function derivePartyVisitShadow(input={}){
  const day=Math.max(1,Math.floor(Number(input.day)||1));
  const customers=Array.isArray(input.customers)?input.customers:[];
  const tables=Array.isArray(input.tables)?input.tables:[];
  const parties=[],visits=[],members=[];

  customers.forEach((customer,index)=>{
    const partyId=`day-${day}:party-${index+1}`,visitId=`day-${day}:visit-${index+1}`;
    const memberId=`${partyId}:member-1`,guestState=String(customer?.state||'notArrived');
    const tableIndex=tableBinding(customers,tables,index),tableId=tableIndex>=0?`M${tableIndex+1}`:null;
    members.push({id:memberId,partyId,sourceCustomerIndex:index});
    parties.push({id:partyId,size:1,memberIds:[memberId],sourceCustomerIndex:index});
    visits.push({
      id:visitId,partyId,memberIds:[memberId],sourceCustomerIndex:index,
      state:visitState(guestState),guestState,tableId,
      scheduledAt:finiteOrNull(customer?.spawnAt),waitingSince:finiteOrNull(customer?.waitingSince),
      satisfaction:finiteOrNull(customer?.satisfaction),emotion:String(customer?.emotion||'NEUTRAL'),
      terminal:terminalGuestStates.has(guestState)
    });
  });

  const ids=new Set(parties.map(p=>p.sourceCustomerIndex));
  const tableConflicts=visits.filter(v=>{
    if(!v.tableId)return false;
    const ti=Number(v.tableId.slice(1))-1,bound=Number(tables[ti]?.guestIndex);
    return bound>=0&&bound!==v.sourceCustomerIndex;
  });
  const counts=visits.reduce((acc,v)=>{acc[v.state]=(acc[v.state]||0)+1;return acc},{});
  const candidatePlan=buildCandidatePlan(day,customers,input.policy||{},input.dayDuration);

  return {
    version:PARTY_VISIT_SHADOW_VERSION,
    authority:'legacy_customer_runtime',
    altersArrivals:false,altersTables:false,altersBilling:false,altersEconomics:false,
    day,parties,members,visits,counts,candidatePlan,
    invariants:{
      onePartyPerCustomer:parties.length===customers.length,
      oneVisitPerParty:visits.length===parties.length,
      singletonParity:parties.every(p=>p.size===1&&p.memberIds.length===1),
      sourceCustomerIndexesUnique:ids.size===customers.length,
      tableBindingsConsistent:tableConflicts.length===0
    }
  };
}
