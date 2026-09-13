export const GAME_DOMAIN_VERSION=1;
export const GAME_MODES=Object.freeze(['quick','story','work']);
export const QUICK_LEVELS=Object.freeze([1,2,3]);

const copy=value=>JSON.parse(JSON.stringify(value));
const text=(value,fallback='')=>String(value??fallback).trim();
const money=value=>Math.max(0,Math.round(Number(value)||0));
function required(value,label){if(!value)throw new Error(`${label} required`);return value}

export function createPlayerProfile(input={}){
 const id=required(text(input.id),'player id');
 return {id,kind:'player_profile',wallet:{currency:'game_credit',balance:money(input.walletBalance)},restaurantInstanceIds:[...new Set((input.restaurantInstanceIds??[]).map(String))],employment:{energy:Number(input.energy??100),fatigue:Number(input.fatigue??0),reputation:Number(input.reputation??50)}};
}

export function createRestaurantDefinition(input={}){
 const id=required(text(input.id),'restaurant definition id');
 return {id,kind:'restaurant_definition',source:text(input.source,'player'),name:text(input.name,'RESTAURANTE'),listingId:input.listingId??null,verifiedOwner:!!input.verifiedOwner,representationMode:text(input.representationMode,'standard')};
}

export function createRestaurantInstance(input={}){
 const id=required(text(input.id),'restaurant instance id'),definitionId=required(text(input.definitionId),'restaurant definition id'),ownerPlayerId=required(text(input.ownerPlayerId),'owner player id');
 return {id,kind:'restaurant_instance',definitionId,ownerPlayerId,status:text(input.status,'active'),storySaveId:input.storySaveId?String(input.storySaveId):null,economyAuthority:'instance-ledger'};
}
export function createGameSession(input={}){
 const id=required(text(input.id),'session id'),mode=required(text(input.mode),'session mode');
 if(!GAME_MODES.includes(mode))throw new Error(`unsupported game mode ${mode}`);
 const definitionId=input.restaurantDefinitionId?String(input.restaurantDefinitionId):null,instanceId=input.restaurantInstanceId?String(input.restaurantInstanceId):null;
 if(mode==='quick'){
  if(!definitionId)throw new Error('quick session restaurant definition required');
  const level=Number(input.quickLevel);if(!QUICK_LEVELS.includes(level))throw new Error('quick level must be 1, 2 or 3');
  return {id,kind:'game_session',mode,quickLevel:level,restaurantDefinitionId:definitionId,restaurantInstanceId:instanceId,workShiftId:null,authority:{storyWrite:false,restaurantEconomyWrite:false,shiftPerformanceWrite:false,settlement:'none'}};
 }
 if(!instanceId)throw new Error(`${mode} session restaurant instance required`);
 if(mode==='story')return {id,kind:'game_session',mode,quickLevel:null,restaurantDefinitionId:definitionId,restaurantInstanceId:instanceId,workShiftId:null,authority:{storyWrite:true,restaurantEconomyWrite:true,shiftPerformanceWrite:false,settlement:'story-ledger'}};
 const workShiftId=required(text(input.workShiftId),'work shift id');
 return {id,kind:'game_session',mode,quickLevel:null,restaurantDefinitionId:definitionId,restaurantInstanceId:instanceId,workShiftId,authority:{storyWrite:false,restaurantEconomyWrite:false,shiftPerformanceWrite:true,settlement:'shift-settlement'}};
}

const SHIFT_STATUSES=Object.freeze(['open','accepted','completed','cancelled','settled']);
function instant(value,label){const ms=Date.parse(String(value??''));if(!Number.isFinite(ms))throw new Error(`${label} invalid`);return {iso:new Date(ms).toISOString(),ms}}
export function createWorkShift(input={}){
 const id=required(text(input.id),'shift id'),restaurantInstanceId=required(text(input.restaurantInstanceId),'shift restaurant instance id'),roleId=required(text(input.roleId),'shift role id');
 const start=instant(input.startAt,'shift start'),end=instant(input.endAt,'shift end');if(end.ms<=start.ms)throw new Error('shift end must be after start');
 const status=text(input.status,'open');if(!SHIFT_STATUSES.includes(status))throw new Error(`unsupported shift status ${status}`);
 const playerId=input.playerId?String(input.playerId):null;if(['accepted','completed','settled'].includes(status)&&!playerId)throw new Error(`${status} shift player required`);
 const settlementId=input.settlementId?String(input.settlementId):null;if(status==='settled'&&!settlementId)throw new Error('settled shift settlement id required');if(status!=='settled'&&settlementId)throw new Error('unsettled shift cannot have settlement id');
 const basePay=money(input.basePay),bonusCap=money(input.bonusCap);
 return {id,kind:'work_shift',restaurantInstanceId,roleId,startAt:start.iso,endAt:end.iso,playerId,status,compensation:{currency:'game_credit',basePay,bonusCap},settlement:{status:status==='settled'?'settled':'unsettled',id:settlementId,total:money(input.settlementTotal)}};
}

export function workShiftsOverlap(a,b){
 const as=instant(a.startAt,'a start').ms,ae=instant(a.endAt,'a end').ms,bs=instant(b.startAt,'b start').ms,be=instant(b.endAt,'b end').ms;
 return as<be&&bs<ae;
}

export function validatePlayerShiftSchedule(shifts=[],playerId){
 const pid=String(playerId??''),active=shifts.filter(s=>String(s.playerId??'')===pid&&['accepted','completed','settled'].includes(s.status)),conflicts=[];
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)if(workShiftsOverlap(active[i],active[j]))conflicts.push([active[i].id,active[j].id]);
 return {ok:conflicts.length===0,playerId:pid,shiftIds:active.map(s=>s.id),conflicts};
}
export function settleWorkShift(shift,input={}){
 if(!shift||shift.kind!=='work_shift')throw new Error('work shift required');
 if(shift.status!=='completed')throw new Error(`shift ${shift.id} is not completed`);
 if(shift.settlement?.status==='settled'||shift.settlement?.id)throw new Error(`shift ${shift.id} already settled`);
 const settlementId=required(text(input.settlementId),'settlement id'),basePaid=input.basePaid===undefined?money(shift.compensation?.basePay):money(input.basePaid),bonusPaid=money(input.bonusPaid),tipsPaid=money(input.tipsPaid);
 if(basePaid>money(shift.compensation?.basePay))throw new Error('base payment exceeds shift contract');
 if(bonusPaid>money(shift.compensation?.bonusCap))throw new Error('bonus payment exceeds shift contract');
 const next=copy(shift);next.status='settled';next.settlement={status:'settled',id:settlementId,basePaid,bonusPaid,tipsPaid,total:basePaid+bonusPaid+tipsPaid};return next;
}

const uniqueIds=items=>new Set(items.map(x=>x.id)).size===items.length;
export function gameDomainDiagnostics(domain={}){
 const player=domain.player??null,definitions=domain.definitions??[],instances=domain.instances??[],sessions=domain.sessions??[],shifts=domain.shifts??[];
 const defIds=new Set(definitions.map(x=>x.id)),instanceIds=new Set(instances.map(x=>x.id)),shiftIds=new Set(shifts.map(x=>x.id));
 const relationsValid=instances.every(x=>defIds.has(x.definitionId))&&sessions.every(s=>(!s.restaurantDefinitionId||defIds.has(s.restaurantDefinitionId))&&(!s.restaurantInstanceId||instanceIds.has(s.restaurantInstanceId))&&(!s.workShiftId||shiftIds.has(s.workShiftId)));
 const quickSessionsIsolated=sessions.filter(s=>s.mode==='quick').every(s=>QUICK_LEVELS.includes(s.quickLevel)&&!s.authority.storyWrite&&!s.authority.restaurantEconomyWrite&&s.authority.settlement==='none');
 const workSessionsSettlementOnly=sessions.filter(s=>s.mode==='work').every(s=>!s.authority.storyWrite&&!s.authority.restaurantEconomyWrite&&s.authority.shiftPerformanceWrite&&s.authority.settlement==='shift-settlement'&&shifts.some(w=>w.id===s.workShiftId&&w.restaurantInstanceId===s.restaurantInstanceId));
 const settlementIds=shifts.filter(s=>s.settlement?.id).map(s=>s.settlement.id),uniqueSettlementIds=new Set(settlementIds).size===settlementIds.length,settlementStateConsistent=shifts.every(s=>(s.status==='settled')===(s.settlement?.status==='settled'&&!!s.settlement?.id));
 const portfolioValid=!player||player.restaurantInstanceIds.every(id=>instanceIds.has(id));
 const invariants={uniqueDefinitionIds:uniqueIds(definitions),uniqueInstanceIds:uniqueIds(instances),uniqueSessionIds:uniqueIds(sessions),uniqueShiftIds:uniqueIds(shifts),relationsValid,portfolioValid,quickSessionsIsolated,workSessionsSettlementOnly,uniqueSettlementIds,settlementStateConsistent,quickLevelsExact:JSON.stringify(QUICK_LEVELS)==='[1,2,3]'};
 return {ok:Object.values(invariants).every(Boolean),invariants};
}
export function deriveLegacyGameDomainShadow(input={}){
 const legacyMode=text(input.legacyMode,'chooser'),scenario=input.scenario??null,storyId=text(input.storyId,'story-local'),quickLevel=QUICK_LEVELS.includes(Number(input.quickLevel))?Number(input.quickLevel):2;
 const definitions=[],instances=[],sessions=[],shifts=[];let restaurantInstanceIds=[];
 if(legacyMode==='quick'&&scenario){
  const sid=text(scenario.id||scenario.slug||scenario.restaurant?.slug,'legacy-scenario'),definitionId=`rpm:${sid}`;
  definitions.push(createRestaurantDefinition({id:definitionId,source:'rpm',name:scenario.restaurant?.name||scenario.name||sid,listingId:scenario.restaurant?.id??null,verifiedOwner:!!scenario.identity?.verifiedOwner,representationMode:'standard'}));
  sessions.push(createGameSession({id:'legacy-quick-session',mode:'quick',quickLevel,restaurantDefinitionId:definitionId}));
 }
 if(legacyMode==='career'){
  const definitionId=`story-definition:${storyId}`,instanceId=`story-instance:${storyId}`;
  definitions.push(createRestaurantDefinition({id:definitionId,source:'story',name:'RESTAURANTE HISTORIA',representationMode:'story'}));
  instances.push(createRestaurantInstance({id:instanceId,definitionId,ownerPlayerId:'local-player',storySaveId:storyId}));restaurantInstanceIds=[instanceId];
  sessions.push(createGameSession({id:`legacy-story-session:${storyId}`,mode:'story',restaurantDefinitionId:definitionId,restaurantInstanceId:instanceId}));
 }
 const player=createPlayerProfile({id:'local-player',restaurantInstanceIds});
 return {version:GAME_DOMAIN_VERSION,authority:'legacy-runtime',altersOperation:false,altersCash:false,altersStorySave:false,player,definitions,instances,sessions,shifts,migration:{legacyQuickLevel:quickLevel,legacyQuickMapping:`level-${quickLevel}-ruleset-v1`,currentDay:Number(input.currentDay)||null}};
}
