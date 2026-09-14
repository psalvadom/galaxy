import assert from 'node:assert/strict';
import fs from 'node:fs';
import {addAsset,addEmployee,cashBalance} from './world-engine.js';
import {createFirstBusinessStory,deriveOpeningReadiness,obligationsDueOnDay,prepAvailableForPhase,purchaseStorySetupItem,validateStoryZeroConfig} from './story-zero-rules.js';

const config=JSON.parse(fs.readFileSync(new URL('./config/story-zero.json',import.meta.url),'utf8'));
const validated=validateStoryZeroConfig(config);assert.equal(validated.initialCapital,182000);assert.equal(config.tiers.II.locked,true);assert.equal(config.tiers.III.locked,true);
const story=createFirstBusinessStory({id:'r-first',profileId:'p1',name:'CASA MAR',config});
assert.equal(story.status,'setup');assert.equal(cashBalance(story.storyState),182000);assert.equal(story.storyState.assets.length,0);assert.equal(story.storyState.employees.length,0);assert.equal(story.storyState.business.shell.empty,true);
let opening=deriveOpeningReadiness(story,config);assert.equal(opening.canOpen,false);for(const id of ['location.selected','service.power','service.water','service.internet','permit.operation','asset.kitchen','asset.table','asset.payment','employee.cook','inventory.plates','prep.minimum'])assert(opening.blockers.some(x=>x.id===id),`expected blocker ${id}`);
story.storyState.business.location={source:'player',lat:20.85,lng:-86.89};story.storyState.business.setup.locationSelected=true;
for(const itemId of ['permit.operation','service.power','service.water','service.internet','kitchen.basic','payment.basic','staff.cook'])purchaseStorySetupItem(story,config,itemId);for(let i=0;i<4;i++)purchaseStorySetupItem(story,config,'dining.table');story.storyState.business.kitchenFlow.prepStock=3;
opening=deriveOpeningReadiness(story,config);assert.equal(opening.canOpen,true);assert.equal(opening.blockers.length,0);assert.equal(cashBalance(story.storyState),99450);assert.equal(story.storyState.assets.find(a=>a.definitionId==='kitchen.basic').meta.portfolioRecoveryPoints,1200);purchaseStorySetupItem(story,config,'dining.table');assert.equal(story.storyState.assets.filter(a=>a.definitionId==='dining.table').length,5);assert.throws(()=>purchaseStorySetupItem(story,config,'kitchen.basic'),/already purchased/);const poor=createFirstBusinessStory({id:'r-poor',profileId:'p1',name:'SIN CAJA',config});poor.storyState.ledger[0].amount=100;assert.throws(()=>purchaseStorySetupItem(poor,config,'kitchen.basic'),/insufficient restaurant cash/);
assert.equal(prepAvailableForPhase(config,'preopen'),true);assert.equal(prepAvailableForPhase(config,'service'),false);assert.equal(prepAvailableForPhase(config,'closed'),false);
assert.deepEqual(obligationsDueOnDay(config,1).map(x=>x.id).sort(),['power','water']);assert.deepEqual(obligationsDueOnDay(config,7).map(x=>x.id).sort(),['internet','power','rent','water']);assert.deepEqual(obligationsDueOnDay(config,8).map(x=>x.id).sort(),['power','water']);
console.log('story-zero-rules-smoke PASS',JSON.stringify({capital:validated.initialCapital,requirements:validated.requirements,day7:obligationsDueOnDay(config,7).map(x=>x.id),prep:config.prep.availability,opening:opening.canOpen}));
