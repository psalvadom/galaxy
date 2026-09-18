import bpy, math, os, json
from mathutils import Vector

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
OUT=os.path.join(ROOT,'visual','nim-v6-organic-surface')
SRC=os.path.join(OUT,'source'); REND=os.path.join(OUT,'renders')
os.makedirs(SRC,exist_ok=True); os.makedirs(REND,exist_ok=True)
TOTAL=.64

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1.0
scene.render.engine='BLENDER_EEVEE'
scene.eevee.use_gtao=True; scene.eevee.gtao_distance=.16; scene.eevee.gtao_factor=.72
scene.eevee.use_soft_shadows=True; scene.eevee.taa_render_samples=16
scene.render.resolution_x=720; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Filmic'; scene.view_settings.look='Medium High Contrast'

def srgb(v):
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

def hexrgb(h):
    h=h.lstrip('#')
    vals=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(srgb(v) for v in vals)+(1,)
def mat(name,color,rough=.58):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=hexrgb(color)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=0
    return m

SKIN=mat('MAT_NIM_SKIN','#F4EFE6',.58)
EYE=mat('MAT_NIM_EYE','#2B2B2B',.22)
body_sources=[]

def smooth(obj):
    if obj.type=='MESH':
        for p in obj.data.polygons: p.use_smooth=True

def ring_body(name,sections,n=20):
    verts=[]; faces=[]
    for z,rx,ry in sections:
        for i in range(n):
            a=2*math.pi*i/n
            verts.append((rx*math.cos(a),ry*math.sin(a),z))
    for j in range(len(sections)-1):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; c=(j+1)*n+(i+1)%n; d=(j+1)*n+i
            faces.append((a,b,c,d))
    faces.append(tuple(range(n-1,-1,-1)))
    base=(len(sections)-1)*n; faces.append(tuple(base+i for i in range(n)))
    me=bpy.data.meshes.new(name+'Mesh'); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); scene.collection.objects.link(o); smooth(o); return o
def curve_tube(name,points,base=.03):
    cu=bpy.data.curves.new(name+'Curve','CURVE'); cu.dimensions='3D'
    cu.resolution_u=8; cu.bevel_depth=base; cu.bevel_resolution=5; cu.fill_mode='FULL'
    sp=cu.splines.new('NURBS'); sp.points.add(len(points)-1)
    sp.order_u=min(4,len(points)); sp.use_endpoint_u=True
    for p,(x,y,z,r) in zip(sp.points,points):
        p.co=(x,y,z,1); p.radius=r/base
    o=bpy.data.objects.new(name,cu); scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); smooth(o); return o

def uv_ellipsoid(name,loc,scale,segments=32,rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    smooth(o); return o

# Torso/neck control volume derived from canonical front/profile sheets.
sections=[
    (.434,.036,.032),(.414,.044,.038),(.394,.062,.045),(.374,.076,.049),
    (.344,.075,.055),(.307,.073,.060),(.270,.069,.064),(.235,.071,.064),
    (.207,.070,.054),(.192,.064,.048)
]
trunk=ring_body('BLOCKOUT_TRUNK',sections); body_sources.append(trunk)

for s in (-1,1):
    arm=curve_tube('BLOCKOUT_ARM_L' if s<0 else 'BLOCKOUT_ARM_R',[
        (s*.052,0,.386,.022),(s*.067,0,.360,.024),(s*.087,.002,.320,.026),
        (s*.104,.005,.276,.029),(s*.118,.008,.230,.030),(s*.118,.010,.190,.030),
        (s*.112,.012,.158,.030)
    ],base=.028)
    body_sources.append(arm)
for s in (-1,1):
    leg=curve_tube('BLOCKOUT_LEG_L' if s<0 else 'BLOCKOUT_LEG_R',[
        (s*.049,0,.202,.045),(s*.052,0,.168,.045),(s*.054,.002,.130,.044),
        (s*.055,.005,.092,.043),(s*.056,.012,.058,.044)
    ],base=.04)
    body_sources.append(leg)
    foot=uv_ellipsoid('BLOCKOUT_FOOT_L' if s<0 else 'BLOCKOUT_FOOT_R',
                      (s*.061,.042,.032),(.068,.082,.035),28,18)
    body_sources.append(foot)

# Fuse blockout into a single sculpt surface; no metaballs are used.
bpy.ops.object.select_all(action='DESELECT')
for o in body_sources: o.select_set(True)
bpy.context.view_layer.objects.active=trunk
bpy.ops.object.join()
sculpt=bpy.context.object; sculpt.name='BODY_SCULPT_TARGET'
sculpt.data.remesh_voxel_size=.0052
sculpt.data.remesh_voxel_adaptivity=0
bpy.ops.object.voxel_remesh()
smooth(sculpt)
sm=sculpt.modifiers.new('SCULPT_SMOOTH','SMOOTH'); sm.factor=.48; sm.iterations=12
bpy.context.view_layer.objects.active=sculpt; bpy.ops.object.modifier_apply(modifier=sm.name)
lap=sculpt.modifiers.new('SCULPT_LAPLACIAN','LAPLACIANSMOOTH'); lap.lambda_factor=.12; lap.iterations=6; lap.use_volume_preserve=True
bpy.ops.object.modifier_apply(modifier=lap.name)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')

# Retopologize to the actual control cage, then project subdivision back to sculpt authority.
body=sculpt.copy(); body.data=sculpt.data.copy(); scene.collection.objects.link(body)
body.name='BODY_SKIN'
bpy.context.view_layer.objects.active=body
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True)
try:
    bpy.ops.object.quadriflow_remesh(target_faces=1800,preserve_sharp=False,preserve_boundary=False,
                                    smooth_normals=True,use_mesh_symmetry=True)
    cage_method='quadriflow'
except Exception as exc:
    cage_method='voxel-decimate-fallback'
    dec=body.modifiers.new('CAGE_DECIMATE','DECIMATE'); dec.ratio=.16
    bpy.ops.object.modifier_apply(modifier=dec.name)
smooth(body)
sh=body.modifiers.new('CAGE_SHRINKWRAP','SHRINKWRAP'); sh.target=sculpt
sh.wrap_method='NEAREST_SURFACEPOINT'; sh.wrap_mode='ON_SURFACE'
bpy.context.view_layer.objects.active=body; bpy.ops.object.modifier_apply(modifier=sh.name)
sub=body.modifiers.new('CAGE_SUBDIV','SUBSURF'); sub.subdivision_type='CATMULL_CLARK'
sub.levels=2; sub.render_levels=2
bpy.ops.object.modifier_apply(modifier=sub.name)
sm=body.modifiers.new('FINAL_SMOOTH','SMOOTH'); sm.factor=.20; sm.iterations=2
bpy.ops.object.modifier_apply(modifier=sm.name)
body.data.materials.append(SKIN)
body['rpmxTopology']='organic-surface-v6'
body['rpmxCageMethod']=cage_method
# Shape approval renders the continuous sculpt authority, not provisional retopology.
body.hide_render=True
sculpt.hide_render=False; sculpt.hide_viewport=False
if not sculpt.data.materials:
    sculpt.data.materials.append(SKIN)

# Head is deliberately separate from the continuous body.
bpy.ops.mesh.primitive_uv_sphere_add(segments=56,ring_count=32,location=(0,.000,.533))
head=bpy.context.object; head.name='NIM_HEAD'
head.scale=(.114,.111,.108); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
for v in head.data.vertices:
    nz=v.co.z/.108
    # Keep a full lower cranium and a slightly flatter facial plane.
    v.co.x*=.96+.04*(1-abs(nz)**2)
    if nz < 0:
        jaw=1+.065*(-nz)
        v.co.x*=jaw
        v.co.y*=jaw
    if v.co.y>0: v.co.y*=.94
head.data.update(); smooth(head); head.data.materials.append(SKIN)

def eye(name,x):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,location=(x,.107,.535))
    o=bpy.context.object; o.name=name; o.scale=(.010,.006,.032)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    smooth(o); o.data.materials.append(EYE); return o

eyes=[eye('EYE_L',-.044),eye('EYE_R',.044)]
# Clean studio.
bpy.ops.mesh.primitive_plane_add(size=4,location=(0,0,-.002))
floor=bpy.context.object; floor.name='GROUND'
fm=mat('MAT_GROUND','#F7F7F5',.82); floor.data.materials.append(fm)
scene.world=bpy.data.worlds.new('WORLD'); scene.world.color=(.96,.96,.96)

def area(name,loc,energy,size):
    data=bpy.data.lights.new(name,'AREA'); data.energy=energy; data.size=size
    o=bpy.data.objects.new(name,data); scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(0,0,0); return o
key=area('KEY',(1.6,-2.0,2.4),650,2.8)
fill=area('FILL',(-1.5,-1.1,1.6),320,3.0)
rim=area('RIM',(0,1.8,2.1),420,2.0)

def point_at(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for l in (key,fill,rim): point_at(l,(0,0,.32))

camdata=bpy.data.cameras.new('CAM_APPROVAL'); cam=bpy.data.objects.new('CAM_APPROVAL',camdata)
scene.collection.objects.link(cam); scene.camera=cam; camdata.type='ORTHO'; camdata.ortho_scale=.78

def render_view(name,deg):
    a=math.radians(deg); r=1.65
    cam.location=(r*math.sin(a),-r*math.cos(a),.34)
    point_at(cam,(0,0,.32))
    scene.render.filepath=os.path.join(REND,f'nim-v6-{name}.png')
    bpy.ops.render.render(write_still=True)

for name,deg in [('front',0),('threeQuarter',42),('side',90),('back',180)]:
    render_view(name,deg)
# Measurements and authority save.
visuals=[body,head,*eyes]
pts=[]
for o in [body,head]:
    pts.extend([o.matrix_world@Vector(c) for c in o.bound_box])
mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts)))
mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
size=mx-mn
if not (.61 <= size.z <= .67): raise RuntimeError(f'height outside authority: {size.z}')
if len(body.data.vertices)<500: raise RuntimeError('control surface unexpectedly coarse')

blend=os.path.join(SRC,'nim-base-v6-shape.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
manifest={
  'ok':True,'schema':'rpmx.nim.shape.v6','phase':'shape-approval-only',
  'noRigBinding':True,'noLabDeploy':True,'bodyMesh':'BODY_SCULPT_TARGET','retopoCandidate':'BODY_SKIN',
  'bodyContinuous':True,'headSeparate':True,'eyesSeparate':True,
  'metaballsUsed':False,'cageMethod':cage_method,
  'bodyVertices':len(sculpt.data.vertices),'bodyPolygons':len(sculpt.data.polygons),'retopoVertices':len(body.data.vertices),'retopoPolygons':len(body.data.polygons),
  'boundsM':{'min':[round(x,5) for x in mn],'max':[round(x,5) for x in mx],
             'size':[round(x,5) for x in size]},
  'renders':[f'visual/nim-v6-organic-surface/renders/nim-v6-{v}.png'
             for v in ('front','threeQuarter','side','back')],
  'authority':'visual/nim-v6-authority/nim-v6-target.json'
}
with open(os.path.join(OUT,'nim-v6-shape-manifest.json'),'w') as f:
    json.dump(manifest,f,indent=2)
print('NIM_V6_SHAPE_BUILD=PASS')
print(json.dumps(manifest,indent=2))
