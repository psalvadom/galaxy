export const NIM_PARAMETRIC_SPEC_VERSION=1;

export const NIM_PARAMETRIC_SPEC=Object.freeze({
  id:'nim-parametric-v1',
  units:'meters',
  material:Object.freeze({skin:'#F4EFE6',eyes:'#2B2B2B',roughness:.58,metalness:0}),
  head:Object.freeze({
    center:[0,.533,0],
    scale:[.114,.108,.111],
    eyes:Object.freeze([
      Object.freeze({center:[-.044,.535,.107],scale:[.010,.032,.006]}),
      Object.freeze({center:[ .044,.535,.107],scale:[.010,.032,.006]})
    ])
  }),
  torso:Object.freeze([
    Object.freeze({y:.190,rx:.064,rz:.048}),
    Object.freeze({y:.212,rx:.070,rz:.054}),
    Object.freeze({y:.255,rx:.071,rz:.064}),
    Object.freeze({y:.300,rx:.073,rz:.060}),
    Object.freeze({y:.345,rx:.075,rz:.055}),
    Object.freeze({y:.374,rx:.076,rz:.049}),
    Object.freeze({y:.394,rx:.056,rz:.041}),
    Object.freeze({y:.414,rx:.036,rz:.032}),
    Object.freeze({y:.434,rx:.030,rz:.028})
  ]),
  arms:Object.freeze({
    left:Object.freeze([
      Object.freeze({p:[-.049,.382,0],r:[.021,.021,.019]}),
      Object.freeze({p:[-.067,.352,0],r:[.027,.027,.023]}),
      Object.freeze({p:[-.087,.318,.002],r:[.029,.029,.025]}),
      Object.freeze({p:[-.098,.278,.005],r:[.030,.030,.025]}),
      Object.freeze({p:[-.108,.235,.008],r:[.031,.031,.026]}),
      Object.freeze({p:[-.112,.205,.010],r:[.028,.028,.025]}),
      Object.freeze({p:[-.112,.185,.012],r:[.029,.029,.026]})
    ]),
    right:Object.freeze([
      Object.freeze({p:[ .049,.382,0],r:[.021,.021,.019]}),
      Object.freeze({p:[ .067,.352,0],r:[.027,.027,.023]}),
      Object.freeze({p:[ .087,.318,.002],r:[.029,.029,.025]}),
      Object.freeze({p:[ .098,.278,.005],r:[.030,.030,.025]}),
      Object.freeze({p:[ .108,.235,.008],r:[.031,.031,.026]}),
      Object.freeze({p:[ .112,.205,.010],r:[.028,.028,.025]}),
      Object.freeze({p:[ .112,.185,.012],r:[.029,.029,.026]})
    ]),
    hand:Object.freeze({r:[.030,.038,.027],yOffset:-.010})
  }),
  legs:Object.freeze({
    left:Object.freeze([
      Object.freeze({p:[-.047,.198,0],r:[.040,.040,.037]}),
      Object.freeze({p:[-.048,.166,0],r:[.039,.038,.034]}),
      Object.freeze({p:[-.049,.130,.0025],r:[.038,.036,.032]}),
      Object.freeze({p:[-.050,.094,.006],r:[.037,.034,.030]}),
      Object.freeze({p:[-.051,.060,.012],r:[.038,.034,.030]})
    ]),
    right:Object.freeze([
      Object.freeze({p:[ .047,.198,0],r:[.040,.040,.037]}),
      Object.freeze({p:[ .048,.166,0],r:[.039,.038,.034]}),
      Object.freeze({p:[ .049,.130,.0025],r:[.038,.036,.032]}),
      Object.freeze({p:[ .050,.094,.006],r:[.037,.034,.030]}),
      Object.freeze({p:[ .051,.060,.012],r:[.038,.034,.030]})
    ]),
    foot:Object.freeze({centerY:.034,centerZ:.032,r:[.060,.035,.068]})
  }),
  smooth:Object.freeze({body:.018,limbs:.016,pelvis:.016}),
  grid:Object.freeze({x:[-.205,.205,64],y:[-.015,.475,90],z:[-.125,.155,56]}),
  authority:Object.freeze({
    source:'NIM v6/v8 approved silhouette',
    phase:'static-parametric-no-rig-no-lab',
    runtimeReady:false
  })
});
