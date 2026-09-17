import bpy, json, math, os
from mathutils import Vector

HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
PREMIUM_BLEND=os.path.join(ROOT,'visual','premium-base','source','galaxy-robot-premium-base-v1.blend')
SPEC_PATH=os.path.join(HERE,'galaxy-visual-target-v1.json')
OUT_ROOT=os.path.join(ROOT,'visual','premium-jaguar')
SOURCE=os.path.join(OUT_ROOT,'source'); EXPORTS=os.path.join(OUT_ROOT,'exports'); APPROVALS=os.path.join(OUT_ROOT,'approvals')
for p in (SOURCE,EXPORTS,APPROVALS): os.makedirs(p,exist_ok=True)
with open(SPEC_PATH,'r',encoding='utf-8') as f: SPEC=json.load(f)

bpy.ops.wm.open_mainfile(filepath=PREMIUM_BLEND)
scene=bpy.context.scene; scene.render.engine='BLENDER_EEVEE'; scene.eevee.use_gtao=True
scene.eevee.gtao_distance=.14; scene.eevee.gtao_factor=1.15; scene.eevee.use_soft_shadows=True
scene.eevee.taa_render_samples=24; scene.render.resolution_x=640; scene.render.resolution_y=640
scene.render.resolution_percentage=100; scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Filmic'; scene.view_settings.look='Medium High Contrast'
carrier=bpy.data.collections['CARRIER']; premium=bpy.data.collections['PREMIUM_BASE']; jag_src=bpy.data.collections['JAGUAR_PROXY']
arm=next(o for o in carrier.objects if o.type=='ARMATURE'); arm.data.pose_position='REST'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update()
old=bpy.data.collections.get('PREMIUM_JAGUAR_COSTUME')
if old:
    for o in list(old.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(old)
coll=bpy.data.collections.new('PREMIUM_JAGUAR_COSTUME'); scene.collection.children.link(coll)
root=bpy.data.objects.new('PREMIUM_JAGUAR_ROOT',None); coll.objects.link(root)
root['visualProfile']='galaxy-premium-jaguar-v1'; root['authoritySchema']=SPEC['schema']

def rgb(hexv):
    h=hexv.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1.0,)
def pbr(name,color,rough,metal=0.0,clearcoat=0.0):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=rgb(color)
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    if bs.inputs.get('Clearcoat'): bs.inputs['Clearcoat'].default_value=clearcoat
    return m
YELLOW=pbr('MAT_PREMIUM_JAGUAR','#D99635',.59)
CREAM=pbr('MAT_PREMIUM_JAGUAR_CREAM','#F3E3C2',.62)
DARK=pbr('MAT_PREMIUM_JAGUAR_DARK','#3B281D',.66)
SPOT_DARK=pbr('MAT_PREMIUM_JAGUAR_SPOT','#160A05',.72)
RED=pbr('MAT_PREMIUM_JAGUAR_RED','#A94936',.56)
GREEN=pbr('MAT_PREMIUM_JAGUAR_GREEN','#45633E',.58)
GOLD=pbr('MAT_PREMIUM_JAGUAR_GOLD','#CDA04B',.40,.15,.08)
SCULPT={'frontDepthScale':1.02,'rearFrontDepthRatio':.8431,'templeFlare':.035,'crownFlatten':.025,'napeScale':.95}
def smoothstep01(v):
    v=max(0.0,min(1.0,v)); return v*v*(3-2*v)
def sculpt_hood_mesh(obj):
    h=SPEC['jaguar']['hood']; b=h['outerDepth']/2; c=h['outerHeight']/2
    raw_front=max(v.co.y for v in obj.data.vertices); raw_rear=abs(min(v.co.y for v in obj.data.vertices))
    rear_scale=(raw_front*SCULPT['frontDepthScale']*SCULPT['rearFrontDepthRatio'])/raw_rear
    for v in obj.data.vertices:
        x,y,z=v.co.x,v.co.y,v.co.z; vn=max(-1,min(1,z/c)); dn=max(-1,min(1,y/b)); blend=smoothstep01(abs(dn))
        middle=(1-min(1,abs(vn)))*(1-min(1,abs(dn))); x*=1+SCULPT['templeFlare']*middle
        if z>0: z*=1-SCULPT['crownFlatten']*vn*vn
        if y>=0: depth_scale=1+(SCULPT['frontDepthScale']-1)*blend
        else:
            depth_scale=1+(rear_scale-1)*blend
            if vn<-.08:
                nape_blend=min(1,(-vn-.08)/.92); depth_scale+=(rear_scale*SCULPT['napeScale']-rear_scale)*blend*nape_blend
        v.co.x=x; v.co.y=y*depth_scale; v.co.z=z
    obj.data.update(); return {'rearScale':rear_scale,'rawFront':raw_front,'rawRear':raw_rear}
def smooth(obj):
    if obj.type=='MESH':
        for poly in obj.data.polygons: poly.use_smooth=True

def material_for(name):
    n=name.upper()
    if 'CHEEK' in n or 'MUZZLE' in n or 'FANG' in n or 'SHIELD' in n and 'RIM' not in n: return CREAM
    if 'NOSE' in n: return DARK
    if 'TAIL' in n: return DARK if '_4' in n else YELLOW
    if 'COLLAR' in n: return RED
    if 'RED' in n: return RED
    if 'GREEN' in n: return GREEN
    if 'MEDALLION' in n or 'RIM' in n: return GOLD
    if 'FEATHER' in n:
        idx=int(n.rsplit('_',1)[-1].split('.')[0]); return (GREEN,RED,CREAM,GREEN,RED)[idx]
    return YELLOW

def binding_for(name,x):
    n=name.upper()
    if any(k in n for k in ('HOOD','CHEEK','MUZZLE','EAR','FANG','NOSE','FEATHER','SPOT')): return 'head'
    if any(k in n for k in ('COLLAR','MEDALLION','TAIL')): return 'torso'
    if 'PAW_HAND' in n or 'HAND_CLAW' in n: return 'hand-right' if x<0 else 'hand-left'
    if 'PAW_BOOT' in n or 'FOOT_CLAW' in n: return 'leg-right' if x<0 else 'leg-left'
    if 'SHIELD' in n: return 'hand-right'
    raise RuntimeError('no binding for '+name)
parts={}
sculpt_meta=None
def bind(obj,bone):
    assert bone in arm.data.bones, 'missing bone '+bone
    mw=obj.matrix_world.copy(); obj.parent=arm; obj.parent_type='BONE'; obj.parent_bone=bone; obj.matrix_world=mw
    obj['rpmxBoneBinding']=bone; obj['rpmxCostumeId']='costume.jaguar-warrior.v1'; parts[obj.name]=obj

for src in list(jag_src.objects):
    if src.type!='MESH' or not src.name.startswith('JAGUAR_') or src.name.startswith('JAGUAR_BASE_') or 'JAGUAR_CHEEK' in src.name.upper(): continue
    dup=src.copy(); dup.data=src.data.copy(); dup.name='PREMIUM_'+src.name.replace('.','_'); dup.matrix_world=src.matrix_world.copy()
    coll.objects.link(dup); dup.hide_render=False; dup.hide_set(False); smooth(dup)
    dup.data.materials.clear(); dup.data.materials.append(material_for(src.name))
    if src.name=='JAGUAR_HOOD': sculpt_meta=sculpt_hood_mesh(dup)
    bind(dup,binding_for(src.name,dup.matrix_world.translation.x))

def ellipsoid(name,loc,dims,material,bone,segments=28,rings=18):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc)
    o=bpy.context.object; o.name=name; o.scale=(dims[0]/2,dims[1]/2,dims[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material); smooth(o)
    for c in list(o.users_collection): c.objects.unlink(o)
    coll.objects.link(o); bind(o,bone); return o

def cone(name,loc,radius,depth,material,bone,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=radius,radius2=0,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(material); smooth(o)
    for c in list(o.users_collection): c.objects.unlink(o)
    coll.objects.link(o); bind(o,bone); return o
def box(name,loc,dims,material,bone):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material)
    for c in list(o.users_collection): c.objects.unlink(o)
    coll.objects.link(o); bind(o,bone); return o

def hood_surface_y(x,z,front=True,offset=.002):
    h=SPEC['jaguar']['hood']; a=h['outerWidth']/2; b=h['outerDepth']/2; c=h['outerHeight']/2; dz=z-.513
    q=1-(x*x)/(a*a)-(dz*dz)/(c*c); raw=b*math.sqrt(max(0,q)); blend=smoothstep01(raw/b if b else 0)
    vn=max(-1,min(1,dz/c if c else 0))
    if front: scale=1+(SCULPT['frontDepthScale']-1)*blend; return raw*scale+offset
    scale=1+(sculpt_meta['rearScale']-1)*blend
    if vn<-.08:
        nape_blend=min(1,(-vn-.08)/.92); scale+=(sculpt_meta['rearScale']*SCULPT['napeScale']-sculpt_meta['rearScale'])*blend*nape_blend
    return -raw*scale-offset

def hood_front_y(x,z,offset=.002): return hood_surface_y(x,z,True,offset)
def hood_back_y(x,z,offset=.002): return hood_surface_y(x,z,False,offset)

spot_specs=[(-.118,.611,.040,.026),(.118,.611,.040,.026),(-.158,.548,.036,.024),(.158,.548,.036,.024),(-.078,.680,.034,.023),(.078,.680,.034,.023)]
for i,(x,z,w,h) in enumerate(spot_specs):
    ellipsoid(f'PREMIUM_JAGUAR_SPOT_{i}',(x,hood_front_y(x,z),z),(w,.009,h),SPOT_DARK,'head',24,14)
rear_spots=[(-.090,.598,.036,.024),(.105,.521,.034,.022)]
for i,(x,z,w,h) in enumerate(rear_spots,6):
    ellipsoid(f'PREMIUM_JAGUAR_SPOT_{i}',(x,hood_back_y(x,z),z),(w,.009,h),SPOT_DARK,'head',24,14)
for i,sx in enumerate((-1,1),8):
    ellipsoid(f'PREMIUM_JAGUAR_SPOT_{i}',(sx*.218,-.045,.557),(.009,.036,.028),SPOT_DARK,'head',24,14)
for sx,label in [(-1,'L'),(1,'R')]:
    x=sx*.158; z=.525
    ellipsoid(f'PREMIUM_JAGUAR_CHEEK_{label}',(x,hood_front_y(x,z,.006),z),(.046,.018,.072),CREAM,'head',24,14)

for sx,label,bone in [(-1,'L','hand-right'),(1,'R','hand-left')]:
    for i,dx in enumerate((-.026,0,.026)):
        cone(f'PREMIUM_JAGUAR_HAND_CLAW_{label}_{i}',(sx*.225+dx,.078,.088),.006,.021,CREAM,bone,rot=(math.radians(90),0,0))
for sx,label,bone in [(-1,'L','leg-right'),(1,'R','leg-left')]:
    for i,dx in enumerate((-.030,0,.030)):
        cone(f'PREMIUM_JAGUAR_FOOT_CLAW_{label}_{i}',(sx*.0836+dx,.146,.040),.007,.025,CREAM,bone,rot=(math.radians(90),0,0))

for sx,label in [(-1,'L'),(1,'R')]:
    ellipsoid(f'PREMIUM_JAGUAR_INNER_EAR_{label}',(sx*.145,.041,.708),(.048,.018,.070),DARK,'head',24,14)

box('PREMIUM_JAGUAR_SHIELD_RED',(-.345,.050,.272),(.075,.006,.065),RED,'hand-right')
box('PREMIUM_JAGUAR_SHIELD_GREEN',(-.285,.050,.218),(.075,.006,.065),GREEN,'hand-right')
# Approval scene: premium base plus structural Jaguar; costume owns head shell, hands and feet.
for cname in ('BASE_PROXY','JAGUAR_PROXY'):
    for o in bpy.data.collections[cname].objects: o.hide_render=True
for o in carrier.objects:
    if o.type=='MESH': o.hide_render=True
for o in premium.objects: o.hide_render=False
for name in ('PREMIUM_HEAD','PREMIUM_HAND_L','PREMIUM_HAND_R','PREMIUM_FOOT_L','PREMIUM_FOOT_R','PREMIUM_SOLE_L','PREMIUM_SOLE_R'):
    o=bpy.data.objects.get(name)
    if o: o.hide_render=True
for o in parts.values(): o.hide_render=False
for name in ('PREMIUM_EYE_0','PREMIUM_EYE_1'):
    o=bpy.data.objects.get(name)
    if o: o.hide_render=False

cam=bpy.data.objects.get('CAM_APPROVAL'); assert cam and cam.type=='CAMERA'; scene.camera=cam
def point_at(obj,target=Vector((0,0,.43))): obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
def render(path): scene.render.filepath=path; bpy.ops.render.render(write_still=True)
cam_radius=math.hypot(cam.location.x,cam.location.y); base_z=cam.location.z
angles={'front':0,'threeQuarter':41.25,'side':90,'back':180}
for label,deg in angles.items():
    a=math.radians(deg); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),base_z); point_at(cam)
    render(os.path.join(APPROVALS,f'jaguar-premium-{label}.png'))
cam.location=(0,cam_radius,base_z); point_at(cam)
# Animated proof: rigid costume modules follow the existing carrier bones.
walk=bpy.data.actions.get('walk_character-male-a')
if walk:
    arm.data.pose_position='POSE'; arm.animation_data_create(); arm.animation_data.action=walk; scene.frame_set(8)
    a=math.radians(41.25); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),base_z); point_at(cam)
    render(os.path.join(APPROVALS,'jaguar-premium-walk-threeQuarter.png'))
arm.data.pose_position='REST'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); cam.location=(0,cam_radius,base_z); point_at(cam); bpy.context.view_layer.update()

j=SPEC['jaguar']; hood=next(o for o in parts.values() if o.name.startswith('PREMIUM_JAGUAR_HOOD'))
def near(actual,target,tol,label):
    if abs(actual-target)>tol: raise RuntimeError(f'{label}: {actual:.6f} outside {target:.6f} ± {tol:.6f}')
near(hood.dimensions.x,j['hood']['outerWidth']*(1+SCULPT['templeFlare']),.012,'hood sculpt width')
near(hood.dimensions.z,j['hood']['outerHeight']*(1-SCULPT['crownFlatten']/2),.012,'hood sculpt height')
rear_y=min((hood.matrix_world @ v.co).y for v in hood.data.vertices); front_y=max((hood.matrix_world @ v.co).y for v in hood.data.vertices)
rear_clearance=abs(rear_y)-SPEC['baseRobot']['head']['depth']/2; rear_front_ratio=abs(rear_y)/front_y
near(rear_front_ratio,SCULPT['rearFrontDepthRatio'],.03,'hood rear/front depth ratio')
if rear_front_ratio>.90: raise RuntimeError(f'rear/front ratio {rear_front_ratio:.6f}')
if len([n for n in parts if 'SPOT_' in n])!=10: raise RuntimeError('spot budget mismatch')
if len([n for n in parts if 'FEATHER_' in n])!=5: raise RuntimeError('feather budget mismatch')
unbound=[name for name,obj in parts.items() if not obj.get('rpmxBoneBinding')]
if unbound: raise RuntimeError('unbound costume parts: '+','.join(unbound))
scene['rpmx_premium_jaguar_version']=2; scene['rpmx_premium_jaguar_profile']='structural-shell-v2-360-sculpt'
blend_path=os.path.join(SOURCE,'galaxy-jaguar-premium-costume-v1.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

arm.data.pose_position='POSE'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
arm.hide_set(False); arm.select_set(True); root.select_set(True)
for obj in parts.values(): obj.hide_set(False); obj.select_set(True)
glb_path=os.path.join(EXPORTS,'galaxy-jaguar-v1-premium-costume.glb')
bpy.ops.export_scene.gltf(filepath=glb_path,export_format='GLB',use_selection=True,export_apply=False,export_animations=False,export_extras=True)

manifest={
 'ok':True,'schema':'rpmx.galaxy.premium-jaguar.v1','blenderVersion':bpy.app.version_string,
 'authoritySchema':SPEC['schema'],'costumeId':'costume.jaguar-warrior.v1','profile':'structural-shell-v2-360-sculpt',
 'parts':len(parts),'boneBindings':{n:o.get('rpmxBoneBinding') for n,o in parts.items()},
 'hood':{'widthM':hood.dimensions.x,'depthM':hood.dimensions.y,'heightM':hood.dimensions.z,'frontDepthM':front_y,'rearDepthM':abs(rear_y),'rearFrontDepthRatio':rear_front_ratio,'rearClearanceLegacyM':rear_clearance,'trueShell':True,'replacementShell':True,'sculptProfile':'asymmetric-forward-volume-v1'},
 'spotCount':len([n for n in parts if 'SPOT_' in n]),'featherCount':len([n for n in parts if 'FEATHER_' in n]),
 'basePartsOwned':['head-shell','hands','feet'],'facePlateOwned':False,
 'blend':os.path.relpath(blend_path,ROOT),'glb':os.path.relpath(glb_path,ROOT),
 'approvals':[os.path.join('visual','premium-jaguar','approvals',f'jaguar-premium-{a}.png') for a in angles]+[os.path.join('visual','premium-jaguar','approvals','jaguar-premium-walk-threeQuarter.png')],
 'gates':{'dimensions':True,'rearDepthRatio':True,'baseOwnership':True,'allPartsBoneBound':True,'trueHoodShell':True}
}
with open(os.path.join(OUT_ROOT,'premium-jaguar-manifest-v1.json'),'w',encoding='utf-8') as f: json.dump(manifest,f,indent=2)
print('P0.36.18G premium Jaguar sculpt build PASS')
print(json.dumps({'glb':glb_path,'parts':len(parts),'rearFrontDepthRatio':rear_front_ratio,'spots':manifest['spotCount'],'feathers':manifest['featherCount']},indent=2))
