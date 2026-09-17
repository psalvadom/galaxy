import bpy, json, os
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
OUT=os.path.join(ROOT,'visual','premium-material-lighting','blender');os.makedirs(OUT,exist_ok=True)
BASE=os.path.join(ROOT,'visual','premium-base','source','galaxy-robot-premium-base-v1.blend')
JAGUAR=os.path.join(ROOT,'visual','premium-jaguar','source','galaxy-jaguar-premium-costume-v1.blend')

def material_values(name):
    m=bpy.data.materials.get(name);assert m and m.use_nodes,'missing material '+name
    bs=m.node_tree.nodes.get('Principled BSDF');assert bs,'missing Principled '+name
    def val(key): return float(bs.inputs[key].default_value) if bs.inputs.get(key) else None
    return {'roughness':val('Roughness'),'metallic':val('Metallic'),'clearcoat':val('Clearcoat')}
def near(value,target,tol=.001): assert value is not None and abs(value-target)<=tol,(value,target)
def audit_material(name,rough,metal,clearcoat=None):
    v=material_values(name);near(v['roughness'],rough);near(v['metallic'],metal)
    if clearcoat is not None: near(v['clearcoat'],clearcoat)
    return v

def light_snapshot():
    out={}
    for name in ('KEY','FILL','RIM'):
        o=bpy.data.objects.get(name);assert o and o.type=='LIGHT','missing light '+name
        out[name]={'energy':float(o.data.energy),'shadow':bool(getattr(o.data,'use_shadow',True)),'contact':bool(getattr(o.data,'use_contact_shadow',False))}
        assert out[name]['shadow'] and out[name]['contact'],name+' shadow/contact disabled'
    return out
def render_current(label):
    scene=bpy.context.scene;assert scene.camera,'camera missing';scene.render.engine='BLENDER_EEVEE';scene.eevee.use_soft_shadows=True
    scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
    scene.render.filepath=os.path.join(OUT,label+'.png');bpy.ops.render.render(write_still=True)
    return os.path.relpath(scene.render.filepath,ROOT)

report={'schema':'rpmx.p03618e.material-lighting-audit.v1','blenderVersion':bpy.app.version_string}
bpy.ops.wm.open_mainfile(filepath=BASE)
report['base']={'materials':{
 'white':audit_material('MAT_PREMIUM_WHITE',.31,.11,.18),
 'face':audit_material('MAT_PREMIUM_FACE',.18,.28,.36),
 'eye':audit_material('MAT_PREMIUM_EYE',.28,.05),
 'joint':audit_material('MAT_PREMIUM_JOINT',.38,.13)},'lights':light_snapshot()}
report['base']['render']=render_current('base-threeQuarter-reference')

bpy.ops.wm.open_mainfile(filepath=JAGUAR)
report['jaguar']={'materials':{
 'yellow':audit_material('MAT_PREMIUM_JAGUAR',.59,0),
 'cream':audit_material('MAT_PREMIUM_JAGUAR_CREAM',.62,0),
 'dark':audit_material('MAT_PREMIUM_JAGUAR_DARK',.66,0),
 'red':audit_material('MAT_PREMIUM_JAGUAR_RED',.56,0),
 'green':audit_material('MAT_PREMIUM_JAGUAR_GREEN',.58,0),
 'gold':audit_material('MAT_PREMIUM_JAGUAR_GOLD',.40,.15)},'lights':light_snapshot()}
report['jaguar']['render']=render_current('jaguar-threeQuarter-reference');report['ok']=True
with open(os.path.join(OUT,'material-lighting-audit.json'),'w',encoding='utf-8') as f: json.dump(report,f,indent=2)
print(json.dumps(report,indent=2))
