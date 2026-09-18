import bpy, json, math, os, shutil
from mathutils import Vector

HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
SOURCE_BLEND=os.path.join(ROOT,'visual','premium-base','source','galaxy-robot-premium-base-v1.blend')
OUT=os.path.join(ROOT,'visual','nim-organic-v4')
SOURCE=os.path.join(OUT,'source'); EXPORTS=os.path.join(OUT,'exports'); APPROVALS=os.path.join(OUT,'approvals')
RUNTIME=os.path.join(ROOT,'character-assets','rpm','nim-base-v4.glb')
for p in (SOURCE,EXPORTS,APPROVALS): os.makedirs(p,exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=SOURCE_BLEND)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1.0
scene.render.engine='BLENDER_EEVEE'; scene.eevee.use_gtao=True
scene.eevee.gtao_distance=.14; scene.eevee.gtao_factor=1.10; scene.eevee.use_soft_shadows=True
scene.eevee.taa_render_samples=24; scene.render.resolution_x=640; scene.render.resolution_y=640
scene.render.resolution_percentage=100; scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Filmic'; scene.view_settings.look='Medium High Contrast'

carrier=bpy.data.collections['CARRIER']
arm=next(o for o in carrier.objects if o.type=='ARMATURE')
arm.data.pose_position='REST'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update()
EXPECTED=['root','leg-left','leg-right','torso','arm-left','forearm-left','hand-left','arm-right','forearm-right','hand-right','head']
actual=[b.name for b in arm.data.bones]
if len(actual)!=11 or set(actual)!=set(EXPECTED): raise RuntimeError(f'carrier bones mismatch: {actual}')

old=bpy.data.collections.get('NIM_ORGANIC_V4')
if old:
    for o in list(old.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(old)
nim=bpy.data.collections.new('NIM_ORGANIC_V4'); scene.collection.children.link(nim)
for coll in bpy.data.collections:
    if coll.name in ('PREMIUM_BASE','PREMIUM_JAGUAR_COSTUME','BASE_PROXY','JAGUAR_PROXY'):
        for o in coll.objects: o.hide_render=True
for o in carrier.objects:
    if o.type=='MESH': o.hide_render=True

def srgb_channel_to_linear(v):
    return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4

def rgb(hexv):
    h=hexv.lstrip('#'); s=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(srgb_channel_to_linear(v) for v in s)+(1.0,)

def pbr(name,color,rough=.58,metal=0.0,clearcoat=.03):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=rgb(color)
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    if bs.inputs.get('Clearcoat'): bs.inputs['Clearcoat'].default_value=clearcoat
    if bs.inputs.get('Clearcoat Roughness'): bs.inputs['Clearcoat Roughness'].default_value=.18
    return m
SKIN=pbr('MAT_NIM_SKIN','#F4EFE6',.58,0,.035)
EYE=pbr('MAT_NIM_EYE','#2B2B2B',.22,.01,.08)

def smooth(obj):
    for poly in obj.data.polygons: poly.use_smooth=True

def move_to_nim(obj):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    nim.objects.link(obj)

def rounded_head():
    # Organic head: near-circular front read, compressed depth, naturally narrowing crown/jaw.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=56,ring_count=32,location=(0,.002,.526))
    o=bpy.context.object; o.name='NIM_HEAD'
    o.scale=(.109,.090,.103)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    zmax=max(abs(v.co.z) for v in o.data.vertices)
    for v in o.data.vertices:
        nz=v.co.z/max(1e-6,zmax)
        # Slight superellipse character without flat box sides.
        mid=.86+.14*(1-(abs(nz)**1.5))
        if nz<0: mid*=1+.22*(-nz)
        v.co.x*=mid
        # Face is slightly flatter than the cranium.
        if v.co.y>0: v.co.y*=.965
    o.data.update(); smooth(o); o.data.materials.append(SKIN); move_to_nim(o)
    mw=o.matrix_world.copy(); o.parent=arm; o.parent_type='BONE'; o.parent_bone='head'; o.matrix_world=mw
    o['rpmxBoneBinding']='head'; return o

def eye(name,x):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(x,.094,.526))
    o=bpy.context.object; o.name=name; o.scale=(.010,.006,.031)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); smooth(o); o.data.materials.append(EYE); move_to_nim(o)
    mw=o.matrix_world.copy(); o.parent=arm; o.parent_type='BONE'; o.parent_bone='head'; o.matrix_world=mw
    o['rpmxBoneBinding']='head'; return o

def add_meta(data,co,r,negative=False,stiffness=2.0):
    e=data.elements.new(); e.co=co; e.radius=r; e.stiffness=stiffness
    if hasattr(e,'use_negative'): e.use_negative=negative
    return e

def build_body():
    data=bpy.data.metaballs.new('NIM_BODY_META')
    data.resolution=.0050; data.render_resolution=.0040; data.threshold=.60
    obj=bpy.data.objects.new('NIM_BODY_META',data); nim.objects.link(obj)
    # Neck + shoulder bridge: visually continuous into torso.
    for co,r in [((0,0,.414),.038),((0,0,.392),.045),((0,0,.369),.062)]:
        add_meta(data,co,r)
    # Torso / pelvis: tapered, not a capsule.
    for co,r in [((0,0,.352),.066),((0,0,.326),.078),((0,0,.294),.079),((0,0,.260),.073),((0,0,.230),.066),((0,0,.207),.061)]:
        add_meta(data,co,r)
    # Arms: gentle outward fall and larger organic hands.
    for sx in (-1,1):
        pts=[
            ((sx*.060,0,.354),.029),((sx*.071,0,.336),.029),((sx*.090,0,.307),.029),
            ((sx*.103,.001,.275),.027),((sx*.112,.003,.240),.026),((sx*.118,.005,.204),.026),
            ((sx*.121,.008,.169),.027),((sx*.121,.010,.139),.032),((sx*.117,.011,.120),.031)
        ]
        for co,r in pts: add_meta(data,co,r)
    # Legs: roots grow from pelvis; feet stay compact instead of projecting like shoes.
    for sx in (-1,1):
        pts=[
            ((sx*.038,0,.197),.037),((sx*.041,0,.174),.038),((sx*.044,0,.145),.037),
            ((sx*.047,.002,.112),.035),((sx*.051,.006,.080),.037),((sx*.060,.012,.052),.047),
            ((sx*.069,.023,.030),.055),((sx*.076,.034,.024),.053)
        ]
        for co,r in pts: add_meta(data,co,r)
    # Carve a clean inner-leg valley without creating a mechanical seam.
    cut=add_meta(data,(0,.005,.142),.034,negative=True,stiffness=2.2)
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    bpy.ops.object.convert(target='MESH'); body=bpy.context.object; body.name='BODY_SKIN'
    smooth(body); body.data.materials.append(SKIN)
    # Light corrective smoothing after implicit union.
    sm=body.modifiers.new('NIM_ORGANIC_SMOOTH','SMOOTH'); sm.factor=.35; sm.iterations=3
    bpy.context.view_layer.objects.active=body; bpy.ops.object.modifier_apply(modifier=sm.name)
    return body

def clamp(v,a=0,b=1): return max(a,min(b,v))

def add_weights(body):
    groups={n:body.vertex_groups.new(name=n) for n in EXPECTED}
    for v in body.data.vertices:
        x,y,z=v.co.x,v.co.y,v.co.z; ax=abs(x); side='left' if x>0 else 'right'
        w={}
        # Arms have spatial priority so low hands never inherit leg weights.
        if ax>.085 and z>.105:
            shoulder=clamp((z-.325)/.050)
            if z>=.305:
                w[f'arm-{side}']=1.0-.45*shoulder; w['torso']=.45*shoulder
            elif z>=.245:
                t=clamp((z-.245)/.060); w[f'arm-{side}']=t; w[f'forearm-{side}']=1-t
            elif z>=.155:
                w[f'forearm-{side}']=1.0
            else:
                t=clamp((z-.115)/.040); w[f'forearm-{side}']=t; w[f'hand-{side}']=1-t
        # Legs dominate below pelvis after lateral arm territory is excluded.
        elif z<.205 and ax>.020:
            leg=f'leg-{side}'
            hip=clamp((z-.170)/.040)
            w[leg]=1.0-.40*hip
            w['torso']=.40*hip
        else:
            w['torso']=1.0
            # Upper neck follows head a little so the transition deforms instead of splitting.
            if z>.395:
                h=clamp((z-.395)/.035)*.38; w['torso']=1-h; w['head']=h
        total=sum(w.values()) or 1
        for name,val in w.items():
            if val>0: groups[name].add([v.index],val/total,'REPLACE')
    mod=body.modifiers.new('NIM_ARMATURE','ARMATURE'); mod.object=arm; mod.use_deform_preserve_volume=True
    body.parent=arm; body.matrix_parent_inverse=arm.matrix_world.inverted()
    body['rpmxSkinArchitecture']='single-organic-body-v1'

head=rounded_head(); body=build_body(); add_weights(body)
eyes=[eye('EYE_L',-.043),eye('EYE_R',.043)]
visuals=[head,body,*eyes]
for o in visuals: o['rpmxAssetId']='nim-base-v4'
head['rpmxVisualRole']='head'; body['rpmxVisualRole']='body-skin'
for name,energy in {'KEY':145,'FILL':50,'RIM':80}.items():
    light=bpy.data.objects.get(name)
    if light: light.data.energy=energy
scene.world.color=(.035,.045,.050)
cam=bpy.data.objects.get('CAM_APPROVAL'); assert cam and cam.type=='CAMERA'; scene.camera=cam

def point_at(obj,target): obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def render(path): scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def set_rest():
    arm.data.pose_position='REST'
    if arm.animation_data: arm.animation_data.action=None
    scene.frame_set(0); arm.rotation_euler=(0,0,0); bpy.context.view_layer.update()

set_rest(); cam_radius=math.hypot(cam.location.x,cam.location.y); cam_z=cam.location.z
angles={'front':0,'threeQuarter':41.25,'side':90,'back':180}
for label,deg in angles.items():
    a=math.radians(deg); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),cam_z)
    point_at(cam,(0,0,.32)); render(os.path.join(APPROVALS,f'nim-{label}.png'))
walk=bpy.data.actions.get('walk_character-male-a')
if walk:
    arm.data.pose_position='POSE'; arm.animation_data_create(); arm.animation_data.action=walk; scene.frame_set(8); bpy.context.view_layer.update()
    a=math.radians(41.25); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),cam_z); point_at(cam,(0,0,.32))
    render(os.path.join(APPROVALS,'nim-walk-threeQuarter.png'))
set_rest()

def bounds(objects):
    pts=[]
    for o in objects:
        if o.type!='MESH': continue
        pts.extend([o.matrix_world@Vector(c) for c in o.bound_box])
    mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts)))
    mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
    return mn,mx,mx-mn
mn,mx,size=bounds(visuals)
if not (.58<=size.z<=.66): raise RuntimeError(f'NIM height invalid {size.z:.4f}')
if size.x>.34: raise RuntimeError(f'NIM width invalid {size.x:.4f}')
if len(actual)!=11: raise RuntimeError('carrier skeleton changed')
if len(body.data.vertices)<1000: raise RuntimeError('body mesh unexpectedly low detail')

scene['rpmx_nim_version']=4; scene['rpmx_nim_profile']='single-organic-body-v4'; scene['rpmx_nim_carrier']=arm.name
blend_path=os.path.join(SOURCE,'nim-base-v4.blend'); bpy.ops.wm.save_as_mainfile(filepath=blend_path)
arm.data.pose_position='POSE'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
arm.hide_set(False); arm.select_set(True)
for o in visuals: o.hide_set(False); o.select_set(True)
glb_path=os.path.join(EXPORTS,'nim-base-v4.glb')
bpy.ops.export_scene.gltf(filepath=glb_path,export_format='GLB',use_selection=True,export_apply=False,export_animations=True,export_extras=True)
shutil.copy2(glb_path,RUNTIME)

manifest={
 'ok':True,'schema':'rpmx.nim.base.v4','profile':'single-organic-body-v4','carrierArmature':arm.name,
 'carrierBones':actual,'boneCount':len(actual),'animationActions':len(bpy.data.actions),
 'architecture':{'body':'BODY_SKIN','bodyPhysicalMeshCount':1,'head':'NIM_HEAD','eyes':['EYE_L','EYE_R'],'extraBones':0,'visibleJointSeams':False},
 'boundsM':{'min':[round(q,5) for q in mn],'max':[round(q,5) for q in mx],'size':[round(q,5) for q in size]},
 'mesh':{'bodyVertices':len(body.data.vertices),'bodyTriangles':sum(max(0,len(p.vertices)-2) for p in body.data.polygons)},
 'materials':{'skin':'#F4EFE6','eyes':'#2B2B2B'},
 'blend':os.path.relpath(blend_path,ROOT),'glb':os.path.relpath(glb_path,ROOT),'runtimeGlb':os.path.relpath(RUNTIME,ROOT),
 'gates':{'exact11Bones':True,'singleOrganicBody':True,'headSeparate':True,'walkProof':bool(walk),'animationsPreserved':len(bpy.data.actions)>=30}
}
with open(os.path.join(OUT,'nim-base-manifest-v4.json'),'w') as f: json.dump(manifest,f,indent=2)
print('P0.36.19G NIM Organic v4 build PASS')
print(json.dumps({'bones':len(actual),'actions':len(bpy.data.actions),'boundsM':manifest['boundsM'],'bodyVertices':manifest['mesh']['bodyVertices'],'bodyTriangles':manifest['mesh']['bodyTriangles'],'glb':glb_path},indent=2))
