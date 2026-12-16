import {hasAppModule} from './tools/asset-versions.mjs';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const checks={
 helper:app.includes('function recoverInterruptedStoryZeroCheckpoint(story)'),
 detectsOpenUnclosed:app.includes("business.dayClosed===true||business.dayPreparing===true"),
 recoveryReason:app.includes("reason:'live-runtime-not-persisted'"),
 noResetDayState:/if\(interruptedRecovery\)\{clearStoryZeroSetupOperationalState\(\);rebuildRuntimeParties\(\);persistStoryAuthority/.test(app),
 noDuplicateShift:!(/if\(interruptedRecovery\)[^{]*\{[^}]*resetDayState\(/s.test(app)),
 persisted:app.includes("persistStoryAuthority('story-zero-interrupted-day-recovered')"),
 preopenCopy:app.includes("'DÍA RECUPERADO'"),
 appModule:hasAppModule(html)
};
if(!Object.values(checks).every(Boolean)){console.error(checks);process.exit(1)}
console.log('story-zero-interrupted-day-recovery-smoke PASS',JSON.stringify(checks));
