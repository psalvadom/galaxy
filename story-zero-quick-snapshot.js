export const STORY_ZERO_QUICK_SNAPSHOT_VERSION=1;
const clone=value=>JSON.parse(JSON.stringify(value));
const required=(condition,message)=>{if(!condition)throw new Error(`STORY_ZERO_QUICK_SNAPSHOT: ${message}`)};
const qty=(state,definitionId)=>(state?.assets??[]).filter(a=>a.definitionId===definitionId&&a.status!=='removed').reduce((sum,a)=>sum+Math.max(0,Number(a.quantity)||0),0);
const hasAsset=(state,definitionId)=>(state?.assets??[]).some(a=>a.definitionId===definitionId&&a.status!=='removed');
const hasRole=(state,role)=>(state?.employees??[]).some(e=>e.role===role&&e.status!=='inactive');
export function deriveStoryQuickScenario(story,{fallbackSimulation={}}={}){
 required(story?.quickPlaySnapshot?.kind==='quick_play_snapshot','quick play snapshot required');
 const snapshot=story.quickPlaySnapshot,runtime=clone(snapshot.runtime??{}),state=runtime.worldState?clone(runtime.worldState):clone(story.storyState),tableCount=Math.max(4,qty(state,'dining.table')||4),location=state?.business?.location??null;
 const loadout={portableTerminal:hasAsset(state,'upgrade.portableTerminal'),serviceTray:hasAsset(state,'upgrade.serviceTray'),extraTable1:tableCount>4,serviceBusser:hasAsset(state,'upgrade.serviceBusser')||hasRole(state,'busser'),serviceDishwasher:hasAsset(state,'upgrade.serviceDishwasher')||hasRole(state,'dishwasher')};
 const rawLayout=runtime.layout?.tables?runtime.layout:state?.business?.runtimeLayout,layout=rawLayout?.tables?{version:Number(rawLayout.version)||1,grid:Number(rawLayout.grid)||.25,tables:clone(rawLayout.tables).slice(0,tableCount)}:null;
 return {id:`story-quick-${story.id}`,mode:'quick_operation',identity:{listingKind:'none',scenarioKind:'story',ownershipStatus:'not_applicable',verificationStatus:'not_applicable',official:false},capabilities:{identity:true,menu:false,connectedMenu:false,liveAvailability:false},restaurant:{id:story.id,slug:`story-${story.id}`,name:story.name,description:'Última versión jugable conservada desde Modo Historia.',cover:'./favicon.svg',logo:'',categories:['MI RESTAURANTE'],geo:location?{lat:Number(location.lat),lng:Number(location.lng)}:null},menu:{source:'none',providerName:'',providerUrl:'',products:[]},simulation:{...clone(fallbackSimulation),loadout:{...(fallbackSimulation.loadout??{}),...loadout},tableCount,layout,storySnapshot:{version:STORY_ZERO_QUICK_SNAPSHOT_VERSION,sourceRestaurantStoryId:story.id,capturedDay:snapshot.capturedDay,storyStatus:snapshot.storyStatus,readOnly:true}}};
}
