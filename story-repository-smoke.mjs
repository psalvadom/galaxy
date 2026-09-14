import assert from 'node:assert/strict';
import {createStorySave,createStoryState,serializeStorySave} from './world-engine.js';
import {createRestaurantStory,addRestaurantStory,appendPortfolioPoints,portfolioPointsBalance,liquidateRestaurantStory,validateStoryPortfolio} from './story-portfolio-engine.js';
import {createStoryRepository,DEFAULT_STORY_PORTFOLIO_KEY,DEFAULT_LEGACY_STORY_KEY} from './story-repository.js';

class MemoryStorage{constructor(){this.map=new Map()}getItem(k){return this.map.has(k)?this.map.get(k):null}setItem(k,v){this.map.set(k,String(v))}removeItem(k){this.map.delete(k)}}
const storage=new MemoryStorage(),legacyState=createStoryState({id:'legacy-story',initialCash:182000,day:18,origin:'legacy'}),legacySave=createStorySave(legacyState,{profileId:'p1',reason:'existing-save',savedAt:'2026-09-14T00:00:00.000Z'}),legacyRaw=serializeStorySave(legacySave);storage.setItem(DEFAULT_LEGACY_STORY_KEY,legacyRaw);
const repo=createStoryRepository(storage,{now:()=> '2026-09-14T04:30:00.000Z'});
assert.equal(repo.load(),null);
const migrated=repo.loadOrMigrateLegacy({restaurantStoryId:'r1',restaurantName:'MI PRIMER NEGOCIO'});assert.equal(migrated.source,'legacy-migration');assert.equal(migrated.revision,1);assert.equal(migrated.portfolio.restaurantStories.length,1);assert.equal(migrated.portfolio.restaurantStories[0].storyState.id,'legacy-story');assert.equal(storage.getItem(DEFAULT_LEGACY_STORY_KEY),legacyRaw);
const again=repo.loadOrMigrateLegacy();assert.equal(again.source,'portfolio');assert.equal(again.revision,1);assert.equal(again.portfolio.restaurantStories.length,1);

const mutable=repo.load();mutable.portfolio.restaurantStories[0].name='MUTATED WITHOUT SAVE';assert.equal(repo.load().portfolio.restaurantStories[0].name,'MI PRIMER NEGOCIO');
const working=repo.load();appendPortfolioPoints(working.portfolio,{id:'earn-1',kind:'test',amount:2500,reference:'fixture'});addRestaurantStory(working.portfolio,createRestaurantStory({id:'r2',profileId:'p1',name:'SEGUNDO',initialCash:80000}));const saved=repo.save(working.portfolio,{expectedRevision:1,reason:'add-second'});assert.equal(saved.revision,2);assert.equal(portfolioPointsBalance(saved.portfolio),2500);assert.equal(saved.portfolio.restaurantStories.length,2);
assert.throws(()=>repo.save(saved.portfolio,{expectedRevision:1,reason:'stale'}),/revision conflict/);

const terminal=repo.load();terminal.portfolio.restaurantStories[0].storyState.assets.push({id:'recoverable',definitionId:'equipment.test',quantity:1,status:'installed',meta:{portfolioRecoveryPoints:1000}});liquidateRestaurantStory(terminal.portfolio,'r1',{liquidationId:'liq-1',runtimeSnapshot:{layout:'frozen'},assetRecoveryRate:.5});const terminalSaved=repo.save(terminal.portfolio,{expectedRevision:2,reason:'terminal'});assert.equal(terminalSaved.revision,3);const reloaded=repo.load();assert.equal(reloaded.portfolio.restaurantStories[0].status,'bankrupt');assert.equal(reloaded.portfolio.restaurantStories[0].quickPlaySnapshot.runtime.layout,'frozen');assert.equal(portfolioPointsBalance(reloaded.portfolio),3000);validateStoryPortfolio(reloaded.portfolio);

const emptyStorage=new MemoryStorage(),emptyRepo=createStoryRepository(emptyStorage,{now:()=> '2026-09-14T04:31:00.000Z'}),initialized=emptyRepo.initialize('new-player');assert.equal(initialized.revision,1);assert.equal(initialized.portfolio.profileId,'new-player');assert.equal(initialized.portfolio.restaurantStories.length,0);assert.ok(emptyStorage.getItem(DEFAULT_STORY_PORTFOLIO_KEY));
const corruptStorage=new MemoryStorage();corruptStorage.setItem(DEFAULT_STORY_PORTFOLIO_KEY,'{bad json');const corruptRepo=createStoryRepository(corruptStorage);assert.throws(()=>corruptRepo.load(),/corrupt repository json/);
console.log('story-repository-smoke PASS',JSON.stringify({migration:migrated.source,revision:reloaded.revision,restaurants:reloaded.portfolio.restaurantStories.length,points:portfolioPointsBalance(reloaded.portfolio),legacyPreserved:storage.getItem(DEFAULT_LEGACY_STORY_KEY)===legacyRaw}));
