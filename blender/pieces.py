"""Bidak hewan, balon nama, uang, dan kartu."""
import bpy, textwrap
from math import sin, cos, pi, radians
from mathutils import Matrix, Vector
from kit import B, mat, PREFIX
from data import UANG, rp

T = Matrix.Translation
TINGGI = {"Singa": .8, "Harimau": .72, "Rubah": .8, "Kelinci": .98, "Panther": .72}   # puncak kepala
SKALA = 1.35


# ------------------------------------------------------------------ bidak
def stripe(b, c, rad, dirs, r, m):
    """Garis yang menempel pada permukaan elipsoid."""
    pts = []
    for d in dirs:
        d = Vector(d).normalized()
        pts.append(Vector(c) + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * 1.0)
    n = len(pts)
    b.tube(pts, [r * (.35 + .65 * sin(pi * (k + .5) / n)) for k in range(n)], m, 5)


def hewan(b, kind):
    """Menghadap -y, berdiri di atas alas setinggi .09."""
    c, c2, ear, nose = {"Singa": ("singa", "krem", "singa", "cokelat"), "Harimau": ("harimau", "putih", "harimau", "pipi"),
                        "Rubah": ("rubah", "putih", "rubah", "hitam"), "Kelinci": ("kelinci", "putih", "kelinci", "pipi"),
                        "Panther": ("panther", "panther2", "panther", "hitam")}[kind]
    foot = {"Rubah": "hitam", "Panther": "panther"}.get(kind, c2 if kind != "Singa" else c)
    BC, BR = (0, .02, .23), (.13, .125, .16)
    HC, HR = (0, -.03, .52), (.18, .157, .16)
    b.ball(*BC, 1, c, BR, 2)
    b.ball(0, -.04, .215, .1, c2, (.85, .78, 1.12), 2)
    for s in (-1, 1):
        b.ball(s * .1, .02, .15, .072, c, (.8, 1.15, 1), 2)
        b.ball(s * .095, -.09, .112, .042, foot, (1, 1.45, .68), 2)
        b.tube([(s * .085, -.07, .31), (s * .075, -.125, .21), (s * .052, -.135, .115)], [.036, .034, .03], c, 7)
        b.ball(s * .052, -.145, .112, .036, foot, (1, 1.25, .75), 2)
    b.ball(*HC, 1, c, HR, 2)
    # mata
    for s in (-1, 1):
        if kind == "Panther":
            b.ball(s * .072, -.162, .54, .032, "mata", (1.15, .6, .85), 2)
            b.ball(s * .07, -.18, .54, .013, "hitam", (.7, .6, 1.5), 1)
        else:
            b.ball(s * .07, -.163, .54, .029, "hitam", (.95, .6, 1.2), 2)
        b.ball(s * .07 + .009, -.186, .552, .008, "putih")
    # moncong
    if kind == "Rubah":
        b.tube([(0, -.12, .485), (0, -.2, .475), (0, -.275, .465)], [.085, .056, .02], c, 8)
        b.tube([(0, -.12, .455), (0, -.2, .452), (0, -.268, .455)], [.08, .05, .016], "putih", 8)
        b.ball(0, -.282, .468, .023, "hitam")
        for s in (-1, 1):
            b.tube([(s * .07, -.12, .46), (s * .15, -.07, .455), (s * .235, -.03, .47)], [.06, .056, .004], "putih", 6)
    else:
        w = {"Kelinci": .05}.get(kind, .058)
        for s in (-1, 1):
            b.ball(s * w * .72, -.17, .462, w, c2, (1, .85, .82), 2)
        b.ball(0, -.165, .432, w * .8, c2, (1, .75, .7), 2)
        b.ball(0, -.215, .492, .024, nose, (1.3, .75, .85))
        if kind != "Kelinci":
            for s in (-1, 1):
                for k in (-1, 0, 1):
                    b.beam((s * .05, -.205, .462 + k * .012), (s * .15, -.2, .468 + k * .03), .0022, "putih" if kind == "Panther" else "tinta", 3)
    # telinga
    if kind in ("Singa", "Harimau"):
        for s in (-1, 1):
            b.ball(s * .135, -.01, .655, .055, ear, (1, .55, 1), 2)
            b.ball(s * .133, -.035, .653, .035, "surai" if kind == "Singa" else "putih", (1, .4, 1), 2)
    elif kind in ("Rubah", "Panther"):
        h = .8 if kind == "Rubah" else .725
        r = .062 if kind == "Rubah" else .056
        for s in (-1, 1):
            b.tube([(s * .1, -.02, .6), (s * .125, -.015, (.6 + h) / 2), (s * .14, -.01, h)], [r, r * .68, .003], ear, 5)
            b.tube([(s * .1, -.05, .62), (s * .122, -.045, (.62 + h) / 2 - .01), (s * .135, -.03, h - .035)], [r * .55, r * .42, .002],
                   "hitam" if kind == "Rubah" else "panther2", 5)
    else:
        for s in (-1, 1):
            tip = (s * .1, .02, .98) if s < 0 else (s * .2, -.06, .87)
            mid = (s * .075, 0, .81) if s < 0 else (s * .105, 0, .84)
            b.tube([(s * .055, -.01, .64), tuple((Vector((s * .055, -.01, .64)) + Vector(mid)) / 2), mid, tip], [.034, .05, .046, .006], c, 7)
            off = Vector((0, -.032, 0))
            b.tube([Vector((s * .057, -.01, .68)) + off, Vector(mid) * .5 + Vector((s * .055, -.01, .66)) * .5 + off * 1.2, Vector(mid) + off, Vector(mid).lerp(Vector(tip), .6) + off * .6],
                   [.012, .027, .025, .003], "pipi", 6)
    # ciri khas
    if kind == "Singa":
        b.ball(0, .045, .53, .215, "surai", (1.05, .62, 1.05), 2)
        for n, r0, y, ln in ((15, .185, -.035, .085), (15, .2, .03, .1), (13, .16, .1, .1)):
            for k in range(n):
                a = 2 * pi * (k + (.5 if y == .03 else 0)) / n
                q = Vector((cos(a), 0, sin(a)))
                b.tube([Vector((0, y, .525)) + q * r0 * .75, Vector((0, y + .01, .525)) + q * r0,
                        Vector((0, y + .035, .52)) + q * (r0 + ln * .75)], [.05, .046, .004], "surai", 5)
        for x in (-.03, 0, .03):
            b.tube([(x, -.13, .655), (x * 1.6, -.17, .7), (x * 2.2, -.16, .655)], [.025, .02, .003], "surai", 5)
        b.tube([(0, .13, .15), (.09, .21, .15), (.17, .2, .25), (.19, .17, .36)], [.02, .018, .016, .014], c, 6)
        b.ball(.19, .165, .39, .042, "surai", (1, 1, 1.35), 1)
    elif kind == "Harimau":
        for x in (-.32, 0, .32):
            stripe(b, HC, HR, [(x, -.62, .95), (x * .95, -.4, 1), (x * .8, -.1, 1)], .017, "hitam")
        for s in (-1, 1):
            for z in (.12, -.22, -.52):
                stripe(b, HC, HR, [(s * .72, -.68, z), (s * 1, -.35, z * 1.1), (s * 1, .1, z * 1.1)], .017, "hitam")
            for z in (.55, .1, -.3):
                stripe(b, BC, BR, [(s * .75, -.35, z), (s * 1, .1, z + .1), (s * .6, .8, z + .15), (0.05 * s, 1, z + .15)], .015, "hitam")
        t = [(0, .13, .15), (.09, .21, .14), (.18, .21, .23), (.2, .18, .35), (.16, .17, .45)]
        b.tube(t, [.03, .03, .029, .027, .022], c, 7)
        for k in (1, 2, 3):
            p, q = Vector(t[k]), Vector(t[k]).lerp(Vector(t[k + 1]), .28)
            b.tube([p, q], .033, "hitam", 7)
        b.ball(.16, .17, .455, .026, "hitam")
    elif kind == "Rubah":
        b.tube([(0, .11, .15), (.09, .21, .16), (.19, .23, .28), (.2, .2, .4)], [.03, .07, .088, .066], c, 8)
        b.tube([(.2, .2, .39), (.185, .185, .46), (.15, .17, .56)], [.067, .055, .003], "putih", 8)
    elif kind == "Kelinci":
        b.ball(0, .155, .17, .055, "putih", (1, 1, 1), 1, .08)
        b.box(0, -.2, .405, .034, .012, .036, "putih")
        for s in (-1, 1):
            b.ball(s * .115, -.142, .475, .025, "pipi", (1, .4, .7))
        b.tube([(0, -.19, .3), (0, -.195, .22), (0, -.19, .13)], [.032, .026, .003], "oranye", 7)
        for x in (-.02, 0, .02):
            b.tube([(0, -.19, .295), (x, -.19, .34), (x * 2, -.19, .37)], [.008, .011, .002], "daun_muda", 4)
    else:
        b.tube([(0, .13, .15), (.1, .22, .13), (.2, .22, .22), (.17, .2, .36), (.22, .19, .48), (.29, .19, .5)],
               [.026, .025, .023, .021, .018, .012], c, 7)


def aksen(b, m):
    """Alas dan syal berwarna pemain."""
    b.lathe(0, 0, [(.225, 0), (.225, .035), (.205, .05)], m, 20)
    b.lathe(0, 0, [(.205, .05), (.205, .062), (.19, .062)], "emas", 20)
    b.lathe(0, 0, [(.19, .055), (.185, .09)], m, 20)
    b.lathe(0, .0, [(.1, .345), (.138, .355), (.142, .385), (.11, .405), (.1, .345)], m, 14, caps=False)
    b.tube([(.075, -.115, .365), (.1, -.165, .31), (.09, -.17, .24)], [.022, .03, .022], m, 5)
    b.ball(.07, -.13, .368, .028, m)


def balon(b, w, h, m):
    """Balon di bidang xy, ujung ekor di titik asal."""
    def rr(w, h, r, z0, z1, mm):
        pts = []
        for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            pts += [(cx + r * cos(radians(a0 + 15 * k)), h0 + cy + r * sin(radians(a0 + 15 * k))) for k in range(7)]
        b.poly(pts, z0, z1 - z0, mm)
    h0 = .13 + h / 2
    rr(w + .05, h + .05, .15, -.03, 0, m)
    rr(w, h, .13, -.02, .015, "balon")
    b.poly([(-.085, .13), (0, -.02), (.085, .13)], -.03, .03, m)
    b.poly([(-.055, .15), (0, .035), (.055, .15)], -.02, .032, "balon")
    return h0


def pasang_bidak(coll, kind, M, nama=None, warna="batu", tag="", kamera=None, skala=SKALA):
    """Menaruh hewan + alas + (opsional) balon nama yang selalu menghadap kamera."""
    me = bpy.data.meshes.get(PREFIX + "Bidak_" + kind)
    if me is None:
        b = B("Bidak_" + kind)
        hewan(b, kind)
        o = b.finish(coll, M @ Matrix.Scale(skala, 4))
    else:
        o = bpy.data.objects.new(PREFIX + "Bidak_" + kind + tag, me)
        o.matrix_world = M @ Matrix.Scale(skala, 4)
        coll.objects.link(o)
    b = B("Alas_" + kind + tag)
    aksen(b, warna)
    b.finish(coll, M @ Matrix.Scale(skala, 4))
    if not nama:
        return
    w = max(.85, .118 * len(nama) + .3)
    b = B("Balon_" + kind + tag)
    h0 = balon(b, w, .32, warna)
    bo = b.finish(coll, T(M.translation + Vector((0, 0, TINGGI[kind] * skala + .1))))
    con = bo.constraints.new("COPY_ROTATION")
    con.name, con.target = "Hadap Kamera", kamera
    c = bpy.data.curves.new(PREFIX + "Nama_" + kind + tag, "FONT")
    c.body, c.size, c.align_x, c.align_y = nama, .21, "CENTER", "CENTER"
    c.offset, c.extrude, c.resolution_u = .004, .003, 4
    c.materials.append(mat("tinta"))
    t = bpy.data.objects.new(PREFIX + "Nama_" + kind + tag, c)
    t.parent = bo
    t.location = (0, h0, .02)
    coll.objects.link(t)


# ------------------------------------------------------------------ uang
def ikon(b, n, z, m):
    """Siluet landmark datar, muat di lingkaran radius .15."""
    p = lambda pts: b.poly(pts, z, .002, m)
    r = lambda x, y, w, h: p([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)])
    if n == 10:      # Monas
        r(0, -.12, .16, .02); p([(-.02, -.1), (.02, -.1), (.012, .08), (-.012, .08)]); p([(-.03, -.04), (-.065, -.02), (.065, -.02), (.03, -.04)][::-1])
        p([(-.018, .085), (.018, .085), (.012, .11), (0, .135), (-.012, .11)])
    elif n == 20:    # Petronas
        for s in (-1, 1):
            r(s * .04, -.12, .045, .14); r(s * .04, .022, .034, .05); r(s * .04, .074, .02, .03); r(s * .04, .105, .005, .03)
        r(0, -.02, .034, .012)
    elif n == 50:    # piramida
        p([(-.13, -.09), (.05, -.09), (-.04, .07)]); p([(.06, -.09), (.13, -.09), (.05, .015), (.017, -.03)])
    elif n == 100:   # torii
        r(-.06, -.12, .02, .17); r(.06, -.12, .02, .17); r(0, .01, .16, .016); p([(-.11, .052), (.11, .052), (.125, .082), (-.125, .082)])
    elif n == 200:   # Opera House
        r(0, -.09, .26, .022)
        for x, s in ((-.09, .7), (-.03, 1), (.05, .8)):
            p([(x - .03 * s, -.064), (x + .07 * s, -.064), (x + .055 * s, .0), (x + .02 * s, -.064 + .15 * s), (x - .015 * s, -.01)])
    elif n == 500:   # Big Ben
        r(0, -.13, .055, .15); r(0, .022, .068, .055); p([(-.034, .08), (.034, .08), (.008, .135), (-.008, .135)]); r(.07, -.13, .08, .06); r(-.07, -.13, .08, .06)
    elif n == 1000:  # Eiffel
        for s in (-1, 1):
            q = [(s * .08, -.125), (s * .05, -.125), (s * .018, -.03), (s * .036, -.03)]
            p(q if s < 0 else q[::-1])
        r(0, -.028, .085, .012); p([(-.03, -.013), (.03, -.013), (.007, .1), (-.007, .1)]); r(0, .1, .005, .035)
    else:            # bola dunia
        for k in range(24):
            a, a2 = 2 * pi * k / 24, 2 * pi * (k + 1) / 24
            for e in (1, .5):
                p([(.115 * e * cos(a), .115 * sin(a)), (.125 * (e if e == 1 else .56) * cos(a), .125 * sin(a) if e == 1 else .115 * sin(a)),
                   (.125 * (e if e == 1 else .56) * cos(a2), .125 * sin(a2) if e == 1 else .115 * sin(a2)), (.115 * e * cos(a2), .115 * sin(a2))])
        for y, w in ((-.055, .2), (-.004, .23), (.047, .2)):
            r(0, y, w, .008)
        r(0, -.115, .008, .23)


def uang(tx, n):
    """Lembar 1.0 x .5; mengembalikan pembangun mesh, belum di-finish."""
    col, word = UANG[n]
    b = B("Uang_%d" % n)
    b.box(0, 0, 0, 1, .5, .006, col)
    b.box(0, 0, .006, .95, .45, .001, "krem")
    b.box(0, 0, .007, .93, .43, .001, col)
    b.lathe(0, 0, [(.185, .008), (.185, .0095)], "krem", 28)
    b.lathe(0, 0, [(.172, .0095), (.172, .0105)], col, 28)
    b.lathe(0, 0, [(.162, .0105), (.162, .0115)], "krem", 28)
    for s in (-1, 1):                 # ornamen garis
        for k in range(5):
            b.box(s * .325, -.1 + .028 * k - .056, .008, .2, .006, .001, "krem")
    ikon(b, n, .0118, "tinta")
    num = f"{n:,}".replace(",", ".")
    f = lambda x, y, z=.0085: T((x, y, z))
    for s in (-1, 1):
        tx.add("$" + num, f(s * .325, .045), .125, .2, "tinta", 0, .012, b)
        tx.add(num, f(s * .425, .185), .042, .09, "tinta", 0, .006, b)
        tx.add(num, f(s * .425, -.185), .042, .09, "tinta", 0, .006, b)
    tx.add("BANK MINIPOLI", f(-.23, .185), .036, .26, "tinta", 0, .006, b)
    tx.add("INTERNASIONAL", f(.23, .185), .036, .26, "tinta", 0, .006, b)
    tx.add(word + " DOLAR", f(0, -.2, .0125), .034, .6, "tinta", 0, .008, b)
    return b


# ------------------------------------------------------------------ kartu
def kartu_aksi(tx, jenis, no, teks):
    """Kartu Kesempatan / Dana Umum, 1.0 x .66."""
    ks = jenis == "KESEMPATAN"
    c = "oranye" if ks else "biru"
    b = B("Kartu_%s_%02d" % ("K" if ks else "D", no))
    b.box(0, 0, 0, 1, .66, .008, c)
    b.box(0, -.075, .008, .93, .44, .001, "krem")
    f = lambda x, y, z=.0095: T((x, y, z))
    tx.add(jenis, f(0, .237), .085, .7, "putih", 0, .012, b)
    b.lathe(-.355, -.075, [(.09, .009), (.09, .0105)], c, 24)
    tx.add("?" if ks else "$", f(-.355, -.075, .011), .13, .12, "putih", 0, .016, b)
    lines = [x.replace("~", " ") for x in textwrap.wrap(teks.replace("$ ", "$~"), 23)]
    tx.add("\n".join(lines), f(.105, -.075), .062, .67, "tinta", 0, .004, b)
    return b


def kartu_milik(tx, d, landmark):
    """Kartu hak milik, .7 x 1.0."""
    b = B("Milik_%02d" % d["petak"])
    c = d["warna"] or ("hitam" if d["jenis"] == "stasiun" else "baja")
    fg = "tinta" if c in ("kuning", "biru_muda", "oranye", "baja") else "putih"
    b.box(0, 0, 0, .7, 1, .008, "putih")
    b.box(0, 0, .008, .65, .95, .001, "tinta")
    b.box(0, 0, .009, .64, .94, .001, "krem")
    b.box(0, .355, .01, .62, .21, .001, c)
    f = lambda x, y, z=.0105: T((x, y, z))
    tx.add("HAK MILIK", f(0, .422, .0115), .032, .4, fg, 0, .004, b)
    tx.add(d["nama"].upper(), f(0, .36, .0115), .072, .57, fg, 0, .01, b)
    if landmark:
        tx.add(landmark, f(0, .295, .0115), .036, .5, fg, 0, .002, b)
    if d["jenis"] == "negara":
        s = d["sewa"]
        rows = [("Sewa tanah", rp(s[0])), ("Satu kompleks", rp(s[0] * 2))] + \
               [("%d rumah" % k, rp(s[k])) for k in range(1, 5)] + [("Hotel", rp(s[5]))]
        foot = [("Biaya rumah", rp(d["biaya_bangun"])), ("Biaya hotel", rp(d["biaya_bangun"]) + " + 4 rumah")]
    elif d["jenis"] == "stasiun":
        rows = [("%d terminal" % (k + 1), rp(v)) for k, v in enumerate(d["sewa"])]
        foot = []
    else:
        rows = [("1 perusahaan", "dadu x " + rp(d["pengali_dadu"][0])), ("2 perusahaan", "dadu x " + rp(d["pengali_dadu"][1]))]
        foot = []
    y = .205
    for k, (a, v) in enumerate(rows):
        if k % 2 == 0:
            b.box(0, y, .01, .6, .058, .0004, "putih")
        tx.add(a, f(-.28, y), .043, .3, "tinta", 0, .003, b, "LEFT")
        tx.add(v, f(.28, y), .043, .3, "tinta", 0, .007, b, "RIGHT")
        y -= .06
    foot = [("Harga beli", rp(d["harga"]))] + foot + [("Hipotek", rp(d["hipotek"])), ("Tebus hipotek", rp(d["tebus"]))]
    y = -.41 + .048 * (len(foot) - 1)
    b.box(0, y + .04, .01, .6, .004, .0006, "tinta")
    for a, v in foot:
        tx.add(a, f(-.28, y), .034, .3, "cokelat", 0, .002, b, "LEFT")
        tx.add(v, f(.28, y), .034, .3, "cokelat", 0, .005, b, "RIGHT")
        y -= .048
    return b
