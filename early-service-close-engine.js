export const EARLY_SERVICE_CLOSE_VERSION=1;

export function deriveEarlyServiceClosePlan({parties=[],customerStates=[]}={}){
 const closedPartyIds=[];
 const closedCustomerIndexes=[];
 for(const party of parties){
  const indexes=[...(party?.sourceCustomerIndexes??[])].filter(Number.isInteger);
  if(!indexes.length)continue;
  const states=indexes.map(index=>String(customerStates[index]??''));
  if(!states.every(state=>state==='notArrived'))continue;
  closedPartyIds.push(String(party.id));
  closedCustomerIndexes.push(...indexes);
 }
 const uniqueCustomers=[...new Set(closedCustomerIndexes)].sort((a,b)=>a-b);
 return {
  version:EARLY_SERVICE_CLOSE_VERSION,
  closedPartyIds,
  closedCustomerIndexes:uniqueCustomers,
  closedPartyCount:closedPartyIds.length,
  closedCustomerCount:uniqueCustomers.length
 };
}

export function effectiveCloseCustomerCount(customerStates=[]){
 return customerStates.filter(state=>String(state)!=='closedBeforeArrival').length;
}
