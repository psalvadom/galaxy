import bpy
from mathutils import Vector

# GALAXY CHARACTER VISUAL MANUAL v1 - look-dev scene only.
# Does not remodel or rerig the character.
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0
scene.render.resolution_x = 1024
scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100

if bpy.app.version >= (4, 0, 0):
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.view_settings.view_transform = 'AgX'
else:
    scene.render.engine = 'BLENDER_EEVEE'
    scene.view_settings.view_transform = 'Filmic'

TARGET = Vector((0.0, 0.0, 0.39))

def point_at(obj, target=TARGET):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()

def camera(name, location, lens=55, ortho=None):
    data = bpy.data.cameras.new(name + '_DATA')
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    data.lens = lens
    if ortho is not None:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    point_at(obj)
    return obj

hero = camera('CAM_HERO_55MM', (0.0, 1.88, 0.98), 55)
front = camera('CAM_ORTHO_FRONT', (0.0, 2.0, 0.39), ortho=0.90)
side = camera('CAM_ORTHO_SIDE', (2.0, 0.0, 0.39), ortho=0.90)
back = camera('CAM_ORTHO_BACK', (0.0, -2.0, 0.39), ortho=0.90)

bpy.ops.mesh.primitive_plane_add(size=4.0, location=(0, 0, 0))
ground = bpy.context.object
ground.name = 'LOOKDEV_GROUND'

def area(name, loc, watts, size, color):
    data = bpy.data.lights.new(name + '_DATA', 'AREA')
    data.energy = watts
    data.shape = 'SQUARE'
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    point_at(obj)
    return obj
area('KEY', (1.3, 1.6, 1.8), 600, 1.2, (1.0, 0.86, 0.68))
area('FILL', (-1.4, 1.0, 1.2), 180, 1.5, (0.78, 0.90, 1.0))
area('RIM', (-1.0, -1.4, 1.5), 350, 0.8, (0.45, 0.72, 1.0))

scene.world.color = (0.035, 0.055, 0.065)
scene.camera = hero

print('Galaxy visual target scene configured')
print('Units: meters')
print('Hero: 55 mm, target z=0.39 m')
print('Base ortho scale: 0.90 m')
print('Jaguar approval ortho scale: set cameras to 1.00 m')
print('Required GLB carrier: rpm-base-v3-3.glb')