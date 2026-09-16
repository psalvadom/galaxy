import bpy, json, os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ASSET=Path(os.environ.get('RPM_ASSET', str(ROOT/'character-assets/rpm/rpm-base-v3-2.glb')))
BLUEPRINT=Path(os.environ.get('RPM_BLUEPRINT', str(ROOT/'character-assets/rpm/rpm-canonical-blueprint-v3.json')))
MASTER=ROOT/'character-assets/rpm/master-reference/rpm-character-master-reference-v1.json'
bp=json.loads(BLUEPRINT.read_text())
master=json.loads(MASTER.read_text())
assert master['schema']=='rpm.character.master-reference.v1'
assert bp['source_master_reference'].endswith('rpm-character-master-reference-v1.json')
assert bp['face']['mode']=='unified_skin_surface'
assert bp['face']['front_material_zone'] is False
assert float(bp['face']['lighten_mix'])==0.0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ASSET))
arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(arms)==1, f'armatures={len(arms)}'
arm=arms[0]
expected=set(bp['rig']['semantic_bones'])
assert {b.name for b in arm.data.bones}==expected
assert {'body-mesh','head-mesh'} <= {o.name for o in meshes}
assert len(bpy.data.actions)==32, f'actions={len(bpy.data.actions)}'
assert arm.get('rpm_blueprint_schema')==bp['schema']
assert int(arm.get('rpm_blueprint_version'))==int(bp['version'])
body=next(o for o in meshes if o.name=='body-mesh')
head=next(o for o in meshes if o.name=='head-mesh')
assert len(body.data.vertices)<3000 and len(head.data.vertices)<1500
assert [m.name for m in head.data.materials]==['rpm_skin'], [m.name for m in head.data.materials]
print({'ok':True,'asset':ASSET.name,'blueprint':bp['schema'],'bones':len(arm.data.bones),'actions':len(bpy.data.actions),'bodyVerts':len(body.data.vertices),'headVerts':len(head.data.vertices)})
