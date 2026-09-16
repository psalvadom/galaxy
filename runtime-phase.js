export const APP_PHASE=Object.freeze({
  WORLD:'world',
  LOCATION:'location',
  SETUP:'setup',
  PREOPEN:'preopen',
  SERVICE:'service',
  CLOSING:'closing',
  CLOSED:'closed'
});

export function deriveAppPhase({
  mode='world',
  storyZeroSetupMode=false,
  storyZeroLocationMode=false,
  dayPreparing=false,
  serviceClosed=false,
  dayClosed=false
}={}){
  if(storyZeroLocationMode)return APP_PHASE.LOCATION;
  if(mode!=='restaurant')return APP_PHASE.WORLD;
  if(storyZeroSetupMode)return APP_PHASE.SETUP;
  if(dayClosed)return APP_PHASE.CLOSED;
  if(dayPreparing)return APP_PHASE.PREOPEN;
  if(serviceClosed)return APP_PHASE.CLOSING;
  return APP_PHASE.SERVICE;
}

export function phaseAllowsPrep(phase){
  return phase===APP_PHASE.SETUP||phase===APP_PHASE.PREOPEN;
}
