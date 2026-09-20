import bpy
import math
import os
from mathutils import Vector
from pathlib import Path

ROOT=Path("/home/seisxfbz/apps/rpmx-game-src")
OUT=ROOT/"character-assets"/"authored"/"nim"/"pieces"
OUT.mkdir(parents=True,exist_ok=True)
ONLY={x.strip() for x in os.environ.get("NIM_ONLY","").split(",") if x.strip()}
COLORS={
 "white":(0.89,0.89,0.86,1),"graphite":(0.024,0.024,0.024,1),
 "sand":(0.584,0.477,0.341,1),"brown":(0.216,0.107,0.039,1),
 "terracotta":(0.672,0.198,0.105,1),"blue":(0.076,0.347,0.714,1),
 "green":(0.202,0.451,0.055,1),"jaguar":(0.742,0.347,0.023,1),
}
def rt(v):
    x,y,z=v;return Vector((x,-z,y))
def mat(name):
    m=bpy.data.materials.get("MAT_"+name) or bpy.data.materials.new("MAT_"+name)
    m.diffuse_color=COLORS[name];m.use_nodes=True
    bsdf=m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value=COLORS[name]
        bsdf.inputs["Roughness"].default_value=.58
    return m
def reset():
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
def add_box(name,extents,center,color):
    bpy.ops.mesh.primitive_cube_add(size=1,location=rt(center))
    o=bpy.context.object;o.name=name;x,y,z=extents;o.dimensions=(x,z,y)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat(color));return o
def add_cyl(name,radius,height,center,color,sections=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sections,radius=radius,depth=height,location=rt(center))
    o=bpy.context.object;o.name=name;o.data.materials.append(mat(color));return o
def add_sphere(name,radius,center,color,scale=(1,1,1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=radius,location=rt(center))
    o=bpy.context.object;o.name=name;sx,sy,sz=scale;o.scale=(sx,sz,sy)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat(color));return o
def add_tube(name,a,b,radius,color):
    aa,bb=rt(a),rt(b);v=bb-aa;length=v.length
    bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=radius,depth=length,location=(aa+bb)/2)
    o=bpy.context.object;o.name=name
    o.rotation_mode="QUATERNION";o.rotation_quaternion=Vector((0,0,1)).rotation_difference(v.normalized())
    o.data.materials.append(mat(color));return o
def add_jaguar_tail_curve():
    # Continuous tapered tail in authoring X/Y/Z, attached rigidly to torso at runtime.
    points=[
        (.060,.050,.090),
        (.093,.032,.132),
        (.119,-.010,.171),
        (.126,-.058,.202),
        (.112,-.108,.222),
        (.082,-.148,.216),
    ]
    radii=[1.00,.98,.91,.82,.70,.58]
    cu=bpy.data.curves.new("jaguar_tail_curve","CURVE")
    cu.dimensions="3D";cu.resolution_u=10;cu.bevel_depth=.018;cu.bevel_resolution=4;cu.resolution_u=12
    sp=cu.splines.new("BEZIER");sp.bezier_points.add(len(points)-1)
    for bp,p,r in zip(sp.bezier_points,points,radii):
        bp.co=rt(p);bp.handle_left_type="AUTO";bp.handle_right_type="AUTO";bp.radius=r
    o=bpy.data.objects.new("tail",cu);bpy.context.collection.objects.link(o);cu.materials.append(mat("jaguar"))
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    for poly in o.data.polygons:poly.use_smooth=True
    # Soft graphite tip, visually continuous with the taper.
    add_sphere("tail_tip",.015,points[-1],"graphite",(1.0,1.18,.90))
    return o

def add_open_hood_shell(name,center=(0,.1565,-.0035),radii=(.118,.133,.112),color="jaguar"):
    # Canonical Nim head shell. Authoring axes are Three-style X/Y/Z; Blender uses X/-Z/Y.
    import bmesh
    cx,cy,cz=center;rx,ry,rz=radii
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,location=rt(center))
    o=bpy.context.object;o.name=name
    # Blender XYZ corresponds to authoring X/Z/Y after rt().
    o.scale=(rx,rz,ry)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table()
    remove=[]
    for f in bm.faces:
        wc=o.matrix_world @ f.calc_center_median()
        ax=float(wc.x); ay=float(wc.z); az=float(-wc.y)
        # Open the negative-Z face plane. Keep brow/crown, cheek-side rim and nape.
        # Wide face opening: remove most of the front hemisphere, not just a visor slot.
        # This keeps both eyes visible from front and 3/4 while preserving crown, ears and nape.
        aperture=(az < cz+rz*.18 and abs(ax-cx) < rx*.93 and cy-ry*.78 < ay < cy+ry*.64)
        if aperture: remove.append(f)
    bmesh.ops.delete(bm,geom=remove,context='FACES')
    bm.to_mesh(o.data);bm.free();o.data.update()
    solid=o.modifiers.new("hood_thickness","SOLIDIFY");solid.thickness=.007;solid.offset=0.0;solid.use_even_offset=True
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=solid.name)
    bevel=o.modifiers.new("hood_soft_rim","BEVEL");bevel.width=.0025;bevel.segments=2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    for poly in o.data.polygons: poly.use_smooth=True
    o.data.materials.append(mat(color));return o

def add_jaguar_hood_details():
    # Ears sit above the canonical crown; inner ears remain visible from the face side.
    add_sphere("ear_l",.033,(-.078,.286,.004),"jaguar",(.86,1.22,.72))
    add_sphere("ear_r",.033,( .078,.286,.004),"jaguar",(.86,1.22,.72))
    add_sphere("inner_ear_l",.018,(-.078,.286,-.019),"graphite",(.72,1.00,.40))
    add_sphere("inner_ear_r",.018,( .078,.286,-.019),"graphite",(.72,1.00,.40))
    # Small organic spots kept on crown/sides, never across the eye opening.
    for i,(x,y,z,s) in enumerate([
        (-.047,.264,-.045,.012),(.050,.265,-.040,.011),
        (-.094,.218,-.012,.012),(.096,.214,-.006,.011),
        (-.102,.151,.033,.011),(.102,.158,.038,.010),
        (-.050,.248,.075,.011),(.056,.238,.081,.010),
    ]):
        add_sphere(f"spot_{i}",s,(x,y,z),"graphite",(1.0,.78,.42))
def export(pid,builders):
    if ONLY and pid not in ONLY:return
    reset()
    for fn in builders:fn()
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.type=="MESH":o.select_set(True)
    dest=OUT/pid/"model.glb";dest.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format="GLB",use_selection=True,export_apply=True,export_materials="EXPORT")
    print("EXPORTED",pid,dest)
export("nim_lanyard_badge",[
 lambda:add_tube("strap_l",(-.038,.135,-.085),(0,.075,-.095),.006,"blue"),
 lambda:add_tube("strap_r",(.038,.135,-.085),(0,.075,-.095),.006,"blue"),
 lambda:add_box("badge",(.048,.035,.008),(0,.052,-.100),"white"),
])
export("nim_notebook",[
 lambda:add_box("cover",(.070,.010,.095),(0,.050,-.020),"sand"),
 lambda:add_box("paper",(.060,.012,.085),(0,.050,-.028),"white"),
])
export("nim_bucket",[
 lambda:add_cyl("bucket",.070,.085,(0,.065,-.035),"blue",36),
 lambda:add_tube("handle_l",(-.055,.105,-.035),(0,.145,-.035),.007,"graphite"),
 lambda:add_tube("handle_r",(0,.145,-.035),(.055,.105,-.035),.007,"graphite"),
])
export("nim_round_glasses",[
 lambda:add_cyl("lens_l",.033,.008,(-.043,.095,-.092),"graphite",32),
 lambda:add_cyl("lens_r",.033,.008,(.043,.095,-.092),"graphite",32),
 lambda:add_box("bridge",(.035,.006,.006),(0,.095,-.094),"graphite"),
])
export("nim_delivery_pack",[
 lambda:add_box("pack",(.170,.155,.075),(0,.090,.125),"blue"),
 lambda:add_box("flap",(.120,.025,.080),(0,.170,.126),"terracotta"),
 lambda:add_tube("strap_l",(-.060,.145,.080),(-.060,.035,.080),.010,"sand"),
 lambda:add_tube("strap_r",(.060,.145,.080),(.060,.035,.080),.010,"sand"),
])
export("nim_jaguar_tail",[
 add_jaguar_tail_curve,
])
export("nim_jaguar_hood",[
 lambda:add_open_hood_shell("hood_shell"),
 add_jaguar_hood_details,
])
# Authoring-only clothing blockouts; not published runtime-ready.
export("nim_waiter_shirt",[lambda:add_box("shirt",(.215,.155,.025),(0,.085,-.082),"white")])
export("nim_chef_top",[
 lambda:add_box("top",(.220,.160,.026),(0,.085,-.082),"white"),
 lambda:add_box("buttons_l",(.010,.130,.006),(-.030,.090,-.098),"graphite"),
 lambda:add_box("buttons_r",(.010,.130,.006),(.030,.090,-.098),"graphite"),
])
export("nim_utility_vest",[
 lambda:add_box("vest",(.225,.155,.026),(0,.085,-.087),"green"),
 lambda:add_box("pocket_l",(.065,.050,.010),(-.060,.065,-.105),"sand"),
 lambda:add_box("pocket_r",(.065,.050,.010),(.060,.065,-.105),"sand"),
])
export("nim_raincoat",[lambda:add_box("coat",(.235,.185,.030),(0,.070,-.088),"blue")])
export("nim_jaguar_body",[lambda:add_box("body",(.235,.175,.030),(0,.250,-.090),"jaguar")])
export("nim_simple_shoes",[
 lambda:add_box("shoe_l",(.105,.050,.125),(-.083,.035,-.018),"brown"),
 lambda:add_box("shoe_r",(.105,.050,.125),(.083,.035,-.018),"brown"),
])
export("nim_sandals",[
 lambda:add_box("sole_l",(.105,.018,.135),(-.083,.018,-.020),"sand"),
 lambda:add_box("sole_r",(.105,.018,.135),(.083,.018,-.020),"sand"),
 lambda:add_box("strap_l",(.020,.028,.085),(-.083,.035,-.020),"brown"),
 lambda:add_box("strap_r",(.020,.028,.085),(.083,.035,-.020),"brown"),
])
print("NIM_EXTENDED_KIT_DONE")
