import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const required=['finishOwnerJob','updateGuestSeatingTransit','explainSeatBlock'];
for(const name of required){
  if(!new RegExp(`\\bfunction\\s+${name}\\s*\\(`).test(app)) throw new Error(`missing runtime definition: ${name}`);
}
if(!app.includes("if(c.state==='toTable')updateGuestSeatingTransit(c,i,dt)")) throw new Error('seating transit caller missing');
if(!app.includes("if(!seat.available){explainSeatBlock(tableIndex,seat);return false}")) throw new Error('seat block caller missing');
if(!app.includes("finishOwnerJob('Descanso terminado.')")) throw new Error('owner completion caller missing');
const diff=execFileSync('git',['diff','70e81b0','bb0a86c','--','app.js'],{encoding:'utf8'});
const removed=[...diff.matchAll(/^-\s*function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m=>m[1]);
const stillMissing=removed.filter(name=>!new RegExp(`\\bfunction\\s+${name}\\s*\\(`).test(app) && new RegExp(`\\b${name}\\s*\\(`).test(app));
if(stillMissing.length) throw new Error(`integration left called functions undefined: ${stillMissing.join(', ')}`);
console.log('shared-bar-integration-symbol-smoke PASS');
