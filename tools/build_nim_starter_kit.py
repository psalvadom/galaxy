import bpy
import math
from pathlib import Path

ROOT=Path("/home/seisxfbz/apps/rpmx-game-src")
OUT=ROOT/"character-assets"/"authored"/"nim"/"pieces"
OUT.mkdir(parents=True,exist_ok=True)

COLORS={
 "white":(0.89,0.89,0.86,1),
 "graphite":(0.024,0.024,0.024,1),
 "sand":(0.584,0.477,0.341,1),
 "brown":(0.216,0.107,0.039,1),
 "terracotta":(0.672,0.198,0.105,1),
 "blue":(0.076,0.347,0.714,1),
 "green":(0.202,0.451,0.055,1),
}

def rt_xyz(x,y,z):
    return (x,-z,y)

def mat(name):
    m=bpy.data.materials.get("MAT_"+name) or bpy.data.materials.new("MAT_"+name)
    m.diffuse_color=COLORS[name]
    m.use_nodes=True
    bsdf=m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value=COLORS[name]
        bsdf.inputs["Roughness"].default_value=.58
    return m

def reset():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes,bpy.data.curves):
        for block in list(datablocks):
            if block.users==0: datablocks.remove(block)

def add_box(name,extents,center,color):
    bpy.ops.mesh.primitive_cube_add(size=1,location=rt_xyz(*center))
    o=bpy.context.object;o.name=name
    x,y,z=extents
    o.dimensions=(x,z,y)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat(color));return o
def add_cyl(name,radius,height,center,color,sections=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sections,radius=radius,depth=height,location=rt_xyz(*center))
    o=bpy.context.object;o.name=name
    o.data.materials.append(mat(color));return o

def add_sphere(name,radius,center,color,scale=(1,1,1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=radius,location=rt_xyz(*center))
    o=bpy.context.object;o.name=name
    sx,sy,sz=scale
    o.scale=(sx,sz,sy)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat(color));return o

def export(piece_id,builders):
    reset()
    for fn in builders: fn()
    for o in bpy.context.scene.objects:
        if o.type=="MESH": o.select_set(True)
    dest=OUT/piece_id/"model.glb"
    dest.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(dest),export_format="GLB",
        use_selection=True,export_apply=True,
        export_materials="EXPORT"
    )
    print("EXPORTED",piece_id,dest)

export("nim_chef_hat",[
 lambda:add_cyl("brim",.092,.016,(0,.164,0),"white"),
 lambda:add_cyl("crown",.058,.060,(0,.198,0),"white"),
 lambda:add_sphere("top",.052,(0,.235,0),"white",(1,.72,1)),
])
export("nim_explorer_hat",[
 lambda:add_cyl("brim",.112,.010,(0,.164,0),"sand"),
 lambda:add_cyl("crown",.067,.052,(0,.194,0),"brown"),
 lambda:add_cyl("band",.071,.010,(0,.171,0),"terracotta"),
])

export("nim_beach_cap",[
 lambda:add_sphere("crown",.074,(0,.185,0),"blue",(1,.58,.92)),
 lambda:add_box("visor",(.078,.010,.070),(0,.160,-.070),"blue"),
])

export("nim_dark_apron",[
 lambda:add_box("body",(.205,.145,.014),(0,.075,-.092),"graphite"),
 lambda:add_box("strap_l",(.028,.090,.012),(-.078,.145,-.090),"graphite"),
 lambda:add_box("strap_r",(.028,.090,.012),(.078,.145,-.090),"graphite"),
])

export("nim_explorer_bag",[
 lambda:add_box("bag",(.145,.120,.050),(0,.085,.108),"brown"),
 lambda:add_cyl("strap_l",.014,.160,(-.065,.100,.074),"sand",20),
 lambda:add_cyl("strap_r",.014,.160,(.065,.100,.074),"sand",20),
])

export("nim_service_tray",[
 lambda:add_cyl("tray",.105,.010,(0,.045,-.015),"sand"),
 lambda:add_cyl("inset",.090,.004,(0,.050,-.015),"graphite"),
])
export("nim_tropical_torso",[
 lambda:add_box("shirt",(.215,.150,.020),(0,.085,-.085),"blue"),
 lambda:add_box("accent_l",(.028,.115,.024),(-.097,.100,-.073),"terracotta"),
 lambda:add_box("accent_r",(.028,.115,.024),(.097,.100,-.073),"green"),
])

print("NIM_STARTER_KIT_DONE")
