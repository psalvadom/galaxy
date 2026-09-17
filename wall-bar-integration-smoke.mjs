import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const required=[
 "from './wall-bar-engine.js?v=4'",
 'function wallBarAttachmentFor(',
 'function applyRuntimeSurfaceSeatSemantics(',
 'function wallBarOpenLocalSign(',
 'resolveWallBarSeatSlots({mode:attachment.mode,assignedSlots})',
 'function resolveBuildTableCandidate(',
 'function buildSurfaceBounds(',
 'boundsOverlap(a,o,.02)',
 'resolveBuildTableCandidate(buildDrag.index,p.x,p.z)',
 'const candidate=resolveBuildTableCandidate(index,x,z)',
 "wallAttachment.mode==='wall'",
 'wallBarServicePoint({x:table.group.position.x',
 'window.__rpmxWallBarDebug='
];
for(const token of required)if(!app.includes(token))throw new Error(`wall-bar integration missing: ${token}`);
if(app.includes('function buildSurfaceHalfExtents('))throw new Error('legacy symmetric bar footprint still authoritative');
console.log('wall-bar-integration-smoke PASS');
