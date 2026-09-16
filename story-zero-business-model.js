import {validateRestaurantStory} from './story-portfolio-engine.js';

export const STORY_ZERO_BUSINESS_MODEL_VERSION=1;
const clone=value=>JSON.parse(JSON.stringify(value));
const num=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const required=(condition,message)=>{if(!condition)throw new Error(`STORY_ZERO_BUSINESS_MODEL: ${message}`)};

export function validateBusinessModelConfig(config){
 const model=config?.businessModel;required(Number(model?.version)===STORY_ZERO_BUSINESS_MODEL_VERSION,'unsupported business model version');
 required(Array.isArray(model.premiseProfiles)&&model.premiseProfiles.length>0,'premise profiles missing');
 const ids=model.premiseProfiles.map(x=>x.id);required(new Set(ids).size===ids.length,'duplicate premise profile');
 for(const p of model.premiseProfiles){required(p.id&&p.label,'premise identity missing');required(num(p.floorAreaM2)>0,'floor area invalid');required(num(p.maxTables)>=4,'v1 playable premises require at least 4 tables');required(num(p.rent?.amount)>=0,'rent invalid');required(num(p.rent?.cadenceDays)>=1,'rent cadence invalid');required(num(p.kitchenCapacity)>0,'kitchen capacity invalid');required(p.channels?.dining===true,'v1 premise must support dining');}
 required(ids.includes(model.defaultLegacyPremiseId),'legacy premise missing');
 return {ok:true,profiles:ids.length,defaultLegacyPremiseId:model.defaultLegacyPremiseId};
}
export function premiseProfiles(config,{availableOnly=true}={}){validateBusinessModelConfig(config);return config.businessModel.premiseProfiles.filter(x=>!availableOnly||x.available!==false).map(clone)}
export function premiseProfile(config,id){validateBusinessModelConfig(config);return clone(config.businessModel.premiseProfiles.find(x=>x.id===id)??null)}
export function selectedPremiseProfile(story,config){const id=story?.storyState?.business?.premise?.profileId;return id?premiseProfile(config,id):null}
export function premiseTableLimit(story,config){return selectedPremiseProfile(story,config)?.maxTables??null}
export function storyHasSetupProgress(story){const s=story?.storyState;return (s?.assets?.length??0)>0||(s?.employees?.length??0)>0||(s?.ledger??[]).some(e=>['setup_purchase','setup_grant'].includes(e.kind))}
export function migrateStoryPremise(story,config){validateRestaurantStory(story);validateBusinessModelConfig(config);if(selectedPremiseProfile(story,config))return {changed:false,profileId:story.storyState.business.premise.profileId};if(story.status==='setup'&&!storyHasSetupProgress(story))return {changed:false,profileId:null};const id=config.businessModel.defaultLegacyPremiseId;story.storyState.business={...(story.storyState.business??{}),premise:{version:1,profileId:id,source:'legacy-default-v1'}};return {changed:true,profileId:id}}
export function selectStoryPremise(story,config,profileId){validateRestaurantStory(story);validateBusinessModelConfig(config);required(story.status==='setup','premise can only change during setup');const profile=premiseProfile(config,profileId);required(profile&&profile.available!==false,'premise unavailable');const currentTables=(story.storyState.assets??[]).filter(a=>a.definitionId==='dining.table'&&a.status!=='removed'&&a.status!=='stored'&&a.meta?.assetLifecycle?.state!=='stored').reduce((n,a)=>n+Math.max(0,Number(a.quantity)||0),0);required(currentTables<=profile.maxTables,`premise supports at most ${profile.maxTables} installed tables`);story.storyState.business={...(story.storyState.business??{}),premise:{version:1,profileId:profile.id,source:'player-selection-v1'}};return {profileId:profile.id,maxTables:profile.maxTables,floorAreaM2:profile.floorAreaM2,rent:clone(profile.rent),channels:clone(profile.channels)}}
export function premiseObligationsDueOnDay(story,config,dayValue){const p=selectedPremiseProfile(story,config);if(!p)return [];const day=Math.max(1,Math.floor(num(dayValue,1))),rent=p.rent;if(!rent||day<num(rent.firstDueDay,1)||(day-num(rent.firstDueDay,1))%Math.max(1,Math.floor(num(rent.cadenceDays,1)))!==0)return [];return [{id:'rent',label:'RENTA',amount:num(rent.amount),currency:config.currency,cadenceDays:rent.cadenceDays,firstDueDay:rent.firstDueDay,critical:true,source:'premise',premiseProfileId:p.id,day}]}
export function premiseOperatingModel(story,config){const p=selectedPremiseProfile(story,config);return p?{profileId:p.id,label:p.label,floorAreaM2:p.floorAreaM2,maxTables:p.maxTables,kitchenCapacity:p.kitchenCapacity,diningDemand:p.demandPotential?.dining??1,onlineDemand:p.demandPotential?.online??1,deliveryAllowed:p.channels?.delivery===true,rent:clone(p.rent)}:null}
