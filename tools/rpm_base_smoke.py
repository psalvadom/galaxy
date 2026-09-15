import bpy, sys
from pathlib import Path
ASSET=Path('/home/seisxfbz/apps/rpmx-game-worktrees/character-rpm-base-v1-9/character-assets/rpm/rpm-base-v1-9.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ASSET))
arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(arms)==1, f'armatures={len(arms)}'
arm=arms[0]
expected={'root','leg-left','leg-right','torso','arm-left','arm-right','head'}
assert {b.name for b in arm.data.bones}==expected
assert {'body-mesh','head-mesh'} <= {o.name for o in meshes}
assert len(bpy.data.actions)==32, f'actions={len(bpy.data.actions)}'
body=next(o for o in meshes if o.name=='body-mesh')
head=next(o for o in meshes if o.name=='head-mesh')
assert len(body.data.vertices) < 2000 and len(head.data.vertices) < 1000
print({'ok':True,'asset':ASSET.name,'bones':len(arm.data.bones),'actions':len(bpy.data.actions),'bodyVerts':len(body.data.vertices),'headVerts':len(head.data.vertices)})