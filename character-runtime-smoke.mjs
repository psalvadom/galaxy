import assert from 'node:assert/strict';
import * as THREE from './vendor/three.module.js';
import {generateCharacterDNA,CHARACTER_FEATURE_KEY,CHARACTER_TARGET_KEY} from './character-contracts.js';
import {CHARACTER_ACTIVE_PROVIDER_KEY} from './character-system.js';
import {CHARACTER_TARGETS_KEY} from './character-targeting.js';
import {characterRuntimeDiagnostics,disposeExperimentalCharacter,mountExperimentalCharacter,tickCharacterVisualRuntime,updateExperimentalCharacter} from './character-runtime.js';

const storageFor=(feature,target,provider=null,targets=null)=>{
  const values=new Map([[CHARACTER_FEATURE_KEY,feature],[CHARACTER_TARGET_KEY,target]]);
  if(provider)values.set(CHARACTER_ACTIVE_PROVIDER_KEY,provider);
  if(targets)values.set(CHARACTER_TARGETS_KEY,JSON.stringify(targets));
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
};
const actor=()=>{
  const root=new THREE.Group(),body=new THREE.Object3D(),head=new THREE.Object3D();
  root.add(body,head);root.userData.primitiveVisualNodes=[body,head];return {root,body,head};
};
const dna=generateCharacterDNA('42');
let mountCount=0,tickCount=0,updateCount=0,disposeCount=0;
const fakeAdapter={contractVersion:1,mode:'humanoid',async mount(input){mountCount++;return {input,instance:{animation:'idle'}}},update(handle,input){updateCount++;handle.input={...handle.input,...input}},tick(){tickCount++},dispose(){disposeCount++}};

const a=actor();
const stateA=await mountExperimentalCharacter({actorRoot:a.root,characterId:'cook',dna,storage:storageFor('false','cook'),adapter:fakeAdapter});
assert.equal(stateA.mode,'primitive');assert.equal(a.body.visible,true);
const b=actor();
const stateB=await mountExperimentalCharacter({actorRoot:b.root,characterId:'cook',dna,storage:storageFor('true','waiter'),adapter:fakeAdapter});
assert.equal(stateB.mode,'primitive');assert.equal(b.body.visible,true);
const c=actor();
const stateC=await mountExperimentalCharacter({actorRoot:c.root,characterId:'cook',dna,storage:storageFor('true','cook'),adapter:null});
assert.equal(stateC.mode,'primitive');assert.equal(c.body.visible,true);
const d=actor();
const stateD=await mountExperimentalCharacter({actorRoot:d.root,characterId:'cook',dna,storage:storageFor('true','cook'),adapter:fakeAdapter,presentation:{roleId:'cook',activity:'idle'}});
assert.equal(stateD.mode,'humanoid');assert.equal(stateD.presentation.costumeId,'costume.jaguar-warrior.v1');assert.equal(d.body.visible,false);assert.equal(d.head.visible,false);assert.equal(mountCount,1);
tickCharacterVisualRuntime(.016);assert.equal(tickCount,1);
updateExperimentalCharacter(stateD,{presentation:{roleId:'cook',activity:'interact'}});assert.equal(updateCount,1);assert.equal(stateD.presentation.costumeId,'costume.jaguar-warrior.v1');
assert.equal(characterRuntimeDiagnostics()[0].characterId,'cook');
assert.equal(disposeExperimentalCharacter(stateD),true);assert.equal(d.body.visible,true);assert.equal(disposeCount,1);

const multi=actor();
const stateMulti=await mountExperimentalCharacter({actorRoot:multi.root,characterId:'waiter',dna,storage:storageFor('true','cook','kenney',['cook','waiter']),adapter:fakeAdapter,presentation:{roleId:'waiter',uniformId:'waiter-v1',activity:'walk',propActivity:'interact',emotion:'NEUTRAL',emotionLevel:2}});
assert.equal(stateMulti.mode,'humanoid');assert.equal(multi.body.visible,false);
assert.equal(stateMulti.presentation.propActivity,'interact');assert.equal(stateMulti.presentation.emotionLevel,2);
assert.equal(disposeExperimentalCharacter(stateMulti),true);assert.equal(multi.body.visible,true);

const throwing={contractVersion:1,mode:'humanoid',async mount(){throw new Error('expected mount failure')},update(){},dispose(){}};
const e=actor();
const stateE=await mountExperimentalCharacter({actorRoot:e.root,characterId:'cook',dna,storage:storageFor('true','cook'),adapter:throwing});
assert.equal(stateE.mode,'primitive');assert.equal(stateE.reason,'humanoid-mount-failed');assert.equal(e.body.visible,true);

let fallbackMounts=0;
const qFail={providerId:'quaternius',contractVersion:1,mode:'humanoid',async mount(){throw new Error('expected quaternius failure')},update(){},dispose(){}};
const kFallback={providerId:'kenney',contractVersion:1,mode:'humanoid',async mount(input){fallbackMounts++;return {input,instance:{animation:'idle'}}},update(){},tick(){},dispose(){}};
const f=actor();
const stateF=await mountExperimentalCharacter({actorRoot:f.root,characterId:'cook',dna,storage:storageFor('true','cook','quaternius'),adapters:{quaternius:qFail,kenney:kFallback},presentation:{roleId:'cook',activity:'idle'}});
assert.equal(stateF.mode,'humanoid');assert.equal(stateF.providerRequested,'quaternius');assert.equal(stateF.providerResolved,'kenney');assert.equal(stateF.fallbackFrom,'quaternius');assert.equal(stateF.reason,'provider-fallback');assert.equal(fallbackMounts,1);assert.equal(f.body.visible,false);
assert.equal(disposeExperimentalCharacter(stateF),true);assert.equal(f.body.visible,true);

console.log(JSON.stringify({ok:true,matrix:{off:'primitive',targetMismatch:'primitive',unavailable:'primitive',available:'humanoid',failureFallback:'primitive',providerFallback:'quaternius->kenney'},tick:true,primitiveRestore:true}));
