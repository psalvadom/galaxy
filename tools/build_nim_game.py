"""Build the compact NIM runtime mesh from the canonical v5 source."""
import bpy
from pathlib import Path

root = Path(__file__).resolve().parents[1]
assets = root / 'character-assets' / 'rpm'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(assets / 'nim-base-v5-canon-v5.glb'))
for obj in list(bpy.data.objects):
    if obj.type == 'MESH' and len(obj.data.polygons) > 50000:
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new('Runtime detail reduction', 'DECIMATE')
        modifier.ratio = .035
        while obj.modifiers.find(modifier.name) > 0:
            bpy.ops.object.modifier_move_up(modifier=modifier.name)
        bpy.ops.object.modifier_apply(modifier=modifier.name)
bpy.ops.export_scene.gltf(filepath=str(assets / 'nim-canon-v5-game.glb'),
    export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_skins=True)
