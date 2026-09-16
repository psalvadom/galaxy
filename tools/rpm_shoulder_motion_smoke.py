import bpy, json, math, os, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ASSET=Path(os.environ.get('RPM_ASSET', str(ROOT/'character-assets/rpm/rpm-base-v3-2.glb')))
BLUEPRINT=Path(os.environ.get('RPM_BLUEPRINT', str(ROOT/'character-assets/rpm/rpm-canonical-blueprint-v3.json')))
bp=json.loads(BLUEPRINT.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ASSET))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects.get('body-mesh')
act=next(a for a in bpy.data.actions if 'walk' in a.name.lower())
arm.animation_data_create(); arm.animation_data.action=act
scene=bpy.context.scene
results={}
for side,sign in [('left',1),('right',-1)]:
    ag=body.vertex_groups.get(f'arm-{side}'); tg=body.vertex_groups.get('torso')
    arm_ids=[]; sleeve_ids=[]
    for v in body.data.vertices:
        w={g.group:g.weight for g in v.groups}
        if ag and w.get(ag.index,0)>.9: arm_ids.append(v.index)
        if tg and w.get(tg.index,0)>.9 and sign*v.co.x>0.06 and v.co.z>0.30: sleeve_ids.append(v.index)
    max_gap=0.0; frames=[]
    start,end=map(int,act.frame_range)
    for frame in range(start,end+1,2):
        scene.frame_set(frame); deps=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(deps); me=ev.to_mesh()
        A=[ev.matrix_world@me.vertices[i].co for i in arm_ids]; S=[ev.matrix_world@me.vertices[i].co for i in sleeve_ids]
        gap=min((a-s).length for a in A for s in S)
        ev.to_mesh_clear(); max_gap=max(max_gap,gap); frames.append((frame,round(gap,6)))
    results[side]={'max_gap':round(max_gap,6),'frames':frames}
limit=float(bp['motion_contract']['shoulder']['max_visible_seam_scene_units'])
ok=all(v['max_gap']<=limit for v in results.values())
print({'ok':ok,'limit':limit,'results':results})
if not ok: sys.exit(2)
