import * as THREE from './vendor/three.module.js';

const {Vector3,Quaternion,Euler,MathUtils:{degToRad}}=THREE;
const rotation=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(
  new Euler(degToRad(x),degToRad(y),degToRad(z),'YXZ')
);

// The v5 arm bones have different local axes on each side. Describe a hinge
// in the model's bind pose, then convert its rotation and offset to parent space.
function hinge(bone,pivot){
  const parent=bone.parent,local=parent.worldToLocal(pivot.clone());
  const basis=parent.getWorldQuaternion(new Quaternion()),inverse=basis.clone().invert();
  const offset=bone.position.clone().sub(local);
  return delta=>{
    const q=inverse.clone().multiply(delta).multiply(basis);
    return {position:offset.clone().applyQuaternion(q).add(local),quaternion:q.multiply(bone.quaternion)};
  };
}

// Build once per shared GLB. Individual actors still own their mixers and fades.
export function buildNimGameClips(scene,source){
  scene.updateMatrixWorld(true);
  const bone=name=>scene.getObjectByName(name);
  const arms=[1,-1].map(sign=>{
    const side=sign===1?'left':'right';
    return {
      side,sign,
      shoulder:hinge(bone('arm-'+side),new Vector3(sign*.088,.319,-.014)),
      elbow:hinge(bone('forearm-'+side),new Vector3(sign*.111,.244,-.014))
    };
  });
  // The stock walk includes a jump at every stride. Keep its duration, but
  // support the body on the planted foot so the loaded arm doesn't bounce.
  const positions=bone('NIM_CANON_BODY_SKIN').geometry.attributes.position;
  for(const arm of arms){
    arm.leg=bone('leg-'+arm.side);
    arm.sole=[];
    for(let i=0;i<positions.count;i++){
      if(positions.getX(i)*arm.sign>0&&positions.getY(i)<.065)
        arm.sole.push(new Vector3().fromBufferAttribute(positions,i).sub(arm.leg.position));
    }
  }
  function step({sign,leg,sole},phase,bob){
    const angle=-sign*degToRad(24)*Math.sin(phase);
    const cos=Math.cos(angle),sin=Math.sin(angle);
    let ground=Infinity,tilted=Infinity;
    for(const {y,z} of sole){
      ground=Math.min(ground,y);
      tilted=Math.min(tilted,y*cos-z*sin);
    }
    const position=leg.position.clone();
    position.y+=ground-tilted-bob+.016*Math.max(0,sign*Math.cos(phase))**2;
    return {position,quaternion:new Quaternion().setFromAxisAngle(new Vector3(1,0,0),angle)};
  }
  function clip(name,original,carrying=false){
    const walk=original.name==='walk'||original.name==='sprint';
    const work=original.name==='interact-right',sit=original.name==='sit';
    const idle=original.name==='idle';
    const steps=idle?64:walk||work?32:1;
    const duration=idle?4.2:original.duration;
    const times=[],samples=new Map();
    function add(node,pose){
      for(const [property,value] of Object.entries(pose)){
        const key=node+'.'+property;
        if(!samples.has(key))samples.set(key,[]);
        samples.get(key).push(...value.toArray());
      }
    }
    for(let i=0;i<=steps;i++){
      const phase=i/steps*2*Math.PI,stride=walk?Math.sin(phase):0;
      const reach=work ? .5-.5*Math.cos(phase) : 0;
      times.push(duration*i/steps);
      const turn=(carrying?2:5)*stride,lean=work?(carrying?2:4)*reach:0;
      if(original.name==='walk'){
        const bob=.008*Math.cos(phase)**2;
        add('root',{position:new Vector3(0,bob,0)});
        for(const arm of arms)add('leg-'+arm.side,step(arm,phase,bob));
      }
      if(idle){
        // Slightly shorter inhale than exhale. Keep the pelvis and feet planted.
        const b=.5-.5*Math.cos(phase+.29*(1-Math.cos(phase)));
        const chest=new Vector3(1+.009*b,1+.013*b,1+.025*b);
        const position=bone('torso').position.clone();
        position.y+=.0036*b;
        add('torso',{position,scale:chest,quaternion:rotation(-.95*b)});
        // Compensate for inherited scale to preserve the shape of the head.
        add('head',{scale:new Vector3(1,1,1).divide(chest),quaternion:rotation(.55*b+.24*Math.sin(phase),.48*Math.sin(phase))});
      }else{
        add('torso',{quaternion:rotation(lean,turn)});
        add('head',{quaternion:rotation(-lean*.55,-turn*.7)});
      }
      for(const {side,sign,shoulder,elbow} of arms){
        let swing=0,flex=0,open=0;
        if(idle){
          const follow=.5-.5*Math.cos(phase-.25);
          swing=.8*follow;
          flex=1.3*follow;
          open=1.2*follow;
        }else if(walk){
          swing=-sign*stride*18;
          flex=9-sign*5*Math.sin(phase-.35);
          open=3;
        }else if(sit){
          swing=25;flex=42;open=3;
        }else if(work){
          swing=sign<0?13+reach*16:4+reach*2;
          flex=sign<0?36+reach*13:12+reach*3;
          open=3;
        }
        if(carrying&&sign<0){
          swing=17+reach*9;
          flex=65+reach*2;
          open=5;
        }
        add('arm-'+side,shoulder(rotation(-swing,0,sign*open)));
        add('forearm-'+side,elbow(rotation(-flex)));
      }
    }
    const tracks=idle||original.name==='walk'?[]:original.tracks.filter(track=>/^(root|leg-left|leg-right)\./.test(track.name));
    for(const [key,values] of samples){
      const Track=key.endsWith('.quaternion')?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
      tracks.push(new Track(key,times,values));
    }
    return new THREE.AnimationClip(name,duration,tracks);
  }
  const result=source.map(c=>['idle','walk','sprint','sit','interact-right'].includes(c.name)?clip(c.name,c):c);
  result.push(clip('carry-walk',source.find(c=>c.name==='walk'),true),
    clip('carry-serve',source.find(c=>c.name==='interact-right'),true));
  return result;
}
