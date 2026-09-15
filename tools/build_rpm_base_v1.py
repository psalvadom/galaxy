import bpy, math
from pathlib import Path
SRC=Path('/home/seisxfbz/apps/rpmx-game-worktrees/character-rpm-base-v1/character-assets/third-party/kenney-mini/character-male-a.glb')
OUT=Path('/home/seisxfbz/apps/rpmx-game-worktrees/character-rpm-base-v1/character-assets/rpm/rpm-base-v1-7.glb')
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
parts.append(sphere('torso',(0,0.018,0.292),(0.130,0.100,0.184),'torso',M_SHIRT))
# Curved hanging arms split into a shirt sleeve + skin forearm + hand; one-bone rig stays unchanged.
parts.append(sphere('sleeve-left',(0.145,0.014,0.314),(0.050,0.036,0.034),'arm-left',M_SHIRT,14,8,rot=(0,.34,0)))
parts.append(sphere('forearm-left',(0.205,0.012,0.270),(0.061,0.032,0.031),'arm-left',M_SKIN,14,8,rot=(0,.52,0)))
parts.append(sphere('arm-left-hand',(0.253,0.010,0.235),(0.034,0.034,0.041),'arm-left',M_HAND,12,8))
parts.append(sphere('sleeve-right',(-0.145,0.014,0.314),(0.050,0.036,0.034),'arm-right',M_SHIRT,14,8,rot=(0,-.34,0)))
parts.append(sphere('forearm-right',(-0.205,0.012,0.270),(0.061,0.032,0.031),'arm-right',M_SKIN,14,8,rot=(0,-.52,0)))
parts.append(sphere('arm-right-hand',(-0.253,0.010,0.235),(0.034,0.034,0.041),'arm-right',M_HAND,12,8))
parts.append(sphere('leg-left',(0.055,0.025,0.120),(0.044,0.049,0.130),'leg-left',M_PANTS,14,8))
parts.append(sphere('leg-right',(-0.055,0.025,0.120),(0.044,0.049,0.130),'leg-right',M_PANTS,14,8))
parts.append(sphere('shoe-left',(0.056,-0.020,0.031),(0.063,0.078,0.030),'leg-left',M_SHOE,14,8))
parts.append(sphere('shoe-right',(-0.056,-0.020,0.031),(0.063,0.078,0.030),'leg-right',M_SHOE,14,8))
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
