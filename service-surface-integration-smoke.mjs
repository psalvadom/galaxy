import fs from 'node:fs';
import assert from 'node:assert/strict';

const app=fs.readFileSync('./app.js','utf8');
assert.match(app,/from '\.\/service-surface-engine\.js\?v=1'/);
assert.doesNotMatch(app,/from '\.\/shared-bar-visit-engine\.js/,'app runtime must not import shared-bar storage directly');
for(const symbol of ['sharedBarVisits','barVisitById','removeBarVisit','aggregateBarState','createBarVisit','addBarVisit']){
 assert.equal(new RegExp(`\\b${symbol}\\b`).test(app),false,`raw shared-bar helper leaked into app: ${symbol}`);
}
assert.equal(/\.barVisits\b/.test(app),false,'app must not access barVisits storage directly');
assert.equal(/\.barVisitSequence\b/.test(app),false,'app must not own bar visit sequence');
for(const symbol of ['serviceVisitEntries','serviceVisitRecord','openServiceVisit','removeServiceVisit','projectServiceSurface','clearServiceVisits','resetServiceVisits']){
 assert.match(app,new RegExp(`\\b${symbol}\\b`),`missing service-surface contract usage: ${symbol}`);
}
assert.match(app,/window\.__rpmxServiceSurfaceDebug=/);
console.log('service-surface-integration-smoke PASS');
