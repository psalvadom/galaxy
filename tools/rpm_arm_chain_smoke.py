import bpy, json, os, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ASSET=Path(os.environ.get('RPM_ASSET', str(ROOT/'character-assets/rpm/rpm-base-v3-2.glb')))
BLUEPRINT=Path(os.environ.get('RPM_BLUEPRINT', str(ROOT/'character-assets/rpm/rpm-canonical-blueprint-v3.json')))
bp=json.loads(BLUEPRINT.read_text())
contract=bp['motion_contract']['arm_chain']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ASSET))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['body-mesh']
action=next(a for a in bpy.data.actions if 'walk' in a.name.lower())
arm.animation_data_create(); arm.animation_data.action=action
material_index={m.name:i for i,m in enumerate(body.data.materials)}
skin_mat=material_index['rpm_skin']; hand_mat=material_index['rpm_hand']
verts_by_mat={skin_mat:set(),hand_mat:set()}
for poly in body.data.polygons:
    if poly.material_index in verts_by_mat: verts_by_mat[poly.material_index].update(poly.vertices)
scene=bpy.context.scene; results={}
for side,sign in [('left',1),('right',-1)]:
    skin_ids=[i for i in verts_by_mat[skin_mat] if sign*body.data.vertices[i].co.x>0]
    hand_ids=[i for i in verts_by_mat[hand_mat] if sign*body.data.vertices[i].co.x>0]
    max_gap=0.0; frames=[]
    start,end=map(int,action.frame_range)
    for frame in range(start,end+1,2):
        scene.frame_set(frame); deps=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(deps); me=ev.to_mesh()
        skin=[ev.matrix_world@me.vertices[i].co for i in skin_ids]
        hand=[ev.matrix_world@me.vertices[i].co for i in hand_ids]
        gap=min((a-b).length for a in skin for b in hand)
        ev.to_mesh_clear(); max_gap=max(max_gap,gap); frames.append((frame,round(gap,6)))
    results[side]={'max_skin_hand_gap':round(max_gap,6),'frames':frames}
limit=float(contract['max_skin_hand_seam_scene_units'])
ok=all(v['max_skin_hand_gap']<=limit for v in results.values())
print({'ok':ok,'limit':limit,'results':results})
if not ok: sys.exit(2)
