import {deserializeStorySave} from './world-engine.js';
import {createStoryPortfolio,migrateLegacyStorySaveToPortfolio,validateStoryPortfolio} from './story-portfolio-engine.js';

export const STORY_REPOSITORY_VERSION=1;
export const DEFAULT_STORY_PORTFOLIO_KEY='rpmx.story-portfolio.v1';
export const DEFAULT_LEGACY_STORY_KEY='rpmx.world-engine.story.v1';

const clone=value=>JSON.parse(JSON.stringify(value));
const required=(condition,message)=>{if(!condition)throw new Error(`STORY_REPOSITORY: ${message}`)};
const revisionOf=envelope=>Math.max(0,Math.floor(Number(envelope?.revision)||0));

export function validateStoryRepositoryEnvelope(envelope){
 required(envelope?.schemaVersion===STORY_REPOSITORY_VERSION,'unsupported repository schema');
 required(envelope?.kind==='story_portfolio_repository','invalid repository envelope');
 required(Number.isInteger(envelope.revision)&&envelope.revision>=1,'invalid repository revision');
 required(typeof envelope.savedAt==='string'&&envelope.savedAt.length>0,'savedAt required');
 validateStoryPortfolio(envelope.portfolio);
 return {ok:true,revision:envelope.revision,profileId:envelope.portfolio.profileId,restaurants:envelope.portfolio.restaurantStories.length};
}

export function createStoryRepository(storage,{key=DEFAULT_STORY_PORTFOLIO_KEY,legacyKey=DEFAULT_LEGACY_STORY_KEY,now=()=>new Date().toISOString()}={}){
 required(storage&&typeof storage.getItem==='function'&&typeof storage.setItem==='function','storage adapter required');
 const readEnvelope=()=>{const raw=storage.getItem(key);if(raw===null||raw===undefined||raw==='')return null;let parsed;try{parsed=JSON.parse(raw)}catch{throw new Error('STORY_REPOSITORY: corrupt repository json')}validateStoryRepositoryEnvelope(parsed);return parsed};
 const load=()=>{const envelope=readEnvelope();return envelope?{revision:envelope.revision,savedAt:envelope.savedAt,reason:envelope.reason||'',portfolio:clone(envelope.portfolio)}:null};
 const save=(portfolio,{expectedRevision=null,reason='manual'}={})=>{validateStoryPortfolio(portfolio);const current=readEnvelope(),currentRevision=revisionOf(current);if(expectedRevision!==null&&Number(expectedRevision)!==currentRevision)throw new Error(`STORY_REPOSITORY: revision conflict expected ${expectedRevision} actual ${currentRevision}`);const envelope={schemaVersion:STORY_REPOSITORY_VERSION,kind:'story_portfolio_repository',revision:currentRevision+1,savedAt:String(now()),reason:String(reason||'manual'),portfolio:clone(portfolio)};validateStoryRepositoryEnvelope(envelope);storage.setItem(key,JSON.stringify(envelope));const confirmed=readEnvelope();required(confirmed?.revision===envelope.revision,'repository write verification failed');return {revision:confirmed.revision,savedAt:confirmed.savedAt,reason:confirmed.reason||'',portfolio:clone(confirmed.portfolio)};};
 const initialize=(profileId='local-player')=>{const current=load();if(current)return current;return save(createStoryPortfolio({profileId}),{expectedRevision:0,reason:'initialize-empty-portfolio'})};
 const loadOrMigrateLegacy=({restaurantStoryId='restaurant-legacy-1',restaurantName='MI PRIMER NEGOCIO'}={})=>{const current=load();if(current)return {...current,source:'portfolio'};const rawLegacy=storage.getItem(legacyKey);if(rawLegacy===null||rawLegacy===undefined||rawLegacy==='')return null;const legacySave=deserializeStorySave(rawLegacy),portfolio=migrateLegacyStorySaveToPortfolio(legacySave,{restaurantStoryId,restaurantName}),saved=save(portfolio,{expectedRevision:0,reason:'legacy-story-migration'});return {...saved,source:'legacy-migration'};};
 return {version:STORY_REPOSITORY_VERSION,key,legacyKey,load,save,initialize,loadOrMigrateLegacy};
}
