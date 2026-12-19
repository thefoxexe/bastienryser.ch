"""Rendu de contrôle des maquettes : python tools/blender/preview.py stations.glb rendu.png"""
import math
import sys

import bpy
from mathutils import Vector

src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
for i in range(8):
    o = bpy.data.objects.get(f'Station_{i}')
    if o:
        o.location = ((i % 4) * 15 - 22.5, -(i // 4) * 15 + 7.5, 0)
veg = bpy.data.objects.get('Vegetation')
if veg:
    veg.location = (0, -21, 0)
    for k, c in enumerate(veg.children):
        c.location = (k * 2.5 - 2.5, 0, 0)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
sc.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 62
cam.location = (0, -48, 52)
cam.rotation_euler = (math.radians(50), 0, 0)
sc.camera = cam
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
sun.data.energy = 3.5
sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(-30))
sc.collection.objects.link(sun)
w = bpy.data.worlds.new('W')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.85, 0.86, 0.88, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sc.world = w
sc.render.engine = 'CYCLES'
sc.cycles.samples = 24
sc.render.resolution_x = 2000
sc.render.resolution_y = 1100
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print('RENDER OK')
