import assert from 'node:assert/strict';
import {createStorySave,createStoryState,addAsset} from './world-engine.js';
import {STORY_TIER_DEFINITIONS,createStoryPortfolio,createRestaurantStory,addRestaurantStory,appendPortfolioPoints,portfolioPointsBalance,allocatePortfolioPoints,addStoryMilestone,estimateStoryRecoveryPoints,liquidateRestaurantStory,migrateLegacyStorySaveToPortfolio,validateStoryPortfolio} from './story-portfolio-engine.js';

assert.equal(STORY_TIER_DEFINITIONS.I.locked,false);assert.equal(STORY_TIER_DEFINITIONS.II.locked,true);assert.equal(STORY_TIER_DEFINITIONS.III.locked,true);
assert.throws(()=>createRestaurantStory({id:'locked',profileId:'p1',name:'LOCKED',tierId:'II'}),/locked/);

const portfolio=createStoryPortfolio({profileId:'p1',portfolioPoints:3000});
const first=createRestaurantStory({id:'r1',profileId:'p1',name:'LA PRIMERA',tierId:'I',initialCash:100000});
addAsset(first.storyState,{id:'oven',definitionId:'kitchen.oven',quantity:1,meta:{portfolioRecoveryPoints:1000}});
addAsset(first.storyState,{id:'tables',definitionId:'dining.table',quantity:4,meta:{portfolioRecoveryPoints:100}});
addStoryMilestone(first,{id:'break-even',label:'PUNTO DE EQUILIBRIO',recoveryPoints:500});
addRestaurantStory(portfolio,first);

allocatePortfolioPoints(portfolio,'r1',{allocationId:'a1',benefitId:'opening-kit',cost:1200});
assert.equal(portfolioPointsBalance(portfolio),1800);assert.equal(portfolio.restaurantStories[0].playerPointsInvested,1200);
assert.throws(()=>allocatePortfolioPoints(portfolio,'r1',{allocationId:'a2',benefitId:'too-much',cost:2000}),/insufficient/);

const recovery=estimateStoryRecoveryPoints(portfolio.restaurantStories[0],{assetRecoveryRate:.5});
assert.deepEqual(recovery,{assets:700,milestones:500,total:1200,rate:.5});
const terminal=liquidateRestaurantStory(portfolio,'r1',{liquidationId:'liq-1',runtimeSnapshot:{layout:'last-good'},assetRecoveryRate:.5});
assert.equal(terminal.recoveryPoints,1200);assert.equal(portfolioPointsBalance(portfolio),3000);assert.equal(portfolio.restaurantStories[0].status,'bankrupt');assert.equal(portfolio.restaurantStories[0].quickPlaySnapshot.runtime.layout,'last-good');portfolio.restaurantStories[0].storyState.meta.afterTerminal='mutated';assert.equal(portfolio.restaurantStories[0].quickPlaySnapshot.runtime.afterTerminal,undefined);
assert.throws(()=>liquidateRestaurantStory(portfolio,'r1',{liquidationId:'liq-2'}),/already terminal/);
assert.throws(()=>allocatePortfolioPoints(portfolio,'r1',{allocationId:'a3',benefitId:'revive',cost:100}),/terminal/);

const second=createRestaurantStory({id:'r2',profileId:'p1',name:'LA SEGUNDA',tierId:'I',initialCash:75000});addRestaurantStory(portfolio,second);allocatePortfolioPoints(portfolio,'r2',{allocationId:'a4',benefitId:'deposit-covered',cost:800});assert.equal(portfolioPointsBalance(portfolio),2200);assert.equal(portfolio.restaurantStories[0].storyState.ledger[0].amount,100000);assert.equal(portfolio.restaurantStories[1].storyState.ledger[0].amount,75000);

const legacyState=createStoryState({id:'legacy',initialCash:182000,day:18,origin:'legacy'});const legacySave=createStorySave(legacyState,{profileId:'legacy-player',reason:'migration',savedAt:'2026-09-14T00:00:00.000Z'});const migrated=migrateLegacyStorySaveToPortfolio(legacySave,{restaurantStoryId:'legacy-r1',restaurantName:'RESTAURANTE LEGACY'});assert.equal(migrated.profileId,'legacy-player');assert.equal(migrated.restaurantStories.length,1);assert.equal(migrated.restaurantStories[0].storyState.id,'legacy');assert.equal(migrated.restaurantStories[0].storyState.ledger[0].amount,182000);

const corrupt=createStoryPortfolio({profileId:'bad'});corrupt.pointsLedger.push({id:'bad-1',kind:'corrupt',amount:-1});assert.throws(()=>validateStoryPortfolio(corrupt),/negative points balance/);

const validation=validateStoryPortfolio(portfolio);assert.deepEqual(validation,{ok:true,profileId:'p1',points:2200,restaurants:2});
console.log('story-portfolio-smoke PASS',JSON.stringify({version:portfolio.version,points:validation.points,restaurants:validation.restaurants,firstStatus:portfolio.restaurantStories[0].status,quickSnapshot:portfolio.restaurantStories[0].quickPlaySnapshot.kind,secondInvested:portfolio.restaurantStories[1].playerPointsInvested}));
