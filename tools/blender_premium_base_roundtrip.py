import bpy, os, json
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
GLB=os.path.join(ROOT,'visual','premium-base','exports','galaxy-robot-v1-premium-base.glb')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB)
arms=[o for o in bpy.data.objects if o.type=='ARMATURE']
meshes=[o for o in bpy.data.objects if o.type=='MESH']
premium=[o for o in meshes if o.name.startswith('PREMIUM_')]
assert len(arms)==1, f'armatures={len(arms)}'
required={'root','leg-left','leg-right','torso','arm-left','arm-right','head','forearm-left','hand-left','forearm-right','hand-right'}
bones={b.name for b in arms[0].data.bones}; assert required<=bones, sorted(required-bones)
assert len(premium)>=21, f'premium meshes={len(premium)}'
assert not [o.name for o in meshes if o.name in {'body-mesh','head-mesh'}], 'carrier art leaked'
assert len(bpy.data.actions)>=32, f'actions={len(bpy.data.actions)}'
print('blender-premium-base-roundtrip PASS',json.dumps({'armatures':len(arms),'premiumMeshes':len(premium),'bones':len(bones),'actions':len(bpy.data.actions)}))
