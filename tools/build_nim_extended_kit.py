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
 lambda:add_tube("tail1",(.065,.035,.095),(.105,.000,.155),.018,"jaguar"),
 lambda:add_tube("tail2",(.105,.000,.155),(.120,-.055,.195),.017,"jaguar"),
 lambda:add_tube("tail3",(.120,-.055,.195),(.095,-.105,.215),.015,"jaguar"),
 lambda:add_sphere("tip",.017,(.095,-.105,.215),"graphite"),
])
export("nim_jaguar_hood",[
 # Open hood: rear/top/side shell leaves the negative-Z face/visor plane unobstructed.
 lambda:add_box("hood_back",(.190,.135,.034),(0,.120,.105),"jaguar"),
 lambda:add_box("hood_top",(.195,.040,.090),(0,.188,.055),"jaguar"),
 lambda:add_box("hood_side_l",(.032,.125,.092),(-.098,.120,.045),"jaguar"),
 lambda:add_box("hood_side_r",(.032,.125,.092),(.098,.120,.045),"jaguar"),
 lambda:add_sphere("ear_l",.032,(-.073,.215,.060),"jaguar",(.86,1.35,.65)),
 lambda:add_sphere("ear_r",.032,(.073,.215,.060),"jaguar",(.86,1.35,.65)),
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
