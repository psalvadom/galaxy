import bpy,bmesh,math,os,json
from mathutils import Vector

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
SOURCE=os.path.join(ROOT,'visual','nim-v6-organic-surface','source','nim-base-v6-shape.blend')
OUT=os.path.join(ROOT,'visual','nim-v7-clean-surface')
SRC=os.path.join(OUT,'source'); REND=os.path.join(OUT,'renders')
os.makedirs(SRC,exist_ok=True); os.makedirs(REND,exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=SOURCE)
scene=bpy.context.scene
scene.render.resolution_x=720; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.eevee.taa_render_samples=24

# Preserve approved head/eyes exactly.
head=bpy.data.objects['NIM_HEAD']
eyes=[bpy.data.objects['EYE_L'],bpy.data.objects['EYE_R']]
for o in [head,*eyes]:
    o.hide_render=False; o.hide_viewport=False

# V6 source becomes construction-only.
v6=bpy.data.objects['BODY_SCULPT_TARGET']; v6.hide_render=True; v6.hide_viewport=True
if bpy.data.objects.get('BODY_SKIN'):
    bpy.data.objects['BODY_SKIN'].hide_render=True; bpy.data.objects['BODY_SKIN'].hide_viewport=True

body=v6.copy(); body.data=v6.data.copy(); scene.collection.objects.link(body)
body.name='BODY_SKIN_V7'; body.hide_render=False; body.hide_viewport=False

# Coarser voxel cleanup removes microrelief while preserving the approved broad silhouette.
body.data.remesh_voxel_size=.0100
body.data.remesh_voxel_adaptivity=0
bpy.context.view_layer.objects.active=body
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True)
bpy.ops.object.voxel_remesh()
def keep_largest_component(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    seen=set(); comps=[]
    for v in bm.verts:
        if v.index in seen: continue
        stack=[v]; seen.add(v.index); comp=[]
        while stack:
            a=stack.pop(); comp.append(a)
            for e in a.link_edges:
                b=e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index); stack.append(b)
        comps.append(comp)
    comps.sort(key=len,reverse=True)
    removed=sum(len(c) for c in comps[1:])
    if len(comps)>1:
        bmesh.ops.delete(bm,geom=[v for c in comps[1:] for v in c],context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(o.data); bm.free(); o.data.update()
    return {'componentsBefore':len(comps),'removedVerts':removed}

cleanup=keep_largest_component(body)

sm=body.modifiers.new('CLEAN_SURFACE_SMOOTH','SMOOTH'); sm.factor=.52; sm.iterations=14
bpy.context.view_layer.objects.active=body; bpy.ops.object.modifier_apply(modifier=sm.name)
lap=body.modifiers.new('CLEAN_SURFACE_VOLUME','LAPLACIANSMOOTH')
lap.lambda_factor=.10; lap.iterations=8; lap.use_volume_preserve=True
bpy.ops.object.modifier_apply(modifier=lap.name)

# One subdivision pass gives a clean continuous presentation surface without restoring voxel noise.
sub=body.modifiers.new('CLEAN_SURFACE_SUBDIV','SUBSURF')
sub.subdivision_type='CATMULL_CLARK'; sub.levels=1; sub.render_levels=1
bpy.ops.object.modifier_apply(modifier=sub.name)

# Final normal and topology cleanup.
bm=bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(body.data); bm.free(); body.data.update()
# Restore canonical lower-leg/foot depth lost during coarse cleanup.
for v in body.data.vertices:
    z=v.co.z
    if z < .13:
        t=max(0.0,min(1.0,(.13-z)/.10))
        v.co.y*=1.0+.28*t
body.data.update()
for p in body.data.polygons: p.use_smooth=True
body['rpmxSurface']='nim-v7-clean-quad-surface'
body['rpmxShapeAuthority']='nim-v6-organic-surface'
body['rpmxRigBound']=False
def point_at(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

cam=bpy.data.objects['CAM_APPROVAL']; scene.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=.78
for name,deg in [('front',0),('threeQuarter',42),('side',90),('back',180)]:
    a=math.radians(deg); r=1.65
    cam.location=(r*math.sin(a),-r*math.cos(a),.34)
    point_at(cam,(0,0,.32))
    scene.render.filepath=os.path.join(REND,f'nim-v7-{name}.png')
    bpy.ops.render.render(write_still=True)

# Topology audit.
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
seen=set(); comps=[]
for v in bm.verts:
    if v.index in seen: continue
    st=[v]; seen.add(v.index); n=0
    while st:
        a=st.pop(); n+=1
        for e in a.link_edges:
            b=e.other_vert(a)
            if b.index not in seen:
                seen.add(b.index); st.append(b)
    comps.append(n)
arity={}
for f in bm.faces: arity[len(f.verts)]=arity.get(len(f.verts),0)+1
audit={
    'verts':len(bm.verts),'edges':len(bm.edges),'faces':len(bm.faces),
    'components':len(comps),'componentSizes':sorted(comps,reverse=True),
    'nonmanifoldEdges':sum(1 for e in bm.edges if not e.is_manifold),
    'boundaryEdges':sum(1 for e in bm.edges if e.is_boundary),
    'faceArity':arity
}
bm.free()
if audit['components']!=1: raise RuntimeError(f"v7 disconnected: {audit}")
if audit['nonmanifoldEdges']!=0 or audit['boundaryEdges']!=0: raise RuntimeError(f"v7 topology invalid: {audit}")
if set(audit['faceArity'])!={4}: raise RuntimeError(f"v7 not all quads: {audit['faceArity']}")

# Bounds.
pts=[]
for o in (body,head):
    pts.extend([o.matrix_world@Vector(c) for c in o.bound_box])
mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts)))
mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
size=mx-mn

blend=os.path.join(SRC,'nim-base-v7-clean-surface.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
manifest={
 'ok':True,'schema':'rpmx.nim.shape.v7','phase':'clean-surface-shape-only',
 'noRigBinding':True,'noLabDeploy':True,'bodyMesh':'BODY_SKIN_V7',
 'headPreservedFromV6':True,'eyesPreservedFromV6':True,
 'cleanup':cleanup,'topology':audit,
 'boundsM':{'min':[round(x,5) for x in mn],'max':[round(x,5) for x in mx],'size':[round(x,5) for x in size]},
 'voxelCleanupM':.0100,'subdivisionLevel':1,
 'renders':[f'visual/nim-v7-clean-surface/renders/nim-v7-{v}.png' for v in ('front','threeQuarter','side','back')],
 'sourceAuthority':'visual/nim-v6-organic-surface/source/nim-base-v6-shape.blend'
}
with open(os.path.join(OUT,'nim-v7-clean-surface-manifest.json'),'w') as f:
    json.dump(manifest,f,indent=2)
print('NIM_V7_CLEAN_SURFACE_BUILD=PASS')
print(json.dumps(manifest,indent=2))
