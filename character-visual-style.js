export const GALAXY_ROBOT_VISUAL_STYLE_VERSION=4;

const FACE_PLATE=Object.freeze({
  integrated:true,role:'face',geometry:'curved-shell-patch',
  centerY:.176,halfWidth:.156,halfHeight:.077,surfaceOffset:.00045,
  border:'shell-reveal',borderWeight:'light',eyeContainer:'inside-face-plate',protrusion:'flush',
  eyeY:.184,eyeSpacing:.063,eyeSurfaceOffset:.0011
});

export const GALAXY_ROBOT_VISUAL_STYLE=Object.freeze({
  version:GALAXY_ROBOT_VISUAL_STYLE_VERSION,
  language:'rounded-toy-integrated-face-v4',
  head:Object.freeze({radius:.18,positionY:.17,scale:Object.freeze([1.05,.84,1.02])}),
  facePlate:FACE_PLATE,
  visor:FACE_PLATE,
  face:Object.freeze({eyeScale:1.48,eyeSpacingScale:1.0,mouthVisible:false}),
  torso:Object.freeze({radius:.165,positionY:.030,scale:Object.freeze([1.00,1.08,.82])}),
  limbs:Object.freeze({upperArmRadius:.047,forearmRadius:.042,handRadius:.050,legHeight:.120,footRadius:.068}),
  detail:Object.freeze({runtime:'simple-readable',hero:'same-silhouette-more-material-detail'})
});

export const JAGUAR_VISUAL_STYLE_VERSION=5;
export const JAGUAR_VISUAL_STYLE=Object.freeze({
  version:JAGUAR_VISUAL_STYLE_VERSION,
  language:'costume-360-sculpt-v5',
  hood:Object.freeze({radius:.205,position:Object.freeze([0,.17,-.002]),scale:Object.freeze([1.08,.96,.88]),frontDepthScale:1.02,rearDepthScale:.86,napeDepthScale:.82,templeFlare:.035,crownFlatten:.025}),
  faceFrame:Object.freeze({role:'frame',notSeparateFace:true,shape:'partial-cheeks',borderWeight:'light',muzzleAbovePlate:true}),
  cheek:Object.freeze({radius:.066,x:.139,y:.183,z:.105,scale:Object.freeze([.42,.92,.20])}),
  muzzle:Object.freeze({radius:.044,y:.286,z:.112,zScale:.30}),
  spots:Object.freeze({budget:10,frontBudget:6,rearBudget:4}),
  feathers:Object.freeze({budget:5,shape:'rounded-leaf'}),
  collar:Object.freeze({toothBudget:5}),
  silhouette:Object.freeze({shieldScale:1.08,tailSegments:5,pawScale:1.08})
});