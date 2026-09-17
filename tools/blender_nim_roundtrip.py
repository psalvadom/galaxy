import bpy, json, os, sys
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
GLB=os.environ.get('NIM_GLB') or os.path.join(ROOT,'character-assets','rpm','nim-base-v3.glb')
EXPECTED={'root','leg-left','leg-right','torso','arm-left','forearm-left','hand-left','arm-right','forearm-right','hand-right','head'}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
if len(arms)!=1: raise RuntimeError(f'expected one armature, got {len(arms)}')
arm=arms[0]; bones={b.name for b in arm.data.bones}
if bones!=EXPECTED: raise RuntimeError(f'bones mismatch: {sorted(bones)}')
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
names={o.name for o in meshes}
required={'NIM_HEAD','NIM_NECK','NIM_TORSO','NIM_ARM_LEFT','NIM_ARM_RIGHT','NIM_LEG_LEFT','NIM_LEG_RIGHT','EYE_L','EYE_R'}
missing=required-names
if missing: raise RuntimeError(f'missing meshes: {sorted(missing)}')
actions=list(bpy.data.actions)
if len(actions)<30: raise RuntimeError(f'animation actions lost: {len(actions)}')
# Confirm the two skinned arm regions still reference the carrier skeleton.
skinned=[]
for obj in meshes:
    if obj.name.startswith('NIM_ARM_'):
        mods=[m for m in obj.modifiers if m.type=='ARMATURE']
        if not mods or mods[0].object!=arm: raise RuntimeError(f'armature binding lost: {obj.name}')
        skinned.append(obj.name)

payload={
 'ok':True,'armature':arm.name,'bones':len(bones),'actions':len(actions),'meshes':sorted(names),
 'skinnedArms':sorted(skinned),'materials':sorted({slot.material.name for o in meshes for slot in o.material_slots if slot.material})
}
print('blender-nim-roundtrip PASS',json.dumps(payload,sort_keys=True))
