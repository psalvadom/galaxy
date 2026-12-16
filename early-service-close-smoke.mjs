import {hasAppModule} from './tools/asset-versions.mjs';
import fs from 'node:fs';
import {deriveEarlyServiceClosePlan,effectiveCloseCustomerCount} from './early-service-close-engine.js';

const parties=[
 {id:'future',sourceCustomerIndexes:[0,1]},
 {id:'waiting',sourceCustomerIndexes:[2,3]},
 {id:'served',sourceCustomerIndexes:[4]}
];
const states=['notArrived','notArrived','waiting','waiting','done'];
const plan=deriveEarlyServiceClosePlan({parties,customerStates:states});
if(plan.closedPartyCount!==1||plan.closedCustomerCount!==2)throw new Error('future arrivals plan mismatch');
if(plan.closedPartyIds[0]!=='future'||plan.closedCustomerIndexes.join(',')!=='0,1')throw new Error('wrong party closed');
const after=['closedBeforeArrival','closedBeforeArrival','done','lost','done'];
if(effectiveCloseCustomerCount(after)!==3)throw new Error('effective close population mismatch');

const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const checks={
 control:html.includes('id="closeServiceBtn"')&&html.includes('CERRAR SERVICIO'),
 cache:hasAppModule(html),
 sharedClose:app.includes("function closeServiceForDay(reason='scheduled')"),
 early:app.includes("closeServiceForDay('early')"),
 scheduled:app.includes("closeServiceForDay('scheduled')"),
 futureTerminal:app.includes("c.state='closedBeforeArrival'"),
 resolved:app.includes("c.state==='closedBeforeArrival'"),
 noLostInflation:!app.match(/closedBeforeArrival[^\n]{0,240}lostCount\+\+/),
 effectivePopulation:app.includes('effectiveCloseCustomerCount(customers.map(c=>c.state))'),
 summary:app.includes("c.serviceClose?.reason==='early'")
};
if(!Object.values(checks).every(Boolean)){console.error(checks);process.exit(1)}
console.log('early-service-close-smoke PASS',JSON.stringify({plan,checks}));
