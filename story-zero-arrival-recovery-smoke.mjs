import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const recovery=/if\(interruptedRecovery\)\{clearStoryZeroSetupOperationalState\(\);rebuildRuntimeParties\(\);persistStoryAuthority\('story-zero-interrupted-day-recovered'\)/.test(app);
const openGuard=/function openPreparedDay\(\)\{[^}]*if\(!runtimeParties\.length&&customers\.every\(c=>c\.state==='notArrived'\)\)rebuildRuntimeParties\(\)/.test(app);
const baseline=/function activeArrivalSchedule\(\)\{return gameMode==='quick'\?[^:]+:ARRIVAL_SCHEDULE\}/.test(app);
if(!recovery||!openGuard||!baseline){console.error({recovery,openGuard,baseline});process.exit(1)}
console.log('story-zero-arrival-recovery-smoke PASS');
