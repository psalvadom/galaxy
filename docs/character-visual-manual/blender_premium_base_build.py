import bpy, json, math, os
from mathutils import Vector

HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
AUTH_BLEND=os.path.join(ROOT,'visual','blender','source','galaxy-visual-authority-v1.blend')
SPEC_PATH=os.path.join(HERE,'galaxy-visual-target-v1.json')
OUT_ROOT=os.path.join(ROOT,'visual','premium-base')
SOURCE=os.path.join(OUT_ROOT,'source'); EXPORTS=os.path.join(OUT_ROOT,'exports')
APPROVALS=os.path.join(OUT_ROOT,'approvals')
for p in (SOURCE,EXPORTS,APPROVALS): os.makedirs(p,exist_ok=True)
with open(SPEC_PATH,'r',encoding='utf-8') as f: SPEC=json.load(f)

bpy.ops.wm.open_mainfile(filepath=AUTH_BLEND)
scene=bpy.context.scene
FAST=os.getenv('RPMX_PREMIUM_FAST','0')=='1'
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1.0
scene.render.engine='BLENDER_EEVEE'; scene.eevee.use_gtao=True
scene.eevee.gtao_distance=.14; scene.eevee.gtao_factor=1.15
scene.eevee.use_soft_shadows=True; scene.eevee.taa_render_samples=(4 if FAST else 32)
scene.render.resolution_x=(384 if FAST else 768); scene.render.resolution_y=(384 if FAST else 768); scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Filmic'; scene.view_settings.look='Medium High Contrast'

# Rebuild a clean premium collection from the accepted authority proxy.
old=bpy.data.collections.get('PREMIUM_BASE')
if old:
    for o in list(old.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(old)
premium=bpy.data.collections.new('PREMIUM_BASE'); scene.collection.children.link(premium)
base=bpy.data.collections['BASE_PROXY']; carrier=bpy.data.collections['CARRIER']
arm=next(o for o in carrier.objects if o.type=='ARMATURE')
arm.data.pose_position='REST'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update()
for o in carrier.objects:
    if o.type=='MESH': o.hide_render=True
for cname in ('BASE_PROXY','JAGUAR_PROXY'):
    for o in bpy.data.collections[cname].objects: o.hide_render=True

root=bpy.data.objects.new('PREMIUM_ROOT',None); premium.objects.link(root)
root['visualProfile']='galaxy-premium-base-v1'; root['authoritySchema']=SPEC['schema']

def rgb(hexv):
    h=hexv.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1.0,)
def pbr(name,color,rough,metal,clearcoat=0.0,clearcoat_rough=.08,emission=None):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgb(color)
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    if bs.inputs.get('Clearcoat'): bs.inputs['Clearcoat'].default_value=clearcoat
    if bs.inputs.get('Clearcoat Roughness'): bs.inputs['Clearcoat Roughness'].default_value=clearcoat_rough
    if emission:
        bs.inputs['Emission'].default_value=rgb(emission[0]); bs.inputs['Emission Strength'].default_value=emission[1]
    return m

WHITE=pbr('MAT_PREMIUM_WHITE','#F2F5F2',.31,.11,.18,.07)
FACE=pbr('MAT_PREMIUM_FACE','#07161D',.18,.28,.36,.06)
EYE=pbr('MAT_PREMIUM_EYE','#74EFFF',.28,.05,.12,.10,('#74EFFF',1.45))
JOINT=pbr('MAT_PREMIUM_JOINT','#C6D1CF',.38,.13,.08,.12)
SOLE=pbr('MAT_PREMIUM_SOLE','#53605E',.43,.10,.05,.15)
ACCENT=pbr('MAT_PREMIUM_ACCENT','#2AA89B',.33,.14,.16,.08)

def smooth(obj):
    if obj.type!='MESH': return
    for poly in obj.data.polygons: poly.use_smooth=True
    if hasattr(obj.data,'use_auto_smooth'): obj.data.use_auto_smooth=True
parts={}
for src in base.objects:
    if src.type!='MESH': continue
    dup=src.copy(); dup.data=src.data.copy(); premium.objects.link(dup)
    dup.name=src.name.replace('BASE_','PREMIUM_'); dup.matrix_world=src.matrix_world.copy(); dup.parent=root; dup.hide_render=False; dup.hide_set(False)
    smooth(dup)
    if 'FACE' in dup.name: dup.data.materials.clear(); dup.data.materials.append(FACE)
    elif 'EYE_' in dup.name: dup.data.materials.clear(); dup.data.materials.append(EYE)
    elif 'HAND_' in dup.name: dup.data.materials.clear(); dup.data.materials.append(JOINT)
    else: dup.data.materials.clear(); dup.data.materials.append(WHITE)
    parts[dup.name]=dup

# Premium mechanical details remain inside the authority silhouette.
def ellipsoid(name,loc,dims,material,parent_bone=None,segments=32,rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc)
    o=bpy.context.object; o.name=name; o.scale=(dims[0]/2,dims[1]/2,dims[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material); smooth(o)
    for c in list(o.users_collection): c.objects.unlink(o)
    premium.objects.link(o); parts[name]=o
    if parent_bone: o['targetBone']=parent_bone
    return o
def torus(name,loc,major,minor,material,rot=(0,0,0),parent_bone=None):
    bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=loc,major_radius=major,minor_radius=minor,rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(material); smooth(o)
    for c in list(o.users_collection): c.objects.unlink(o)
    premium.objects.link(o); parts[name]=o
    if parent_bone: o['targetBone']=parent_bone
    return o

# Neck gasket, chest identity ring and shoulder sockets.
torus('PREMIUM_NECK_GASKET',(0,0,.365),.122,.006,JOINT,parent_bone='torso')
torus('PREMIUM_CHEST_RING',(0,.139,.303),.034,.006,ACCENT,rot=(math.radians(90),0,0),parent_bone='torso')
for sx,label,bone in [(-1,'L','arm-right'),(1,'R','arm-left')]:
    ellipsoid(f'PREMIUM_SHOULDER_SOCKET_{label}',(sx*.176,0,.305),(.060,.066,.074),JOINT,parent_bone=bone,segments=28,rings=18)
# Dark sole inset stays inside each accepted foot envelope.
for sx,label,bone in [(-1,'L','leg-right'),(1,'R','leg-left')]:
    ellipsoid(f'PREMIUM_SOLE_{label}',(sx*.0836,.028,.010),(.110,.138,.018),SOLE,parent_bone=bone,segments=28,rings=16)
BINDINGS={
 'PREMIUM_HEAD':'head','PREMIUM_FACE':'head','PREMIUM_EYE_0':'head','PREMIUM_EYE_1':'head',
 'PREMIUM_TORSO':'torso',
 'PREMIUM_UPPER_ARM_L':'arm-right','PREMIUM_FOREARM_L':'forearm-right','PREMIUM_HAND_L':'hand-right',
 'PREMIUM_UPPER_ARM_R':'arm-left','PREMIUM_FOREARM_R':'forearm-left','PREMIUM_HAND_R':'hand-left',
 'PREMIUM_LEG_L':'leg-right','PREMIUM_FOOT_L':'leg-right',
 'PREMIUM_LEG_R':'leg-left','PREMIUM_FOOT_R':'leg-left',
}

def bind_to_bone(obj,bone):
    assert bone in arm.data.bones, f'missing bone {bone}'
    mw=obj.matrix_world.copy(); obj.parent=arm; obj.parent_type='BONE'; obj.parent_bone=bone; obj.matrix_world=mw
    obj['rpmxBoneBinding']=bone

for name,obj in parts.items():
    bone=BINDINGS.get(name) or obj.get('targetBone')
    if bone: bind_to_bone(obj,bone)

# Contact shadow tuning on the existing three-light authority rig.
for name in ('KEY','FILL','RIM'):
    light=bpy.data.objects.get(name)
    if light and hasattr(light.data,'use_shadow'): light.data.use_shadow=True
    if light and hasattr(light.data,'use_contact_shadow'): light.data.use_contact_shadow=True
# Lighting remains stylized but gains stronger separation and floor contact.
for name,energy in {'KEY':150,'FILL':45,'RIM':90}.items():
    light=bpy.data.objects.get(name)
    if light: light.data.energy=energy
scene.world.color=(.028,.045,.052)

cam=bpy.data.objects.get('CAM_APPROVAL'); assert cam and cam.type=='CAMERA'
scene.camera=cam

def point_at(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def render(path):
    scene.render.filepath=path; bpy.ops.render.render(write_still=True)

def set_rest():
    arm.data.pose_position='REST'
    if arm.animation_data: arm.animation_data.action=None
    scene.frame_set(0); arm.rotation_euler=(0,0,0)

set_rest()
angles=({'front':0,'threeQuarter':41.25} if FAST else {'front':0,'threeQuarter':41.25,'side':90,'back':180})
cam_radius=math.hypot(old_loc.x,old_loc.y) if 'old_loc' in globals() else math.hypot(cam.location.x,cam.location.y)
base_cam_z=cam.location.z
for label,deg in angles.items():
    a=math.radians(deg); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),base_cam_z); point_at(cam,Vector((0,0,.39)))
    render(os.path.join(APPROVALS,f'premium-{label}.png'))
cam.location=(0,cam_radius,base_cam_z); point_at(cam,Vector((0,0,.39)))
if FAST:
    print('FAST preview complete')
    bpy.ops.wm.quit_blender(); raise SystemExit(0)

# Face close-up validates that the black face is a shell patch, not a protruding visor.
old_loc=cam.location.copy(); old_rot=cam.rotation_euler.copy(); old_lens=cam.data.lens
cam.location=(0,1.10,.67); cam.data.lens=70; point_at(cam,Vector((0,0,.525)))
render(os.path.join(APPROVALS,'premium-face-closeup.png'))
cam.location=old_loc; cam.rotation_euler=old_rot; cam.data.lens=old_lens

# One animated proof frame confirms the rigid shell modules follow the carrier rig.
walk=bpy.data.actions.get('walk_character-male-a')
if walk:
    arm.data.pose_position='POSE'; arm.animation_data_create(); arm.animation_data.action=walk
    scene.frame_set(8); a=math.radians(41.25); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),base_cam_z); point_at(cam,Vector((0,0,.39)))
    render(os.path.join(APPROVALS,'premium-walk-threeQuarter.png'))
    cam.location=(0,cam_radius,base_cam_z); point_at(cam,Vector((0,0,.39)))
set_rest()

# Dimensional and material gates before export.
b=SPEC['baseRobot']; head=parts['PREMIUM_HEAD']; face=parts['PREMIUM_FACE']
def near(actual,target,tol,label):
    if abs(actual-target)>tol: raise RuntimeError(f'{label}: {actual:.6f} outside {target:.6f} ± {tol:.6f}')
near(head.dimensions.x,b['head']['width'],.005,'head width')
near(head.dimensions.z,b['head']['height'],.005,'head height')
near(face.dimensions.x,b['facePlate']['width'],.002,'face width')
near(face.dimensions.z,b['facePlate']['height'],.002,'face height')
for name,obj in parts.items():
    if obj.type=='MESH' and not all(p.use_smooth for p in obj.data.polygons):
        raise RuntimeError(f'flat shading remains on {name}')
bound={name:obj.get('rpmxBoneBinding') for name,obj in parts.items() if obj.get('rpmxBoneBinding')}
if len(bound)!=len(parts):
    missing=sorted(set(parts)-set(bound)); raise RuntimeError('unbound premium parts: '+','.join(missing))

scene['rpmx_premium_base_version']=1
scene['rpmx_premium_base_profile']='premium-collectible-toy'
scene['rpmx_premium_face_role']='face'
scene['rpmx_premium_rig_carrier']=arm.name
blend_path=os.path.join(SOURCE,'galaxy-robot-premium-base-v1.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

# Export only the premium shell + rig carrier, never the hidden original human carrier meshes.
# glTF action baking must run in POSE mode; REST mode would export static animation tracks.
arm.data.pose_position='POSE'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
arm.hide_set(False); arm.select_set(True); root.select_set(True)
for obj in parts.values(): obj.hide_set(False); obj.select_set(True)
glb_path=os.path.join(EXPORTS,'galaxy-robot-v1-premium-base.glb')
bpy.ops.export_scene.gltf(filepath=glb_path,export_format='GLB',use_selection=True,
    export_apply=False,export_animations=True,export_extras=True)
approvals=[f'premium-{a}.png' for a in ('front','threeQuarter','side','back')]
approvals+=['premium-face-closeup.png','premium-walk-threeQuarter.png']
manifest={
    'ok':True,'schema':'rpmx.galaxy.premium-base.v1','blenderVersion':bpy.app.version_string,
    'authoritySchema':SPEC['schema'],'carrierArmature':arm.name,
    'carrierBones':sorted(b.name for b in arm.data.bones),'animationActions':len(bpy.data.actions),
    'profile':'premium-collectible-toy','baseHeightM':b['overallHeight'],
    'headM':b['head'],'facePlateM':b['facePlate'],'eyesM':b['eyes'],
    'premiumDetails':['neck-gasket','chest-ring','shoulder-sockets','sole-insets'],
    'materials':{
        'white':{'roughness':.31,'metallic':.11,'clearcoat':.18},
        'face':{'roughness':.18,'metallic':.28,'clearcoat':.36},
        'eyes':{'roughness':.28,'metallic':.05,'emission':1.45},
        'joint':{'roughness':.38,'metallic':.13},
    },
    'boneBindings':bound,
    'blend':os.path.relpath(blend_path,ROOT),'glb':os.path.relpath(glb_path,ROOT),
    'approvals':[os.path.join('visual','premium-base','approvals',x) for x in approvals],
    'gates':{'dimensions':True,'smoothShading':True,'allPartsBoneBound':True,'carrierArtExcluded':True},
}
manifest_path=os.path.join(OUT_ROOT,'premium-base-manifest-v1.json')
with open(manifest_path,'w',encoding='utf-8') as f: json.dump(manifest,f,indent=2)
print('P0.36.18B premium base build PASS')
print(json.dumps({'blend':blend_path,'glb':glb_path,'parts':len(parts),'bound':len(bound),'actions':len(bpy.data.actions),'renders':len(approvals)},indent=2))
