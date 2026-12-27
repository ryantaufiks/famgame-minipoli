"""Potret hewan transparan untuk HP. Blender -b monopoli_internasional.blend --python potret.py  (tidak menyimpan .blend)"""
import bpy, os
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath)))
OUT = os.path.join(ROOT, "web", "aset", "hewan")
os.makedirs(OUT, exist_ok=True)
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "METAL"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "METAL"
sc = bpy.data.scenes["Galeri Bidak"]
hewan = [o for o in sc.objects if o.name.startswith("MI_Bidak_")]
for o in sc.objects:
    if o.type in ("MESH", "FONT"):
        o.hide_render = True
sc.render.film_transparent = True
sc.render.image_settings.file_format, sc.render.image_settings.color_mode = "PNG", "RGBA"
sc.render.resolution_x = sc.render.resolution_y = 320
sc.render.resolution_percentage, sc.cycles.samples = 100, 48
cam = sc.camera
cam.data.lens = 85
cam.parent = None
cam.constraints.clear()
cam.animation_data_clear()
bpy.context.window.scene = sc
for o in hewan:
    o.hide_render = False
    sudut = [o.matrix_world @ Vector(v) for v in o.bound_box]
    c = sum(sudut, Vector()) / 8
    p = c + Vector((-.9, -5.4, .9)).normalized() * max((v - c).length for v in sudut) * 3.9
    cam.matrix_world = Matrix.Translation(p) @ (c - p).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    bpy.context.view_layer.update()
    n = o.name.split("_")[2]
    sc.render.filepath = os.path.join(OUT, n + ".png")
    bpy.ops.render.render(write_still=True, scene=sc.name)
    o.hide_render = True
    print("SELESAI", n, flush=True)
