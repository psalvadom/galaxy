export const DEMAND_FORECAST_VERSION=1;

const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function deriveDemandForecast({context,policy={}}={}){
 if(!context||Number(context.version)!==1)return null;
 const zone=String(context.zone||'pueblo').toLowerCase();
 const competition=String(context.density?.competitionBand||'MEDIA').toUpperCase();
 const zoneDelta=finite(policy.zoneWeights?.[zone]);
 const competitionDelta=finite(policy.competitionWeights?.[competition]);
 const min=finite(policy.indexClamp?.min,.75),max=finite(policy.indexClamp?.max,1.25);
 const index=+clamp(1+zoneDelta+competitionDelta,min,max).toFixed(2);
 const low=finite(policy.thresholds?.low,.94),high=finite(policy.thresholds?.high,1.06);
 const band=index<low?'low':index>high?'high':'medium';
 const label=String(policy.labels?.[band]??band).toUpperCase();
 const zoneLabel=String(context.zoneLabel||zone).toUpperCase();
 const compLabel=String(context.density?.competitionBand||competition).toUpperCase();
 const posture=index>1.02?'entorno favorable':index<.98?'entorno exigente':'escenario base';
 return {version:DEMAND_FORECAST_VERSION,model:String(policy.model||'rpm-demand-forecast-v1'),source:String(policy.source||'market-context-v1-heuristic'),index,band,label,confidence:String(policy.confidence||'MEDIA').toUpperCase(),reason:`${zoneLabel} · competencia ${compLabel.toLowerCase()} · ${posture}`,inputs:{zone,competition},assumptions:{zoneDelta,competitionDelta},affectsSimulation:false,calibration:'heuristic'};
}
