import * as THREE from './vendor/three.module.js';
import {CHARACTER_FEATURE_KEY,CHARACTER_TARGET_KEY,CHARACTER_TRAITS,customizeCharacterDNA,generateCharacterDNA} from './character-contracts.js';
import {GALAXY_PREMIUM_BASE_FEATURE_KEY,galaxyPremiumBaseEnabled,applyHumanoidDNA as applyKenneyDNA,applyHumanoidPresentation as applyKenneyPresentation,createHumanoidInstance as createKenneyInstance,createRPMBaseInstance,createRPMCandidateInstance,createGalaxyRobotInstance,createNimInstance,createNimCanonInstance} from './character-asset-pipeline.js?v=48';
import {characterRenderDiagnostics,configureCharacterKeyLight,configureCharacterRenderer,configureCharacterShadowReceiver} from './character-render-standard.js?v=1';
import {applyQuaterniusCookDNA,applyQuaterniusCookPresentation,createQuaterniusCookCapableInstance} from './character-outfit-quaternius.js';
import {presentationForPresetId} from './character-presentation-presets.js?v=7';
import {CHARACTER_CAST,CHARACTER_CAST_BASE_OVERRIDES,CHARACTER_CAST_BASE_SEED} from './character-cast.js?v=3';
import {loadCharacterLabState,randomizeCharacterDNA,saveActiveCharacterDNA,saveActiveCharacterVisualProvider,saveCharacterLabState} from './character-system.js?v=5';
import {clearCharacterTargets,saveCharacterTargets} from './character-targeting.js?v=1';
import {CHARACTER_CANONICAL_BODY_OVERRIDES,CHARACTER_LOOK_SLOTS,resolveCharacterLook} from './character-look.js?v=1';
import {collectibleCatalog} from './collectible-catalog.js?v=1';
import {CHARACTER_COSTUME_NONE,characterCostumeDefinition,defaultCharacterCostumeInventory,equipCharacterCostume,loadCharacterCostumeInventory,saveCharacterCostumeInventory} from './character-costume-registry.js?v=1';
import {applyAuthoredPresentation,authoredPresentationOptions,loadAuthoredCharacterManifest} from './character-authored-library.js?v=4';

const RPM_MASTER_REFERENCE_URL=new URL('./character-assets/rpm/master-reference/rpm-character-master-reference-v1.json',import.meta.url).href;
let rpmMasterReferencePromise=null;
const loadRPMMasterReference=()=>rpmMasterReferencePromise??=(fetch(RPM_MASTER_REFERENCE_URL,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(`RPM master reference HTTP ${r.status}`);return r.json()}));
const $=id=>document.getElementById(id);
const canvas=$('characterCanvas'),controls=$('traitControls'),lookControls=$('lookControls'),status=$('labStatus');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
configureCharacterRenderer(renderer);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x071820);
const camera=new THREE.PerspectiveCamera(36,1,.025,40);
const stage=new THREE.Group();scene.add(stage);
const characterPivot=new THREE.Group();stage.add(characterPivot);
const castPivot=new THREE.Group();castPivot.visible=false;stage.add(castPivot);
scene.add(new THREE.HemisphereLight(0xcaf5ff,0x263327,2.1));
const sun=new THREE.DirectionalLight(0xffe6b8,3.1);sun.position.set(3,5,4);configureCharacterKeyLight(sun,{lab:true});scene.add(sun);
const rim=new THREE.DirectionalLight(0x4eb6df,1.4);rim.position.set(-4,2,-3);scene.add(rim);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(7.1,5.7),new THREE.MeshStandardMaterial({color:0x17383b,roughness:1}));
floor.rotation.x=-Math.PI/2;configureCharacterShadowReceiver(floor);stage.add(floor);
const grid=new THREE.GridHelper(7.1,14,0x4b7778,0x21494a);grid.position.y=.002;stage.add(grid);
const table=new THREE.Mesh(new THREE.BoxGeometry(1.35,.08,.8),new THREE.MeshStandardMaterial({color:0x8f6846,roughness:.9}));
table.position.set(-1.35,.76,.6);stage.add(table);
const legA=new THREE.Mesh(new THREE.BoxGeometry(.09,.72,.09),new THREE.MeshStandardMaterial({color:0x415153,roughness:.95}));
const legB=legA.clone();legA.position.set(-1.85,.38,.6);legB.position.set(-.85,.38,.6);stage.add(legA,legB);
const premiumBaseRequested=galaxyPremiumBaseEnabled(localStorage,location.search);
const labUrlFor=(nextAsset,nextPresentation)=>{const q=new URLSearchParams(location.search);q.set('asset',nextAsset);q.set('presentation',nextPresentation);return `${location.pathname}?${q.toString()}`};
const assetProviders=Object.freeze({
  quaternius:{label:'QUATERNIUS MODULAR',badge:'QUATERNIUS · CC0',create:createQuaterniusCookCapableInstance,apply:applyQuaterniusCookDNA,present:applyQuaterniusCookPresentation,runtimeReady:true},
  kenney:{label:'KENNEY MINI',badge:'KENNEY · CC0',create:createKenneyInstance,apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:true},
  rpm:{label:'RPM BASE v3.2',badge:'RPM · ORIGINAL',create:createRPMBaseInstance,apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:false},
  rpm33:{label:'RPM BASE v3.3 · CANDIDATO',badge:'RPM · FIELD TEST',create:createRPMCandidateInstance,apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:true},
  rpm34:{label:'GALAXY ROBOT v1 · PROTOTIPO',badge:'ROBOT · FIELD TEST',create:options=>createGalaxyRobotInstance({...options,premiumBase:premiumBaseRequested,storage:localStorage}),apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:true},
  nim:{label:'NIM Organic v4',badge:'NIM · RUNTIME V1',create:createNimInstance,apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:true},
  nimcanon:{label:'NIM Canon v1 · runtime candidate',badge:'NIM · CANON V1',create:createNimCanonInstance,apply:applyKenneyDNA,present:applyKenneyPresentation,runtimeReady:false}
});
const isNimFamily=id=>id==='nim'||id==='nimcanon';
const isRPMAsset=id=>id==='rpm'||id==='rpm33'||id==='rpm34'||isNimFamily(id);
const requestedAsset=new URLSearchParams(location.search).get('asset');
let assetId=assetProviders[requestedAsset]?requestedAsset:'kenney';
const PRESENTATION_IDS=new Set(['base','cook-v4','waiter-v1','busser-v1','dishwasher-v1']);
const requestedPresentation=new URLSearchParams(location.search).get('presentation');
let presentationId=PRESENTATION_IDS.has(requestedPresentation)?requestedPresentation:(isNimFamily(requestedAsset)&&requestedPresentation?requestedPresentation:'cook-v4');
let dna=generateCharacterDNA('42'),locks=new Set(),instance=null,castInstances=[],view='studio',mountToken=0,look=resolveCharacterLook(presentationId);
let costumeInventory=loadCharacterCostumeInventory(localStorage);
let authoredManifest=null,labInitStage='boot';
const COSTUME_ICONS=Object.freeze({jaguar:'JAG',eagle:'AGU',explorer:'EXP',merchant:'MER',dancer:'DAN',gatherer:'REC'});
const STUDIO_ANGLES=Object.freeze({front:0,threeQuarter:.72,side:Math.PI/2,back:Math.PI});
const CAST_PHASE_OFFSETS=Object.freeze([0,.19,.37,.56]);
let studioYaw=STUDIO_ANGLES.threeQuarter,lastFrame=performance.now(),dragging=false,lastX=0;

function setStatus(message,kind='ok'){
  status.textContent=message;status.dataset.kind=kind;
}
function currentProvider(){return assetProviders[assetId]}
const EMOTION_LEVEL_BY_ID=Object.freeze({FELIZ:3,NEUTRAL:2,MOLESTO:1});
function emotionSelection(member=null){
  const selected=$('emotionSelect')?.value||'FELIZ';
  if(selected==='MIXTO'&&member?.previewEmotion)return member.previewEmotion;
  const emotion=selected==='MIXTO'?'NEUTRAL':selected;return {emotion,level:EMOTION_LEVEL_BY_ID[emotion]??2};
}
function canonicalLabDNA(input){return ['rpm33','rpm34'].includes(assetId)?customizeCharacterDNA(input,CHARACTER_CANONICAL_BODY_OVERRIDES):input}
function currentPresentation(){
  const activity=$('animationSelect').value||'idle',{emotion,level}=emotionSelection();
  if(assetId==='quaternius')return presentationId==='base'?{activity,emotion,emotionLevel:level}:{roleId:'cook',uniformId:'cook',activity,emotion,emotionLevel:level};
  const providerPresentationId=isNimFamily(assetId)&&authoredPresentationKnown(presentationId)&&presentationId!=='base'?'base':presentationId;
  const presentation=presentationForPresetId(providerPresentationId,activity,emotion,level),propActivity=$('propActivitySelect')?.value||'auto';
  if(presentationId==='waiter-v1'&&propActivity!=='auto')presentation.propActivity=propActivity;
  if(['rpm33','rpm34'].includes(assetId))presentation.look=look;
  if(assetId==='rpm34'&&view!=='cast')presentation.costumeId=costumeInventory.equippedCostumeId||CHARACTER_COSTUME_NONE;
  return presentation;
}
function syncAuthoredPresentationOptions(){
  const select=$('presentationSelect');if(!select)return;
  for(const option of [...select.querySelectorAll('option[data-authored="1"]')])option.remove();
  if(!isNimFamily(assetId)||!authoredManifest)return;
  for(const entry of authoredPresentationOptions(authoredManifest)){
    if(entry.id==='base'||PRESENTATION_IDS.has(entry.id))continue;
    const option=document.createElement('option');option.value=entry.id;option.textContent=entry.label;option.dataset.authored='1';select.append(option);
  }
}
function authoredPresentationKnown(id){return !!authoredManifest?.presentations?.[id]}
async function refreshAuthoredManifest(){
  authoredManifest=await loadAuthoredCharacterManifest('nim',{refresh:true});
  syncAuthoredPresentationOptions();
  return authoredManifest;
}
function updateAssetMeta(){
  syncAuthoredPresentationOptions();
  const provider=currentProvider();
  if(assetId==='quaternius'&&!['base','cook-v4'].includes(presentationId))presentationId='cook-v4';
  if(isNimFamily(assetId)&&presentationId!=='base'&&!authoredPresentationKnown(presentationId))presentationId='base';
  const premium=assetId==='rpm34'&&premiumBaseRequested;$('assetSelect').value=assetId;$('presentationSelect').value=presentationId;$('assetName').textContent=premium?'GALAXY ROBOT v1 · PREMIUM BASE':provider.label;$('assetBadge').textContent=premium?'ROBOT · PREMIUM BETA':provider.badge;
  for(const option of $('presentationSelect').options)option.disabled=isNimFamily(assetId)?(option.value!=='base'&&!authoredPresentationKnown(option.value)):assetId==='quaternius'&&!['base','cook-v4'].includes(option.value);
  const singleRuntimeReady=provider.runtimeReady&&((assetId==='kenney'&&presentationId==='cook-v4')||['rpm33','rpm34','nim'].includes(assetId));$('activeBtn').disabled=!singleRuntimeReady;$('activeBtn').title=singleRuntimeReady?'Activar este avatar en el cocinero experimental':'Este preset permanece sólo en Character Lab';
  if($('castViewBtn')){$('castViewBtn').disabled=isNimFamily(assetId);$('castViewBtn').title=isNimFamily(assetId)?'NIM Cast se habilita después del fit de disfraces':''}
  if($('activeDuoBtn'))$('activeDuoBtn').disabled=!provider.runtimeReady;
  if($('activeDuoBtn'))$('activeDuoBtn').textContent=assetId==='rpm34'?'PROBAR EQUIPO ROBOT':assetId==='rpm33'?'PROBAR EQUIPO GALAXY':assetId==='nim'?'PROBAR EQUIPO NIM':'PROBAR COCINERO + MESERO';
  if($('propActivitySelect'))$('propActivitySelect').disabled=!['kenney','rpm','rpm33','rpm34'].includes(assetId)||presentationId!=='waiter-v1'||view==='cast';
}
function applyView(){
  $('studioViewBtn').classList.toggle('active',view==='studio');
  $('gameViewBtn').classList.toggle('active',view==='game');
  $('castViewBtn')?.classList.toggle('active',view==='cast');
  characterPivot.visible=view!=='cast';castPivot.visible=view==='cast';$('castLegend').hidden=view!=='cast';const showReference=view==='game'||(view==='studio'&&!isRPMAsset(assetId));table.visible=showReference;legA.visible=showReference;legB.visible=showReference;
  $('viewBadge').textContent=view==='game'?'GAME VIEW · CÁMARA REAL':view==='cast'?'CAST VIEW · MISMA FIGURA · 4 UNIFORMES':'STUDIO VIEW';
  if(view==='game'){
    const theta=-1.05,phi=.92,radius=7.15,target=new THREE.Vector3(0,.50,.14);
    camera.fov=47;camera.position.set(target.x+radius*Math.sin(phi)*Math.cos(theta),target.y+radius*Math.cos(phi),target.z+radius*Math.sin(phi)*Math.sin(theta));camera.lookAt(target);
    characterPivot.rotation.y=0;
  }else if(view==='cast'){
    camera.fov=36;camera.position.set(0,.92,2.75);camera.lookAt(0,.46,0);castPivot.rotation.y=studioYaw;
  }else{
    camera.fov=36;
    if(assetId==='quaternius'){camera.position.set(2.8,1.35,3.35);camera.lookAt(0,.92,0)}
    else if(isNimFamily(assetId)){camera.position.set(0,.74,1.30);camera.lookAt(0,.31,0)}
    else if(isRPMAsset(assetId)){camera.position.set(0,.98,1.78);camera.lookAt(0,.39,0)}
    else{camera.position.set(1.7,1.08,1.95);camera.lookAt(0,.43,0)}
    characterPivot.rotation.y=studioYaw;
  }
  camera.updateProjectionMatrix();
}
function refreshMeta(){
  $('dnaType').textContent=dna.origin.toUpperCase();
  $('dnaSeed').textContent=dna.seed??'CUSTOM';
  $('dnaOutput').textContent=JSON.stringify(dna,null,2);
}
function traitControl(key,spec){
  const row=document.createElement('div');row.className='traitRow';row.dataset.trait=key;
  const top=document.createElement('div');top.className='traitTop';
  const label=document.createElement('label');label.textContent=spec.label;
  const lock=document.createElement('label');lock.className='traitLock';lock.innerHTML=`<input type="checkbox" data-lock="${key}"> BLOQ`;
  top.append(label,lock);row.append(top);
  let input;
  if(spec.type==='range'){
    input=document.createElement('input');input.type='range';input.min=spec.min;input.max=spec.max;input.step=spec.step;
    const value=document.createElement('output');value.className='traitValue';row.append(input,value);
    input.addEventListener('input',()=>{value.value=Number(input.value).toFixed(2);updateTrait(key,Number(input.value))});
  }else{
    input=document.createElement('select');for(const option of spec.values){const el=document.createElement('option');el.value=option;el.textContent=option.startsWith('#')?option:option.toUpperCase();input.append(el)}
    input.addEventListener('change',()=>updateTrait(key,input.value));row.append(input);
  }
  input.dataset.traitInput=key;lock.querySelector('input').addEventListener('change',event=>{event.target.checked?locks.add(key):locks.delete(key)});
  return row;
}
function buildControls(){
  const visible=assetId==='rpm33'?new Set(['skin','hairColor']):['rpm34','nim','nimcanon'].includes(assetId)?new Set():null;controls.replaceChildren();for(const [key,spec] of Object.entries(CHARACTER_TRAITS)){if(visible&&!visible.has(key))continue;controls.append(traitControl(key,spec))}syncControls();
}
function buildLookControls(){
  if(!lookControls)return;const modular=['rpm33','rpm34'].includes(assetId);lookControls.hidden=!modular;lookControls.replaceChildren();if(!modular)return;
  if(assetId==='rpm34'){
    const label=document.createElement('label');label.className='lookField';const span=document.createElement('span');span.textContent='DISFRAZ';const select=document.createElement('select');select.dataset.costumeSelect='1';
    const none=document.createElement('option');none.value=CHARACTER_COSTUME_NONE;none.textContent='Sin disfraz';select.append(none);
    for(const entry of collectibleCatalog({type:'costume'})){const def=characterCostumeDefinition(entry.id),option=document.createElement('option');option.value=entry.id;option.textContent=entry.name+(def.renderable?'':' · próximamente');option.disabled=!costumeInventory.ownedIds.includes(entry.id)||!costumeInventory.unlockedIds.includes(entry.id)||!def.renderable;select.append(option)}
    select.value=costumeInventory.equippedCostumeId||CHARACTER_COSTUME_NONE;select.addEventListener('change',()=>setEquippedCostume(select.value));label.append(span,select);lookControls.append(label);
  }
  const labels={hairId:'CABELLO',headwearId:'GORRO',topId:'PRENDA',apronId:'MANDIL',accessoryId:'ACCESORIO',glovesId:'GUANTES'};
  for(const [slot,registry] of Object.entries(CHARACTER_LOOK_SLOTS)){if(assetId==='rpm34'&&slot==='hairId')continue;const label=document.createElement('label');label.className='lookField';const span=document.createElement('span');span.textContent=labels[slot]||slot;const select=document.createElement('select');select.dataset.lookSlot=slot;for(const module of Object.values(registry)){const option=document.createElement('option');option.value=module.id;option.textContent=module.label;select.append(option)}select.value=look[slot];const hiddenByCostume=assetId==='rpm34'&&characterCostumeDefinition(costumeInventory.equippedCostumeId).hideBaseParts?.includes(slot==='headwearId'?'headwear':'');if(hiddenByCostume){select.disabled=true;span.textContent=(labels[slot]||slot)+' · OCULTO'}select.addEventListener('change',()=>updateLook(slot,select.value));label.append(span,select);lookControls.append(label)}
}
function syncLookControls(){if(!lookControls||!['rpm33','rpm34'].includes(assetId))return;for(const input of lookControls.querySelectorAll('[data-look-slot]'))input.value=look[input.dataset.lookSlot]||'';const costumeSelect=lookControls.querySelector('[data-costume-select]');if(costumeSelect)costumeSelect.value=costumeInventory.equippedCostumeId||CHARACTER_COSTUME_NONE}
function updateLook(slot,value){try{look=resolveCharacterLook(presentationId,{...look,[slot]:value});syncLookControls();currentProvider().present(instance,currentPresentation());setStatus(`Caracterización · ${slot} → ${value}`)}catch(error){setStatus(error.message,'error')}}
function renderCostumeGallery(){
  const panel=$('costumeGalleryPanel'),gallery=$('costumeGallery');if(!panel||!gallery)return;panel.hidden=assetId!=='rpm34';
  const owned=new Set(costumeInventory.ownedIds),unlocked=new Set(costumeInventory.unlockedIds),equipped=costumeInventory.equippedCostumeId;
  $('costumeOwnershipSummary').textContent=`${owned.size} EN INVENTARIO`;
  gallery.replaceChildren();
  for(const entry of collectibleCatalog({type:'costume'})){
    const def=characterCostumeDefinition(entry.id),available=owned.has(entry.id)&&unlocked.has(entry.id)&&def.renderable,active=equipped===entry.id;
    const button=document.createElement('button');button.type='button';button.className=`costumeCard${active?' active':''}${available?'':' locked'}`;button.dataset.costumeId=entry.id;button.setAttribute('aria-pressed',String(active));
    const thumb=document.createElement('span');thumb.className='costumeThumb';thumb.dataset.kind=entry.thumbnail||'default';const mark=document.createElement('span');mark.className='costumeThumbMark';mark.dataset.label=COSTUME_ICONS[entry.thumbnail]||'COL';thumb.append(mark);
    const state=document.createElement('span');state.className='costumeState';state.textContent=active?'EN USO':entry.status==='coming_soon'?'PRÓXIMAMENTE':available?'DISPONIBLE':'BLOQUEADO';thumb.append(state);
    const copy=document.createElement('span');copy.className='costumeCardCopy';const title=document.createElement('b');title.textContent=entry.name;const rarity=document.createElement('small');rarity.className=`rarity-${entry.rarity}`;rarity.textContent=entry.rarity.toUpperCase();copy.append(title,rarity);button.append(thumb,copy);
    button.addEventListener('click',()=>setEquippedCostume(entry.id));gallery.append(button);
  }
}
function setEquippedCostume(id){
  try{
    const entry=id===CHARACTER_COSTUME_NONE?null:collectibleCatalog({type:'costume'}).find(item=>item.id===id),def=characterCostumeDefinition(id);
    if(entry?.status==='coming_soon')throw new Error('Este disfraz está marcado como próximamente');
    costumeInventory=equipCharacterCostume(costumeInventory,id);costumeInventory=saveCharacterCostumeInventory(localStorage,costumeInventory);
    buildLookControls();renderCostumeGallery();if(assetId==='rpm34'&&instance)currentProvider().present(instance,currentPresentation());
    setStatus(id===CHARACTER_COSTUME_NONE?'Disfraz retirado':`${def.label} equipado · mismo Galaxy Robot`);
  }catch(error){setStatus(error.message,'error');renderCostumeGallery()}
}
function syncControls(){
  for(const [key,spec] of Object.entries(CHARACTER_TRAITS)){
    const input=controls.querySelector(`[data-trait-input="${key}"]`),lock=controls.querySelector(`[data-lock="${key}"]`);if(!input)continue;
    input.value=dna.traits[key];if(lock)lock.checked=locks.has(key);
    if(spec.type==='range'){const out=input.parentElement.querySelector('.traitValue');if(out)out.value=Number(dna.traits[key]).toFixed(2)}
  }
}
function setDNA(next,{message='DNA actualizado'}={}){
  dna=canonicalLabDNA(next);currentProvider().apply(instance,dna);currentProvider().present(instance,currentPresentation());syncControls();refreshMeta();setStatus(message);
}
function updateTrait(key,value){
  try{setDNA(customizeCharacterDNA(dna,{[key]:value}),{message:`${CHARACTER_TRAITS[key].label} actualizado`})}
  catch(error){setStatus(error.message,'error')}
}
function disposeCast(){
  for(const entry of castInstances){entry.instance?.mixer?.stopAllAction?.();entry.instance?.root?.removeFromParent?.()}
  castInstances=[];castPivot.clear();$('castLegend').replaceChildren();
}
async function mountCast(){
  const token=++mountToken;disposeCast();$('loadingState').hidden=false;$('loadingState').textContent='CARGANDO ELENCO…';
  const activity=$('animationSelect').value||'idle',provider=currentProvider(),spacing=isRPMAsset(assetId)?.46:.58;
  const sharedCastDNA=customizeCharacterDNA(generateCharacterDNA(CHARACTER_CAST_BASE_SEED),CHARACTER_CAST_BASE_OVERRIDES);
  for(let i=0;i<CHARACTER_CAST.length;i++){
    const member=CHARACTER_CAST[i],castDNA=sharedCastDNA,emotionState=emotionSelection(member),presentation=presentationForPresetId(member.presentationId,activity,emotionState.emotion,emotionState.level);if(['rpm33','rpm34'].includes(assetId))presentation.look=resolveCharacterLook(member.presentationId);
    const castInstance=await provider.create({dna:castDNA,presentation});
    if(token!==mountToken){castInstance.mixer?.stopAllAction?.();castInstance.root?.removeFromParent?.();return}
    castInstance.root.position.set((i-(CHARACTER_CAST.length-1)/2)*spacing,0,0);castInstance.play(activity);
    const phaseOffset=activity==='idle'?0:CAST_PHASE_OFFSETS[i]||0;if(phaseOffset)castInstance.tick(phaseOffset);castPivot.add(castInstance.root);
    castInstances.push({member,dna:castDNA,instance:castInstance,phaseOffset});
    const tag=document.createElement('span');tag.textContent=member.label;const small=document.createElement('small');small.textContent=`uniforme · ${member.presentationId}`;tag.append(small);$('castLegend').append(tag);
  }
  $('loadingState').hidden=true;applyView();setStatus(`${provider.label} · Character Cast · misma figura base · 4 uniformes`);
}
async function mountCharacter(){
  const token=++mountToken,provider=currentProvider(),activity=$('animationSelect').value||'idle';
  labInitStage='mount-start';
  $('loadingState').hidden=false;$('loadingState').textContent='CARGANDO HUMANOIDE…';dna=canonicalLabDNA(dna);buildControls();buildLookControls();updateAssetMeta();renderCostumeGallery();
  const previous=instance;instance=null;
  if(previous){previous.mixer?.stopAllAction?.();previous.root?.removeFromParent?.()}
  labInitStage='provider-create';
  const next=await provider.create({dna,presentation:currentPresentation()});
  labInitStage='provider-created';
  if(token!==mountToken){next.mixer?.stopAllAction?.();next.root?.removeFromParent?.();return}
  instance=next;characterPivot.add(instance.root);instance.root.position.set(0,0,0);provider.present(instance,currentPresentation());labInitStage='authored-mount';if(isNimFamily(assetId))await applyAuthoredPresentation(instance.root,'nim',presentationId);instance.play(activity);
  labInitStage='ready';$('loadingState').hidden=true;refreshMeta();applyView();
  setStatus(`${provider.label} listo · mismo CharacterDNA v1${provider.runtimeReady?'':' · A/B aislado'}`);
}
function nextSeed(){
  if(globalThis.crypto?.getRandomValues){const v=new Uint32Array(2);crypto.getRandomValues(v);return `${v[0].toString(36)}-${v[1].toString(36)}`}
  return String(Date.now());
}
$('generateBtn').addEventListener('click',()=>{
  try{const seed=$('seedInput').value.trim()||'42';locks.clear();setDNA(generateCharacterDNA(seed),{message:`Seed ${seed} generado`})}
  catch(error){setStatus(error.message,'error')}
});
$('randomizeBtn').addEventListener('click',()=>{
  try{const seed=nextSeed();$('seedInput').value=seed;setDNA(randomizeCharacterDNA(dna,[...locks],seed),{message:`Randomize · ${locks.size} traits bloqueados`})}
  catch(error){setStatus(error.message,'error')}
});
$('saveBtn').addEventListener('click',()=>{
  try{saveCharacterLabState(localStorage,{dna,locks:[...locks]});saveCharacterCostumeInventory(localStorage,costumeInventory);setStatus('Laboratorio + inventario guardados localmente')}
  catch(error){setStatus(error.message,'error')}
});
$('loadBtn').addEventListener('click',()=>{
  try{const saved=loadCharacterLabState(localStorage);if(!saved)return setStatus('No hay estado guardado','error');locks=new Set(saved.locks);dna=saved.dna;costumeInventory=loadCharacterCostumeInventory(localStorage);currentProvider().apply(instance,dna);buildLookControls();renderCostumeGallery();currentProvider().present(instance,currentPresentation());syncControls();refreshMeta();setStatus('Estado + inventario restaurados')}
  catch(error){setStatus(error.message,'error')}
});
$('activeBtn').addEventListener('click',()=>{
  try{if(!currentProvider().runtimeReady)return setStatus('Provider todavía no disponible en runtime','error');const activeDNA=canonicalLabDNA(dna);saveActiveCharacterDNA(localStorage,activeDNA);saveActiveCharacterVisualProvider(localStorage,assetId);if(assetId==='rpm34')localStorage.setItem(GALAXY_PREMIUM_BASE_FEATURE_KEY,premiumBaseRequested?'true':'false');localStorage.setItem(CHARACTER_FEATURE_KEY,'true');localStorage.setItem(CHARACTER_TARGET_KEY,'cook');saveCharacterTargets(localStorage,['cook']);setStatus(`${currentProvider().label} activo para COCINERO · abre o recarga el juego`)}
  catch(error){setStatus(error.message,'error')}
});
$('activeDuoBtn')?.addEventListener('click',()=>{
  try{if(!currentProvider().runtimeReady)return setStatus('Provider todavía no disponible en runtime','error');const activeDNA=canonicalLabDNA(dna);saveActiveCharacterDNA(localStorage,activeDNA);saveActiveCharacterVisualProvider(localStorage,assetId);if(assetId==='rpm34')localStorage.setItem(GALAXY_PREMIUM_BASE_FEATURE_KEY,premiumBaseRequested?'true':'false');localStorage.setItem(CHARACTER_FEATURE_KEY,'true');localStorage.setItem(CHARACTER_TARGET_KEY,'cook');const fullTeam=['rpm33','rpm34','nim'].includes(assetId),targets=fullTeam?['cook','waiter','busser','dishwasher']:['cook','waiter'];saveCharacterTargets(localStorage,targets);const family=assetId==='nim'?'NIM':assetId==='rpm34'?'ROBOT':assetId==='rpm33'?'GALAXY':'KENNEY';setStatus(`${family} activo para ${fullTeam?'EQUIPO COMPLETO':'COCINERO + MESERO'} · abre o recarga el juego`)}
  catch(error){setStatus(error.message,'error')}
});
$('primitiveBtn').addEventListener('click',()=>{
  try{localStorage.setItem(CHARACTER_FEATURE_KEY,'false');localStorage.removeItem(CHARACTER_TARGET_KEY);clearCharacterTargets(localStorage);setStatus('Experimento desactivado · el juego volverá a primitive')}
  catch(error){setStatus(error.message,'error')}
});
$('resetBtn').addEventListener('click',()=>{
  locks.clear();$('seedInput').value='42';look=resolveCharacterLook(presentationId);costumeInventory=defaultCharacterCostumeInventory();saveCharacterCostumeInventory(localStorage,costumeInventory);buildLookControls();renderCostumeGallery();setDNA(generateCharacterDNA('42'),{message:'Laboratorio restablecido · Guerrero Jaguar disponible'})
});
$('unequipCostumeBtn')?.addEventListener('click',()=>setEquippedCostume(CHARACTER_COSTUME_NONE));
$('costumeGalleryNav')?.addEventListener('click',async()=>{
  if(assetId!=='rpm34'){assetId='rpm34';$('assetSelect').value='rpm34';if(view==='cast')view='studio';look=resolveCharacterLook(presentationId);dna=canonicalLabDNA(dna);history.replaceState(null,'',labUrlFor('rpm34',presentationId));try{await mountCharacter()}catch(error){setStatus(error.message,'error')}}
  $('costumeGalleryPanel')?.scrollIntoView?.({block:'nearest'});
});
const leaveCast=next=>{if($('emotionSelect')?.value==='MIXTO')$('emotionSelect').value='NEUTRAL';view=next;applyView()};
$('studioViewBtn').addEventListener('click',()=>leaveCast('studio'));
$('gameViewBtn').addEventListener('click',()=>leaveCast('game'));
$('castViewBtn')?.addEventListener('click',async()=>{view='cast';if(assetId==='quaternius'){assetId='kenney';$('assetSelect').value='kenney'}if($('emotionSelect'))$('emotionSelect').value='MIXTO';updateAssetMeta();try{await mountCast()}catch(error){console.error(error);setStatus(error.message,'error')}});
$('angleSelect')?.addEventListener('change',event=>{studioYaw=STUDIO_ANGLES[event.target.value]??STUDIO_ANGLES.threeQuarter;if(view!=='cast')view='studio';applyView();setStatus(`Vista ${event.target.options[event.target.selectedIndex]?.textContent||event.target.value}`)});
$('assetSelect').addEventListener('change',async event=>{
  assetId=event.target.value;if(view==='cast')view='studio';if(isNimFamily(assetId)&&presentationId!=='base'&&!authoredPresentationKnown(presentationId))presentationId='base';if(['rpm33','rpm34'].includes(assetId)){look=resolveCharacterLook(presentationId);dna=canonicalLabDNA(dna)}history.replaceState(null,'',labUrlFor(assetId,presentationId));
  try{await mountCharacter()}catch(error){console.error(error);$('loadingState').textContent='NO SE PUDO CARGAR EL HUMANOIDE';setStatus(error.message,'error')}
});
$('presentationSelect').addEventListener('change',async event=>{
  const requested=event.target.value;presentationId=PRESENTATION_IDS.has(requested)||authoredPresentationKnown(requested)?requested:'base';if(assetId==='quaternius'&&!['base','cook-v4'].includes(presentationId))presentationId='cook-v4';$('presentationSelect').value=presentationId;if(['rpm33','rpm34'].includes(assetId)){look=resolveCharacterLook(presentationId);buildLookControls()}history.replaceState(null,'',labUrlFor(assetId,presentationId));
  try{currentProvider().present(instance,currentPresentation());if(isNimFamily(assetId))await applyAuthoredPresentation(instance.root,'nim',presentationId);updateAssetMeta();setStatus(`Presentación ${event.target.options[event.target.selectedIndex]?.textContent||presentationId} aplicada`)}catch(error){setStatus(error.message,'error')}
});
$('emotionSelect')?.addEventListener('change',async event=>{try{if(view==='cast')await mountCast();else currentProvider().present(instance,currentPresentation());setStatus(`Emoción ${event.target.value}`)}catch(error){setStatus(error.message,'error')}});
$('animationSelect').addEventListener('change',async event=>{
  if(view==='cast'){try{await mountCast()}catch(error){setStatus(error.message,'error')}return}
  try{currentProvider().present(instance,currentPresentation())}catch{}
  const ok=instance?.play(event.target.value);setStatus(ok?`Animación ${event.target.value}`:`Animación no disponible` ,ok?'ok':'error');
});
$('propActivitySelect')?.addEventListener('change',event=>{try{currentProvider().present(instance,currentPresentation());setStatus(`Carga ${event.target.options[event.target.selectedIndex]?.textContent||event.target.value}`)}catch(error){setStatus(error.message,'error')}});
canvas.addEventListener('pointerdown',event=>{if(view!=='studio')return;dragging=true;lastX=event.clientX;canvas.setPointerCapture?.(event.pointerId)});
canvas.addEventListener('pointermove',event=>{if(!dragging||view!=='studio')return;studioYaw+=(event.clientX-lastX)*.008;lastX=event.clientX;characterPivot.rotation.y=studioYaw;const angleSelect=$('angleSelect');if(angleSelect)angleSelect.value='custom'});
const stopDrag=()=>{dragging=false};canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
function resize(){
  const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
  const pixelRatio=renderer.getPixelRatio();
  if(canvas.width!==Math.round(width*pixelRatio)||canvas.height!==Math.round(height*pixelRatio))renderer.setSize(width,height,false);
  camera.aspect=width/height;camera.updateProjectionMatrix();
}
function frame(now){
  requestAnimationFrame(frame);resize();
  const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
  instance?.tick(dt);for(const entry of castInstances)entry.instance?.tick(dt);renderer.render(scene,camera);
}

window.__rpmxCharacterLabSilhouette=()=>{
  resize();renderer.render(scene,camera);const gl=renderer.getContext(),w=canvas.width,h=canvas.height,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  const roi={x0:Math.floor(w*.25),x1:Math.floor(w*.75),y0:Math.floor(h*.08),y1:Math.floor(h*.88)},rw=roi.x1-roi.x0,rh=roi.y1-roi.y0,mask=new Uint8Array(rw*rh);
  const pixel=(x,y)=>{const sy=h-1-y,i=(sy*w+x)*4;return [pixels[i],pixels[i+1],pixels[i+2]]};
  for(let y=roi.y0;y<roi.y1;y++)for(let x=roi.x0;x<roi.x1;x++){const p=pixel(x,y),mx=Math.max(...p);if(mx>12&&p[0]+6>=p[1]&&p[0]+6>=p[2])mask[(y-roi.y0)*rw+(x-roi.x0)]=1}
  const points=[];for(let i=0;i<mask.length;i++)if(mask[i])points.push(i);if(!points.length)return {ok:false};let minx=rw,miny=rh,maxx=0,maxy=0;const rows=new Map();for(const q of points){const y=Math.floor(q/rw),x=q-y*rw;minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);const r=rows.get(y)||[rw,-1];r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x);rows.set(y,r)}const bh=maxy-miny+1,bw=maxx-minx+1,profile=[];for(let z=0;z<=1000;z+=50){const targetY=maxy-Math.round(z/1000*(bh-1)),r=rows.get(targetY);profile.push({z,width:r?+(1000*(r[1]-r[0]+1)/bh).toFixed(2):0,center:r?+(1000*(((r[0]+r[1])/2-(minx+maxx)/2))/bh).toFixed(2):0})}return {ok:true,bbox:[minx+roi.x0,miny+roi.y0,maxx+roi.x0+1,maxy+roi.y0+1],pixels:points.length,aspect:+(bw/bh).toFixed(4),widthProfile:profile};
};

window.__rpmxCharacterLabReferenceFit=async()=>{
  const actual=window.__rpmxCharacterLabSilhouette(),master=await loadRPMMasterReference(),angle=$('angleSelect')?.value||'front',view=angle==='side'?'side':angle==='back'?'back':'front',target=master.views?.[view];
  if(!actual?.ok||!target)return {ok:false,view};const byZ=new Map((target.width_profile||[]).map(p=>[Number(p.z),Number(p.width)]));let sum=0,n=0;for(const p of actual.widthProfile||[]){if(!byZ.has(Number(p.z)))continue;sum+=Math.abs(Number(p.width)-byZ.get(Number(p.z)));n++}const widthProfileMAE=n?sum/n:Infinity,targetAspect=Number(target.width_px)/Number(target.height_px),aspectDelta=Math.abs(Number(actual.aspect)-targetAspect);
  return {ok:aspectDelta<=.06&&widthProfileMAE<=80,view,actualAspect:actual.aspect,targetAspect:+targetAspect.toFixed(4),aspectDelta:+aspectDelta.toFixed(4),widthProfileMAE:+widthProfileMAE.toFixed(2)};
};

window.__rpmxCharacterLabDebug=()=>({
  version:5,labInitStage,assetId,presentationId,view,angle:$('angleSelect')?.value||null,
  activity:$('animationSelect')?.value||'idle',propActivity:$('propActivitySelect')?.value||'auto',emotion:$('emotionSelect')?.value||null,dna:JSON.parse(JSON.stringify(dna)),
  visual:{authoredPresentation:instance?.root?.userData?.characterAuthoredPresentation?JSON.parse(JSON.stringify(instance.root.userData.characterAuthoredPresentation)):null,authoredPieces:instance?.root?.userData?.characterAuthoredPieces?[...instance.root.userData.characterAuthoredPieces]:[],authoredSkinned:(instance?.root?.userData?.characterAuthoredNodes||[]).map(node=>({id:String(node?.name||'').replace(/^AUTHORED_/,''),rebind:node?.userData?.characterSkinnedRebind?JSON.parse(JSON.stringify(node.userData.characterSkinnedRebind)):null})),presetId:instance?.root?.userData?.characterPresentationPresetId??null,outfitId:instance?.root?.userData?.characterOutfitId??null,costumeId:instance?.root?.userData?.characterCostumeId??null,costumeSlots:instance?.root?.userData?.characterCostumeSlots?JSON.parse(JSON.stringify(instance.root.userData.characterCostumeSlots)):null,costumeRenderable:instance?.root?.userData?.characterCostumeRenderable??null,baseAvatarId:instance?.root?.userData?.characterBaseAvatarId??null,visualVariant:instance?.root?.userData?.characterVisualVariant??null,nimCanon:instance?.root?.userData?.characterNimCanon??false,nimVersion:instance?.root?.userData?.characterNimVersion??null,skeletonPreserved:instance?.root?.userData?.characterSkeletonPreserved??instance?.root?.userData?.characterRobotSkeletonPreserved??null,premiumBase:instance?.root?.userData?.characterPremiumBase??false,premiumBaseRequested:instance?.root?.userData?.characterPremiumBaseRequested??false,premiumBaseFallback:instance?.root?.userData?.characterPremiumBaseFallback??false,premiumBaseSource:instance?.root?.userData?.characterPremiumBaseSource??null,premiumBaseError:instance?.root?.userData?.characterPremiumBaseError??null,premiumJaguarAvailable:instance?.root?.userData?.characterPremiumJaguarAvailable??false,premiumJaguarActive:instance?.root?.userData?.characterPremiumJaguarActive??false,premiumJaguarMeshCount:instance?.root?.userData?.characterPremiumJaguarMeshCount??0,premiumJaguarVisibleMeshes:instance?.root?.userData?.characterPremiumJaguarVisibleMeshes??0,premiumJaguarBaseOwnedHidden:instance?.root?.userData?.characterPremiumJaguarBaseOwnedHidden??false,jaguarBaseOwnedHidden:instance?.root?.userData?.characterJaguarBaseOwnedHidden??false,robotHeadVisible:instance?.root?.getObjectByName?.('robot-head-shell')?.visible??null,premiumJaguarSource:instance?.root?.userData?.characterPremiumJaguarSource??null,premiumJaguarError:instance?.root?.userData?.characterPremiumJaguarError??null,premiumFaceVisible:instance?.root?.getObjectByName?.('PREMIUM_FACE')?.visible??null,premiumFaceColor:instance?.root?.getObjectByName?.('PREMIUM_FACE')?.material?.color?.getHexString?.()??null,premiumHeadColor:instance?.root?.getObjectByName?.('PREMIUM_HEAD')?.material?.color?.getHexString?.()??null,premiumTorsoColor:instance?.root?.getObjectByName?.('PREMIUM_TORSO')?.material?.color?.getHexString?.()??null,premiumMeshCount:instance?.root?.userData?.characterRobotShell?.premium?instance.root.userData.characterRobotShell.meshes?.length??0:0,facePlateIntegrated:instance?.root?.userData?.characterFacePlateIntegrated??null,robotVisualProfile:instance?.root?.userData?.characterRobotVisualProfile?JSON.parse(JSON.stringify(instance.root.userData.characterRobotVisualProfile)):null,costumeVisualProfile:instance?.root?.userData?.characterCostumeVisualProfile?JSON.parse(JSON.stringify(instance.root.userData.characterCostumeVisualProfile)):null,jaguarHoodMetrics:instance?.root?.userData?.characterJaguarHoodMetrics?JSON.parse(JSON.stringify(instance.root.userData.characterJaguarHoodMetrics)):null,look:instance?.root?.userData?.characterLook?JSON.parse(JSON.stringify(instance.root.userData.characterLook)):null,lookFingerprint:instance?.root?.userData?.characterLookFingerprint??null,renderedProportions:instance?.root?.userData?.characterRenderedProportions?JSON.parse(JSON.stringify(instance.root.userData.characterRenderedProportions)):null,propId:instance?.root?.userData?.characterPresentationProp??null,carryPose:instance?.root?.userData?.characterPresentationCarryPose??null,faceExpression:instance?.root?.userData?.characterFaceExpression??null,mouthVisible:instance?.root?.userData?.characterMouthVisible??null,eyeScale:instance?.root?.userData?.characterEyeScale??null,eyeSpacingScale:instance?.root?.userData?.characterEyeSpacingScale??null,eyeShape:instance?.root?.userData?.characterEyeShape??null,emotionLevel:instance?.root?.userData?.characterEmotionLevel??null,emotionIntensity:instance?.root?.userData?.characterEmotionIntensity??null,emotionPose:instance?.root?.userData?.characterEmotionPose??null,animation:instance?.animation??null},
  costumeInventory:JSON.parse(JSON.stringify(costumeInventory)),costumeCatalog:collectibleCatalog({type:'costume'}).map(item=>({id:item.id,status:item.status,rarity:item.rarity})),
  castBaseSeed:CHARACTER_CAST_BASE_SEED,
  cast:castInstances.map(entry=>({characterId:entry.member.characterId,roleId:entry.member.roleId,seed:entry.member.seed,phaseOffset:entry.phaseOffset??0,presetId:entry.instance?.root?.userData?.characterPresentationPresetId??null,fingerprint:entry.instance?.root?.userData?.characterDNAFingerprint??null,baseAvatarId:entry.instance?.root?.userData?.characterBaseAvatarId??null,visualVariant:entry.instance?.root?.userData?.characterVisualVariant??null,skeletonPreserved:entry.instance?.root?.userData?.characterRobotSkeletonPreserved??null,premiumBase:entry.instance?.root?.userData?.characterPremiumBase??false,premiumBaseFallback:entry.instance?.root?.userData?.characterPremiumBaseFallback??false,look:entry.instance?.root?.userData?.characterLook?JSON.parse(JSON.stringify(entry.instance.root.userData.characterLook)):null,renderedProportions:entry.instance?.root?.userData?.characterRenderedProportions?JSON.parse(JSON.stringify(entry.instance.root.userData.characterRenderedProportions)):null,faceVariant:entry.instance?.root?.userData?.characterFaceVariant??null,mouthVisible:entry.instance?.root?.userData?.characterMouthVisible??null,eyeScale:entry.instance?.root?.userData?.characterEyeScale??null,eyeSpacingScale:entry.instance?.root?.userData?.characterEyeSpacingScale??null,eyeShape:entry.instance?.root?.userData?.characterEyeShape??null,emotion:entry.instance?.root?.userData?.characterFaceExpression??null,emotionLevel:entry.instance?.root?.userData?.characterEmotionLevel??null,emotionPose:entry.instance?.root?.userData?.characterEmotionPose??null})),
  camera:{fov:+camera.fov.toFixed(2),position:camera.position.toArray().map(v=>+v.toFixed(3)),castYaw:+castPivot.rotation.y.toFixed(3)},
  render:characterRenderDiagnostics(renderer,sun,instance?.root??null)
});

window.__rpmxCharacterLabDeformedStats=(sampleTarget=5000)=>{
  const root=instance?.root;if(!root)return null;
  root.updateMatrixWorld(true);
  const meshes=[];
  root.traverse?.(mesh=>{
    if(!mesh?.isSkinnedMesh||!mesh.geometry?.attributes?.position)return;
    // Authored clothes are separate QA; this helper measures the canonical actor body only.
    let parent=mesh.parent,authored=false;
    while(parent){if(String(parent.name||'').startsWith('AUTHORED_')){authored=true;break}parent=parent.parent}
    if(authored)return;
    const pos=mesh.geometry.attributes.position,count=pos.count,step=Math.max(1,Math.floor(count/Math.max(1,Number(sampleTarget)||5000)));
    const v=new THREE.Vector3(),min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity);
    let samples=0,nonFinite=0,maxRadius=0;
    for(let i=0;i<count;i+=step){
      v.fromBufferAttribute(pos,i);
      mesh.applyBoneTransform?.(i,v);
      v.applyMatrix4(mesh.matrixWorld);
      if(!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.z)){nonFinite++;continue}
      min.min(v);max.max(v);maxRadius=Math.max(maxRadius,v.length());samples++;
    }
    const stretches=[],stretchEdges=[],index=mesh.geometry.index,triCount=index?Math.floor(index.count/3):Math.floor(count/3),triStep=Math.max(1,Math.floor(triCount/2200));
    const ra=new THREE.Vector3(),rb=new THREE.Vector3(),rc=new THREE.Vector3(),da=new THREE.Vector3(),db=new THREE.Vector3(),dc=new THREE.Vector3();
    const skinIndex=mesh.geometry.attributes.skinIndex,skinWeight=mesh.geometry.attributes.skinWeight,boneNames=(mesh.skeleton?.bones||[]).map(b=>b.name||'');
    const influence=i=>{
      if(!skinIndex||!skinWeight)return [];
      const js=[skinIndex.getX(i),skinIndex.getY(i),skinIndex.getZ(i),skinIndex.getW(i)],ws=[skinWeight.getX(i),skinWeight.getY(i),skinWeight.getZ(i),skinWeight.getW(i)];
      return js.map((j,k)=>({joint:Number(j),name:boneNames[Number(j)]||'',weight:Number(ws[k])})).filter(x=>x.weight>1e-5).sort((a,b)=>b.weight-a.weight);
    };
    const pushRatio=(ia,ib,r1,r2,d1,d2)=>{const rest=r1.distanceTo(r2);if(rest>1e-7){const ratio=d1.distanceTo(d2)/rest;if(Number.isFinite(ratio)){stretches.push(ratio);if(ratio>1.6)stretchEdges.push({ratio,ia,ib,rest,deformed:d1.distanceTo(d2),a:r1.toArray(),b:r2.toArray(),da:d1.toArray(),db:d2.toArray(),aInfluence:influence(ia),bInfluence:influence(ib)})}}};
    for(let t=0;t<triCount;t+=triStep){
      const ia=index?index.getX(t*3):t*3,ib=index?index.getX(t*3+1):t*3+1,ic=index?index.getX(t*3+2):t*3+2;
      ra.fromBufferAttribute(pos,ia);rb.fromBufferAttribute(pos,ib);rc.fromBufferAttribute(pos,ic);
      da.copy(ra);db.copy(rb);dc.copy(rc);mesh.applyBoneTransform?.(ia,da);mesh.applyBoneTransform?.(ib,db);mesh.applyBoneTransform?.(ic,dc);
      pushRatio(ia,ib,ra,rb,da,db);pushRatio(ib,ic,rb,rc,db,dc);pushRatio(ic,ia,rc,ra,dc,da);
    }
    stretches.sort((a,b)=>a-b);stretchEdges.sort((a,b)=>b.ratio-a.ratio);
    const quantile=q=>stretches.length?stretches[Math.min(stretches.length-1,Math.floor((stretches.length-1)*q))]:null;
    const size=max.clone().sub(min);
    meshes.push({name:mesh.name||'',vertices:count,samples,step,nonFinite,min:min.toArray(),max:max.toArray(),size:size.toArray(),maxRadius,edgeStretch:{samples:stretches.length,p95:quantile(.95),p99:quantile(.99),max:stretches.length?stretches[stretches.length-1]:null,top:stretchEdges.slice(0,12)}});
  });
  const min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity);
  for(const item of meshes){min.min(new THREE.Vector3().fromArray(item.min));max.max(new THREE.Vector3().fromArray(item.max))}
  return {activity:$('animationSelect')?.value||'idle',meshes,min:min.toArray(),max:max.toArray(),size:max.clone().sub(min).toArray(),nonFinite:meshes.reduce((n,m)=>n+m.nonFinite,0)};
};

window.__rpmxCharacterLabSkinnedGeometry=()=>{
  const root=instance?.root;if(!root)return null;
  const nodes=Array.isArray(root.userData?.characterAuthoredNodes)?root.userData.characterAuthoredNodes:[];
  for(const node of nodes)node.visible=false;
  root.updateMatrixWorld(true);
  const bodyBox=new THREE.Box3().setFromObject(root),bodySize=bodyBox.getSize(new THREE.Vector3()),bodyCenter=bodyBox.getCenter(new THREE.Vector3()),height=bodySize.y||1;
  for(const node of nodes)node.visible=true;
  root.updateMatrixWorld(true);
  const pieces=[];
  for(const node of nodes){
    const box=new THREE.Box3();let meshCount=0,boneCount=0;
    node.traverse?.(child=>{
      if(!child?.isSkinnedMesh)return;
      child.computeBoundingBox?.();
      if(child.boundingBox){
        const world=child.boundingBox.clone().applyMatrix4(child.matrixWorld);
        box.union(world);
      }
      meshCount+=1;
      boneCount=Math.max(boneCount,child.skeleton?.bones?.length||0);
    });
    if(meshCount&&box.isEmpty()===false){
      const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      pieces.push({
        id:String(node.name||'').replace(/^AUTHORED_/,''),
        meshCount,boneCount,
        center:center.toArray(),size:size.toArray(),
        maxDim:Math.max(size.x,size.y,size.z)/height,
        centerY:(center.y-bodyBox.min.y)/height,
        centerX:(center.x-bodyCenter.x)/(bodySize.x||1),
        centerZ:(center.z-bodyCenter.z)/(bodySize.z||1),
      });
    }
  }
  return {activity:$('animationSelect')?.value||'idle',body:{height,size:bodySize.toArray(),center:bodyCenter.toArray()},pieces};
};

window.__rpmxCharacterLabEyeOcclusion=()=>{
  if(!instance?.root||!camera)return null;
  instance.root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const out={};
  for(const eyeName of ['EYE_L','EYE_R']){
    const eye=instance.root.getObjectByName?.(eyeName);
    if(!eye){out[eyeName]={found:false};continue}
    const box=new THREE.Box3().setFromObject(eye);
    const center=box.getCenter(new THREE.Vector3());
    const origin=camera.getWorldPosition(new THREE.Vector3());
    const dir=center.clone().sub(origin);const distance=dir.length();dir.normalize();
    const ray=new THREE.Raycaster(origin,dir,0,Math.max(0,distance+.02));
    const hits=ray.intersectObject(instance.root,true).map(hit=>{
      let n=hit.object,authored=null;
      while(n){if(String(n.name||'').startsWith('AUTHORED_')){authored=n.name;break}n=n.parent}
      return {name:hit.object?.name||'',distance:hit.distance,authored};
    });
    out[eyeName]={found:true,center:center.toArray(),camera:origin.toArray(),distance,first:hits[0]||null,hits:hits.slice(0,8),visible:Boolean(hits[0]&&hits[0].name===eyeName)};
  }
  return out;
};

window.__rpmxCharacterLabSetPieceTransform=(pieceId,spec={})=>{
  const root=instance?.root;if(!root)return false;
  const nodes=Array.isArray(root.userData?.characterAuthoredNodes)?root.userData.characterAuthoredNodes:[];
  const node=nodes.find(n=>String(n?.name||'')===`AUTHORED_${pieceId}`);
  if(!node)return false;
  const pos=Array.isArray(spec.position)?spec.position:[node.position.x,node.position.y,node.position.z];
  const rot=Array.isArray(spec.rotationDeg)?spec.rotationDeg:[THREE.MathUtils.radToDeg(node.rotation.x),THREE.MathUtils.radToDeg(node.rotation.y),THREE.MathUtils.radToDeg(node.rotation.z)];
  const scale=Array.isArray(spec.scale)?spec.scale:[node.scale.x,node.scale.y,node.scale.z];
  node.position.set(...pos.map(Number));node.rotation.set(...rot.map(v=>THREE.MathUtils.degToRad(Number(v)||0)));node.scale.set(...scale.map(Number));node.updateMatrixWorld(true);return true;
};

window.__rpmxCharacterLabSetAuthoredVisibility=(ids=[])=>{
  const root=instance?.root;if(!root)return false;
  const set=new Set(Array.isArray(ids)?ids.map(String):[]);
  const nodes=Array.isArray(root.userData?.characterAuthoredNodes)?root.userData.characterAuthoredNodes:[];
  for(const node of nodes){
    const id=String(node?.name||'').replace(/^AUTHORED_/,'');
    node.visible=set.has(id);
  }
  root.updateMatrixWorld(true);
  return true;
};

window.__rpmxCharacterLabGeometry=()=>{
  const root=instance?.root;if(!root)return null;
  const nodes=Array.isArray(root.userData?.characterAuthoredNodes)?root.userData.characterAuthoredNodes:[];
  for(const node of nodes)node.visible=false;root.updateMatrixWorld(true);
  const bodyBox=new THREE.Box3().setFromObject(root),bodySize=bodyBox.getSize(new THREE.Vector3()),bodyCenter=bodyBox.getCenter(new THREE.Vector3()),height=bodySize.y||1;
  for(const node of nodes)node.visible=true;root.updateMatrixWorld(true);
  const pieces=nodes.map(node=>{
    const box=new THREE.Box3().setFromObject(node),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),anchor=new THREE.Vector3();
    node.parent?.getWorldPosition?.(anchor);
    return {id:String(node.name||'').replace(/^AUTHORED_/,''),parent:node.parent?.name||null,center:center.toArray(),size:size.toArray(),anchor:anchor.toArray(),anchorDist:center.distanceTo(anchor)/height,maxDim:Math.max(size.x,size.y,size.z)/height,centerY:(center.y-bodyBox.min.y)/height,centerX:(center.x-bodyCenter.x)/(bodySize.x||1),centerZ:(center.z-bodyCenter.z)/(bodySize.z||1)};
  });
  return {body:{height,size:bodySize.toArray(),center:bodyCenter.toArray()},pieces};
};

async function initializeLab(){
  labInitStage='refresh-manifest';
  try{await refreshAuthoredManifest()}catch(error){console.warn('Authored character library unavailable',error)}
  labInitStage='manifest-ready';
  if(isNimFamily(assetId)&&requestedPresentation&&authoredPresentationKnown(requestedPresentation))presentationId=requestedPresentation;
  labInitStage='build-ui';buildControls();updateAssetMeta();
  await mountCharacter();
}
initializeLab().catch(error=>{console.error(error);$('loadingState').textContent='NO SE PUDO CARGAR EL HUMANOIDE';setStatus(error.message,'error')});
requestAnimationFrame(frame);
