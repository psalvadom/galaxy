import bpy, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BLUEPRINT = ROOT / 'character-assets/rpm/rpm-canonical-blueprint-v1.json'
SRC = ROOT / 'character-assets/third-party/kenney-mini/character-male-a.glb'
OUT = ROOT / 'character-assets/rpm/rpm-base-v2-0.glb'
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

def material(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.roughness = .9
    return m

M_SKIN = material('rpm_skin', (.78, .48, .29))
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


def rounded_frustum(name, loc, top_w, bottom_w, top_d, bottom_d, height, bone, mat, bevel):
    tw,bw,td,bd,h = map(U,(top_w,bottom_w,top_d,bottom_d,height))
    z0,z1=-h/2,h/2
    verts=[(-bw/2,-bd/2,z0),(bw/2,-bd/2,z0),(bw/2,bd/2,z0),(-bw/2,bd/2,z0),
           (-tw/2,-td/2,z1),(tw/2,-td/2,z1),(tw/2,td/2,z1),(-tw/2,td/2,z1)]
    faces=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(4,0,3,7)]
    mesh=bpy.data.meshes.new(name+'-geometry');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=loc;o.data.materials.append(mat)
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    mod=o.modifiers.new('Soft bevel','BEVEL');mod.width=U(bevel);mod.segments=3
    bpy.ops.object.modifier_apply(modifier=mod.name)
    vg=o.vertex_groups.new(name=bone);vg.add(range(len(o.data.vertices)),1.0,'REPLACE')
    for poly in o.data.polygons: poly.use_smooth=True
    o.select_set(False)
    return o

T, A, L, F, Hd = BP['torso'], BP['arms'], BP['legs'], BP['feet'], BP['head']
parts = []
parts.append(rounded_frustum('torso',(0,0,U(T['center_z'])),T['top_width'],T['bottom_width'],T['top_depth'],T['bottom_depth'],T['height'],'torso',M_SHIRT,T['bevel']))
for sign, bone, suffix in [(1, 'arm-left', 'left'), (-1, 'arm-right', 'right')]:
    shoulder_x=sign*U(A['shoulder_center_x'])
    parts.append(rounded_frustum(f'sleeve-{suffix}',(shoulder_x,0,U(1.43)),A['sleeve_top_width'],A['sleeve_bottom_width'],A['sleeve_depth'],A['sleeve_depth'],A['sleeve_height'],bone,M_SHIRT,A['sleeve_bevel']))
    parts.append(rounded_frustum(f'arm-{suffix}-skin',(sign*U(A['skin_center_x']),0,U(A['skin_center_z'])),A['skin_top_width'],A['skin_bottom_width'],A['skin_top_depth'],A['skin_bottom_depth'],A['skin_height'],bone,M_SKIN,A['skin_bevel']))
for sign, bone, suffix in [(1, 'leg-left', 'left'), (-1, 'leg-right', 'right')]:
    parts.append(rounded_frustum(f'leg-{suffix}',(sign*U(L['center_x']),0,U(L['center_z'])),L['width'],L['width'],L['depth'],L['depth'],L['visual_height'],bone,M_PANTS,L['bevel']))
    parts.append(ellipsoid(f'shoe-{suffix}',(sign*U(F['center_x']),-U(.08),U(F['center_z'])),(U(F['width']/2),U(F['depth']/2),U(F['height']/2)),bone,M_SHOE,20,12))

for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.object
body.name = 'body-mesh'
body.parent = arm
body.modifiers.new('Armature', 'ARMATURE').object = arm

head = ellipsoid('head-mesh', (0, 0, U(Hd['center_z'])),
                 (U(Hd['width']/2), U(Hd['depth']/2), U(Hd['height']/2)), 'head', M_SKIN, 24, 16)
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
