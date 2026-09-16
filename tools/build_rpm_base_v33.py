import bpy, json, math
from mathutils import Vector
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BLUEPRINT = ROOT / 'character-assets/rpm/rpm-canonical-blueprint-v3-3.json'
SRC = ROOT / 'character-assets/third-party/kenney-mini/character-male-a.glb'
OUT = ROOT / 'character-assets/rpm/rpm-base-v3-3.glb'
BP = json.loads(BLUEPRINT.read_text())
H = float(BP['model']['head_unit'])
U = lambda v: float(v) * H

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH':
        bpy.data.objects.remove(o, do_unlink=True)

# Preserve the proven animation-carrier rest matrices. Visual dimensions and anchors come from the RPM blueprint.
# Extend the carrier without changing any existing rest matrix or animation track.
arm.animation_data.action = None
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for side,sign in [('left',1),('right',-1)]:
    parent=arm.data.edit_bones['arm-'+side]
    for part,point in [('forearm',BP['rig']['articulation']['elbow']),('hand',BP['rig']['articulation']['wrist'])]:
        joint=arm.data.edit_bones.new(part+'-'+side)
        matrix=parent.matrix.copy(); matrix.translation=Vector((sign*U(point['x']),0,U(point['z'])))
        joint.matrix=matrix; joint.length=U(.2); joint.parent=parent; joint.use_connect=False
        parent=joint
bpy.ops.object.mode_set(mode='OBJECT')


def material(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.roughness = .9
    return m

M_SKIN = material('rpm_skin', (.78, .48, .29))
M_FACE = material('rpm_face', (.88, .63, .47))
M_HAND = material('rpm_hand', (.78, .48, .29))
M_SHIRT = material('rpm_base_shirt', (.92, .90, .84))
M_PANTS = material('rpm_base_pants', (.08, .09, .10))
M_SHOE = material('rpm_base_shoes', (.035, .04, .045))
def ellipsoid(name, loc, half_scale, bone, mat, seg=20, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = half_scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    vg = o.vertex_groups.new(name=bone)
    vg.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    return o


def loft_sections(name, sections, bone, mat, exponent=3.0, segments=28, center_x_sign=0):
    verts=[]; faces=[]
    for ring_i,sec in enumerate(sections):
        cx=(float(sec.get('center_x',0))*center_x_sign if center_x_sign else float(sec.get('center_x',0)))
        z=U(sec['z']); a=U(sec['width'])/2; b=U(sec['depth'])/2
        for i in range(segments):
            t=2*math.pi*i/segments;c=math.cos(t);q=math.sin(t)
            x=U(cx)+a*math.copysign(abs(c)**(2/exponent),c)
            y=b*math.copysign(abs(q)**(2/exponent),q)
            verts.append((x,y,z))
    for r in range(len(sections)-1):
        base=r*segments;nxt=(r+1)*segments
        for i in range(segments):
            j=(i+1)%segments;faces.append((base+i,base+j,nxt+j,nxt+i))
    # caps
    bottom=len(verts); verts.append((U((float(sections[0].get('center_x',0))*center_x_sign if center_x_sign else float(sections[0].get('center_x',0)))),0,U(sections[0]['z'])))
    top=len(verts); verts.append((U((float(sections[-1].get('center_x',0))*center_x_sign if center_x_sign else float(sections[-1].get('center_x',0)))),0,U(sections[-1]['z'])))
    for i in range(segments):
        j=(i+1)%segments;faces.append((bottom,j,i));a0=(len(sections)-1)*segments;faces.append((top,a0+i,a0+j))
    mesh=bpy.data.meshes.new(name+'-geometry');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    vg=o.vertex_groups.new(name=bone);vg.add(range(len(o.data.vertices)),1.0,'REPLACE')
    for poly in o.data.polygons:poly.use_smooth=True
    return o

T,A,L,F,Hd=BP['torso'],BP['arms'],BP['legs'],BP['feet'],BP['head']
S=BP['cross_sections'];shape=BP.get('shape_language',{})
parts=[]
parts.append(loft_sections('torso',S['torso'],'torso',M_SHIRT,float(shape.get('torso_exponent',3.4)),32))
for sign,bone,suffix in [(1,'arm-left','left'),(-1,'arm-right','right')]:
    arm_parts=BP['arm_parts'];skin=arm_parts['skin_sections'];sleeve_spec=arm_parts.get('sleeve_center')
    if arm_parts.get('sleeve_shape')=='ellipsoid' and sleeve_spec:
        parts.append(ellipsoid(f'sleeve-{suffix}',(sign*U(sleeve_spec['x']),0,U(sleeve_spec['z'])),(U(sleeve_spec['width']/2),U(sleeve_spec['depth']/2),U(sleeve_spec['height']/2)),'torso',M_SHIRT,20,12))
    else:
        parts.append(loft_sections(f'sleeve-{suffix}',arm_parts['sleeve_sections'],'torso',M_SHIRT,float(shape.get('arm_exponent',3.0)),24,sign))
    skin_mesh=loft_sections(f'arm-{suffix}-skin',skin,bone,M_SKIN,float(shape.get('arm_exponent',3.0)),24,sign)
    upper=skin_mesh.vertex_groups[bone]; lower=skin_mesh.vertex_groups.new(name='forearm-'+suffix)
    joint=BP['rig']['articulation']; top=U(joint['skin_blend_top_z']); bottom=U(joint['skin_blend_bottom_z'])
    for vertex in skin_mesh.data.vertices:
        w=max(0,min(1,(top-vertex.co.z)/(top-bottom)))
        if w>=1: upper.remove([vertex.index])
        else: upper.add([vertex.index],1-w,'REPLACE')
        if w>0: lower.add([vertex.index],w,'REPLACE')
    parts.append(skin_mesh)
    hand=arm_parts.get('hand_center')
    if arm_parts.get('hand_shape')=='ellipsoid' and hand:
        parts.append(ellipsoid(f'hand-{suffix}',(sign*U(hand['x']),0,U(hand['z'])),(U(hand['width']/2),U(hand['depth']/2),U(hand['height']/2)),'hand-'+suffix,M_HAND,20,12))
for sign,bone,suffix in [(1,'leg-left','left'),(-1,'leg-right','right')]:
    legsecs=[dict(sec,center_x=L['center_x']) for sec in S['leg']]
    parts.append(loft_sections(f'leg-{suffix}',legsecs,bone,M_PANTS,float(shape.get('leg_exponent',3.2)),24,sign))
    parts.append(ellipsoid(f'shoe-{suffix}',(sign*U(F['center_x']),-U(.055),U(F['center_z'])),(U(F['width']/2),U(F['depth']/2),U(F['height']/2)),bone,M_SHOE,24,14))

for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.object
body.name = 'body-mesh'
body.parent = arm
body.modifiers.new('Armature', 'ARMATURE').object = arm

head = loft_sections('head-mesh',S['head'],'head',M_SKIN,float(shape.get('head_exponent',2.25)),36)
face_spec=BP.get('face',{})
if face_spec.get('front_material_zone'):
    head.data.materials.append(M_FACE)
    face_w=U(face_spec.get('width',.91)); face_h=U(face_spec.get('height',.67)); face_z=U(face_spec.get('center_z',2.22))
    for poly in head.data.polygons:
        coords=[head.data.vertices[i].co for i in poly.vertices]
        cx=sum(v.x for v in coords)/len(coords); cy=sum(v.y for v in coords)/len(coords); cz=sum(v.z for v in coords)/len(coords)
        # integrated face zone: same mesh, different material, only front-facing polygons.
        nx=cx/max(face_w*.5,1e-6); nz=(cz-face_z)/max(face_h*.5,1e-6)
        if cy<0 and nx*nx+nz*nz<=1.0:
            poly.material_index=1
head.parent = arm
head.modifiers.new('Armature', 'ARMATURE').object = arm

for o in (body, head):
    for poly in o.data.polygons:
        poly.use_smooth = True

arm['rpm_blueprint_schema'] = BP['schema']
arm['rpm_blueprint_version'] = BP['version']
arm['rpm_head_unit'] = H
arm['rpm_total_height_h'] = BP['model']['total_height']
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.context.view_layer.objects.active = arm
arm.select_set(True); body.select_set(True); head.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', export_animations=True,
                          export_nla_strips=True, export_frame_range=False, export_extras=True)
print('WROTE', OUT, OUT.stat().st_size)
