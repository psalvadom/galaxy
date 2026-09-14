import {createStoryState,validateStorySave,validateStoryState} from './world-engine.js';

export const STORY_PORTFOLIO_VERSION=1;
export const STORY_TIER_DEFINITIONS=Object.freeze({
 I:Object.freeze({id:'I',label:'MI PRIMER NEGOCIO',locked:false}),
 II:Object.freeze({id:'II',label:'HISTORIA II',locked:true}),
 III:Object.freeze({id:'III',label:'HISTORIA III',locked:true})
});
export const RESTAURANT_STORY_STATUSES=Object.freeze(['setup','active','atRisk','insolvent','bankrupt','sold']);

const clone=value=>JSON.parse(JSON.stringify(value));
const text=(value,fallback='')=>String(value??fallback).trim();
const int=value=>Math.max(0,Math.floor(Number(value)||0));
const required=(condition,message)=>{if(!condition)throw new Error(`STORY_PORTFOLIO_CONTRACT: ${message}`)};
const unique=items=>new Set(items).size===items.length;

export function createStoryPortfolio({profileId='local-player',portfolioPoints=0}={}){
 return {version:STORY_PORTFOLIO_VERSION,kind:'story_portfolio',profileId:text(profileId,'local-player'),pointsLedger:portfolioPoints?[{id:'points-opening',kind:'opening_balance',amount:int(portfolioPoints),restaurantStoryId:null,reference:'migration'}]:[],restaurantStories:[],activeRestaurantStoryId:null,meta:{createdFrom:'story-zero-v1'}};
}

export function portfolioPointsBalance(portfolio){
 return (portfolio?.pointsLedger??[]).reduce((sum,e)=>sum+Number(e.amount||0),0);
}

export function appendPortfolioPoints(portfolio,{id,kind,amount,restaurantStoryId=null,reference=''}={}){
 required(portfolio?.version===STORY_PORTFOLIO_VERSION,'invalid portfolio');
 required(text(id),'points entry id required');required(!(portfolio.pointsLedger??[]).some(e=>e.id===id),`duplicate points entry ${id}`);
 const delta=Math.trunc(Number(amount)||0);required(delta!==0,'points amount cannot be zero');
 const next=portfolioPointsBalance(portfolio)+delta;required(next>=0,'insufficient portfolio points');
 const entry={id:text(id),kind:text(kind,'adjustment'),amount:delta,restaurantStoryId:restaurantStoryId?String(restaurantStoryId):null,reference:text(reference)};
 portfolio.pointsLedger.push(entry);return clone(entry);
}

export function createRestaurantStory(input={}){
 const id=text(input.id),profileId=text(input.profileId),name=text(input.name),tierId=text(input.tierId,'I'),tier=STORY_TIER_DEFINITIONS[tierId];
 required(id,'restaurant story id required');required(profileId,'restaurant story profile id required');required(name,'restaurant story name required');required(tier,`unsupported story tier ${tierId}`);required(!tier.locked,'story tier locked');
 const state=input.storyState?clone(input.storyState):createStoryState({id:`world:${id}`,difficultyId:'realista',conceptId:'casual',initialCash:int(input.initialCash),day:1,origin:'story-zero'});validateStoryState(state);
 return {version:STORY_PORTFOLIO_VERSION,kind:'restaurant_story',id,profileId,name,tierId,status:text(input.status,'setup'),currency:text(input.currency,'MXN'),storyState:state,playerPointsInvested:int(input.playerPointsInvested),pointAllocations:[],milestones:[],quickPlaySnapshot:null,terminal:null,meta:{createdAt:text(input.createdAt,new Date(0).toISOString()),source:text(input.source,'story-zero')}};
}

export function addRestaurantStory(portfolio,story){
 validateStoryPortfolio(portfolio);validateRestaurantStory(story);required(story.profileId===portfolio.profileId,'story belongs to another profile');required(!portfolio.restaurantStories.some(s=>s.id===story.id),`duplicate restaurant story ${story.id}`);
 portfolio.restaurantStories.push(clone(story));if(!portfolio.activeRestaurantStoryId&&story.status!=='bankrupt'&&story.status!=='sold')portfolio.activeRestaurantStoryId=story.id;return portfolio.restaurantStories.at(-1);
}

export function allocatePortfolioPoints(portfolio,restaurantStoryId,{allocationId,benefitId,cost}={}){
 validateStoryPortfolio(portfolio);const story=portfolio.restaurantStories.find(s=>s.id===restaurantStoryId);required(story,'restaurant story not found');required(!['bankrupt','sold'].includes(story.status),'terminal restaurant cannot receive points');
 const n=int(cost);required(n>0,'allocation cost required');required(text(allocationId),'allocation id required');required(text(benefitId),'benefit id required');required(!story.pointAllocations.some(a=>a.id===allocationId),`duplicate allocation ${allocationId}`);
 appendPortfolioPoints(portfolio,{id:`spend:${allocationId}`,kind:'project_allocation',amount:-n,restaurantStoryId:story.id,reference:benefitId});
 const allocation={id:text(allocationId),benefitId:text(benefitId),points:n,status:'committed'};story.pointAllocations.push(allocation);story.playerPointsInvested=int(story.playerPointsInvested)+n;return clone(allocation);
}

export function addStoryMilestone(story,{id,label='',recoveryPoints=0}={}){
 validateRestaurantStory(story);required(text(id),'milestone id required');required(!story.milestones.some(m=>m.id===id),`duplicate milestone ${id}`);
 const milestone={id:text(id),label:text(label,id),recoveryPoints:int(recoveryPoints)};story.milestones.push(milestone);return clone(milestone);
}

export function estimateStoryRecoveryPoints(story,{assetRecoveryRate=.35}={}){
 validateRestaurantStory(story);const rate=Math.max(0,Math.min(1,Number(assetRecoveryRate)||0));
 const assets=(story.storyState?.assets??[]).reduce((sum,a)=>a.meta?.portfolioRecoveryEligible===false?sum:sum+Math.floor(int(a.quantity||1)*int(a.meta?.portfolioRecoveryPoints)*rate),0);
 const milestones=(story.milestones??[]).reduce((sum,m)=>sum+int(m.recoveryPoints),0);
 return {assets,milestones,total:assets+milestones,rate};
}

export function createQuickPlaySnapshot(story,runtimeSnapshot={}){
 validateRestaurantStory(story);return {version:1,kind:'quick_play_snapshot',sourceRestaurantStoryId:story.id,restaurantName:story.name,capturedDay:int(story.storyState?.day||1),storyStatus:story.status,runtime:clone(runtimeSnapshot)};
}

export function liquidateRestaurantStory(portfolio,restaurantStoryId,{liquidationId,runtimeSnapshot={},reason='bankrupt',assetRecoveryRate=.35}={}){
 validateStoryPortfolio(portfolio);const story=portfolio.restaurantStories.find(s=>s.id===restaurantStoryId);required(story,'restaurant story not found');required(!['bankrupt','sold'].includes(story.status),'restaurant story already terminal');required(text(liquidationId),'liquidation id required');required(!portfolio.pointsLedger.some(e=>e.id===`recover:${liquidationId}`),'liquidation already applied');
 const recovery=estimateStoryRecoveryPoints(story,{assetRecoveryRate}),snapshot=createQuickPlaySnapshot(story,runtimeSnapshot);story.status=reason==='sold'?'sold':'bankrupt';story.quickPlaySnapshot=snapshot;story.terminal={id:text(liquidationId),reason:text(reason,'bankrupt'),recoveryPoints:recovery.total,recovery,finalDay:int(story.storyState?.day||1)};
 if(recovery.total>0)appendPortfolioPoints(portfolio,{id:`recover:${liquidationId}`,kind:'restaurant_recovery',amount:recovery.total,restaurantStoryId:story.id,reference:reason});if(portfolio.activeRestaurantStoryId===story.id)portfolio.activeRestaurantStoryId=null;return clone(story.terminal);
}

export function migrateLegacyStorySaveToPortfolio(save,{restaurantStoryId='restaurant-legacy-1',restaurantName='MI PRIMER NEGOCIO'}={}){
 validateStorySave(save);const portfolio=createStoryPortfolio({profileId:save.profileId||'local-player'}),story=createRestaurantStory({id:restaurantStoryId,profileId:portfolio.profileId,name:restaurantName,tierId:'I',status:'active',storyState:save.state,source:'legacy-story-save'});addRestaurantStory(portfolio,story);return portfolio;
}

export function validateRestaurantStory(story){
 required(story?.version===STORY_PORTFOLIO_VERSION&&story?.kind==='restaurant_story','invalid restaurant story');required(text(story.id)&&text(story.profileId)&&text(story.name),'restaurant identity incomplete');required(STORY_TIER_DEFINITIONS[story.tierId],'invalid story tier');required(RESTAURANT_STORY_STATUSES.includes(story.status),'invalid restaurant story status');validateStoryState(story.storyState);required(Array.isArray(story.pointAllocations)&&Array.isArray(story.milestones),'restaurant story collections missing');required(unique(story.pointAllocations.map(x=>x.id)),'duplicate point allocation ids');if(['bankrupt','sold'].includes(story.status))required(story.terminal&&story.quickPlaySnapshot,'terminal story must preserve terminal record and quick play snapshot');return {ok:true,id:story.id,status:story.status,cashCurrency:story.currency};
}

export function validateStoryPortfolio(portfolio){
 required(portfolio?.version===STORY_PORTFOLIO_VERSION&&portfolio?.kind==='story_portfolio','invalid portfolio');required(text(portfolio.profileId),'profile id required');required(Array.isArray(portfolio.pointsLedger)&&Array.isArray(portfolio.restaurantStories),'portfolio collections missing');required(unique(portfolio.pointsLedger.map(x=>x.id)),'duplicate portfolio points ids');required(unique(portfolio.restaurantStories.map(x=>x.id)),'duplicate restaurant story ids');required(portfolioPointsBalance(portfolio)>=0,'negative points balance');for(const story of portfolio.restaurantStories){validateRestaurantStory(story);required(story.profileId===portfolio.profileId,'foreign restaurant story')}if(portfolio.activeRestaurantStoryId)required(portfolio.restaurantStories.some(s=>s.id===portfolio.activeRestaurantStoryId&&!['bankrupt','sold'].includes(s.status)),'active restaurant story invalid');return {ok:true,profileId:portfolio.profileId,points:portfolioPointsBalance(portfolio),restaurants:portfolio.restaurantStories.length};
}
