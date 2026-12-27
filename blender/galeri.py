"""Tiga scene galeri: pilih bidak, uang, dan kartu. Mesh-nya dipakai bersama scene papan."""
import bpy
from math import radians, pi, sin, cos
from mathutils import Matrix, Vector
from kit import B, Texts, mat, PREFIX
from pieces import pasang_bidak
from data import PEMAIN, HEWAN, UANG

T = Matrix.Translation


def look(loc, tgt):
    return T(loc) @ (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_matrix().to_4x4()


def setup(name, cam_name, loc, tgt, lens, floor, ortho=0, res=(1920, 1080)):
    sc = bpy.data.scenes.get(name) or bpy.data.scenes.new(name)
    c = bpy.data.collections.new(PREFIX + name)
    sc.collection.children.link(c)
    cam = bpy.data.cameras.new(PREFIX + cam_name)
    cam.lens = lens
    if ortho:
        cam.type, cam.ortho_scale = "ORTHO", ortho
    co = bpy.data.objects.new(PREFIX + "Kamera_" + cam_name, cam)
    co.matrix_world = look(loc, tgt) if not ortho else T(loc)
    c.objects.link(co)
    sc.camera = co
    for nm, typ, lo, e, col, size in (("Kunci", "AREA", (-5, -6, 8), 700, (1, .9, .78), 5), ("Isi", "AREA", (7, -4, 6), 300, (.7, .82, 1), 6),
                                      ("Tepi", "AREA", (2, 8, 6), 550, (1, .75, .5), 4)):
        if ortho:
            continue
        l = bpy.data.lights.new(PREFIX + nm, typ)
        l.energy, l.color, l.size = e * 1.7, col, size
        o = bpy.data.objects.new(PREFIX + cam_name + nm, l)
        o.matrix_world = look(lo, tgt)
        c.objects.link(o)
    w = bpy.data.worlds.new(PREFIX + name)
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.5, .56, .7, 1) if not ortho else (1, 1, 1, 1), (.5 if name == "Galeri Bidak" else 1.1) if not ortho else 1.0
    sc.world = w
    b = B("Lantai_" + cam_name)
    b.box(0, 0, -.1, 80, 80, .1, floor)
    if name == "Galeri Bidak":            # latar tanpa garis cakrawala
        b.box(0, 14, 0, 80, .2, 30, floor)
    b.finish(c)
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.device = 64, True, "GPU"
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = "AgX" if not ortho else "Standard"
    return sc, c


def put(c, src, M, s=1):
    o = bpy.data.objects.new(src.name + "_g", src.data)
    o.matrix_world = M @ Matrix.Scale(s, 4)
    c.objects.link(o)


def build(notes, kes, dana, milik):
    # ---- pilih bidak ----
    sc, c = setup("Galeri Bidak", "07_Pilih_Bidak", (0, -10.2, 3.6), (0, 0, .98), 50, "navy")
    tx = Texts(c)
    b = B("Podium")
    pem = {h: (n, w) for n, h, w in PEMAIN}
    for k, h in enumerate(HEWAN):
        x, y = (k - 2) * 1.3, .1 * abs(k - 2) ** 1.5
        nama, warna = pem.get(h, ("Tersedia", "batu"))
        b.lathe(x, y, [(.56, 0), (.56, .28), (.52, .32)], "kayu_tua", 28)
        b.lathe(x, y, [(.565, .235), (.565, .27)], "emas", 28)
        pasang_bidak(c, h, T((x, y, .32)) @ Matrix.Rotation(-.12 * (k - 2), 4, "Z"), nama, warna, "_g", sc.camera, 1.6)
        tx.add(h.upper(), T((x, y - .565, .12)) @ Matrix.Rotation(pi / 2, 4, "X"), .16, .8, "emas", .02, .014, "Nama_Podium")
    b.finish(c, bevel=.01)
    tx.build(sc.view_layers[0])
    # ---- uang ----
    sc, c = setup("Galeri Uang", "08_Uang", (0, -4.6, 7.0), (0, -.02, 0), 52, "rumput_tua", 0, (1920, 860))
    for k, n in enumerate(UANG):
        col, row = k % 4, k // 4
        put(c, notes[n], T(((col - 1.5) * 1.3, .55 - row * 1.0, .02)) @ Matrix.Rotation(radians((-1) ** k * 2.5), 4, "Z"), 1.18)
    # ---- kartu ----
    sc, c = setup("Galeri Kartu", "09_Kartu_Aksi", (0, 0, 10), (0, 0, 0), 50, "navy", 8.9, (2400, 860))
    for j, deck in enumerate((kes, dana)):
        for k, o in enumerate(deck):
            put(c, o, T((-3.78 + 1.08 * (k % 8), 2.6 - .76 * (k // 8) - 2 * .76 * j - .0 - 1.45, 0)), 1)
    sc, c = setup("Galeri Hak Milik", "10_Hak_Milik", (0, 0, 10), (0, 0, 0), 50, "navy", 5.7, (2000, 1620))
    for k, o in enumerate(milik):
        put(c, o, T((-2.31 + .77 * (k % 7), 1.62 - 1.08 * (k // 7), 0)), 1)
