import {hasAppModule} from './tools/asset-versions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStoryState} from './world-engine.js';
import {diningTableQuantity,diningSeatingSurfaceQuantity,isDiningBarDefinition,isDiningTableDefinition} from './furniture-table-family.js';
import {purchaseTableAsset,tableAssetInventory,tableResaleQuote,storeTableAsset,installStoredTableAsset} from './story-zero-asset-lifecycle-engine.js';
import {markTableForIndependentSeats,purchaseBasicChair,purchaseHighStool,assignStoredChair,assignStoredHighStool,assignedStoolsForBar,stoolInventory,stoolResaleQuote,detachSeatsForSurface} from './furniture-seat-engine.js';
import {furnitureCatalog} from './furniture-catalog.js';
import {createFirstBusinessStory,deriveOpeningReadiness} from './story-zero-rules.js';

const state=createStoryState({initialCash:30000,day:2});
const barPurchase=purchaseTableAsset(state,{id:'bar-1',definitionId:'dining.bar.basic',price:8000,day:2});
markTableForIndependentSeats(state.assets.find(a=>a.id==='bar-1'));
assert.equal(barPurchase.paid,8000);assert.equal(diningTableQuantity(state,{installedOnly:true}),0);assert.equal(diningSeatingSurfaceQuantity(state,{installedOnly:true}),1);assert(isDiningBarDefinition('dining.bar.basic'));assert(!isDiningTableDefinition('dining.bar.basic'));
const stool1=purchaseHighStool(state,{id:'stool-1',price:700,day:2}),stool2=purchaseHighStool(state,{id:'stool-2',price:700,day:2}),stool3=purchaseHighStool(state,{id:'stool-3',price:700,day:2});
assert.equal(stoolResaleQuote(stool3.asset,{baseResaleRate:.6}).salePrice,420);
assignStoredHighStool(state,'stool-1','bar-1');assignStoredHighStool(state,'stool-2','bar-1');assert.equal(assignedStoolsForBar(state,'bar-1').length,2);
const round=purchaseTableAsset(state,{id:'table-1',definitionId:'dining.table',price:6500,day:2});markTableForIndependentSeats(state.assets.find(a=>a.id==='table-1'));purchaseBasicChair(state,{id:'chair-1',price:500,day:2});
assert.throws(()=>assignStoredChair(state,'chair-1','bar-1'),/compatible seating surface/);assert.throws(()=>assignStoredHighStool(state,'stool-3','table-1'),/compatible seating surface/);
assert.equal(tableResaleQuote(state.assets.find(a=>a.id==='bar-1'),{baseResaleRate:.6}).salePrice,4800);
assert.equal(detachSeatsForSurface(state,state.assets.find(a=>a.id==='bar-1')).detached,2);assert.equal(stoolInventory(state).stored.length,3);
storeTableAsset(state,'bar-1',{minInstalled:1});assert.equal(tableAssetInventory(state).stored.some(a=>a.id==='bar-1'),true);installStoredTableAsset(state,'bar-1');assert.equal(tableAssetInventory(state).installed.some(a=>a.id==='bar-1'),true);

const config=JSON.parse(fs.readFileSync(new URL('./config/story-zero.json',import.meta.url),'utf8'));
const openingStory=createFirstBusinessStory({id:'bar-only',profileId:'p',name:'BAR ONLY',config});
purchaseTableAsset(openingStory.storyState,{id:'bar-only-asset',definitionId:'dining.bar.basic',price:8000,day:1});markTableForIndependentSeats(openingStory.storyState.assets.find(a=>a.id==='bar-only-asset'));
const tableReq=deriveOpeningReadiness(openingStory,config).requirements.find(r=>r.id==='asset.table');assert(tableReq&&!tableReq.satisfied&&tableReq.current===0,'bar does not satisfy required dining table');

const catalog=furnitureCatalog();assert(catalog.find(x=>x.definitionId==='dining.bar.basic')?.available);assert.equal(catalog.find(x=>x.definitionId==='dining.bar.basic')?.price,8000);assert(catalog.find(x=>x.definitionId==='dining.stool.high')?.available);assert.equal(catalog.find(x=>x.definitionId==='dining.stool.high')?.price,700);
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8'),html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
assert(app.includes("seatType=bar?'bar':'table'")||app.includes("table.seatType=bar?'bar':'table'"));assert(app.includes("shape:t.tableShape==='bar'?'line'"));assert(app.includes('purchaseStoryHighStoolInPreopen'));assert(app.includes('storyBarInstalledLimit()'));assert(hasAppModule(html)&&html.includes('id="opUnitsLabel"'));
console.log('furniture-bar-stool-smoke PASS');
