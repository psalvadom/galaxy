export const WORLD_ENGINE_SCHEMA_VERSION=1;
export const RUN_KINDS=Object.freeze(['quick','rally','story_day']);
export const LISTING_KINDS=Object.freeze(['real_listing','none']);
export const SCENARIO_KINDS=Object.freeze(['real_reference','community','fictional','story']);
export const REVIEW_SOURCES=Object.freeze(['human','simulated_customer','player_scenario_rating']);
export const CURRENCY_KINDS=Object.freeze(['MXN','XP','RPM_CREDIT']);

const clone=value=>JSON.parse(JSON.stringify(value));
const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const required=(condition,message)=>{if(!condition)throw new Error(`WORLD_ENGINE_CONTRACT: ${message}`)};
const ownerOperatorDefaults=()=>({id:'owner-operator',kind:'owner_operator',role:'generalist',energy:100,fatigue:8,stress:16,morale:86,experience:0,status:'active'});
const kitchenFlowDefaults=()=>({plateCapacity:10,cleanPlates:10,dirtyPlates:0,prepStock:0,prepMadeToday:0,stations:{prep:1,cook:1,wash:1}});
const storyLocationDefaults=()=>({source:'story-anchor-v1',lat:20.854117,lng:-86.890441});
const storyBusinessDefaults=()=>({risk:50,careerBills:0,history:[],dayClosed:false,dayPreparing:false,ownerOperator:ownerOperatorDefaults(),kitchenFlow:kitchenFlowDefaults(),location:storyLocationDefaults(),marketContext:null});

export function createPlayerProfile({id='local-player'}={}){
 return {schemaVersion:WORLD_ENGINE_SCHEMA_VERSION,id,xp:0,rpmCredits:0,reputation:0,achievements:[]};
}

export function createStoryState({id='story-local',difficultyId='realista',conceptId='casual',initialCash=0,day=1,origin='new'}={}){
 const state={schemaVersion:WORLD_ENGINE_SCHEMA_VERSION,id,difficultyId,conceptId,day,assets:[],employees:[],channels:[{id:'dining',enabled:true}],obligations:[],ledger:[],business:storyBusinessDefaults(),meta:{origin:String(origin||'new')},operationalReputation:{food:null,service:null,hygiene:null,value:null},simulatedReviews:[]};
 if(initialCash)appendLedgerEntry(state,{kind:'capital',amount:finite(initialCash),currency:'MXN',reference:'initial-capital'});
 return state;
}

export function appendLedgerEntry(state,{kind,amount,currency='MXN',reference='',meta={}}){
 required(state?.schemaVersion===WORLD_ENGINE_SCHEMA_VERSION,'invalid story state');
 required(currency==='MXN','story ledger accepts MXN only; XP/RPM credits belong to player rewards');
 const entry={id:`le-${Date.now()}-${state.ledger.length+1}`,kind:String(kind||'unknown'),amount:finite(amount),currency,reference:String(reference||''),meta:clone(meta)};
 state.ledger.push(entry);return entry;
}

export function cashBalance(state){return Math.round((state?.ledger??[]).reduce((sum,e)=>sum+(e.currency==='MXN'?finite(e.amount):0),0));}

export function addEmployee(state,{id,role,energy=100,fatigue=0,stress=0,morale=80,experience=0,status='active'}={}){
 required(id&&role,'employee id and role are required');required(!state.employees.some(e=>e.id===id),`duplicate employee ${id}`);
 const employee={id:String(id),kind:'employee',role:String(role),energy:finite(energy,100),fatigue:finite(fatigue),stress:finite(stress),morale:finite(morale,80),experience:finite(experience),status:String(status)};state.employees.push(employee);return employee;
}

export function upsertEmployee(state,input={}){
 required(input.id&&input.role,'employee id and role are required');const index=state.employees.findIndex(e=>e.id===input.id);if(index<0)return addEmployee(state,input);
 state.employees[index]={...state.employees[index],kind:'employee',role:String(input.role),energy:finite(input.energy,state.employees[index].energy),fatigue:finite(input.fatigue,state.employees[index].fatigue),stress:finite(input.stress,state.employees[index].stress),morale:finite(input.morale,state.employees[index].morale),experience:finite(input.experience,state.employees[index].experience),status:String(input.status??state.employees[index].status)};return state.employees[index];
}

export function addAsset(state,{id,definitionId,quantity=1,status='installed',meta={}}={}){
 required(id&&definitionId,'asset id and definitionId are required');required(!state.assets.some(a=>a.id===id),`duplicate asset ${id}`);
 const asset={id:String(id),definitionId:String(definitionId),quantity:Math.max(1,Math.floor(finite(quantity,1))),status:String(status),meta:clone(meta)};state.assets.push(asset);return asset;
}

export function upsertAsset(state,input={}){
 required(input.id&&input.definitionId,'asset id and definitionId are required');const index=state.assets.findIndex(a=>a.id===input.id);if(index<0)return addAsset(state,input);
 state.assets[index]={...state.assets[index],definitionId:String(input.definitionId),quantity:Math.max(1,Math.floor(finite(input.quantity,state.assets[index].quantity))),status:String(input.status??state.assets[index].status),meta:clone(input.meta??state.assets[index].meta??{})};return state.assets[index];
}

export function addSimulatedReview(state,{listingKind='none',scenarioKind='story',ratings={},comment='',customerId=''}={}){
 required(listingKind!=='real_listing','simulated customer reviews cannot modify real listings');required(['community','fictional','story'].includes(scenarioKind),'simulated reviews require community, fictional or story scenario');
 const review={id:`sr-${Date.now()}-${state.simulatedReviews.length+1}`,source:'simulated_customer',ratings:clone(ratings),comment:String(comment||''),customerId:String(customerId||'')};state.simulatedReviews.push(review);return review;
}

export function createRun({id=`run-${Date.now()}`,kind='quick',scenarioIds=[]}={}){required(RUN_KINDS.includes(kind),`unsupported run kind ${kind}`);return {schemaVersion:WORLD_ENGINE_SCHEMA_VERSION,id,kind,scenarioIds:[...scenarioIds],sessions:[],status:'created',score:null};}

export function validateStoryState(state){
 required(state?.schemaVersion===WORLD_ENGINE_SCHEMA_VERSION,'unsupported story schema');required(Array.isArray(state.assets)&&Array.isArray(state.employees)&&Array.isArray(state.channels)&&Array.isArray(state.obligations)&&Array.isArray(state.ledger),'story collections missing');
 if(!state.business)state.business=storyBusinessDefaults();else state.business={...storyBusinessDefaults(),...state.business,history:Array.isArray(state.business.history)?state.business.history:[]};
 state.business.ownerOperator={...ownerOperatorDefaults(),...(state.business.ownerOperator??{})};state.business.ownerOperator.kind='owner_operator';state.business.ownerOperator.energy=finite(state.business.ownerOperator.energy,100);state.business.ownerOperator.fatigue=finite(state.business.ownerOperator.fatigue,8);state.business.ownerOperator.stress=finite(state.business.ownerOperator.stress,16);state.business.ownerOperator.morale=finite(state.business.ownerOperator.morale,86);state.business.ownerOperator.experience=finite(state.business.ownerOperator.experience,0);
 const loc={...storyLocationDefaults(),...(state.business.location??{})},lat=finite(loc.lat,storyLocationDefaults().lat),lng=finite(loc.lng,storyLocationDefaults().lng);state.business.location={source:String(loc.source||'story-anchor-v1'),lat:lat>=-90&&lat<=90?lat:storyLocationDefaults().lat,lng:lng>=-180&&lng<=180?lng:storyLocationDefaults().lng};if(state.business.marketContext!==null&&typeof state.business.marketContext!=='object')state.business.marketContext=null;
 const k={...kitchenFlowDefaults(),...(state.business.kitchenFlow??{})},cap=Math.max(4,Math.floor(finite(k.plateCapacity,10))),dirty=Math.max(0,Math.min(cap,Math.floor(finite(k.dirtyPlates,0)))),clean=Math.max(0,Math.min(cap-dirty,Math.floor(finite(k.cleanPlates,cap)))),stationDefaults=kitchenFlowDefaults().stations,stations={prep:Math.max(1,Math.floor(finite(k.stations?.prep,stationDefaults.prep))),cook:Math.max(1,Math.floor(finite(k.stations?.cook,stationDefaults.cook))),wash:Math.max(1,Math.floor(finite(k.stations?.wash,stationDefaults.wash)))};state.business.kitchenFlow={plateCapacity:cap,cleanPlates:clean,dirtyPlates:dirty,prepStock:Math.max(0,Math.floor(finite(k.prepStock,0))),prepMadeToday:Math.max(0,Math.floor(finite(k.prepMadeToday,0))),stations};
 state.employees=state.employees.map(e=>({...e,kind:'employee',fatigue:finite(e?.fatigue,0)}));required(new Set(state.assets.map(x=>x.id)).size===state.assets.length,'duplicate asset ids');required(new Set(state.employees.map(x=>x.id)).size===state.employees.length,'duplicate employee ids');required(state.ledger.every(x=>x.currency==='MXN'),'non-MXN entry leaked into story ledger');
 return {ok:true,cash:cashBalance(state),assets:state.assets.length,employees:state.employees.length,channels:state.channels.filter(x=>x.enabled).map(x=>x.id)};
}

export function createStorySave(state,{profileId='local-player',reason='manual',savedAt=new Date().toISOString()}={}){validateStoryState(state);return {schemaVersion:WORLD_ENGINE_SCHEMA_VERSION,kind:'story_save',profileId:String(profileId),savedAt:String(savedAt),reason:String(reason),state:clone(state)};}
export function validateStorySave(save){required(save?.schemaVersion===WORLD_ENGINE_SCHEMA_VERSION&&save?.kind==='story_save','unsupported story save');const validation=validateStoryState(save.state);return {ok:true,profileId:save.profileId,savedAt:save.savedAt,...validation};}
export function serializeStorySave(save){validateStorySave(save);return JSON.stringify(save);}
export function deserializeStorySave(raw){const save=JSON.parse(raw);validateStorySave(save);return save;}
export function serializeWorldState(value){return JSON.stringify(value);}
export function deserializeWorldState(raw){const value=JSON.parse(raw);required(value?.schemaVersion===WORLD_ENGINE_SCHEMA_VERSION,'unsupported schema version');return value;}
