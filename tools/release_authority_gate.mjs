import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const git=(args,cwd)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const repo=git(['rev-parse','--show-toplevel'],process.cwd());
const prodBranch=process.env.RPM_PROD_BRANCH||'character/galaxy-modular-look-v1-prod';
const docroot=process.env.RPM_DOCROOT||'/home/seisxfbz/mapa.restaurantesenpuertomorelos.com';
const publicBase=(process.env.RPM_PUBLIC_URL||'').replace(/\/+$/,'');
const main=git(['rev-parse','main'],repo),prod=git(['rev-parse',prodBranch],repo);
assert.equal(main,prod,`release authority drift: main=${main.slice(0,7)} ${prodBranch}=${prod.slice(0,7)}`);
assert.equal(git(['status','--porcelain'],repo),'','main worktree must be clean');

const worktrees=git(['worktree','list','--porcelain'],repo).split(/\n\n+/).map(block=>Object.fromEntries(block.split('\n').map(line=>{const i=line.indexOf(' ');return i<0?[line,true]:[line.slice(0,i),line.slice(i+1)]})));
const prodWt=worktrees.find(w=>w.branch===`refs/heads/${prodBranch}`);
assert(prodWt?.worktree,`worktree for ${prodBranch} not found`);
assert.equal(git(['status','--porcelain'],prodWt.worktree),'',`${prodBranch} worktree must be clean`);
const files=['app.js','geo.js','game-timing.js','nim-game-motion.js','nim-studio.html','nim-studio.css','nim-studio.js','yum-kaax-room.js','assets/kaak-logo.png','yum-kaax-nim-wardrobe.js','yum-kaax-nim.js','character-assets/rpm/nim-canon-v5-game.glb','staff-assignment-engine.js','staff-roster-engine.js','staff-route-dispatch-engine.js','wall-bar-engine.js','seat-facing-engine.js','service-surface-engine.js','index.html','styles.css','.htaccess','config/story-zero.json','character-asset-pipeline.js','character-runtime.js','character-render-standard.js','character-visual-style.js','character-lab.html','character-lab.css','character-lab.js','character-costume-registry.js','character-costume-renderer.js','collectible-catalog.js','character-assets/rpm/galaxy-robot-v1-premium-base.glb','character-assets/rpm/galaxy-jaguar-v1-premium-costume.glb','character-assets/rpm/nim-base-v1.glb','character-assets/rpm/nim-base-v3.glb','character-assets/rpm/nim-base-v4.glb'];
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hashes={};
for(const file of files){
 const source=path.join(repo,file),deployed=path.join(docroot,file);
 assert(fs.existsSync(source),`source missing: ${file}`);
 assert(fs.existsSync(deployed),`docroot missing: ${file}`);
 const sourceSha=sha(source),docrootSha=sha(deployed);
 assert.equal(docrootSha,sourceSha,`docroot drift: ${file}`);
 hashes[file]={source:sourceSha,docroot:docrootSha};
}

const publicHashes={};
if(publicBase){
 for(const file of files.filter(file=>file!=='.htaccess')){
  const url=`${publicBase}/${file}?releaseAuthority=${Date.now()}`;
  const response=await fetch(url,{cache:'no-store'});
  assert.equal(response.status,200,`public HTTP ${response.status}: ${file}`);
  const body=Buffer.from(await response.arrayBuffer());
  const publicSha=crypto.createHash('sha256').update(body).digest('hex');
  assert.equal(publicSha,hashes[file].source,`public drift: ${file}`);
  publicHashes[file]=publicSha;
 }
}
console.log(JSON.stringify({
 ok:true,
 main,
 prodBranch,
 prod,
 prodWorktree:prodWt.worktree,
 docroot,
 publicBase:publicBase||null,
 files:Object.keys(hashes),
 publicFiles:Object.keys(publicHashes)
},null,2));
