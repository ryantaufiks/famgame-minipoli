"""Piala emas transparan untuk jendela kemenangan (web/aset/piala.webp).
Blender -b monopoli_internasional.blend --python piala.py -- <berkas keluaran> <sampel>   (tidak menyimpan .blend)"""
import bpy, os, sys
from math import pi, sin, cos, radians
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(bpy.data.filepath))
sys.path.insert(0, HERE)
from kit import B, mat

keluar, spp = sys.argv[sys.argv.index("--") + 1:]
T = Matrix.Translation
asal = bpy.data.scenes["Monopoli Internasional"]
sc = bpy.data.scenes.new("Piala")
bpy.context.window.scene = sc
col = sc.collection

b = B("Piala")
b.lathe(0, 0, [(.78, 0), (.78, .1), (.7, .16), (.66, .52), (.7, .58), (.7, .66)], "kayu_tua", 32)
b.lathe(0, 0, [(.715, .58), (.715, .645)], "emas", 32)
b.box(0, -.655, .22, .74, .06, .24, "emas")
b.lathe(0, 0, [(.5, .66), (.48, .74), (.2, .86), (.12, 1.05), (.17, 1.14), (.17, 1.2), (.12, 1.28), (.2, 1.4), (.52, 1.6), (.74, 1.95), (.82, 2.45), (.9, 2.6), (.9, 2.68), (.8, 2.68), (.72, 2.45), (.5, 2.0)], "emas", 40)
for s in (-1, 1):
    pts = [(s * (.74 - .26 * t + .56 * sin(pi * t) ** .8), 0, 2.44 - .8 * t + .12 * sin(pi * t)) for t in [k / 24 for k in range(25)]]
    b.tube(pts, .062, "emas", 10)
bintang = []
for k in range(10):
    r, a = (.3 if k % 2 == 0 else .125), pi / 2 + k * pi / 5
    bintang.append((r * cos(a), r * sin(a)))
b.M = T((0, -.76, 2.12)) @ Matrix.Rotation(radians(99), 4, "X")
b.poly(bintang, -.06, .12, "merah")
o = b.finish(col)
for p in o.data.polygons:                      # cawan halus, kotak dan bintang tetap bersudut
    p.use_smooth = o.data.materials[p.material_index].name.endswith("emas") and len(p.vertices) == 4 and p.center.z > .67

def huruf(teks, m, lokasi, lebar):
    c = bpy.data.curves.new("h", "FONT")
    c.body, c.align_x, c.align_y, c.extrude = teks, "CENTER", "CENTER", .02
    h = bpy.data.objects.new("h", c)
    c.materials.append(mat(m))
    col.objects.link(h)
    bpy.context.view_layer.update()
    h.matrix_world = T(lokasi) @ Matrix.Rotation(radians(90), 4, "X") @ Matrix.Scale(lebar / h.dimensions.x, 4)
huruf("JUARA", "navy", (0, -.695, .34), .58)

def lampu(jenis, lokasi, daya, warna, ukuran):
    d = bpy.data.lights.new("l", jenis)
    d.energy, d.color = daya, warna
    if jenis == "SUN":
        d.angle = radians(ukuran)
    else:
        d.size = ukuran
    l = bpy.data.objects.new("l", d)
    l.matrix_world = T(lokasi) @ (Vector((0, 0, 1.4)) - Vector(lokasi)).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    col.objects.link(l)
lampu("SUN", (-5, -8, 8), 2.2, (1, .9, .74), 3)
lampu("AREA", (-3.5, -6, 2), 200, (1, .93, .8), 5)
lampu("AREA", (4, -4, 2.5), 120, (1, .95, .88), 4)
lampu("AREA", (0, -8, 6), 120, (1, .95, .85), 5)
lampu("AREA", (0, 5, 5), 260, (.75, .87, 1), 4)
sc.world = bpy.data.worlds.new("Studio")          # latar terang supaya emasnya memantulkan cahaya
sc.world.use_nodes = True
bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value, bg.inputs[1].default_value = (1, .9, .72, 1), 1.1
cd = bpy.data.cameras.new("k")
cd.lens = 80
cam = bpy.data.objects.new("k", cd)
p, c = Vector((0, -8.6, 2.7)), Vector((0, 0, 1.33))
cam.matrix_world = T(p) @ (c - p).to_track_quat("-Z", "Y").to_matrix().to_4x4()
col.objects.link(cam)
sc.camera = cam
r = sc.render
r.engine, r.film_transparent = "CYCLES", True
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "METAL"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "METAL"
sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = "GPU", int(spp), True
for k in ("view_transform", "look", "exposure"):
    setattr(sc.view_settings, k, getattr(asal.view_settings, k))
r.resolution_x, r.resolution_y, r.resolution_percentage = 520, 600, 100
r.image_settings.file_format = "WEBP" if keluar.endswith(".webp") else "PNG"
r.image_settings.color_mode, r.image_settings.quality = "RGBA", 88
r.filepath = keluar
bpy.ops.render.render(write_still=True, scene=sc.name)
print("SELESAI", keluar, flush=True)
