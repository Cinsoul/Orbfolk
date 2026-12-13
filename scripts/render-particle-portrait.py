"""Make the transparent profile portrait from the same approved .blend used for particle.pvox.

blender -b Particle-carved-hair.blend -t 6 --python scripts/render-particle-portrait.py -- /tmp/particle-portrait.png
python -c "from PIL import Image; Image.open('/tmp/particle-portrait.png').save('src/assets/founder/particle-portrait.webp',quality=91,method=6,exact=True)"
"""
import math
import sys

import bpy
from mathutils import Vector

scene = bpy.context.scene
target = Vector((.014, .028, 1.788))
yaw = math.radians(-23)
scene.camera.location = target + Vector((6 * math.sin(yaw), -6 * math.cos(yaw), .57))
scene.camera.rotation_euler = (target - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 1.49
bpy.data.objects["Plane"].hide_render = True
scene.render.film_transparent = True
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.render.resolution_x = 256
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = sys.argv[sys.argv.index('--') + 1]
bpy.ops.render.render(write_still=True)
