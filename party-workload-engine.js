export const PARTY_WORKLOAD_VERSION=1;

const amount=value=>Math.max(0,Math.round((Number(value)||0)*100)/100);
const signedAmount=value=>Math.round((Number(value)||0)*100)/100;
const positiveInt=value=>Math.max(0,Math.floor(Number(value)||0));
const text=value=>String(value??'').trim();

function normalizedProducts(raw=[]){
  return (Array.isArray(raw)?raw:[]).filter(p=>p&&p.inStock!==false&&Number(p.price)>0).map((p,i)=>({
    id:text(p.id||`product-${i+1}`),name:text(p.name||`Producto ${i+1}`),price:amount(p.price),
    serviceUnit:['plate','glass','bowl','cup','none'].includes(p.serviceUnit)?p.serviceUnit:'plate',
    productionUnits:Math.max(1,positiveInt(p.productionUnits)||1)
  }));
}
function fallbackProducts(ticket=460){
  return [{id:'fallback-meal',name:'Consumo',price:amount(ticket),serviceUnit:'plate',productionUnits:1}];
}
function memberLines(memberId,index,products){
  const count=Math.min(products.length,1+(index%2));
  const chosen=[];
  for(let n=0;n<count;n++){
    const p=products[(index*2+n+index%3)%products.length];
    if(chosen.some(x=>x.id===p.id))continue;
    chosen.push(p);
  }
  return chosen.map((p,n)=>({id:`${memberId}:line-${n+1}`,memberId,productId:p.id,name:p.name,qty:1,
    unitPrice:p.price,lineTotal:p.price,serviceUnit:p.serviceUnit,productionUnits:p.productionUnits}));
}function normalizeCheckGroups(memberIds,mode,groups=[]){
  if(mode==='separate')return memberIds.map(id=>[id]);
  if(mode==='mixed'){
    const used=new Set(),out=[];
    for(const raw of Array.isArray(groups)?groups:[]){
      const group=(Array.isArray(raw)?raw:[]).map(String).filter(id=>memberIds.includes(id)&&!used.has(id));
      group.forEach(id=>used.add(id));if(group.length)out.push(group);
    }
    memberIds.filter(id=>!used.has(id)).forEach(id=>out.push([id]));
    return out;
  }
  return memberIds.length?[memberIds]:[];
}
function checkFromMembers(partyId,index,memberIds,orders){
  const memberSet=new Set(memberIds),lines=orders.flatMap(o=>o.lines).filter(line=>memberSet.has(line.memberId));
  return {id:`${partyId}:check-${index+1}`,memberIds:[...memberIds],lineIds:lines.map(x=>x.id),
    amount:amount(lines.reduce((sum,line)=>sum+line.lineTotal,0)),status:'open'};
}

export function derivePartyWorkload(input={}){
  const party=input.party??{},memberIds=Array.isArray(party.memberIds)?party.memberIds.map(String):[],size=Math.max(0,positiveInt(party.size)||memberIds.length);
  const ids=memberIds.length===size?memberIds:Array.from({length:size},(_,i)=>`${text(party.id||'party')}:member-${i+1}`);
  const products=normalizedProducts(input.products);const catalog=products.length?products:fallbackProducts(input.fallbackTicket);
  const explicit=new Map((Array.isArray(input.memberOrders)?input.memberOrders:[]).map(order=>[String(order?.memberId||''),order]));
  const orders=ids.map((memberId,index)=>{const supplied=explicit.get(memberId),lines=supplied?((Array.isArray(supplied.lines)?supplied.lines:[]).map((line,n)=>({id:String(line?.id||`${memberId}:line-${n+1}`),memberId,productId:String(line?.productId||`custom-${n+1}`),name:String(line?.name||'Producto'),qty:Math.max(1,positiveInt(line?.qty)||1),unitPrice:amount(line?.unitPrice??line?.price),lineTotal:amount((line?.unitPrice??line?.price)*(Math.max(1,positiveInt(line?.qty)||1))),serviceUnit:['plate','glass','bowl','cup','none'].includes(line?.serviceUnit)?line.serviceUnit:'plate',productionUnits:Math.max(1,positiveInt(line?.productionUnits)||1)}))):memberLines(memberId,index,catalog);return {memberId,lines,total:amount(lines.reduce((sum,line)=>sum+line.lineTotal,0))}});
  const allLines=orders.flatMap(o=>o.lines),mode=['group','separate','mixed'].includes(input.splitMode)?input.splitMode:'group';
  const groups=normalizeCheckGroups(ids,mode,input.groups),checks=groups.map((group,i)=>checkFromMembers(text(party.id||'party'),i,group,orders));
  const productionUnits=allLines.reduce((n,line)=>n+line.productionUnits*line.qty,0),serviceUnits=allLines.filter(line=>line.serviceUnit!=='none').reduce((n,line)=>n+line.qty,0);
  const plateUnits=allLines.filter(line=>line.serviceUnit==='plate'||line.serviceUnit==='bowl').reduce((n,line)=>n+line.qty,0);
  const gross=amount(allLines.reduce((n,line)=>n+line.lineTotal,0)),foodPerCover=amount(input.foodCostPerCover),opsPerCover=amount(input.variableOpsPerCover);
  const variableCost=amount(size*(foodPerCover+opsPerCover));
  return {version:PARTY_WORKLOAD_VERSION,authority:'party-workload-shadow',choiceAuthority:explicit.size?'explicit':'shadow-deterministic',altersRuntime:false,partyId:text(party.id||'party'),covers:size,parties:size?1:0,
    orders,lines:allLines,productionUnits,serviceUnits,plateUnits,splitMode:mode,checks,economics:{gross,variableCost,margin:signedAmount(gross-variableCost)},
    invariants:{oneOrderPerMember:orders.length===size,allLinesOwned:allLines.every(line=>ids.includes(line.memberId)),coversPreserved:ids.length===size,
      checkCoverage:new Set(checks.flatMap(c=>c.memberIds)).size===size,checkTotalConserved:amount(checks.reduce((n,c)=>n+c.amount,0))===gross,distinctMemberOrders:size<2||new Set(orders.map(o=>o.lines.map(l=>l.productId).join('|'))).size>1||catalog.length===1}};
}