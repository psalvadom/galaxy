import assert from 'node:assert/strict';
import * as THREE from './vendor/three.module.js';
import {renderCharacterCostume} from './character-costume-renderer.js?v=7';
const root=new THREE.Group();root.userData.characterPremiumBase=false;
for(const name of ['robot-head-shell','robot-hand-left','robot-hand-right','robot-foot-shell-left','robot-foot-shell-right','robot-sole-left','robot-sole-right']){
  const node=new THREE.Object3D();node.name=name;node.visible=true;root.add(node);
}
const refs={};for(const name of ['headGroup','costumeHeadGroup','costumeTorsoGroup','costumeHandLeftGroup','costumeHandRightGroup','costumeLegLeftGroup','costumeLegRightGroup','costumePropLeftGroup'])refs[name]=new THREE.Group();
for(const group of Object.values(refs))root.add(group);
renderCharacterCostume(root,refs,'costume.jaguar-warrior.v1');
assert.equal(root.userData.characterJaguarBaseOwnedHidden,true);assert.equal(root.getObjectByName('robot-head-shell').visible,false);
renderCharacterCostume(root,refs,'costume.none');
assert.equal(root.userData.characterJaguarBaseOwnedHidden,false);assert.equal(root.getObjectByName('robot-head-shell').visible,true);
console.log('character-jaguar-base-ownership-smoke PASS',JSON.stringify({ownedParts:7,restore:true}));
