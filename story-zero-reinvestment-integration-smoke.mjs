import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8'),lobby=fs.readFileSync(new URL('./story-zero-lobby.js',import.meta.url),'utf8'),rules=fs.readFileSync(new URL('./story-zero-rules.js',import.meta.url),'utf8'),config=fs.readFileSync(new URL('./config/story-zero.json',import.meta.url),'utf8');
assert(app.includes("import {applyProjectBenefit} from './story-zero-reinvestment-engine.js?v=1'"));assert(app.includes('onAllocatePoints:async(storyId,benefitId)'));assert(app.includes('applyProjectBenefit(storyZeroPortfolio,storyId,storyZeroConfig,benefitId)'));
assert(lobby.includes("deriveProjectBenefitOptions(portfolio,story.id,config)"));assert(lobby.includes("handlers.onAllocatePoints"));assert(lobby.includes('storySetupItemApplicationCount(story,item.id)'));
assert(rules.includes("kind:'setup_grant',amount:0"));assert(rules.includes("source:'portfolio_points'"));for(const forbidden of ['exchangeRate','pointValueMXN','cashPerPoint'])assert(!config.includes(forbidden));
console.log('story-zero-reinvestment-integration-smoke PASS',JSON.stringify({ui:true,engineAuthority:true,zeroCashGrant:true,noExchangeRate:true}));
