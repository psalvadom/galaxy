import bpy, json, math, os
from mathutils import Vector

HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
TARGET_PATH=os.path.join(HERE,'galaxy-visual-target-v1.json')
CARRIER_PATH=os.path.join(ROOT,'character-assets','rpm','rpm-base-v3-3.glb')
VIS=os.path.join(ROOT,'visual','blender')
SOURCE=os.path.join(VIS,'source'); EXPORTS=os.path.join(VIS,'exports')
APPROVALS=os.path.join(VIS,'approvals')
for p in (SOURCE,EXPORTS,APPROVALS): os.makedirs(p,exist_ok=True)
with open(TARGET_PATH,'r',encoding='utf-8') as f: SPEC=json.load(f)

# clean scene
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection': bpy.data.collections.remove(c)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1.0
scene.render.engine='BLENDER_EEVEE'; scene.eevee.use_gtao=True
scene.eevee.gtao_distance=.16; scene.eevee.gtao_factor=1.25
scene.render.resolution_x=640; scene.render.resolution_y=640; scene.render.resolution_percentage=100
scene.eevee.taa_render_samples=16
scene.render.image_settings.file_format='PNG'; scene.view_settings.view_transform='Filmic'
scene.view_settings.look='Medium High Contrast'; scene.display.shading.light='STUDIO'
def make_collection(name):
    c=bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in scene.collection.children: scene.collection.children.link(c)
    return c

def move_to(obj,coll):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    coll.objects.link(obj)

def rgb(hexv):
    h=hexv.lstrip('#')
    def linear(v):
        c=v/255.0
        return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return tuple(linear(int(h[i:i+2],16)) for i in (0,2,4))+(1.0,)

def mat(name,color,rough=.5,metal=.0,emission=None):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgb(color)
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    if emission:
        bs.inputs['Emission'].default_value=rgb(emission[0]); bs.inputs['Emission Strength'].default_value=emission[1]
    return m

WHITE=mat('MAT_WHITE','#F2F5F2',.32,.11); DARK=mat('MAT_FACE','#07161D',.18,.28)
EYE=mat('MAT_EYE','#74EFFF',.28,.05,('#74EFFF',2.2)); YELLOW=mat('MAT_JAGUAR','#D99635',.59,0)
CREAM=mat('MAT_CREAM','#F3E3C2',.62,0); BROWN=mat('MAT_DARK','#3B281D',.66,0)
RED=mat('MAT_RED','#A94936',.60,0); GREEN=mat('MAT_GREEN','#45633E',.62,0); GOLD=mat('MAT_GOLD','#CDA04B',.40,.15)
def ellipsoid(name,loc,dims,material,coll,parent=None,segments=40,rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=loc)
    o=bpy.context.object; o.name=name; o.scale=(dims[0]/2,dims[1]/2,dims[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material); move_to(o,coll)
    if parent: o.parent=parent
    return o

def cylinder(name,loc,radius,depth,material,coll,parent=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=radius,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(material); move_to(o,coll)
    if parent: o.parent=parent
    return o

def cone(name,loc,radius,depth,material,coll,parent=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=radius,radius2=0,depth=depth,location=loc,rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(material); move_to(o,coll)
    if parent: o.parent=parent
    return o

def empty(name,coll):
    o=bpy.data.objects.new(name,None); coll.objects.link(o); return o

def head_surface_front_y(x,z,b,offset=0.0):
    head=b['head']; head_c=b['overallHeight']-head['height']/2
    xr=head['width']/2; zr=head['height']/2; yr=head['depth']/2
    q=1.0-(x*x)/(xr*xr)-((z-head_c)*(z-head_c))/(zr*zr)
    return yr*math.sqrt(max(0.0,q))+offset

def curved_face_plate(name,b,material,coll,parent=None):
    f=b['facePlate']; segments=48; rings=10
    verts=[(0.0,head_surface_front_y(0.0,f['centerHeight'],b,f['surfaceOffset']),f['centerHeight'])]
    faces=[]
    for r in range(1,rings+1):
        u=r/rings
        for i in range(segments):
            a=2*math.pi*i/segments
            x=math.cos(a)*(f['width']/2)*u
            z=f['centerHeight']+math.sin(a)*(f['height']/2)*u
            verts.append((x,head_surface_front_y(x,z,b,f['surfaceOffset']),z))
    for i in range(segments): faces.append((0,1+i,1+((i+1)%segments)))
    for r in range(2,rings+1):
        inner=1+(r-2)*segments; outer=1+(r-1)*segments
        for i in range(segments):
            n=(i+1)%segments; a=inner+i; bb=inner+n; c=outer+i; d=outer+n
            faces.extend(((a,c,d),(a,d,bb)))
    mesh_data=bpy.data.meshes.new(name+'_MESH'); mesh_data.from_pydata(verts,[],faces); mesh_data.update()
    obj=bpy.data.objects.new(name,mesh_data); coll.objects.link(obj); obj.data.materials.append(material)
    if parent: obj.parent=parent
    for poly in obj.data.polygons: poly.use_smooth=True
    return obj

def projected_eye(name,x,b,material,coll,parent=None):
    eyes=b['eyes']; z=eyes['centerHeight']; y=head_surface_front_y(x,z,b,b['facePlate']['surfaceOffset']+.0011)
    eye=ellipsoid(name,(x,y,z),(eyes['visualWidth'],.0035,eyes['visualHeight']),material,coll,parent,24,16)
    # approximate tangent yaw for the curved shell
    eye.rotation_euler[2]=0
    return eye

def create_base(prefix,coll):
    root=empty(prefix+'_ROOT',coll); b=SPEC['baseRobot']; head=b['head']; torso=b['torso']; foot=b['foot']
    head_c=.657-head['height']/2
    ellipsoid(prefix+'_HEAD',(0,0,head_c),(head['width'],head['depth'],head['height']),WHITE,coll,root)
    torso_c=.253
    ellipsoid(prefix+'_TORSO',(0,0,torso_c),(torso['width'],torso['depth'],torso['height']),WHITE,coll,root)
    fp=b['facePlate']; curved_face_plate(prefix+'_FACE',b,DARK,coll,root)
    eyes=b['eyes']
    for i,x in enumerate((-eyes['centerSeparation']/2,eyes['centerSeparation']/2)):
        projected_eye(f'{prefix}_EYE_{i}',x,b,EYE,coll,root)
    for sx in (-1,1):
        ellipsoid(prefix+('_UPPER_ARM_L' if sx<0 else '_UPPER_ARM_R'),(sx*.218,0,.305),(.085,.09,.17),WHITE,coll,root)
        ellipsoid(prefix+('_FOREARM_L' if sx<0 else '_FOREARM_R'),(sx*.225,.005,.185),(.078,.082,.15),WHITE,coll,root)
        ellipsoid(prefix+('_HAND_L' if sx<0 else '_HAND_R'),(sx*.225,.015,.105),(.10,.09,.10),WHITE,coll,root)
        ellipsoid(prefix+('_LEG_L' if sx<0 else '_LEG_R'),(sx*.0836,0,.125),(.105,.11,.19),WHITE,coll,root)
        ellipsoid(prefix+('_FOOT_L' if sx<0 else '_FOOT_R'),(sx*.0836,.025,foot['height']/2),(foot['width'],foot['depth'],foot['height']),WHITE,coll,root)
    return root

def boolean_apply(obj,cutter,operation):
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    mod=obj.modifiers.new('AUTH_BOOL','BOOLEAN'); mod.operation=operation; mod.object=cutter
    mod.solver='EXACT'; bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter,do_unlink=True)

def create_hood_shell(root,coll):
    j=SPEC['jaguar']; h=j['hood']; center=(0,0,.513)
    outer=ellipsoid('JAGUAR_HOOD',center,(h['outerWidth'],h['outerDepth'],h['outerHeight']),YELLOW,coll,root,48,32)
    t=sum(h['shellThickness'])/2
    inner=ellipsoid('JAGUAR_HOOD_INNER',center,(h['outerWidth']-2*t,h['outerDepth']-2*t,h['outerHeight']-2*t),YELLOW,coll,None,48,32)
    boolean_apply(outer,inner,'DIFFERENCE')
    opening=h['maxFaceOpening']; bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.155,.519))
    cut=bpy.context.object; cut.name='JAGUAR_FACE_OPENING_CUT'; cut.dimensions=(opening['width'],.30,opening['height'])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); move_to(cut,coll)
    boolean_apply(outer,cut,'DIFFERENCE'); return outer
def create_jaguar(coll):
    root=create_base('JAGUAR_BASE',coll); create_hood_shell(root,coll)
    # partial cheeks + muzzle; no closed cream ring
    for sx in (-1,1):
        ellipsoid('JAGUAR_CHEEK',(sx*.142,.186,.515),(.055,.030,.135),CREAM,coll,root,28,18)
        ellipsoid('JAGUAR_MUZZLE',(sx*.045,.183,.600),(.090,.050,.062),CREAM,coll,root,28,18)
        ellipsoid('JAGUAR_EAR',(sx*.145,-.005,.705),(.090,.085,.120),YELLOW,coll,root,28,18)
        cone('JAGUAR_FANG',(sx*.070,.198,.565),.012,.050,CREAM,coll,root,rot=(math.radians(90),0,0))
    ellipsoid('JAGUAR_NOSE',(0,.205,.617),(.043,.035,.028),BROWN,coll,root,24,14)
    feather_x=(-.145,-.074,0,.074,.145); mats=(GREEN,RED,CREAM,GREEN,RED)
    for i,(x,m) in enumerate(zip(feather_x,mats)):
        f=ellipsoid(f'JAGUAR_FEATHER_{i}',(x,-.025,.758+(.025 if i==2 else 0)),(.045,.035,.145),m,coll,root,24,14)
        f.rotation_euler[1]=math.radians((-22,-11,0,11,22)[i])
    # collar + medallion
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,location=(0,0,.392),major_radius=.145,minor_radius=.014)
    col=bpy.context.object; col.name='JAGUAR_COLLAR'; col.data.materials.append(RED); move_to(col,coll); col.parent=root
    cylinder('JAGUAR_MEDALLION',(0,.145,.365),.030,.012,GOLD,coll,root,rot=(math.radians(90),0,0))
    # paws
    for sx in (-1,1):
        ellipsoid('JAGUAR_PAW_HAND',(sx*.225,.018,.105),(.125,.105,.105),YELLOW,coll,root,28,18)
        ellipsoid('JAGUAR_PAW_BOOT',(sx*.0836,.045,.045),(.150,.190,.090),YELLOW,coll,root,28,18)
    # shield 20 cm diameter on left
    cylinder('JAGUAR_SHIELD',(-.315,.035,.245),SPEC['jaguar']['shieldDiameter']/2,.018,CREAM,coll,root,rot=(math.radians(90),0,0))
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,location=(-.315,.048,.245),major_radius=.101,minor_radius=.009,rotation=(math.radians(90),0,0))
    rim=bpy.context.object; rim.name='JAGUAR_SHIELD_RIM'; rim.data.materials.append(GOLD); move_to(rim,coll); rim.parent=root
    # tail = 5 overlapping capsules, total centerline approx 26.5 cm
    pts=[(.11,-.08,.20),(.16,-.10,.17),(.20,-.11,.13),(.22,-.09,.085),(.205,-.055,.045)]
    for i,p in enumerate(pts): ellipsoid(f'JAGUAR_TAIL_{i}',p,(.055,.055,.085),BROWN if i==4 else YELLOW,coll,root,20,12)
    return root

BASE=make_collection('BASE_PROXY'); JAG=make_collection('JAGUAR_PROXY'); CARRIER=make_collection('CARRIER'); GUIDES=make_collection('GUIDES')
base_root=create_base('BASE',BASE); jag_root=create_jaguar(JAG)

# import current carrier and preserve its rig contract, but hide carrier art in approvals
before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=CARRIER_PATH); imported=[o for o in bpy.data.objects if o not in before]
for o in imported: move_to(o,CARRIER); o.hide_render=True
armatures=[o for o in imported if o.type=='ARMATURE']
required={'root','leg-left','leg-right','torso','arm-left','arm-right','head','forearm-left','hand-left','forearm-right','hand-right'}
carrier_bones=set()
for a in armatures: carrier_bones.update(b.name for b in a.data.bones)
missing=sorted(required-carrier_bones)
if missing: raise RuntimeError('carrier rig missing bones: '+','.join(missing))
# look-dev ground
bpy.ops.mesh.primitive_plane_add(size=4,location=(0,0,0)); ground=bpy.context.object; ground.name='LOOKDEV_GROUND'; move_to(ground,GUIDES)
ground_mat=mat('MAT_GROUND','#17383B',.92,0); ground.data.materials.append(ground_mat)

def point_at(obj,target=Vector((0,0,.39))): obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()

def add_area(name,loc,energy,size,color):
    data=bpy.data.lights.new(name+'_DATA','AREA'); data.energy=energy; data.shape='SQUARE'; data.size=size; data.color=color
    data.use_shadow=True; obj=bpy.data.objects.new(name,data); scene.collection.objects.link(obj); obj.location=loc; point_at(obj); return obj

add_area('KEY',(1.3,1.6,1.8),120,1.2,(1.0,.86,.68))
add_area('FILL',(-1.4,1.0,1.2),35,1.5,(.78,.90,1.0))
add_area('RIM',(-1.0,-1.4,1.5),70,.8,(.45,.72,1.0))
scene.world.color=(.035,.055,.065)

cam_data=bpy.data.cameras.new('CAM_APPROVAL_DATA'); cam=bpy.data.objects.new('CAM_APPROVAL',cam_data); scene.collection.objects.link(cam)
cam_data.lens=55; cam.location=(0,1.88,.98); point_at(cam); scene.camera=cam

def set_variant(which):
    for o in BASE.objects: o.hide_render=(which!='base')
    for o in JAG.objects: o.hide_render=(which!='jaguar')
    for o in CARRIER.objects: o.hide_render=True
    ground.hide_render=False

def render_variant(which,root,scale=1.0):
    set_variant(which); angles={'front':0,'threeQuarter':41.25,'side':90,'back':180}
    for label,deg in angles.items():
        root.rotation_euler[2]=math.radians(deg)
        scene.render.filepath=os.path.join(APPROVALS,f'{which}-{label}.png')
        bpy.ops.render.render(write_still=True)
    root.rotation_euler[2]=0
def guide_box(name,loc,dims):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.display_type='WIRE'; o.hide_render=True; move_to(o,GUIDES); return o

b=SPEC['baseRobot']; h=b['head']; fp=b['facePlate']; j=SPEC['jaguar']; hood=j['hood']
guide_box('GUIDE_BASE_OVERALL',(0,-.45,b['overallHeight']/2),(.48,.02,b['overallHeight']))
guide_box('GUIDE_HEAD',(0,-.45,.657-h['height']/2),(h['width'],.02,h['height']))
guide_box('GUIDE_FACE',(0,-.45,fp['centerHeight']),(fp['width'],.02,fp['height']))
guide_box('GUIDE_JAGUAR_HOOD',(0,-.48,.513),(hood['outerWidth'],.02,hood['outerHeight']))
scene['rpmx_visual_schema']=SPEC['schema']; scene['runtime_baseline_commit']=SPEC['runtimeBaselineCommit']
scene['base_height_m']=b['overallHeight']; scene['face_width_m']=fp['width']; scene['face_height_m']=fp['height']
scene['eye_center_separation_m']=b['eyes']['centerSeparation']; scene['jaguar_hood_depth_m']=hood['outerDepth']
scene['jaguar_rear_clearance_m']=hood['minimumRearClearance']; scene['authority_units']='meters'

render_variant('base',base_root); render_variant('jaguar',jag_root)

# save deterministic authority scene
blend_path=os.path.join(SOURCE,'galaxy-visual-authority-v1.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

def export_variant(name,coll):
    bpy.ops.object.select_all(action='DESELECT')
    chosen=list(CARRIER.objects)+list(coll.objects)
    for o in chosen:
        o.hide_set(False); o.select_set(True)
    out=os.path.join(EXPORTS,name+'.glb')
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_apply=False,export_animations=True)
    return out

base_glb=export_variant('galaxy-robot-v1-authority',BASE)
jag_glb=export_variant('galaxy-jaguar-v1-authority',JAG)
manifest={
    'ok':True,
    'schema':SPEC['schema'],
    'blenderVersion':bpy.app.version_string,
    'carrier':os.path.relpath(CARRIER_PATH,ROOT),
    'carrierArmatures':[a.name for a in armatures],
    'carrierBones':sorted(carrier_bones),
    'requiredBonesPresent':not missing,
    'blend':os.path.relpath(blend_path,ROOT),
    'exports':[os.path.relpath(base_glb,ROOT),os.path.relpath(jag_glb,ROOT)],
    'approvals':[os.path.relpath(os.path.join(APPROVALS,f'{v}-{a}.png'),ROOT) for v in ('base','jaguar') for a in ('front','threeQuarter','side','back')],
    'dimensions':{'baseHeight':b['overallHeight'],'head':h,'facePlate':fp,'eyes':b['eyes'],'jaguarHood':hood},
    'notes':['Blender 3.6.23 selected: server CPU lacks SSE4.2 required by Blender 5.2.1','Carrier rig preserved; authority proxies are non-destructive look-dev geometry']
}
manifest_path=os.path.join(VIS,'authority-manifest-v1.json')
with open(manifest_path,'w',encoding='utf-8') as f: json.dump(manifest,f,indent=2)
print('P0.36.18A authority build PASS')
print(json.dumps({'blend':blend_path,'baseGLB':base_glb,'jaguarGLB':jag_glb,'renders':len(manifest['approvals']),'bones':len(carrier_bones)},indent=2))
