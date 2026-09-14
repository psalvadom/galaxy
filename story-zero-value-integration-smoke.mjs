import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8'),lobby=fs.readFileSync(new URL('./story-zero-lobby.js',import.meta.url),'utf8'),config=fs.readFileSync(new URL('./config/story-zero.json',import.meta.url),'utf8');
assert(app.includes("import {applyStoryValueMilestones} from './story-zero-value-engine.js?v=1'"));assert(app.includes('applyStoryValueMilestones(storyZeroStoryAtClose,storyZeroConfig,base)'));assert(app.includes("lifecycleResult&&!lifecycleResult.terminal"));assert(app.includes('base.storyLifecycle.recoverablePoints=value.recoverable.total'));
assert(lobby.includes('deriveStoryRecoverableValue(story,config).total'));assert(lobby.includes("pts ${story.terminal?'recuperados':'recuperables'}"));const cfg=JSON.parse(config);assert.equal(cfg.recoveryMilestones.length,5);assert(!cfg.recoveryMilestones.some(x=>x.trigger?.kind==='cash_amount'||x.trigger?.kind==='per_day_points'));
console.log('story-zero-value-integration-smoke PASS',JSON.stringify({closeHook:true,nonTerminalOnly:true,lobbyValue:true,milestones:cfg.recoveryMilestones.length,noCashConversion:true}));
