export const GALAXY_ROBOT_VISUAL_STYLE_VERSION=2;

export const GALAXY_ROBOT_VISUAL_STYLE=Object.freeze({
  version:GALAXY_ROBOT_VISUAL_STYLE_VERSION,
  language:'rounded-toy-v2',
  head:Object.freeze({radius:.18,positionY:.17,scale:Object.freeze([1.05,.84,1.02])}),
  visor:Object.freeze({
    radius:.143,positionY:.176,positionZ:.168,scale:Object.freeze([.96,.49,.105]),
    bezelRadius:.128,bezelTube:.010,bezelZ:.181,bezelScale:Object.freeze([1.04,.68,.28]),
    shellFrontZ:.1836,glassFrontZ:.183015,bezelFrontZ:.1838,eyeFrontZ:.1834
  }),
  torso:Object.freeze({radius:.165,positionY:.030,scale:Object.freeze([1.00,1.08,.82])}),
  limbs:Object.freeze({upperArmRadius:.047,forearmRadius:.042,handRadius:.050,legHeight:.120,footRadius:.068}),
  detail:Object.freeze({runtime:'simple-readable',hero:'same-silhouette-more-material-detail'})
});

export const JAGUAR_VISUAL_STYLE_VERSION=2;
export const JAGUAR_VISUAL_STYLE=Object.freeze({
  version:JAGUAR_VISUAL_STYLE_VERSION,
  language:'costume-simple-readable-v2',
  hood:Object.freeze({radius:.205,position:Object.freeze([0,.17,-.006]),scale:Object.freeze([1.08,.96,.88])}),
  faceFrame:Object.freeze({radius:.142,tube:.010,position:Object.freeze([0,.178,.1806]),scale:Object.freeze([1.02,.65,.26])}),
  muzzle:Object.freeze({radius:.044,y:.286,z:.125,zScale:.38}),
  spots:Object.freeze({budget:5}),
  feathers:Object.freeze({budget:5,shape:'rounded-leaf'}),
  collar:Object.freeze({toothBudget:5}),
  silhouette:Object.freeze({shieldScale:1,tailSegments:5,pawScale:1})
});