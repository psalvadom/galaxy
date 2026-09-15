import bpy, math
from pathlib import Path
SRC=Path('/home/seisxfbz/apps/rpmx-game-worktrees/character-rpm-base-v1-9/character-assets/third-party/kenney-mini/character-male-a.glb')
OUT=Path('/home/seisxfbz/apps/rpmx-game-worktrees/character-rpm-base-v1-9/character-assets/rpm/rpm-base-v1-9.glb')
OUT.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
for o in list(bpy.context.scene.objects):
    if o.type=='MESH': bpy.data.objects.remove(o,do_unlink=True)

def mat(name,color):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.roughness=.9;return m
M_SKIN=mat('rpm_skin',(0.78,0.48,0.29));M_HAND=mat('rpm_hand',(0.78,0.48,0.29));M_SHIRT=mat('rpm_base_shirt',(0.92,0.90,0.84))
M_PANTS=mat('rpm_base_pants',(0.08,0.09,0.10));M_SHOE=mat('rpm_base_shoes',(0.035,0.04,0.045))

def sphere(name,loc,scale,bone,material,segments=16,rings=10,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc,rotation=rot)
    o=bpy.context.object;o.name=name;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material);vg=o.vertex_groups.new(name=bone);vg.add(range(len(o.data.vertices)),1.0,'REPLACE')
    return o
parts=[]
parts.append(sphere('torso',(0,0.018,0.292),(0.148,0.108,0.160),'torso',M_SHIRT))
# Curved hanging arms split into a shirt sleeve + skin forearm + hand; one-bone rig stays unchanged.
parts.append(sphere('sleeve-left',(0.158,0.014,0.300),(0.050,0.046,0.062),'arm-left',M_SHIRT,16,9,rot=(0,.10,0)))
parts.append(sphere('arm-left-skin',(0.190,0.012,0.218),(0.043,0.040,0.094),'arm-left',M_SKIN,16,9,rot=(0,.12,0)))
parts.append(sphere('sleeve-right',(-0.158,0.014,0.300),(0.050,0.046,0.062),'arm-right',M_SHIRT,16,9,rot=(0,-.10,0)))
parts.append(sphere('arm-right-skin',(-0.190,0.012,0.218),(0.043,0.040,0.094),'arm-right',M_SKIN,16,9,rot=(0,-.12,0)))
parts.append(sphere('leg-left',(0.058,0.025,0.110),(0.052,0.053,0.100),'leg-left',M_PANTS,14,8))
parts.append(sphere('leg-right',(-0.058,0.025,0.110),(0.052,0.053,0.100),'leg-right',M_PANTS,14,8))
parts.append(sphere('shoe-left',(0.060,-0.028,0.030),(0.072,0.090,0.036),'leg-left',M_SHOE,14,8))
parts.append(sphere('shoe-right',(-0.060,-0.028,0.030),(0.072,0.090,0.036),'leg-right',M_SHOE,14,8))
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();body=bpy.context.object;body.name='body-mesh'
mod=body.modifiers.new('Armature','ARMATURE');mod.object=arm
head=sphere('head-mesh',(0,-0.010,0.500),(0.158,0.138,0.165),'head',M_SKIN,18,12)
mod=head.modifiers.new('Armature','ARMATURE');mod.object=arm
for o in (body,head):
    for p in o.data.polygons:p.use_smooth=True
# Preserve imported actions and armature; export all animation clips.
bpy.context.view_layer.objects.active=arm;arm.select_set(True);body.select_set(True);head.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=True,export_nla_strips=True,export_frame_range=False)
print('WROTE',OUT,OUT.stat().st_size)
