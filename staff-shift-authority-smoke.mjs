import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
function extract(name){
  const start=app.indexOf(`function ${name}(`);assert(start>=0,`${name} exists`);
  const brace=app.indexOf('{',start);let depth=0;
  for(let i=brace;i<app.length;i++){
    if(app[i]==='{')depth++;
    else if(app[i]==='}'&&--depth===0)return app.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const names=['staffRoleIdForUpgrade','staffShiftActive','upgradeIsOwned','setStaffShiftActive'];
const ctx={
  upgradeCatalog:{serviceBusser:{type:'staff',roleId:'busser'},portableTerminal:{type:'equipment'}},
  workers:{busser:{hired:false,mesh:{visible:false}}},
  ownedUpgrades:{serviceBusser:true,portableTerminal:true}
};
vm.runInNewContext(names.map(extract).join('\n')+'\nthis.api={staffShiftActive,upgradeIsOwned,setStaffShiftActive};',ctx);
assert.equal(ctx.api.upgradeIsOwned('serviceBusser',ctx.upgradeCatalog.serviceBusser),false,'legacy pseudo-asset does not activate staff');
assert.equal(ctx.api.upgradeIsOwned('portableTerminal',ctx.upgradeCatalog.portableTerminal),true,'equipment still uses owned asset authority');
assert.equal(ctx.api.setStaffShiftActive('serviceBusser',true,ctx.upgradeCatalog.serviceBusser),true);
assert.equal(ctx.workers.busser.hired,true,'worker roster becomes active');
assert.equal(ctx.workers.busser.mesh.visible,true,'active shift is visible');
assert.equal(ctx.api.upgradeIsOwned('serviceBusser',ctx.upgradeCatalog.serviceBusser),true,'management reads active shift from roster');
ctx.api.setStaffShiftActive('serviceBusser',false,ctx.upgradeCatalog.serviceBusser);
assert.equal(ctx.api.upgradeIsOwned('serviceBusser',ctx.upgradeCatalog.serviceBusser),false,'ended shift no longer looks purchased');
assert(!app.includes('function syncStaffHireFromUpgrades('),'legacy dual-authority sync removed');
assert(!app.includes('ownedUpgrades.serviceBusser'),'busser runtime no longer depends on pseudo-asset ownership');
assert(!app.includes('ownedUpgrades.serviceDishwasher'),'dishwasher runtime no longer depends on pseudo-asset ownership');
assert(app.includes("if(cfg?.type==='staff'){const roleId=staffRoleIdForUpgrade(key,cfg);if(!employeeRoles.has(roleId)&&workers[roleId])resetWorkerForShift(roleId);continue}"),'legacy staff asset migration only fills missing employee authority');
console.log('staff-shift-authority-smoke PASS');
