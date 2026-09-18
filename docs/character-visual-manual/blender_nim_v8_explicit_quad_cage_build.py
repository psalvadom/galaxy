import bpy,bmesh,math,os,json
from mathutils import Vector

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
SOURCE=os.path.join(ROOT,'visual','nim-v6-organic-surface','source','nim-base-v6-shape.blend')
OUT=os.path.join(ROOT,'visual','nim-v8-explicit-quad-cage')
SRC=os.path.join(OUT,'source'); REND=os.path.join(OUT,'renders')
os.makedirs(SRC,exist_ok=True); os.makedirs(REND,exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=SOURCE)
scene=bpy.context.scene
scene.render.resolution_x=720; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.eevee.taa_render_samples=24

# Preserve approved head, eyes, materials, camera and studio exactly.
head=bpy.data.objects['NIM_HEAD']; head.hide_render=False; head.hide_viewport=False
for n in ('EYE_L','EYE_R'):
    bpy.data.objects[n].hide_render=False; bpy.data.objects[n].hide_viewport=False
skin_mat=bpy.data.materials['MAT_NIM_SKIN']
for n in ('BODY_SCULPT_TARGET','BODY_SKIN','BODY_SKIN_V7'):
    o=bpy.data.objects.get(n)
    if o:
        o.hide_render=True; o.hide_viewport=True

# Analytic authority reconstructed from the approved v6 proportions.
TORSO=[
    (.190,.064,.048),(.212,.070,.054),(.255,.071,.064),(.300,.073,.060),
    (.345,.075,.055),(.374,.076,.049),(.394,.062,.045),(.414,.044,.038),(.434,.036,.032)
]
ARM_ZX=[
    (.382,.040,.018),(.352,.058,.021),(.318,.080,.023),
    (.278,.098,.023),(.235,.112,.018),(.205,.112,.023),(.185,.112,.024)
]
LEG_ZX=[
    (.198,.050,.043),(.166,.052,.041),(.130,.054,.039),
    (.094,.055,.037),(.060,.056,.037)
]

def interp_sections(z,sections):
    if z<=sections[0][0]: return sections[0][1],sections[0][2]
    if z>=sections[-1][0]: return sections[-1][1],sections[-1][2]
    for a,b in zip(sections,sections[1:]):
        if a[0] <= z <= b[0]:
            t=(z-a[0])/(b[0]-a[0])
            return (a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t)
    return sections[-1][1],sections[-1][2]

def inside_torso(x,y,z):
    if z<TORSO[0][0] or z>TORSO[-1][0]: return False
    rx,ry=interp_sections(z,TORSO)
    # softened superellipse: organic front with a little side fullness
    return (abs(x)/rx)**2.45 + (abs(y)/ry)**2.45 <= 1.0
def dist_segment_2d(px,pz,ax,az,bx,bz):
    vx,vz=bx-ax,bz-az; wx,wz=px-ax,pz-az
    vv=vx*vx+vz*vz
    t=0.0 if vv<1e-12 else max(0.0,min(1.0,(wx*vx+wz*vz)/vv))
    qx,qz=ax+t*vx,az+t*vz
    return math.hypot(px-qx,pz-qz),t

def inside_arm(x,y,z,side):
    sx=1 if side>0 else -1
    px=sx*x
    if px<0: return False
    for a,b in zip(ARM_ZX,ARM_ZX[1:]):
        az,ax,ar=a; bz,bx,br=b
        d,t=dist_segment_2d(px,z,ax,az,bx,bz)
        r=ar+(br-ar)*t
        # Y depth is intentionally slightly flatter than X/Z limb radius.
        if (d/r)**2 + (y/(r*.86))**2 <= 1.0:
            return True
    # clean mitten hand cap
    hx,hz=.112,.186
    return ((px-hx)/.028)**2 + (y/.024)**2 + ((z-hz)/.029)**2 <= 1.0

def inside_leg(x,y,z,side):
    sx=1 if side>0 else -1
    px=sx*x
    if px<0: return False
    for a,b in zip(LEG_ZX,LEG_ZX[1:]):
        az,ax,ar=a; bz,bx,br=b
        d,t=dist_segment_2d(px,z,ax,az,bx,bz)
        r=ar+(br-ar)*t
        if (d/r)**2 + (y/(r*.84))**2 <= 1.0:
            return True
    # broad organic foot, deliberately not shoe-like
    fx,fz=.060,.034
    return ((px-fx)/.058)**2 + ((y-.037)/.092)**2 + ((z-fz)/.035)**2 <= 1.0

def inside_body(x,y,z):
    if inside_torso(x,y,z): return True
    if inside_arm(x,y,z,-1) or inside_arm(x,y,z,1): return True
    if inside_leg(x,y,z,-1) or inside_leg(x,y,z,1): return True
    # bridge pelvis into both legs without a crotch gap at the cage stage
    if .180 <= z <= .218:
        rx=.070; ry=.056
        if (abs(x)/rx)**2.3 + (abs(y)/ry)**2.3 <= 1.0: return True
    return False

# Explicit cubic control lattice. This is not Blender voxel remesh: every boundary quad
# is constructed deterministically from the analytic NIM volume.
STEP=.010
XMIN,YMIN,ZMIN=-.200,-.125,.000
NX,NY,NZ=41,27,46
occ=set()
for ix in range(NX):
    x=XMIN+(ix+.5)*STEP
    for iy in range(NY):
        y=YMIN+(iy+.5)*STEP
        for iz in range(NZ):
            z=ZMIN+(iz+.5)*STEP
            if inside_body(x,y,z):
                occ.add((ix,iy,iz))

if not occ:
    raise RuntimeError('explicit cage occupancy empty')
# Extract the exterior as one shared-vertex quad surface.
verts=[]
faces=[]
vmap={}

def vtx(gx,gy,gz):
    key=(gx,gy,gz)
    if key in vmap: return vmap[key]
    co=(XMIN+gx*STEP,YMIN+gy*STEP,ZMIN+gz*STEP)
    idx=len(verts); verts.append(co); vmap[key]=idx; return idx

dirs=[
    ((1,0,0), lambda x,y,z:[(x+1,y,z),(x+1,y+1,z),(x+1,y+1,z+1),(x+1,y,z+1)]),
    ((-1,0,0),lambda x,y,z:[(x,y,z),(x,y,z+1),(x,y+1,z+1),(x,y+1,z)]),
    ((0,1,0), lambda x,y,z:[(x,y+1,z),(x,y+1,z+1),(x+1,y+1,z+1),(x+1,y+1,z)]),
    ((0,-1,0),lambda x,y,z:[(x,y,z),(x+1,y,z),(x+1,y,z+1),(x,y,z+1)]),
    ((0,0,1), lambda x,y,z:[(x,y,z+1),(x+1,y,z+1),(x+1,y+1,z+1),(x,y+1,z+1)]),
    ((0,0,-1),lambda x,y,z:[(x,y,z),(x,y+1,z),(x+1,y+1,z),(x+1,y,z)])
]
for ix,iy,iz in occ:
    for (dx,dy,dz),corners in dirs:
        if (ix+dx,iy+dy,iz+dz) in occ:
            continue
        faces.append(tuple(vtx(*q) for q in corners(ix,iy,iz)))

mesh=bpy.data.meshes.new('NIM_V8_EXPLICIT_CAGE')
mesh.from_pydata(verts,[],faces); mesh.update()
body=bpy.data.objects.new('BODY_SKIN_V8',mesh); scene.collection.objects.link(body)
body.data.materials.append(skin_mat)

# Remove any accidental interior duplicate geometry and recalc normals.
bm=bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-9)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(body.data); bm.free(); body.data.update()

# Catmull-Clark turns the explicit cage into the organic presentation surface.
bpy.context.view_layer.objects.active=body
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True)
sub=body.modifiers.new('NIM_V8_SUBDIV','SUBSURF')
sub.subdivision_type='CATMULL_CLARK'; sub.levels=2; sub.render_levels=2
bpy.ops.object.modifier_apply(modifier=sub.name)

# Very light relaxation only; no remesh/boolean/voxel operator is used.
lap=body.modifiers.new('NIM_V8_RELAX','LAPLACIANSMOOTH')
lap.lambda_factor=.035; lap.iterations=2; lap.use_volume_preserve=True
bpy.ops.object.modifier_apply(modifier=lap.name)
for p in body.data.polygons: p.use_smooth=True

bm=bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(body.data); bm.free(); body.data.update()
body['rpmxSurface']='nim-v8-explicit-quad-cage'
body['rpmxRigBound']=False
body['rpmxNoRemeshFinal']=True
body['rpmxNoVoxelFinal']=True

def point_at(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

cam=bpy.data.objects['CAM_APPROVAL']; scene.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=.78
for name,deg in [('front',0),('threeQuarter',42),('side',90),('back',180)]:
    a=math.radians(deg); r=1.65
    cam.location=(r*math.sin(a),-r*math.cos(a),.34)
    point_at(cam,(0,0,.32))
    scene.render.filepath=os.path.join(REND,f'nim-v8-{name}.png')
    bpy.ops.render.render(write_still=True)
# Final topology/fold audit.
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bm.normal_update()
seen=set(); comps=[]
for v in bm.verts:
    if v.index in seen: continue
    st=[v]; seen.add(v.index); n=0
    while st:
        q=st.pop(); n+=1
        for e in q.link_edges:
            w=e.other_vert(q)
            if w.index not in seen:
                seen.add(w.index); st.append(w)
    comps.append(n)
angles=[]
for e in bm.edges:
    if len(e.link_faces)==2:
        d=max(-1,min(1,e.link_faces[0].normal.dot(e.link_faces[1].normal)))
        angles.append(math.degrees(math.acos(d)))
audit={
    'verts':len(bm.verts),'faces':len(bm.faces),
    'components':len(comps),'componentSizes':sorted(comps,reverse=True),
    'nonmanifoldEdges':sum(1 for e in bm.edges if not e.is_manifold),
    'boundaryEdges':sum(1 for e in bm.edges if e.is_boundary),
    'faceArity':sorted(set(len(f.verts) for f in bm.faces)),
    'normalEdgesGt60':sum(a>60 for a in angles),
    'normalEdgesGt90':sum(a>90 for a in angles),
    'maxNormalAngle':round(max(angles) if angles else 0,4)
}
bm.free()

if audit['components']!=1: raise RuntimeError('disconnected explicit cage: '+str(audit))
if audit['nonmanifoldEdges'] or audit['boundaryEdges']: raise RuntimeError('topology invalid: '+str(audit))
if audit['faceArity']!=[4]: raise RuntimeError('not all quads: '+str(audit))
if audit['normalEdgesGt90']>0: raise RuntimeError('folded surface remains: '+str(audit))

blend=os.path.join(SRC,'nim-base-v8-explicit-quad-cage.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
manifest={
 'ok':True,'schema':'rpmx.nim.shape.v8','phase':'explicit-quad-cage-shape-only',
 'noRigBinding':True,'noLabDeploy':True,'noRemeshFinal':True,'noVoxelFinal':True,
 'bodyMesh':'BODY_SKIN_V8','headPreservedFromV6':True,'eyesPreservedFromV6':True,
 'cageCells':len(occ),'cageBoundaryQuads':len(faces),'topology':audit,
 'gridStepM':STEP,
 'renders':[f'visual/nim-v8-explicit-quad-cage/renders/nim-v8-{v}.png' for v in ('front','threeQuarter','side','back')]
}
with open(os.path.join(OUT,'nim-v8-explicit-quad-cage-manifest.json'),'w') as f:
    json.dump(manifest,f,indent=2)
print('NIM_V8_EXPLICIT_QUAD_CAGE_BUILD=PASS')
print(json.dumps(manifest,indent=2))
