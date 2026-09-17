import bpy, json, math, os, shutil
from mathutils import Vector

HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
SOURCE_BLEND=os.path.join(ROOT,'visual','premium-base','source','galaxy-robot-premium-base-v1.blend')
OUT=os.path.join(ROOT,'visual','nim-canon-v3')
SOURCE=os.path.join(OUT,'source'); EXPORTS=os.path.join(OUT,'exports'); APPROVALS=os.path.join(OUT,'approvals')
RUNTIME=os.path.join(ROOT,'character-assets','rpm','nim-base-v3.glb')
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
if set(actual)!=set(EXPECTED) or len(actual)!=11: raise RuntimeError(f'carrier bones mismatch: {actual}')

old=bpy.data.collections.get('NIM_CANON')
if old:
    for o in list(old.objects): bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(old)
nim=bpy.data.collections.new('NIM_CANON'); scene.collection.children.link(nim)
for coll in bpy.data.collections:
    if coll.name in ('PREMIUM_BASE','PREMIUM_JAGUAR_COSTUME','BASE_PROXY','JAGUAR_PROXY'):
        for o in coll.objects: o.hide_render=True
for o in carrier.objects:
    if o.type=='MESH': o.hide_render=True
def srgb_channel_to_linear(v):
    v=float(v)
    return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
def rgb(hexv):
    h=hexv.lstrip('#'); srgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(srgb_channel_to_linear(v) for v in srgb)+(1.0,)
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
    if obj.type!='MESH': return
    for poly in obj.data.polygons: poly.use_smooth=True

def ellipsoid(name,loc,dims,segments=32,rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc)
    o=bpy.context.object; o.name=name; o.scale=(dims[0]/2,dims[1]/2,dims[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); smooth(o)
    return o
# NIM canonical silhouette: visually seamless organic regions on the exact carrier.
def loft(name,rings,segments=28,cap_factor=.62):
    verts=[]; faces=[]
    top=rings[0]; bottom=rings[-1]
    verts.append((top[0],top[1],top[2]+min(top[3],top[4])*cap_factor)); top_idx=0
    ring_ids=[]
    for cx,cy,cz,rx,ry in rings:
        ids=[]
        for i in range(segments):
            a=2*math.pi*i/segments; ids.append(len(verts)); verts.append((cx+rx*math.cos(a),cy+ry*math.sin(a),cz))
        ring_ids.append(ids)
    bottom_idx=len(verts); verts.append((bottom[0],bottom[1],bottom[2]-min(bottom[3],bottom[4])*cap_factor))
    first=ring_ids[0]
    for i in range(segments): faces.append((top_idx,first[i],first[(i+1)%segments]))
    for r in range(len(ring_ids)-1):
        u,v=ring_ids[r],ring_ids[r+1]
        for i in range(segments):
            j=(i+1)%segments; faces.append((u[i],v[i],v[j],u[j]))
    last=ring_ids[-1]
    for i in range(segments): faces.append((last[i],bottom_idx,last[(i+1)%segments]))
    me=bpy.data.meshes.new(name+'_MESH'); me.from_pydata(verts,[],faces); me.update()
    obj=bpy.data.objects.new(name,me); nim.objects.link(obj); obj.data.materials.append(SKIN); smooth(obj)
    # Catmull-Clark removes the technical ring/fan reading while preserving the authored silhouette.
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    sub=obj.modifiers.new(name+'_ORGANIC_SUBDIV','SUBSURF'); sub.subdivision_type='CATMULL_CLARK'; sub.levels=2; sub.render_levels=2
    bpy.ops.object.modifier_apply(modifier=sub.name); smooth(obj); obj.select_set(False)
    return obj

def bind_rigid(obj,bone):
    assert bone in arm.data.bones, bone
    mw=obj.matrix_world.copy(); obj.parent=arm; obj.parent_type='BONE'; obj.parent_bone=bone; obj.matrix_world=mw
    obj['rpmxBoneBinding']=bone

def skin_arm(obj,side):
    groups={n:obj.vertex_groups.new(name=n) for n in (f'arm-{side}',f'forearm-{side}',f'hand-{side}')}
    for v in obj.data.vertices:
        z=v.co.z
        if z>=.260: row={f'arm-{side}':1}
        elif z>=.220:
            t=(z-.220)/.040; row={f'arm-{side}':t,f'forearm-{side}':1-t}
        elif z>=.150: row={f'forearm-{side}':1}
        elif z>=.115:
            t=(z-.115)/.035; row={f'forearm-{side}':t,f'hand-{side}':1-t}
        else: row={f'hand-{side}':1}
        total=sum(row.values())
        for n,w in row.items(): groups[n].add([v.index],w/total,'REPLACE')
    m=obj.modifiers.new('NIM_ARMATURE','ARMATURE'); m.object=arm; m.use_deform_preserve_volume=True
    obj.parent=arm; obj.matrix_parent_inverse=arm.matrix_world.inverted(); obj['rpmxSkinChain']=f'arm-{side}>forearm-{side}>hand-{side}'

# NIM v2 Canon Match: Kai-like head, Luma softness, Nim body proportions.
# The rig is unchanged; only visual shells move around the same carrier anchors.
head=ellipsoid('NIM_HEAD',(0,.003,.526),(.242,.190,.205),44,30); head.data.materials.append(SKIN)
for v in head.data.vertices:
    nz=max(-1,min(1,v.co.z/(.205/2)))
    # Canon sheet target: head is ~1/3 of total height, not a mascot sphere.
    taper=.87+.12*((nz+1)/2)
    v.co.x*=taper
    v.co.y*=.94
    if v.co.y>0: v.co.y+=.0045*(1-abs(nz))
head.data.update(); smooth(head)
for c in list(head.users_collection): c.objects.unlink(head)
nim.objects.link(head); bind_rigid(head,'head')

# Only ~10 mm is visually exposed between torso and head.
neck=ellipsoid('NIM_NECK',(0,0,.414),(.056,.052,.040),28,18); neck.data.materials.append(SKIN); smooth(neck)
for c in list(neck.users_collection): c.objects.unlink(neck)
nim.objects.link(neck); bind_rigid(neck,'torso')

# Torso is not an oval: narrow collar -> soft shoulder/chest -> restrained waist/pelvis.
torso=loft('NIM_TORSO',[(0,0,.397,.030,.029),(0,0,.389,.046,.041),(0,0,.372,.071,.055),(0,0,.344,.086,.064),(0,0,.309,.090,.067),(0,0,.270,.086,.065),(0,0,.231,.079,.062),(0,0,.196,.071,.057)],36,.38)
bind_rigid(torso,'torso')

arms=[]
for sx,side in [(1,'left'),(-1,'right')]:
    # Shoulder root is deliberately buried inside the torso shell to erase the doll-joint read.
    arm_obj=loft(f'NIM_ARM_{side.upper()}',[(sx*.085,0,.371,.023,.022),(sx*.091,0,.358,.029,.028),(sx*.098,0,.334,.030,.029),(sx*.105,0,.301,.029,.028),(sx*.110,.002,.265,.027,.026),(sx*.113,.004,.226,.026,.025),(sx*.114,.006,.187,.026,.025),(sx*.112,.008,.151,.030,.027),(sx*.109,.010,.123,.031,.028)],28,.38)
    skin_arm(arm_obj,side); arms.append(arm_obj)

legs=[]
for sx,side in [(1,'left'),(-1,'right')]:
    # Roots sit closer together and overlap the pelvis; feet flare softly rather than reading as boots.
    leg=loft(f'NIM_LEG_{side.upper()}',[(sx*.041,0,.202,.032,.031),(sx*.042,0,.187,.037,.035),(sx*.043,0,.158,.035,.033),(sx*.044,.002,.124,.033,.032),(sx*.045,.007,.087,.032,.033),(sx*.046,.024,.052,.038,.043),(sx*.047,.050,.030,.042,.047)],30,.38)
    bind_rigid(leg,f'leg-{side}'); legs.append(leg)

# Eyes remain the only facial geometry.
eyes=[]
for sx,label in [(-1,'L'),(1,'R')]:
    eye=ellipsoid(f'EYE_{label}',(sx*.046,.101,.526),(.020,.011,.061),24,16); eye.data.materials.append(EYE); smooth(eye)
    for c in list(eye.users_collection): c.objects.unlink(eye)
    nim.objects.link(eye); bind_rigid(eye,'head'); eyes.append(eye)

visuals=[head,neck,torso,*arms,*legs,*eyes]
for obj in visuals: obj['rpmxAssetId']='nim-base-v3'
head['rpmxVisualRole']='head'; torso['rpmxVisualRole']='torso'; neck['rpmxVisualRole']='neck'
# Reuse the validated lookdev lights/camera from the current Blender authority.
for name,energy in {'KEY':145,'FILL':50,'RIM':80}.items():
    light=bpy.data.objects.get(name)
    if light:
        light.data.energy=energy
        if hasattr(light.data,'use_shadow'): light.data.use_shadow=True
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
    point_at(cam,(0,0,.325)); render(os.path.join(APPROVALS,f'nim-{label}.png'))
cam.location=(0,cam_radius,cam_z); point_at(cam,(0,0,.325))
# Animated proof frame: NIM must deform on the existing carrier, not a new skeleton.
walk=bpy.data.actions.get('walk_character-male-a')
if walk:
    arm.data.pose_position='POSE'; arm.animation_data_create(); arm.animation_data.action=walk; scene.frame_set(8); bpy.context.view_layer.update()
    a=math.radians(41.25); cam.location=(cam_radius*math.sin(a),cam_radius*math.cos(a),cam_z); point_at(cam,(0,0,.325))
    render(os.path.join(APPROVALS,'nim-walk-threeQuarter.png'))
set_rest(); cam.location=(0,cam_radius,cam_z); point_at(cam,(0,0,.325))

# Quantitative gates.
def world_bounds(objects):
    pts=[]
    for obj in objects:
        if obj.type!='MESH': continue
        for corner in obj.bound_box: pts.append(obj.matrix_world @ Vector(corner))
    mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts)))
    mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
    return mn,mx,mx-mn
mn,mx,size=world_bounds(visuals)
if not (.58 <= size.z <= .68): raise RuntimeError(f'NIM height outside carrier scale: {size.z:.4f}')
if size.x>.48: raise RuntimeError(f'NIM too wide: {size.x:.4f}')
if len(actual)!=11 or set(actual)!=set(EXPECTED): raise RuntimeError('carrier skeleton changed')
for obj in arms:
    names={g.name for g in obj.vertex_groups}
    side='left' if obj.name.endswith('LEFT') else 'right'
    expected={f'arm-{side}',f'forearm-{side}',f'hand-{side}'}
    if names!=expected: raise RuntimeError(f'arm groups mismatch {obj.name}: {names}')
for obj in [head,neck,torso,*legs,*eyes]:
    if not obj.get('rpmxBoneBinding'): raise RuntimeError(f'unbound rigid region {obj.name}')

scene['rpmx_nim_version']=3; scene['rpmx_nim_profile']='canon-match-v3'; scene['rpmx_nim_carrier']=arm.name
blend_path=os.path.join(SOURCE,'nim-base-v3.blend'); bpy.ops.wm.save_as_mainfile(filepath=blend_path)

# Export NIM + carrier with all inherited animations.
arm.data.pose_position='POSE'
if arm.animation_data: arm.animation_data.action=None
scene.frame_set(0); bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
arm.hide_set(False); arm.select_set(True)
for obj in visuals: obj.hide_set(False); obj.select_set(True)
glb_path=os.path.join(EXPORTS,'nim-base-v3.glb')
bpy.ops.export_scene.gltf(filepath=glb_path,export_format='GLB',use_selection=True,export_apply=False,export_animations=True,export_extras=True)
shutil.copy2(glb_path,RUNTIME)

triangles={obj.name:sum(max(0,len(p.vertices)-2) for p in obj.data.polygons) for obj in visuals}
vertices={obj.name:len(obj.data.vertices) for obj in visuals}
approvals=[os.path.join('visual','nim-canon-v3','approvals',f'nim-{a}.png') for a in angles]
approvals.append(os.path.join('visual','nim-canon-v3','approvals','nim-walk-threeQuarter.png'))
manifest={
 'ok':True,'schema':'rpmx.nim.base.v3','profile':'canon-match-v3','blenderVersion':bpy.app.version_string,
 'carrierArmature':arm.name,'carrierBones':actual,'boneCount':len(actual),'animationActions':len(bpy.data.actions),
 'architecture':{'organicRegions':[o.name for o in [head,neck,torso,*arms,*legs]],'eyes':['EYE_L','EYE_R'],'visualSeams':'overlap-hidden','singlePhysicalMesh':False,'extraBones':0},
 'boundsM':{'min':[round(v,5) for v in mn],'max':[round(v,5) for v in mx],'size':[round(v,5) for v in size]},
 'mesh':{'vertices':vertices,'triangles':triangles,'totalVertices':sum(vertices.values()),'totalTriangles':sum(triangles.values())},
 'materials':{
   'skin':{'name':'MAT_NIM_SKIN','base':'#F4EFE6','roughness':.58,'metallic':0,'clearcoat':.035},
   'eyes':{'name':'MAT_NIM_EYE','base':'#2B2B2B','roughness':.22,'metallic':.01,'clearcoat':.08}
 },
 'blend':os.path.relpath(blend_path,ROOT),'glb':os.path.relpath(glb_path,ROOT),'runtimeGlb':os.path.relpath(RUNTIME,ROOT),
 'approvals':approvals,
 'gates':{'exact11Bones':True,'organicNoVisibleJointIntent':True,'eyesHeadBound':True,'carrierScale':True,'walkProof':bool(walk),'animationsPreserved':len(bpy.data.actions)>=30}
}
manifest_path=os.path.join(OUT,'nim-base-manifest-v3.json')
with open(manifest_path,'w',encoding='utf-8') as f: json.dump(manifest,f,indent=2)
print('P0.36.19F NIM Canon Match v3 build PASS')
print(json.dumps({'blend':blend_path,'glb':glb_path,'runtime':RUNTIME,'bones':len(actual),'actions':len(bpy.data.actions),'boundsM':manifest['boundsM'],'vertices':manifest['mesh']['totalVertices'],'triangles':manifest['mesh']['totalTriangles']},indent=2))
