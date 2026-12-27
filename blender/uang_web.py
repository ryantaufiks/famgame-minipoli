"""Lembar uang transparan untuk animasi pembagian modal di web.
Blender -b monopoli_internasional.blend --python uang_web.py   (tidak menyimpan .blend)"""
import bpy, os
from mathutils import Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath)))
OUT = os.path.join(ROOT, "web", "aset", "uang")
os.makedirs(OUT, exist_ok=True)
sc = bpy.data.scenes.new("Uang Web")
bpy.context.window.scene = sc
sc.world = bpy.data.worlds.new("w")
sc.world.color = (1, 1, 1)
cd = bpy.data.cameras.new("k")
cd.type, cd.ortho_scale = "ORTHO", 1.03
cam = bpy.data.objects.new("k", cd)
cam.matrix_world = Matrix.Translation((0, 0, 2))
sc.collection.objects.link(cam)
sc.camera = cam
d = bpy.data.lights.new("l", "SUN")
d.energy = 1.6
l = bpy.data.objects.new("l", d)
sc.collection.objects.link(l)
r = sc.render
r.engine, r.film_transparent = "CYCLES", True
sc.cycles.samples, sc.cycles.use_denoising = 32, True
sc.view_settings.view_transform = "Standard"
r.resolution_x, r.resolution_y, r.resolution_percentage = 360, 186, 100
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.quality = "WEBP", "RGBA", 85
for n in (500, 1000, 5000):
    src = next(o for o in bpy.data.objects if o.name.startswith("MI_Uang_%d" % n) and o.name.split("_")[2].split(".")[0] == str(n))
    o = bpy.data.objects.new("u", src.data)
    sc.collection.objects.link(o)
    r.filepath = os.path.join(OUT, "%d.webp" % n)
    bpy.ops.render.render(write_still=True, scene=sc.name)
    bpy.data.objects.remove(o)
    print("SELESAI", n, flush=True)
