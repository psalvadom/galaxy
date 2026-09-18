export const NIM_PARAMETRIC_SPEC_VERSION=3;

const P=(p,r)=>Object.freeze({p:Object.freeze(p),r:Object.freeze(r)});
const S=(y,rx,rz)=>Object.freeze({y,rx,rz});

export const NIM_PARAMETRIC_SPEC=Object.freeze({
  id:'nim-canon-sheet-v1',
  sheetVersion:'1.0',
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
      P([-.185,.500,0],[.100,.095,.120]),
      P([-.205,.455,0],[.100,.100,.120]),
      P([-.220,.400,.005],[.098,.105,.118]),
      P([-.232,.340,.010],[.095,.105,.115]),
      P([-.242,.285,.018],[.090,.100,.110]),
      P([-.242,.235,.025],[.090,.095,.110]),
      P([-.238,.200,.030],[.090,.090,.110])
    ]),
    right:Object.freeze([
      P([ .185,.500,0],[.100,.095,.120]),
      P([ .205,.455,0],[.100,.100,.120]),
      P([ .220,.400,.005],[.098,.105,.118]),
      P([ .232,.340,.010],[.095,.105,.115]),
      P([ .242,.285,.018],[.090,.100,.110]),
      P([ .242,.235,.025],[.090,.095,.110]),
      P([ .238,.200,.030],[.090,.090,.110])
    ]),
    hand:Object.freeze({r:Object.freeze([.095,.070,.115]),yOffset:-.012})
  }),

  legs:Object.freeze({
    left:Object.freeze([
      P([-.078,.175,0],[.125,.090,.140]),
      P([-.086,.145,0],[.125,.085,.140]),
      P([-.090,.105,.006],[.120,.080,.132]),
      P([-.092,.070,.012],[.125,.065,.125]),
      P([-.092,.020,.025],[.115,.018,.125])
    ]),
    right:Object.freeze([
      P([ .078,.175,0],[.125,.090,.140]),
      P([ .086,.145,0],[.125,.085,.140]),
      P([ .090,.105,.006],[.120,.080,.132]),
      P([ .092,.070,.012],[.125,.065,.125]),
      P([ .092,.020,.025],[.115,.018,.125])
    ]),
    foot:Object.freeze({centerY:.0382,centerZ:.0855,r:Object.freeze([.130,.030,.280])})
  }),

  smooth:Object.freeze({body:.030,limbs:.026,pelvis:.030}),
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
