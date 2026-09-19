export const NIM_PARAMETRIC_SPEC_VERSION=3;

const P=(p,r)=>Object.freeze({p:Object.freeze(p),r:Object.freeze(r)});
const S=(y,rx,rz)=>Object.freeze({y,rx,rz});

export const NIM_PARAMETRIC_SPEC=Object.freeze({
  id:'nim-canon-sheet-v1',
  sheetVersion:'1.0',
  skinFit:'visual-candidate-1',
  units:'normalized',
  material:Object.freeze({skin:'#F4EFE6',eyes:'#2B2B2B',roughness:.58,metalness:0}),

  head:Object.freeze({
    center:Object.freeze([0,.820,0]),
    scale:Object.freeze([.220,.180,.225]),
    superellipsoid:Object.freeze({verticalExponent:.56,horizontalExponent:.78}),
    eyes:Object.freeze([
      Object.freeze({center:Object.freeze([-.082,.820,.218]),scale:Object.freeze([.018,.045,.010])}),
      Object.freeze({center:Object.freeze([ .082,.820,.218]),scale:Object.freeze([.018,.045,.010])})
    ])
  }),

  torso:Object.freeze([
    S(.200,.160,.160),
    S(.300,.145,.140),
    S(.430,.170,.160),
    S(.500,.180,.165),
    S(.560,.095,.105)
  ]),

  arms:Object.freeze({
    left:Object.freeze([
      P([-.185,.500,0],[.066,.060,.076]),
      P([-.215,.455,0],[.066,.060,.076]),
      P([-.245,.400,.005],[.064,.060,.074]),
      P([-.247,.340,.010],[.062,.060,.071]),
      P([-.257,.285,.018],[.058,.058,.068]),
      P([-.257,.235,.025],[.057,.056,.067]),
      P([-.253,.200,.030],[.056,.054,.066])
    ]),
    right:Object.freeze([
      P([ .185,.500,0],[.066,.060,.076]),
      P([ .215,.455,0],[.066,.060,.076]),
      P([ .245,.400,.005],[.064,.060,.074]),
      P([ .247,.340,.010],[.062,.060,.071]),
      P([ .257,.285,.018],[.058,.058,.068]),
      P([ .257,.235,.025],[.057,.056,.067]),
      P([ .253,.200,.030],[.056,.054,.066])
    ]),
    hand:Object.freeze({r:Object.freeze([.060,.055,.075]),endYOffset:-.055})
  }),

  legs:Object.freeze({
    left:Object.freeze([
      P([-.078,.175,0],[.073,.065,.082]),
      P([-.086,.145,0],[.072,.063,.081]),
      P([-.090,.105,.006],[.069,.060,.077]),
      P([-.092,.070,.012],[.064,.052,.069]),
      P([-.092,.020,.025],[.058,.032,.066])
    ]),
    right:Object.freeze([
      P([ .078,.175,0],[.073,.065,.082]),
      P([ .086,.145,0],[.072,.063,.081]),
      P([ .090,.105,.006],[.069,.060,.077]),
      P([ .092,.070,.012],[.064,.052,.069]),
      P([ .092,.020,.025],[.058,.032,.066])
    ]),
    foot:Object.freeze({centerY:.050,centerZ:.078,r:Object.freeze([.072,.060,.145])})
  }),

  smooth:Object.freeze({shoulders:.012,hands:.008,pelvis:.010,feet:.010}),
  grid:Object.freeze({
    x:Object.freeze([-.390,.390,70]),
    y:Object.freeze([-.050,.640,92]),
    z:Object.freeze([-.260,.410,66])
  }),

  authority:Object.freeze({
    source:'NIM Character Model Sheet — Technical Reference for 3D Modeling',
    version:'1.0',
    file:'visual/nim-parametric-authority/nim-character-model-sheet-v1.json',
    runtimeReady:false,
    designSpace:Object.freeze({sole:0,top:1,height:1}),
    phase:'static-parametric-no-rig-no-character-lab'
  })
});
