export const BILLING_SHADOW_VERSION=1;

const cents=value=>Math.max(0,Math.round((Number(value)||0)*100));
const moneyFromCents=value=>Math.round(Number(value)||0)/100;
const members=size=>Array.from({length:Math.max(0,Math.floor(Number(size)||0))},(_,i)=>`member-${i+1}`);

function normalizeGroups(memberIds,mode,rawGroups=[]){
  if(mode==='group')return memberIds.length?[memberIds]:[];
  if(mode==='separate')return memberIds.map(id=>[id]);
  if(mode!=='mixed')return [];
  const used=new Set(),out=[];
  for(const group of rawGroups){
    const next=[];
    for(const raw of Array.isArray(group)?group:[]){
      const id=typeof raw==='number'?memberIds[raw]:String(raw||'');
      if(!memberIds.includes(id)||used.has(id))continue;
      used.add(id);next.push(id);
    }
    if(next.length)out.push(next);
  }
  for(const id of memberIds)if(!used.has(id))out.push([id]);
  return out;
}

function allocateByMembers(totalCents,groups,partySize){
  if(!groups.length||partySize<1)return [];
  const base=Math.floor(totalCents/partySize),extra=totalCents-base*partySize;
  const share=new Map();let n=0;
  for(const group of groups){
    for(const id of group){
      const individual=base+(n<extra?1:0);
      n++;share.set(id,individual);
    }
  }
  return groups.map(group=>group.reduce((sum,id)=>sum+(share.get(id)||0),0));
}

export function deriveBillingShadow(input={}){
  const partySize=Math.max(0,Math.floor(Number(input.partySize)||0));
  const memberIds=members(partySize),mode=['group','separate','mixed'].includes(input.mode)?input.mode:'group';
  const totalCents=cents(input.total),groups=normalizeGroups(memberIds,mode,input.groups),amounts=allocateByMembers(totalCents,groups,partySize);
  const checks=groups.map((group,i)=>({id:`${input.visitId||'visit'}:check-${i+1}`,memberIds:[...group],status:'open',allocationMode:'equal-per-member-shadow',amount:moneyFromCents(amounts[i]||0)}));
  const covered=new Set(checks.flatMap(check=>check.memberIds)),allocatedCents=checks.reduce((sum,check)=>sum+cents(check.amount),0);
  return {version:BILLING_SHADOW_VERSION,authority:'single-check-runtime',altersOperation:false,altersCash:false,visitId:String(input.visitId||'visit'),tableId:String(input.tableId||''),party:{size:partySize,memberIds},splitMode:mode,sourceTotal:moneyFromCents(totalCents),checks,payments:[],coverageComplete:covered.size===partySize,conservesTotal:allocatedCents===totalCents};
}
