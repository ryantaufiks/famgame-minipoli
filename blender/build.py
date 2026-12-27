"""Bangun scene Monopoli Internasional. Aman dijalankan ulang: hanya mengganti data berawalan MI_."""
import bpy, bmesh, sys, os, importlib, random
from math import sin, cos, pi, radians, asin, atan2, degrees
from mathutils import Matrix, Vector

HERE = "/Volumes/ArsyaSSD/App/Monopoli V1/blender"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import kit, landmarks, data, pieces, galeri
for _m in (kit, data, landmarks, pieces, galeri):
    importlib.reload(_m)
from kit import B, Texts, mat, PREFIX, _lin
from landmarks import LANDMARKS, plane
from data import SQUARES, PEMAIN, HEWAN, UANG, KESEMPATAN, DANA_UMUM, DEEDS, rp as rupiah

S, D, IN = 6.1, 1.6, 4.5       # setengah papan, kedalaman petak, batas dalam
RING = 1.3                     # lebar sabuk landmark
LAG = IN - RING                # setengah laguna
TOP = .06                      # tinggi permukaan petak
T, R, Sc = Matrix.Translation, (lambda a: Matrix.Rotation(a, 4, "Z")), Matrix.Scale

def tile_M(i):
    """Matriks pusat petak i; +y lokal mengarah ke dalam papan."""
    s, k = divmod(i, 10)
    x = S - D / 2 if k == 0 else IN - (k - .5)
    return R(-s * pi / 2) @ T((x, -(S - D / 2), 0))


def clear():
    for o in [o for o in bpy.data.objects if o.name.startswith(PREFIX)]:
        bpy.data.objects.remove(o)
    for blocks in (bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras, bpy.data.materials, bpy.data.collections, bpy.data.worlds):
        for d in [d for d in blocks if d.name.startswith(PREFIX)]:
            blocks.remove(d)


sc = bpy.data.scenes.get("Monopoli Internasional") or bpy.data.scenes.new("Monopoli Internasional")
clear()
for w in bpy.data.window_managers[0].windows:
    w.scene = sc


def coll(name):
    c = bpy.data.collections.new(PREFIX + name)
    sc.collection.children.link(c)
    return c


cBoard, cLand, cProps, cLight = coll("Papan"), coll("Landmark"), coll("Pion_Dadu"), coll("Cahaya_Kamera")
tx = Texts(cBoard)

# ---------- papan ----------
b = B("Alas")
b.box(0, 0, -.42, 2 * S + .5, 2 * S + .5, .36, "kayu_tua")
b.box(0, 0, -.06, 2 * S + .16, 2 * S + .16, .06, "navy")
b.finish(cBoard, bevel=.05)
b = B("Bingkai")
for s in range(4):
    b.M = R(s * pi / 2)
    b.box(0, -(S + .13), -.08, 2 * S + .36, .09, .16, "emas")
    b.box(0, -IN, -.02, 2 * IN + .06, .05, .1, "emas")
b.finish(cBoard, bevel=.015)

tiles = B("Petak")
bands = B("Pita_Warna")
flat = lambda M, x, y, z=TOP: M @ T((x, y, z))
for i, (kind, name, col, price) in enumerate(SQUARES):
    M = tile_M(i)
    tiles.M = M
    if kind == "sudut":
        tiles.box(0, 0, 0, 1.54, 1.54, TOP, "krem")
        continue
    tiles.box(0, 0, 0, .94, 1.54, TOP, "krem")
    if kind == "negara":
        bands.M = M
        bands.box(0, .59, TOP - .01, .94, .36, .045, col)
        tx.add(name.upper(), flat(M, 0, .27), .175, .82)
        tx.add(LANDMARKS[name][1], flat(M, 0, .1), .1, .8, "cokelat", bold=.004)
        tx.add(rupiah(price), flat(M, 0, -.62), .15, .8)
    elif kind in ("stasiun", "usaha"):
        words = name.upper().split(" ")
        head = "\n".join(words) if len(words) < 3 else words[0] + "\n" + " ".join(words[1:])
        tx.add(head, flat(M, 0, .5), .14, .84)
        tx.add(rupiah(price), flat(M, 0, -.62), .15, .8)
    elif kind == "kesempatan":
        tx.add("KESEMPATAN", flat(M, 0, .6), .15, .84)
        tx.add("?", flat(M, 0, -.1), 1.15, .7, "oranye", .05)
    elif kind == "dana":
        tx.add("DANA UMUM", flat(M, 0, .6), .15, .84)
        # peti harta
        tiles.box(0, -.12, TOP, .5, .32, .2, "kayu")
        tiles.box(0, -.12, TOP + .2, .5, .32, .12, "kayu_tua", top=(1, .5))
        for x in (-.18, .18):
            tiles.box(x, -.12, TOP, .05, .335, .205, "emas")
            tiles.box(x, -.12, TOP + .205, .05, .335, .125, "emas", top=(1, .5))
        tiles.box(0, -.29, TOP + .14, .08, .02, .1, "emas")
    elif kind == "pajak":
        tx.add(name.upper().replace(" ", "\n"), flat(M, 0, .52), .16, .84)
        tx.add("BAYAR\n" + rupiah(price), flat(M, 0, -.58), .13, .8)
        if "Jalan" in name:   # gerbang tol
            tiles.box(-.3, -.08, TOP, .12, .16, .26, "kuning")
            tiles.box(-.3, -.08, TOP + .26, .18, .22, .03, "merah")
            for k in range(5):
                tiles.box(-.17 + .115 * k, -.08, TOP + .15, .115, .03, .035, "merah" if k % 2 else "putih")
        else:                 # cincin permata
            tiles.lathe(0, -.08, [(.2, TOP), (.2, TOP + .05), (.15, TOP + .05), (.15, TOP), (.2, TOP)], "emas", 16, caps=False)
            tiles.lathe(0, .12, [(.01, TOP + .02), (.11, TOP + .13), (.07, TOP + .18)], "kaca", 8)

# sudut
d45 = R(pi / 4)
M = tile_M(0)
tx.add("START", M @ T((0, .46, TOP)), .46, 1.3, "merah", .03, .02)
tx.add("Terima gaji $ 2.000", M @ T((0, .16, TOP)), .13, 1.3)
tiles.M = M @ T((0, -.56, 0))
tiles.poly([(-.42, 0), (-.2, .17), (-.2, .07), (.4, .07), (.4, -.07), (-.2, -.07), (-.2, -.17)], TOP, .05, "merah")
M = tile_M(10)
tiles.M = M @ T((.2, .2, 0))
tiles.box(0, 0, TOP, 1.1, 1.1, .03, "oranye")
tiles.box(0, .1, TOP + .03, .74, .6, .06, "batu")
tiles.box(0, .1, TOP + .6, .74, .6, .06, "batu_tua")
for x in range(8):
    for y in (-.17, .37):
        tiles.cyl(-.315 + .09 * x, y, TOP + .08, .016, .53, "baja", 6)
for y in range(1, 6):
    for x in (-.33, .33):
        tiles.cyl(x, -.17 + .09 * y, TOP + .08, .016, .53, "baja", 6)
for x in (-.33, .33):
    for y in (-.16, .36):
        tiles.box(x, y, TOP + .05, .08, .08, .56, "batu_tua")
tx.add("PENJARA", M @ T((.2, -.26, TOP + .03)), .17, .9)
tx.add("HANYA LEWAT", M @ T((-.3, -.62, TOP)), .13, .8)
M = tile_M(20)
tx.add("PARKIR BEBAS", M @ T((.02, -.58, TOP)), .2, 1.3)
tiles.M = M @ T((0, .14, TOP)) @ R(.5)
tiles.box(0, 0, .05, .4, .84, .14, "merah")                 # sedan klasik
tiles.box(0, .05, .19, .36, .44, .15, "kaca_tua", top=(.8, .7))
tiles.box(0, .05, .33, .29, .3, .02, "merah")
for x in (-.2, .2):
    for y in (-.26, .26):
        tiles.M = M @ T((0, .14, TOP)) @ R(.5) @ T((x, y, .08)) @ Matrix.Rotation(pi / 2, 4, "Y")
        tiles.cyl(0, 0, -.035, .08, .07, "hitam", 10)
        tiles.cyl(0, 0, -.04, .04, .08, "perak", 8)
tiles.M = M @ T((0, .14, TOP)) @ R(.5)
for x in (-.13, .13):
    tiles.box(x, -.42, .1, .07, .02, .05, "lampu")
tiles.M = M
tiles.cyl(.6, .55, TOP, .02, .62, "baja", 6)
tiles.box(.6, .55, TOP + .55, .28, .04, .28, "biru")
tx.add("P", M @ T((.6, .53, TOP + .69)) @ Matrix.Rotation(pi / 2, 4, "X"), .26, .2, "putih", .01, .03)
M = tile_M(30)
tx.add("MASUK\nPENJARA", M @ T((0, -.48, TOP)), .24, 1.3, "merah")
tiles.M = M @ T((0, .25, TOP))                              # borgol + lampu sirene
for x in (-.3, .3):
    n, rr = 14, .2
    tiles.lathe(x, 0, [(.2, 0), (.22, .03), (.2, .06), (.15, .06), (.13, .03), (.15, 0), (.2, 0)], "perak", n, caps=False)
for k in range(3):
    tiles.box(-.07 + .07 * k, 0, .015, .06, .035 if k % 2 else .06, .03, "perak")
tiles.lathe(0, .3, [(.1, 0), (.1, .05)], "hitam", 10)
tiles.lathe(0, .3, [(.08, .05), (.08, .14), (.04, .2)], "merah", 10)

tiles.finish(cBoard, bevel=.008)
bands.finish(cBoard, bevel=.008)

# ---------- sabuk daratan, laguna, bola dunia ----------
rnd = random.Random(7)
b = B("Daratan")
for s in range(4):
    b.M = R(s * pi / 2)
    b.box(RING / 2, -(IN - RING / 2), -.02, 2 * IN - RING, RING, .1, "rumput")
b.M = Matrix()
for s in range(4):                    # bebatuan & pasir di tepi laguna
    b.M = R(s * pi / 2)
    b.box(0, -LAG, -.03, 2 * LAG + .24, .24, .125 + .001 * s, "pasir")
    for k in range(26):
        x = rnd.uniform(-LAG, LAG)
        b.ball(x, -LAG + rnd.uniform(-.02, .14), .03, rnd.uniform(.03, .085), rnd.choice(("batu", "batu_tua", "pasir")), (1, 1, .8), 1, .2, k)
b.finish(cBoard)

b = B("Laguna")                       # permukaan air bersegi
N = 34
hgt = lambda x, y: .055 + .016 * sin(x * 3.1 + y * 1.7) + .014 * sin(y * 4.3 - x * 2.2)
g = [[b.bm.verts.new((-LAG + 2 * LAG * i / N + (rnd.uniform(-.05, .05) if 0 < i < N else 0),
                      -LAG + 2 * LAG * j / N + (rnd.uniform(-.05, .05) if 0 < j < N else 0), 0)) for j in range(N + 1)] for i in range(N + 1)]
for row in g:
    for v in row:
        v.co.z = hgt(v.co.x, v.co.y) + rnd.uniform(-.008, .008)
mi = b.mi("air")
for i in range(N):
    for j in range(N):
        q = (g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])
        for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if (i + j) % 2 else ((q[0], q[1], q[3]), (q[1], q[2], q[3])):
            b.bm.faces.new(t).material_index = mi
b.finish(cBoard)

LANDS = [
    [(-168, 66), (-156, 71), (-125, 70), (-95, 74), (-80, 73), (-62, 60), (-55, 52), (-66, 45), (-75, 38), (-81, 30), (-81, 25), (-90, 30), (-97, 26), (-97, 20), (-88, 21), (-88, 16), (-83, 10), (-78, 8), (-84, 9), (-95, 15), (-105, 20), (-113, 30), (-122, 37), (-125, 48), (-135, 58), (-155, 58)],
    [(-55, 60), (-43, 59), (-22, 70), (-20, 80), (-35, 84), (-60, 80), (-68, 76), (-53, 68)],
    [(-78, 8), (-72, 12), (-60, 9), (-50, 1), (-35, -6), (-39, -18), (-48, -27), (-57, -36), (-65, -43), (-68, -54), (-75, -50), (-71, -30), (-70, -18), (-81, -5)],
    [(-10, 36), (-9, 44), (-1, 46), (-4, 49), (8, 55), (6, 60), (14, 68), (27, 72), (45, 67), (70, 73), (105, 78), (140, 73), (180, 69), (178, 63), (163, 60), (157, 51), (150, 60), (136, 54), (140, 48), (130, 42), (129, 35), (125, 39), (118, 38), (122, 31), (117, 23), (107, 20), (109, 12), (104, 9), (104, 1), (98, 9), (94, 17), (87, 21), (80, 14), (77, 7), (73, 18), (66, 25), (57, 26), (59, 22), (52, 15), (43, 13), (35, 28), (35, 36), (27, 37), (23, 37), (13, 45), (18, 40), (15, 38), (8, 44), (0, 39), (-5, 36)],
    [(-17, 15), (-16, 23), (-6, 35), (10, 37), (20, 31), (33, 31), (43, 12), (51, 12), (40, -4), (40, -16), (35, -24), (32, -29), (19, -35), (12, -18), (13, -6), (8, 4), (-8, 4)],
    [(114, -22), (122, -17), (130, -11), (136, -12), (140, -17), (143, -10), (153, -26), (150, -38), (140, -38), (131, -31), (116, -35)],
    [(95, 6), (100, 4), (107, -4), (105, -7), (101, -3)], [(105, -5), (115, -6), (115, -10), (105, -9)],
    [(109, 2), (117, 7), (119, 1), (116, -4), (110, -3)], [(119, 1), (125, 2), (122, -2), (123, -6), (119, -6)],
    [(131, 0), (141, -2), (151, -10), (138, -9)], [(119, 19), (123, 18), (126, 7), (121, 9)], [(130, 32), (141, 36), (146, 45), (140, 43), (135, 35)],
    [(-6, 50), (2, 52), (-3, 59), (-7, 57)], [(44, -13), (50, -15), (47, -26), (43, -22)], [(166, -46), (173, -34), (179, -38), (172, -46)],
    [(-24, 64), (-14, 64), (-15, 67), (-23, 67)],
]


def land(lon, lat):
    if lat < -70:
        return True
    for P_ in LANDS:
        c = False
        for (x1, y1), (x2, y2) in zip(P_, P_[1:] + P_[:1]):
            if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
                c = not c
        if c:
            return True
    return False


GR, GZ = 1.35, 2.0
b = B("Bola_Dunia")
bmesh.ops.create_icosphere(b.bm, subdivisions=6, radius=GR)
sea, green, dark, sand, snow = (b.mi(m) for m in ("air", "rumput", "rumput_tua", "pasir", "salju"))
landf = []
for f in b.bm.faces:
    c = f.calc_center_median().normalized()
    lat, lon = degrees(asin(c.z)), degrees(atan2(c.y, c.x))
    f.material_index = sea
    if land(lon, lat):
        dry = (12 < lat < 33 and -17 < lon < 60) or (-32 < lat < -18 and 115 < lon < 142) or (36 < lat < 46 and 60 < lon < 108)
        f.material_index = snow if lat > 70 or lat < -70 or (lon > -60 and lon < -20 and lat > 60) else sand if dry else dark if abs(lat) < 12 or lat > 52 else green
        landf.append(f)
r = bmesh.ops.extrude_face_region(b.bm, geom=landf)
for v in (e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)):
    v.co *= 1.035 + rnd.uniform(-.006, .012)
bmesh.ops.delete(b.bm, geom=landf, context="FACES")
globe = b.finish(cLand, T((0, .25, GZ)) @ Matrix.Rotation(radians(-14), 4, "Y") @ R(radians(-62 - 113)) @ Matrix.Rotation(0, 4, "X"))

b = B("Dudukan_Bola")
b.M = T((0, .25, 0))
b.lathe(0, 0, [(1.55, -.02), (1.5, .1), (1.2, .16)], "pasir", 18)
b.lathe(0, 0, [(1.2, .14), (1.2, .24), (1.05, .24), (1.05, .34), (.5, .36), (.28, .48), (.2, .62), (.3, .68)], "marmer", 16)
b.lathe(0, 0, [(1.22, .2), (1.22, .235)], "emas", 16)
b.lathe(0, 0, [(.24, .56), (.24, .6)], "emas", 16)
b.M = T((0, .25, GZ)) @ Matrix.Rotation(radians(-14), 4, "Y")
b.tube([(1.56 * cos(a), 0, 1.56 * sin(a)) for a in [radians(-90 + 7.5 * i) for i in range(25)]], .045, "emas", 6)
b.cyl(0, 0, -1.62, .04, .3, "emas", 8)
b.cyl(0, 0, 1.36, .04, .3, "emas", 8)
b.ball(0, 0, 1.68, .08, "emas", sub=2)
b.finish(cLand)

b = B("Pesawat_Awan")
for a, z, rr in ((-2.5, 2.9, 1.8), (-.35, 2.3, 1.95), (1.6, 2.7, 2.0)):
    plane(b, rr * cos(a), .25 + rr * sin(a), z, .5, a + pi, 0, rnd.choice(("merah", "biru", "hijau")))
for k in range(6):
    a = k * 1.05 + .3
    cx, cy, cz = 2.0 * cos(a), .25 + 2.0 * sin(a), 2.9 + .3 * sin(k * 2.1)
    for j in range(4):
        b.ball(cx + .17 * (j - 1.5), cy + rnd.uniform(-.06, .06), cz + (.06 if j in (1, 2) else 0), .1 + (.05 if j in (1, 2) else 0), "awan", (1.1, .9, .75), 2, .05, k * 9 + j)
b.finish(cLand)

# judul di dermaga depan bola dunia
b = B("Dermaga_Judul")
b.box(0, -2.3, -.02, 4.5, .85, .13, "kayu_tua")
for k in range(23):
    b.box(-2.15 + k * .195, -2.3, .11, .175, .82, .03, "kayu")
for x in (-1.9, -.95, 0, .95, 1.9):
    b.box(x, -2.0, .12, .06, .06, .42, "emas")
b.finish(cBoard, bevel=.008)
up = Matrix.Rotation(radians(62), 4, "X")
tx.add("MINIPOLI", T((0, -2.12, .8)) @ up, 1.0, 4.35, "emas", .1, .012, "Judul")
tx.add("INTERNASIONAL", T((0, -2.52, .22)) @ Matrix.Rotation(radians(48), 4, "X"), .34, 3.4, "putih", .05, .015, "Judul")

# kapal kecil di laguna
b = B("Kapal")
for x, y, a in ((-2.4, .9, .6), (2.45, 1.3, -.7), (-1.6, 2.5, 2), (1.9, 2.6, .2), (2.7, -1.2, 1.2), (-2.75, -1.1, -.4)):
    b.M = T((x, y, .02)) @ R(a)
    b.loft([[(-.16, 0, .09), (-.1, -.06, .08), (.12, -.055, .08), (.15, 0, .08), (.12, .055, .08), (-.1, .06, .08)],
            [(-.1, 0, 0), (-.07, -.03, 0), (.1, -.03, 0), (.12, 0, 0), (.1, .03, 0), (-.07, .03, 0)]], "kayu_tua")
    b.cyl(0, 0, .08, .007, .32, "kayu", 5)
    b.loft([[(.01, -.004, .12), (.16, -.03, .13), (.16, -.022, .13), (.01, .004, .12)], [(.008, -.003, .39), (.02, -.006, .39), (.02, .002, .39), (.008, .003, .39)]], "putih")
    b.loft([[(-.01, -.004, .12), (-.14, -.03, .13), (-.14, -.022, .13), (-.01, .004, .12)], [(-.008, -.003, .34), (-.02, -.006, .34), (-.02, .002, .34), (-.008, .003, .34)]], "merah")
b.finish(cLand)

# ---------- landmark ----------
stats = {}
LS, GAP, LIM, DEPTH = .88, .862, 3.0, IN - RING / 2 + .09      # skala, jarak min, batas sisi, jarak dari pusat


def arrange(side):
    """Geser landmark sesedikit mungkin agar tidak bertabrakan dan pojok tetap kosong."""
    ks = [k for k in range(1, 10) if SQUARES[side * 10 + k][1] in LANDMARKS]
    want = [IN - (k - .5) for k in ks]
    pos = [max(-LIM, min(LIM, x)) for x in want]
    for _ in range(3000):
        for j in range(len(pos) - 1):
            d = GAP - (pos[j] - pos[j + 1])
            if d > 0:
                pos[j] += d / 2
                pos[j + 1] -= d / 2
        pos = [max(-LIM, min(LIM, x)) for x in pos]
    return dict(zip(ks, pos))


LAYOUT = [arrange(s) for s in range(4)]
for i, (kind, name, col, price) in enumerate(SQUARES):
    if name in LANDMARKS:
        M = R(-(i // 10) * pi / 2) @ T((LAYOUT[i // 10][i % 10], -DEPTH, .08)) @ Sc(LS, 4)
        fn, _, ground = LANDMARKS[name]
        b = B("LM_%02d_%s" % (i, name.replace(" ", "_")))
        b.box(0, 0, -.02, .95, 1.2, .05, ground)
        b.box(0, 0, -.03, .975, 1.23, .04, col or "batu")
        b.M = T((0, 0, .03))
        fn(b)
        o = b.finish(cLand, M)
        stats[name] = len(o.data.polygons)
for s in range(4):                    # taman di sela landmark
    b = B("Taman_%d" % s)
    xs = list(LAYOUT[s].values())
    for k in range(260):
        x, y = rnd.uniform(-3.3, 3.3), rnd.uniform(-.55, .42)
        near = min(abs(x - p) for p in xs)
        if near < .5 or (near < .56 and k % 3):
            continue
        if k % 6 == 0:
            b.ball(x, y, 0, rnd.uniform(.04, .08), "batu", (1, 1, .7), 1, .2, k)
        elif k % 3 == 0:
            b.tree(x, y, rnd.uniform(.9, 1.8), 0, rnd.choice(("bulat", "bulat", "cemara")), rnd.choice(("daun", "daun_muda", "rumput_tua")))
    b.finish(cLand, R(-s * pi / 2) @ T((0, -DEPTH, .08)))

# kartu & uang di empat sudut sabuk
q, CS = IN - RING / 2 + .1, Sc(.86, 4)
for x, y, a, c, label in ((-q, -q, .12, "oranye", "KESEMPATAN"), (q, q, -.1, "biru", "DANA UMUM")):
    b = B("Kartu_" + label.replace(" ", "_"))
    M = T((x, y, .08)) @ R(a) @ CS
    b.box(0, 0, 0, 1.12, .82, .05, "kayu_tua")
    for k in range(9):
        b.box(rnd.uniform(-.012, .012), rnd.uniform(-.012, .012), .05 + .022 * k, 1.0, .68, .018, c if k == 8 else "putih", rnd.uniform(-.02, .02))
    b.finish(cProps, M, .006)
    tx.add(label, M @ T((0, -.2, .246)), .16, .86, "putih")
    tx.add("?" if c == "oranye" else "$", M @ T((0, .1, .246)), .4, .4, "putih", .012)
b = B("Koin")
for k in range(9):
    x, y = rnd.uniform(-.4, .4), rnd.uniform(-.4, .4)
    for j in range(rnd.randint(2, 11)):
        b.cyl(x + rnd.uniform(-.01, .01), y + rnd.uniform(-.01, .01), .035 * j, .12, .03, rnd.choice(("emas", "emas", "perak")), 14)
b.finish(cProps, T((-q, q, .08)) @ CS)

# ---------- rumah, hotel, pion, dadu ----------
b = B("Rumah_Hotel")
band_z = TOP + .035


def house(M, x):
    b.M = M @ T((x, .59, band_z))
    b.box(0, 0, 0, .15, .18, .11, "hijau")
    b.gable(0, 0, .11, .18, .21, .09, "hijau", "y")
    b.box(.04, .03, .13, .03, .03, .08, "hijau")


def hotel(M):
    b.M = M @ T((0, .59, band_z))
    b.box(0, 0, 0, .46, .2, .2, "merah")
    b.gable(0, 0, .2, .5, .24, .1, "merah")
    for k in range(4):
        for z in (.04, .12):
            b.box(-.16 + .107 * k, -.1, z, .045, .01, .045, "lampu")


for i, n in ((1, 2), (3, 3), (6, 1), (11, 4), (13, 2), (16, 3), (19, 5), (21, 2), (24, 1), (27, 5), (31, 3), (37, 4), (39, 5), (9, 5), (34, 2)):
    M = tile_M(i)
    if n == 5:
        hotel(M)
    else:
        for k in range(n):
            house(M, (k - (n - 1) / 2) * .22)
b.finish(cProps, bevel=.004)


def dice(name, M, m, dot):
    s = .42
    b = B(name)
    b.box(0, 0, -s / 2, s, s, s, m)
    o = b.finish(cProps, M, .06)
    o.modifiers[0].segments = 3
    b = B(name + "_Titik")
    q_ = .11
    L = {1: [(0, 0)], 2: [(-q_, -q_), (q_, q_)], 3: [(-q_, -q_), (0, 0), (q_, q_)], 4: [(-q_, -q_), (q_, q_), (-q_, q_), (q_, -q_)]}
    L[5] = L[4] + [(0, 0)]
    L[6] = L[4] + [(-q_, 0), (q_, 0)]
    X, Y = (lambda a: Matrix.Rotation(a, 4, "X")), (lambda a: Matrix.Rotation(a, 4, "Y"))
    for n, F in ((1, Matrix()), (6, X(pi)), (2, X(pi / 2)), (5, X(-pi / 2)), (3, Y(pi / 2)), (4, Y(-pi / 2))):
        b.M = F
        for x, y in L[n]:
            b.cyl(x, y, s / 2 - .01, .038, .014, dot, 10)
    b.finish(cProps, M)


dz = .14 + .21
dice("Dadu_1", T((-2.62, -2.55, .06 + .21)) @ R(.35) @ Matrix.Rotation(pi / 2, 4, "X"), "merah", "putih")
dice("Dadu_2", T((2.65, -2.45, .06 + .21)) @ R(-.5) @ Matrix.Rotation(-pi / 2, 4, "Y"), "putih", "hitam")
b = B("Rakit_Dadu")
for x, y in ((-2.62, -2.55), (2.65, -2.45)):
    b.lathe(x, y, [(.42, -.02), (.42, .055)], "kayu", 10)
    b.lathe(x, y, [(.44, .0), (.44, .035)], "emas", 10)
b.finish(cProps)

# ---------- uang & kartu (mesh dasar) ----------
rak = {n: pieces.uang(tx, n) for n in UANG}
kK = [pieces.kartu_aksi(tx, "KESEMPATAN", i + 1, t) for i, (t, _, _) in enumerate(KESEMPATAN)]
kD = [pieces.kartu_aksi(tx, "DANA UMUM", i + 1, t) for i, (t, _, _) in enumerate(DANA_UMUM)]
kM = [pieces.kartu_milik(tx, d, LANDMARKS[d["nama"]][1]) for d in DEEDS]
tx.build(sc.view_layers[0])
gud = bpy.data.collections.new(PREFIX + "Gudang")      # sumber mesh, tidak ditautkan ke scene
notes = {n: b.finish(gud) for n, b in rak.items()}
kK, kD, kM = ([b.finish(gud) for b in d] for d in (kK, kD, kM))
gud.use_fake_user = True


def put(src, M, s=1):
    o = bpy.data.objects.new(src.name + "_p", src.data)
    o.matrix_world = M @ Sc(s, 4)
    cProps.objects.link(o)


b = B("Tumpukan_Uang")                 # bank di pojok Afrika-Indonesia
bank = T((q, -q, .08)) @ R(.05)
for k, n in enumerate(UANG):
    x, y, h = -.27 + .54 * (k % 2), .405 - .27 * (k // 2), .15 - .012 * k
    b.M = bank @ T((x, y, 0))
    b.box(0, 0, 0, .5, .25, h, "putih")
    b.box(0, 0, h * .4, .06, .256, h * .2, "emas")
    put(notes[n], bank @ T((x, y, h)), .5)
b.finish(cProps)
TBL = -.42                              # benda di atas meja, depan papan
milik = {o.name.split("_")[-1]: o for o in kM}
for k, i in enumerate((1, 6, 16, 27, 39)):
    put(milik["%02d" % i], T((-4.6 + .62 * k, -7.3 - .05 * abs(k - 2), TBL + .012 * k)) @ R(.24 - .12 * k), 1.15)
for k, n in enumerate((5000, 1000, 500, 100, 50)):
    put(notes[n], T((.1 + .4 * k, -7.2 - .04 * k, TBL + .012 * k)) @ R(.3 - .14 * k), 1.15)
put(kK[4], T((3.5, -7.15, TBL)) @ R(.15), 1.1)
put(kD[2], T((4.75, -7.2, TBL + .01)) @ R(-.12), 1.1)

# ---------- meja ----------
me = bpy.data.meshes.new(PREFIX + "Meja")
me.from_pydata([(-60, -60, -.42), (60, -60, -.42), (60, 60, -.42), (-60, 60, -.42)], [], [(0, 1, 2, 3)])
table = bpy.data.objects.new(PREFIX + "Meja", me)
cBoard.objects.link(table)
m = bpy.data.materials.new(PREFIX + "meja_kayu")
m.use_nodes = True
nt = m.node_tree
p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
tc, mp, nz, rp = (nt.nodes.new(t) for t in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB"))
mp.inputs["Scale"].default_value = (.35, 5, 1)
nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 2.2, 8
rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = _lin("2A160C"), _lin("6B3A1D")
rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .3, .75
nt.links.new(tc.outputs["Object"], mp.inputs[0])
nt.links.new(mp.outputs[0], nz.inputs["Vector"])
nt.links.new(nz.outputs[0], rp.inputs[0])
nt.links.new(rp.outputs[0], p.inputs["Base Color"])
p.inputs["Roughness"].default_value = .55
me.materials.append(m)

# ---------- cahaya, kamera, render ----------


def light(name, typ, loc, target, energy, color, size):
    l = bpy.data.lights.new(PREFIX + name, typ)
    l.energy, l.color = energy, color
    if typ == "SUN":
        l.angle = radians(size)
    else:
        l.size = size
    o = bpy.data.objects.new(PREFIX + name, l)
    o.matrix_world = T(loc) @ (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    cLight.objects.link(o)


light("Matahari", "SUN", (-9, -7, 10), (0, 0, 0), 6.0, (1, .85, .66), 2)
light("Isi_Biru", "AREA", (12, -8, 9), (0, 0, 0), 750, (.6, .76, 1), 9)
light("Tepi", "AREA", (4, 14, 8), (0, 0, 1), 1100, (1, .62, .36), 7)
w = bpy.data.worlds.new(PREFIX + "Dunia")
w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value, bg.inputs[1].default_value = (.2, .25, .36, 1), 1.0
sc.world = w

CAMS = {"01_Hero": ((5.6, -21.6, 16.2), (.25, -1.45, 0), 45), "02_Atas": ((0, -.01, 27), (0, 0, 0), 62),
        "03_Asia": ((2.4, -12.9, 6.2), (0, -3.9, .5), 36), "04_Eropa": ((-2.4, 12.9, 6.2), (0, 3.9, .5), 36),
        "05_AsiaTimur": ((-12.9, -2.4, 6.2), (-3.9, 0, .5), 36), "06_Amerika": ((12.9, 2.4, 6.2), (3.9, 0, .5), 36)}
for n, (loc, tgt, lens) in CAMS.items():
    c = bpy.data.cameras.new(PREFIX + n)
    c.lens = lens
    o = bpy.data.objects.new(PREFIX + "Kamera_" + n, c)
    o.matrix_world = T(loc) @ (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    cLight.objects.link(o)
    if n == "01_Hero":
        sc.camera = o
    if n != "02_Atas":
        c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, (Vector(tgt) - Vector(loc)).length, .9 if n != "01_Hero" else 1.4
# ---------- bidak pemain ----------
hero = bpy.data.objects[PREFIX + "Kamera_01_Hero"]
POS = ((0, 0, -.2), (5, 0, -.12), (9, 0, -.2), (37, 0, -.2))     # petak contoh untuk tiap pemain
for (nama, hw, warna), (i, x, y) in zip(PEMAIN, POS):
    pieces.pasang_bidak(cProps, hw, tile_M(i) @ T((x, y, TOP)), nama, warna, "", hero)
for hw in HEWAN:
    if hw not in [p[1] for p in PEMAIN]:
        pieces.pasang_bidak(cProps, hw, T((-5.75, -7.2, TBL)) @ R(.2), None, "batu", "", hero)
galeri.build(notes, kK, kD, kM)
data.export(os.path.join(os.path.dirname(HERE), "data", "permainan.json"))

sc.render.engine = "CYCLES"
sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.device = 96, True, "GPU"
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
result = {"objek": len(sc.objects), "poligon": sum(len(o.data.polygons) for o in sc.objects if o.type == "MESH"), "landmark": stats}
