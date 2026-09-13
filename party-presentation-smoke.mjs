import assert from 'node:assert/strict';
import {partyBadge,tablePartySuffix,kdsPartyPresentation} from './party-presentation-engine.js';
assert.equal(partyBadge({size:4,selected:true}),'PARTY ×4 · MESA');
assert.equal(tablePartySuffix(1),'');
assert.equal(tablePartySuffix(3),' ×3');
const k=kdsPartyPresentation({tableIndex:1,partySize:4,status:'cooking',productionUnits:4,serviceUnits:4,order:{items:[{name:'PASTA',qty:1},{name:'TACOS',qty:1},{name:'PASTA',qty:1},{name:'ENSALADA',qty:1}]}});
assert.deepEqual(k,{title:'M2 · ×4',status:'COCINANDO · 4',detail:'2 PASTA · TACOS · ENSALADA',partySize:4,units:4});
console.log(JSON.stringify({ok:true,kds:k}));
