import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const required=[
 "const TABLE_BUILD_BOUNDS={xMin:-3.35,xMax:3.35,zMin:-2.65,zMax:2.22}",
 'function layoutNavigationDiagnostics(',
 'function layoutHardEgressValid(',
 'function buildPlacementPolicy(',
 "warning:navigation.ok?null:'CIRCULACIÓN AJUSTADA'",
 "showCommandAck(policy.warning?'COLOCADA · PASO JUSTO':'COLOCADA'",
 "const physical=buildStaffAnchorValid(key,x,z,{navigation:false})",
 "warning=route.ok?null:'RUTA LIMITADA'"
];
for(const token of required)if(!app.includes(token))throw new Error(`soft-navigation integration missing: ${token}`);
if(app.includes("if(!layoutNavigationValid()){t.group.position.set(ox"))throw new Error('navigation still hard-blocks manual table placement');
if(app.includes("const basic=buildStaffAnchorValid(key,x,z,{navigation:true})"))throw new Error('staff navigation still hard-blocks home placement');
console.log('build-soft-navigation-smoke PASS');
