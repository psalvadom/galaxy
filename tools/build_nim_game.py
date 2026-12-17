"""Build the compact NIM runtime mesh from the canonical v5 source."""
import bpy
import bmesh
import numpy as np
from pathlib import Path

root = Path(__file__).resolve().parents[1]
assets = root / 'character-assets' / 'rpm'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(assets / 'nim-base-v5-canon-v5.glb'))
# The v5 feet and animation clips face +Z in glTF. The original eye inserts
# sit on the back of the head. Register them on the front pads in bone space.
for name, x in [('EYE_L', -.045), ('EYE_R', .045)]:
    eye = bpy.data.objects[name]
    assert eye.parent_bone == 'head'
    eye.location.x = x
    eye.location.y -= .004
    eye.location.z = .091


def smooth_eye_pads(mesh):
    """Relax the embossed pair under the movable eyes, retaining the head curvature."""
    # Blend the original surface at the rim of each eye. In Blender -Y faces forward.
    points = np.array([v.co[:] for v in mesh.verts])
    x, y, z = points.T
    region = (y < -.055) & (abs(abs(x) - .046) < .021) & (abs(z - .509) < .044)
    indices = np.flatnonzero(region)
    mesh.verts.ensure_lookup_table()
    edges = [(i, edge.other_vert(mesh.verts[i]).index) for i in indices for edge in mesh.verts[i].link_edges]
    src, dst = np.array(edges).T
    counts = np.bincount(src)[indices, None]
    # Subtract the local dome so relaxation doesn't leave flat patches.
    def curvature():
        return 5.8 * x**2 + 2.8 * (z - .514)**2
    y -= curvature()
    for _ in range(260):
        sums = np.stack([np.bincount(src, weights=column[dst])[indices] for column in points.T], axis=1)
        points[indices] = sums / counts
    y += curvature()
    for i in indices:
        mesh.verts[i].co = points[i]


def stitch_v5_limbs(obj):
    """Reattach the isolated calf and thumb patches to their own limb before decimation."""
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    smooth_eye_pads(mesh)
    weights = mesh.verts.layers.deform.active
    # v5 has two pairs of open rims on each side. In Blender space Z is up.
    rims = {}
    for edge in mesh.edges:
        if edge.is_boundary:
            x, _, z = edge.verts[0].co
            side = 'left' if x > 0 else 'right'
            limb = 'leg' if z < .16 else 'forearm'
            rims.setdefault((side, limb), []).append(edge)
    assert len(rims) == 4
    for (side, limb), edges in rims.items():
        # The detached piece has the weights of the adjacent limb. Follow its
        # connected faces only, before stitching it to the surrounding surface.
        bone = obj.vertex_groups[limb + '-' + side].index
        start = next(v for edge in edges for v in edge.verts if v[weights].get(bone, 0) < .5)
        patch = {start}
        stack = [start]
        while stack:
            vertex = stack.pop()
            for edge in vertex.link_edges:
                neighbor = edge.other_vert(vertex)
                if neighbor not in patch:
                    patch.add(neighbor)
                    stack.append(neighbor)
        assert 100 < len(patch) < 1500
        for vertex in patch:
            vertex[weights].clear()
            vertex[weights][bone] = 1.0
        seam = bmesh.ops.bridge_loops(mesh, edges=edges)
        for face in seam['faces']:
            face.smooth = True
    assert all(e.is_manifold for e in mesh.edges)
    mesh.to_mesh(obj.data)
    mesh.free()


stitch_v5_limbs(bpy.data.objects['NIM_CANON_BODY_SKIN'])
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
