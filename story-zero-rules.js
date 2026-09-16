import {createRestaurantStory,validateRestaurantStory} from './story-portfolio-engine.js';
import {addAsset,addEmployee,appendLedgerEntry,cashBalance} from './world-engine.js';
import {premiseTableLimit,selectedPremiseProfile,validateBusinessModelConfig} from './story-zero-business-model.js?v=4';
import {diningTableQuantity,isDiningTableDefinition} from './furniture-table-family.js?v=2';

export const STORY_ZERO_RULES_VERSION=1;
const clone=value=>JSON.parse(JSON.stringify(value));
const text=(value,fallback='')=>String(value??fallback).trim();
const number=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const required=(condition,message)=>{if(!condition)throw new Error(`STORY_ZERO_RULES: ${message}`)};

export function validateStoryZeroConfig(config){
 required(Number(config?.version)===STORY_ZERO_RULES_VERSION,'unsupported config version');validateBusinessModelConfig(config);
 required(config?.currency==='MXN','Story Zero v1 currency must be MXN');
 required(config?.tiers?.I&&!config.tiers.I.locked,'Historia I must be available');
 required(config?.tiers?.II?.locked&&config?.tiers?.III?.locked,'Historia II/III must remain locked in v1');
 required(number(config.tiers.I.initialCapital)>0,'Historia I initial capital required');
 required(config?.prep?.availability==='preopen_only','PREP must be preopen only');
 const resaleRate=number(config?.assetLifecycle?.table?.baseResaleRate,-1);required(resaleRate>=0&&resaleRate<=1,'table resale rate invalid');required(number(config?.assetLifecycle?.table?.minInstalled,0)>=1,'table minimum installed invalid');
 required(Array.isArray(config.openingRequirements)&&config.openingRequirements.length>0,'opening requirements missing');
 required(Array.isArray(config.setupCatalog)&&config.setupCatalog.length>0,'setup catalog missing');
 required(Array.isArray(config.recurringObligations),'recurring obligations missing');
 required(Array.isArray(config.projectBenefits),'project benefits missing');
 required(Array.isArray(config.recoveryMilestones),'recovery milestones missing');
 const benefitIds=config.projectBenefits.map(x=>x.id);required(new Set(benefitIds).size===benefitIds.length,'duplicate project benefit id');for(const benefit of config.projectBenefits){required(text(benefit.id),'project benefit id required');required(number(benefit.pointsCost)>0,'project benefit points cost invalid');required(Array.isArray(benefit.setupItems)&&benefit.setupItems.length>0,'project benefit setup items required')}
 const ids=config.openingRequirements.map(x=>x.id);required(new Set(ids).size===ids.length,'duplicate opening requirement id');
 const setupIds=config.setupCatalog.map(x=>x.id);required(new Set(setupIds).size===setupIds.length,'duplicate setup catalog id');for(const item of config.setupCatalog){required(text(item.id),'setup item id required');required(number(item.price)>=0,'setup item price invalid');required(item.currency===config.currency,'setup item currency mismatch');required(text(item.effect?.kind),'setup item effect required')};for(const benefit of config.projectBenefits)for(const itemId of benefit.setupItems)required(setupIds.includes(itemId),`project benefit references unknown setup item ${itemId}`)
 for(const item of config.recurringObligations){required(text(item.id),'obligation id required');required(number(item.amount)>=0,'obligation amount invalid');required(number(item.cadenceDays)>=1,'obligation cadence invalid');required(item.currency===config.currency,'obligation currency mismatch')}
 return {ok:true,tier:'I',initialCapital:number(config.tiers.I.initialCapital),requirements:ids.length,obligations:config.recurringObligations.length};
}

export function createFirstBusinessStory({id,profileId,name,location=null,config}={}){
 validateStoryZeroConfig(config);const tier=config.tiers.I;
 const story=createRestaurantStory({id,profileId,name,tierId:'I',status:tier.initialStatus||'setup',currency:config.currency,initialCash:tier.initialCapital,source:'story-zero-first-business'});
 story.storyState.assets=[];story.storyState.employees=[];
 story.storyState.business={...(story.storyState.business??{}),dayPreparing:true,dayClosed:false,location:location?clone(location):null,premise:null,setup:{locationSelected:!!location,services:{power:false,water:false,internet:false},permits:{operation:false}},shell:{empty:true,version:1}};
 story.storyState.business.kitchenFlow={...(story.storyState.business.kitchenFlow??{}),cleanPlates:0,dirtyPlates:0,prepStock:0,prepMadeToday:0};
 return story;
}

function assetQuantity(story,definitionId,{installedOnly=false}={}){return (story.storyState.assets??[]).filter(a=>a.definitionId===definitionId&&a.status!=='removed'&&(!installedOnly||(a.status!=='stored'&&a.meta?.assetLifecycle?.state!=='stored'))).reduce((sum,a)=>sum+Math.max(0,Number(a.quantity)||0),0)}
function employeeCount(story,role){return (story.storyState.employees??[]).filter(e=>e.role===role&&e.status!=='inactive').length}
export function evaluateOpeningRequirement(story,requirement,config){
 const business=story.storyState.business??{},flow=business.kitchenFlow??{};let satisfied=false,current=null;
 if(requirement.kind==='identity'){current=story[requirement.field];satisfied=!!text(current)}
 else if(requirement.kind==='location'){current=business.location;satisfied=business.setup?.locationSelected===true&&!!current&&Number.isFinite(Number(current.lat))&&Number.isFinite(Number(current.lng))}
 else if(requirement.kind==='premise'){current=selectedPremiseProfile(story,config);satisfied=!!current}
 else if(requirement.kind==='service'){current=!!business.setup?.services?.[requirement.key];satisfied=current===true}
 else if(requirement.kind==='permit'){current=!!business.setup?.permits?.[requirement.key];satisfied=current===true}
 else if(requirement.kind==='asset'){const tableFamily=requirement.definitionId==='dining.table';current=tableFamily?diningTableQuantity(story.storyState,{installedOnly:true}):assetQuantity(story,requirement.definitionId,{installedOnly:false});satisfied=current>=number(requirement.minimum,1)}
 else if(requirement.kind==='employee'){current=employeeCount(story,requirement.role);satisfied=current>=number(requirement.minimum,1)}
 else if(requirement.kind==='kitchenFlow'){current=number(flow[requirement.field]);satisfied=current>=number(requirement.minimum,0)}
 return {id:requirement.id,label:requirement.label||requirement.id,kind:requirement.kind,satisfied,current,minimum:requirement.minimum??null};
}

export function deriveOpeningReadiness(story,config){
 validateRestaurantStory(story);validateStoryZeroConfig(config);required(story.tierId==='I','opening v1 supports Historia I only');required(!['bankrupt','sold'].includes(story.status),'terminal restaurant cannot open');
 const requirements=config.openingRequirements.map(r=>evaluateOpeningRequirement(story,r,config)),blockers=requirements.filter(r=>!r.satisfied);
 return {version:1,restaurantStoryId:story.id,canOpen:blockers.length===0,requirements,blockers:blockers.map(x=>({id:x.id,label:x.label}))};
}


export function storySetupItemApplicationCount(story,itemId){return (story?.storyState?.ledger??[]).filter(e=>['setup_purchase','setup_grant'].includes(e.kind)&&e.meta?.setupItemId===itemId).length}
function applyStorySetupEffect(story,item,sequence,{source='cash'}={}){const effect=item.effect??{};if(effect.kind==='service')story.storyState.business.setup.services[effect.key]=true;else if(effect.kind==='permit')story.storyState.business.setup.permits[effect.key]=true;else if(effect.kind==='asset'){addAsset(story.storyState,{id:`setup-${item.id}-${sequence}`,definitionId:effect.definitionId,quantity:1,status:'installed',meta:{setupItemId:item.id,source,purchaseSnapshot:{version:1,paid:source==='cash'?number(item.price):0,currency:'MXN',day:Math.max(1,Math.floor(number(story.storyState.day,1))),source,inferred:false},cashResaleEligible:source==='cash',assetLifecycle:{version:1,state:'installed'},...(effect.definitionId==='dining.table'?{seatingModel:{version:1,migratedLegacyBundle:false}}:{}),portfolioRecoveryPoints:Math.max(0,Math.floor(number(effect.portfolioRecoveryPoints))),portfolioRecoveryEligible:source==='cash'&&effect.portfolioRecoveryEligible===true}});if(number(effect.cleanPlates)>0){const flow=story.storyState.business.kitchenFlow;flow.plateCapacity=Math.max(number(flow.plateCapacity),number(effect.cleanPlates));flow.cleanPlates=Math.max(number(flow.cleanPlates),number(effect.cleanPlates))}}else if(effect.kind==='employee')addEmployee(story.storyState,{id:`setup-${effect.role}-${sequence}`,role:effect.role,status:'active'});else throw new Error(`STORY_ZERO_RULES: unsupported setup effect ${effect.kind}`);return clone(effect)}
function setupItemFor(story,config,itemId){validateRestaurantStory(story);validateStoryZeroConfig(config);required(story.status==='setup','setup changes require setup status');const item=config.setupCatalog.find(x=>x.id===itemId);required(item,`unknown setup item ${itemId}`);const previous=storySetupItemApplicationCount(story,item.id);required(item.repeatable||previous===0,`setup item already applied ${item.id}`);if(item.effect?.kind==='asset'&&isDiningTableDefinition(item.effect?.definitionId)){const limit=premiseTableLimit(story,config);required(limit!==null,'select premise before buying tables');required(diningTableQuantity(story.storyState,{installedOnly:true})<limit,`premise supports at most ${limit} installed tables`)}return {item,previous,sequence:previous+1}}
export function purchaseStorySetupItem(story,config,itemId){const {item,sequence}=setupItemFor(story,config,itemId);required(cashBalance(story.storyState)>=number(item.price),'insufficient restaurant cash');appendLedgerEntry(story.storyState,{kind:'setup_purchase',amount:-number(item.price),currency:config.currency,reference:`setup:${item.id}:${sequence}`,meta:{setupItemId:item.id,sequence,source:'cash'}});const effect=applyStorySetupEffect(story,item,sequence,{source:'cash'});return {itemId:item.id,sequence,paid:number(item.price),cashAfter:cashBalance(story.storyState),effect}}
export function grantStorySetupItem(story,config,itemId,{grantId='portfolio-benefit'}={}){const {item,sequence}=setupItemFor(story,config,itemId);appendLedgerEntry(story.storyState,{kind:'setup_grant',amount:0,currency:config.currency,reference:`grant:${grantId}:${item.id}:${sequence}`,meta:{setupItemId:item.id,sequence,source:'portfolio_points',grantId:String(grantId)}});const effect=applyStorySetupEffect(story,item,sequence,{source:'portfolio_points'});return {itemId:item.id,sequence,paid:0,cashAfter:cashBalance(story.storyState),effect}}


export function migrateStoryZeroRequiredStaff(story,config,{migrationId='story-zero-required-staff-v2'}={}){
 validateRestaurantStory(story);validateStoryZeroConfig(config);const business=story.storyState.business??{},migrations={...(business.migrations??{})};if(story.status==='setup'||['bankrupt','sold'].includes(story.status)||migrations[migrationId])return {changed:false,roles:[]};
 const roles=[...new Set(config.openingRequirements.filter(r=>r.kind==='employee').map(r=>String(r.role||'')).filter(Boolean))],added=[];for(const role of roles){if(employeeCount(story,role)>0)continue;addEmployee(story.storyState,{id:`migration-${migrationId}-${role}`,role,status:'active'});added.push(role)}migrations[migrationId]={atDay:Math.max(1,Math.floor(number(story.storyState.day,1))),roles:[...added]};story.storyState.business={...business,migrations};if(added.length)appendLedgerEntry(story.storyState,{kind:'migration',amount:0,currency:config.currency,reference:migrationId,meta:{roles:[...added],reason:'required-opening-staff-contract'}});return {changed:added.length>0,roles:added};
}

export function prepAvailableForPhase(config,phase){validateStoryZeroConfig(config);return config.prep.availability==='preopen_only'&&phase==='preopen'}
export function obligationsDueOnDay(config,day){
 validateStoryZeroConfig(config);const d=Math.max(1,Math.floor(number(day,1)));
 return config.recurringObligations.filter(o=>d>=o.firstDueDay&&(d-o.firstDueDay)%o.cadenceDays===0).map(o=>({...clone(o),day:d}));
}
