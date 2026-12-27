"""Logo pembuka: MINIPOLI emas di depan landmark dunia, latar transparan (web/aset/logo.webp).
Blender -b monopoli_internasional.blend --python logo.py -- <berkas keluaran> <skala%> <sampel>   (tidak menyimpan .blend)"""
import bpy, os, sys
from math import pi, sin, cos, radians
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(bpy.data.filepath))
sys.path.insert(0, HERE)
from kit import B, mat
import landmarks as L

keluar, pct, spp = sys.argv[sys.argv.index("--") + 1:]
T, S = Matrix.Translation, lambda s: Matrix.Scale(s, 4)
asal = bpy.data.scenes["Monopoli Internasional"]
sc = bpy.data.scenes.new("Logo")
bpy.context.window.scene = sc
col = sc.collection

# pulau: pasir, rumput, dan riak air
b = B("Pulau")
def cakram(r, z0, z1, m, seg=64, gepeng=.42):
    b.lathe(0, 0, [(r, z0), (r - .05, z1)], m, seg, sq=gepeng)
cakram(5.05, -.36, -.2, "air")
cakram(4.72, -.3, -.06, "pasir")
cakram(4.45, -.1, .05, "rumput")
for k, (x, y, s, j) in enumerate(((-4.0, -.45, 1.7, "palem"), (4.05, -.4, 1.8, "palem"), (-3.6, -1.0, 1.4, "palem"), (3.7, -.95, 1.3, "palem"),
                                 (-2.55, .55, 1.5, "bulat"), (2.45, .6, 1.5, "bulat"), (-1.35, .5, 1.3, "bulat"), (1.3, .5, 1.3, "cemara"), (-3.9, .3, 1.5, "cemara"), (3.95, .35, 1.5, "cemara"))):
    b.tree(x, y, s, .05, j, "daun" if k % 2 else "daun_muda")
b.finish(col)

# landmark berjajar melengkung; yang tinggi di dekat bola dunia
for n, (fn, x, y, s) in enumerate(((L.merlion, -3.95, .5, 1.25), (L.liberty, -3.2, .85, 1.4), (L.basil, -2.4, 1.05, 1.45), (L.eiffel, -1.65, 1.2, 1.5),
                                   (L.monas, 1.65, 1.2, 1.55), (L.petronas, 2.4, 1.05, 1.4), (L.bigben, 3.15, .85, 1.35), (L.jepang, 3.95, .5, 1.25))):
    b = B("Logo_%d" % n)
    fn(b)
    b.finish(col, T((x, y, .05)) @ S(s))

# bola dunia dan pesawat dari papan
for nama, z in (("MI_Bola_Dunia", 1.0), ("MI_Dudukan_Bola", 0)):
    o = asal.objects[nama].copy()
    k = .92
    o.matrix_world = T((0, 1.35, .1)) @ S(k) @ T((0, -.25, 0)) @ asal.objects[nama].matrix_world
    col.objects.link(o)
b = B("Logo_Langit")
L.plane(b, -2.55, .2, 2.95, 1.9, rot=.25, pitch=.12)
for x, y, z, r in ((2.75, .8, 3.0, .26), (-3.75, .9, 2.55, .22), (1.45, .4, 3.35, .18)):
    for j in range(4):
        b.ball(x + r * .85 * (j - 1.5), y, z + (.35 * r if j in (1, 2) else 0), r * (1 if j in (1, 2) else .72), "awan", (1.1, .9, .75), 2, .04, j)
b.finish(col)

# huruf: emas di depan, tepi navy tebal di belakangnya supaya terbaca di atas landmark
def huruf(teks, m, lokasi, lebar, tebal, offset, bevel, miring):
    c = bpy.data.curves.new("huruf", "FONT")
    c.body, c.align_x, c.align_y = teks, "CENTER", "BOTTOM"
    c.space_character, c.extrude, c.offset, c.bevel_depth, c.bevel_resolution, c.resolution_u = 1.13, tebal, offset, bevel, 3, 12
    o = bpy.data.objects.new("huruf", c)
    c.materials.append(mat(m))
    col.objects.link(o)
    bpy.context.view_layer.update()
    k = lebar / DASAR.setdefault(teks, o.dimensions.x)
    o.matrix_world = T(lokasi) @ Matrix.Rotation(radians(90 - miring), 4, "X") @ S(k)
DASAR = {}
huruf("MINIPOLI", "emas", (0, -.95, .1), 7.0, .07, .02, .018, 8)
huruf("MINIPOLI", "navy", (0, -.84, .09), 7.0, .07, .062, .018, 8)
b = B("Logo_Dermaga")
b.M = T((0, -1.6, -.02)) @ Matrix.Rotation(radians(-20), 4, "X")
b.box(0, 0, -.03, 3.75, .1, .6, "kayu_tua")
for k in range(4):
    b.box(0, -.055, 0 + k * .14, 3.65, .03, .125, "kayu")
b.finish(col)
huruf("INTERNASIONAL", "putih", (0, -1.72, .1), 3.2, .03, .012, .004, 20)
# papan kecil "By. Arsya" tergantung di bawah papan INTERNASIONAL
b = B("Logo_Oleh")
b.M = T((0, -2.4, -.3)) @ Matrix.Rotation(radians(-20), 4, "X")
b.box(0, 0, 0, 2.1, .09, .46, "kayu_tua")
for k in range(2):
    b.box(0, -.05, .025 + k * .21, 2.02, .03, .195, "kayu")
for x in (-.82, .82):
    b.box(x, 0, .44, .05, .05, .2, "emas")
b.finish(col)
huruf("By. Arsya", "putih", (0, -2.53, -.16), 1.42, .025, .01, .004, 20)

def lampu(jenis, lokasi, ke, daya, warna, ukuran):
    d = bpy.data.lights.new("l", jenis)
    d.energy, d.color = daya, warna
    if jenis == "SUN":
        d.angle = radians(ukuran)
    else:
        d.shape, d.size = "DISK", ukuran
    o = bpy.data.objects.new("l", d)
    o.matrix_world = T(lokasi) @ (Vector(ke) - Vector(lokasi)).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    col.objects.link(o)
lampu("SUN", (-6, -9, 9), (0, 0, 0), 4.2, (1, .88, .7), 3)
lampu("AREA", (4, -8, 3), (0, 0, 1), 260, (1, .93, .82), 5)
lampu("AREA", (-5, -9, 1.2), (-1, 0, 1), 130, (1, .9, .72), 7)          # dipantulkan huruf emas
lampu("AREA", (0, 6, 7), (0, 0, 1), 500, (.7, .85, 1), 6)
sc.world = asal.world

cd = bpy.data.cameras.new("k")
cd.lens = 70
cam = bpy.data.objects.new("k", cd)
p, c = Vector((0, -19.5, 4.6)), Vector((0, 0, 1.42))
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
sc.view_settings.view_transform = asal.view_settings.view_transform
sc.view_settings.look = asal.view_settings.look
sc.view_settings.exposure = asal.view_settings.exposure
r.resolution_x, r.resolution_y, r.resolution_percentage = 1500, 780, int(pct)
r.image_settings.file_format = "WEBP" if keluar.endswith(".webp") else "PNG"
r.image_settings.color_mode, r.image_settings.quality = "RGBA", 88
r.filepath = keluar
bpy.ops.render.render(write_still=True, scene=sc.name)
print("SELESAI", keluar, flush=True)
