"""Landmark tiap petak. Lahan lokal: x -.46..+.46, y -.6..+.6, menghadap -y, z=0 di tanah."""
from math import sin, cos, pi, radians
from mathutils import Matrix, Vector


def rot_about(p, ang, axis):
    return Matrix.Translation(p) @ Matrix.Rotation(ang, 4, axis) @ Matrix.Translation(-Vector(p))


def monas(b):
    b.box(0, 0, 0, .8, .8, .06, "marmer")
    b.box(0, 0, .06, .3, .3, .16, "marmer", top=(.6, .6))
    b.lathe(0, 0, [(.13, .2), (.2, .26), (.38, .36), (.38, .4), (.1, .4)], "marmer", 4, pi / 4)
    b.box(0, 0, .4, .15, .15, 1.15, "marmer", top=(.42, .42))
    b.lathe(0, 0, [(.05, 1.55), (.13, 1.6), (.13, 1.63), (.06, 1.64)], "marmer", 8)
    b.lathe(0, 0, [(.05, 1.64), (.095, 1.7), (.085, 1.77), (.045, 1.86), (.02, 1.94), (.002, 2.0)], "emas", 8)
    for x in (-.4, .4):
        for y in (-.5, .5):
            b.tree(x, y, 1, kind="palem")


def petronas(b):
    b.box(0, 0, 0, .84, .5, .1, "beton")
    for sx in (-.21, .21):
        p = [(.16, .1), (.16, .85), (.145, .86), (.145, 1.15), (.125, 1.16), (.125, 1.38), (.095, 1.4),
             (.095, 1.55), (.06, 1.58), (.06, 1.66), (.025, 1.72), (.012, 1.8), (.002, 2.1)]
        b.lathe(sx, 0, p, "baja", 8, pi / 8)
        for z in [.18 + .09 * i for i in range(8)]:
            b.cyl(sx, 0, z, .166, .035, "kaca", 8)
        for z in (.93, 1.02, 1.1):
            b.cyl(sx, 0, z, .151, .03, "kaca", 8)
        b.ball(sx, 0, 1.78, .03, "perak")
    b.box(0, 0, .82, .2, .06, .05, "perak")
    b.beam((0, 0, .55), (-.08, 0, .82), .012, "perak")
    b.beam((0, 0, .55), (.08, 0, .82), .012, "perak")
    for x in (-.35, 0, .35):
        b.tree(x, -.45, .9)


def merlion(b):
    b.lathe(0, -.2, [(.44, 0), (.44, .05), (.4, .05), (.4, .03)], "batu", 12)
    b.cyl(0, -.2, .03, .39, .012, "air_muda", 12)
    for k, r in enumerate((.24, .2, .22, .17)):
        b.cyl(0, .12, .04 + .07 * k, r, .08, "putih", 10, r * .8)
    b.tube([(0, .2, .28), (0, .28, .45), (0, .22, .66), (0, .12, .86), (0, .08, 1.05), (0, .06, 1.2)],
           [.2, .21, .2, .19, .17, .13], "putih", 9)
    b.tube([(0, .3, .32), (0, .46, .4), (0, .52, .62), (0, .46, .8)], [.13, .1, .07, .03], "putih", 7)
    for s in (-1, 1):
        b.tube([(0, .47, .76), (s * .1, .5, .9), (s * .2, .44, .96)], [.03, .055, .004], "putih", 5)
    for r in range(5):
        for k in range(5):
            a = pi * (.16 + .17 * k) + (r % 2) * .2
            b.ball(-.19 * cos(a), .23 - .035 * r - .19 * sin(a), .42 + .1 * r, .05, "marmer", (1, .5, 1))
    b.ball(0, .02, 1.3, .17, "putih", (1, 1, 1.05), 2)
    for ring, rad, yy in ((9, .19, .06), (11, .22, .14)):
        for k in range(ring):
            a = 2 * pi * k / ring
            q = Vector((cos(a), 0, sin(a)))
            c = Vector((0, yy, 1.3))
            b.tube([c + q * rad * .5, c + q * rad + Vector((0, .02, 0)), c + q * rad * 1.45 + Vector((0, .08, -.03))],
                   [.06, .055, .004], "marmer", 5)
    b.box(0, -.14, 1.27, .15, .14, .09, "putih", top=(.7, .9))
    b.box(0, -.13, 1.17, .12, .12, .045, "putih")
    b.box(0, -.21, 1.32, .05, .03, .03, "batu_tua")
    for s in (-1, 1):
        b.ball(s * .07, -.13, 1.37, .02, "hitam")
        b.ball(s * .13, .02, 1.46, .045, "putih")
    b.tube([(0, -.16, 1.235), (0, -.32, 1.2), (0, -.43, .95), (0, -.48, .5), (0, -.5, .05)],
           [.022, .028, .034, .04, .055], "air_muda", 6)
    b.ball(0, -.5, .05, .07, "buih", (1, 1, .4))


def hongkong(b):
    for x, y, w, h, m in ((-.3, .35, .2, .9, "kaca"), (.32, .38, .2, 1.1, "baja"), (-.06, .45, .18, .7, "beton")):
        b.box(x, y, 0, w, w, h, m)
        for k in range(int(h / .1) - 1):
            b.box(x, y, .06 + .1 * k, w + .012, w + .012, .035, "kaca_tua")
    X, Y, w = .04, .16, .13
    b.box(X, Y, 0, 2 * w + .06, 2 * w + .06, .1, "beton")
    q = [(-w, -w), (w, -w), (w, w), (-w, w)]
    for k, h in enumerate((.85, 1.15, 1.75, 1.45)):
        t = [(X, Y), (X + q[k][0], Y + q[k][1]), (X + q[(k + 1) % 4][0], Y + q[(k + 1) % 4][1])]
        b.loft([[(a, c, .1) for a, c in t], [(t[0][0], t[0][1], h + .2), (*t[1], h), (*t[2], h)]], "kaca")
        for z in range(4):
            z0, z1 = .1 + z * h / 4.6, .1 + (z + 1) * h / 4.6
            b.beam((*t[1], z0), (*t[2], z1), .009, "putih")
            b.beam((*t[2], z0), (*t[1], z1), .009, "putih")
    for d in (-.03, .03):
        b.cyl(X + d, Y, 1.85, .007, .35, "putih", 5)
    b.box(0, -.4, 0, .92, .38, .025, "air")
    b.loft([[(-.24, -.4, .11), (-.2, -.47, .11), (.2, -.47, .11), (.25, -.4, .14), (.2, -.33, .11), (-.2, -.33, .11)],
            [(-.14, -.4, .02), (-.12, -.43, .02), (.12, -.43, .02), (.16, -.4, .02), (.12, -.37, .02), (-.12, -.37, .02)]], "kayu_tua")
    for x, h, w in ((-.13, .36, .13), (.03, .5, .18), (.18, .3, .1)):
        b.cyl(x, -.4, .1, .008, h, "kayu", 5)
        b.loft([[(x - w / 2, -.41, .16), (x + w / 2, -.41, .18), (x + w / 2, -.4, .18), (x - w / 2, -.4, .16)],
                [(x - w * .62, -.44, .16 + h * .5), (x + w * .5, -.44, .16 + h * .5), (x + w * .5, -.43, .16 + h * .5), (x - w * .62, -.43, .16 + h * .5)],
                [(x - w * .3, -.41, .1 + h), (x + w * .3, -.41, .04 + h), (x + w * .3, -.4, .04 + h), (x - w * .3, -.4, .1 + h)]], "merah")


def taipei(b):
    b.box(0, 0, 0, .7, .7, .14, "beton", top=(.9, .9))
    b.box(0, 0, .14, .36, .36, .36, "genteng", top=(.72, .72))
    for k in range(8):
        z = .5 + .145 * k
        b.box(0, 0, z, .23, .23, .13, "kaca", top=(1.32, 1.32))
        b.box(0, 0, z + .13, .32, .32, .016, "patina")
        for s in (-1, 1):
            b.box(0, s * .15, z + .07, .05, .03, .05, "emas")
            b.box(s * .15, 0, z + .07, .03, .05, .05, "emas")
    b.box(0, 0, 1.66, .17, .17, .12, "patina", top=(.7, .7))
    b.box(0, 0, 1.78, .1, .1, .1, "kaca")
    b.lathe(0, 0, [(.035, 1.88), (.02, 1.98), (.012, 2.0), (.002, 2.2)], "perak", 6)
    for x in (-.38, .38):
        for y in (-.45, .45):
            b.tree(x, y, .9, m="daun_muda")


def mayon(b):
    import random
    rnd = random.Random(4)
    n, rings = 14, []
    for r, z in ((.46, 0), (.36, .16), (.25, .42), (.15, .78), (.085, 1.1), (.06, 1.2)):
        rings.append([(r * cos(2 * pi * k / n) * (1 + rnd.uniform(-.07, .07)),
                       .1 + r * sin(2 * pi * k / n) * (1 + rnd.uniform(-.07, .07)), z) for k in range(n)])
    b.loft(rings[:3], "rumput_tua")
    b.loft(rings[2:5], "batu_tua")
    b.loft(rings[4:], "hitam")
    b.cyl(0, .1, 1.19, .045, .02, "lava", 8)
    for a in (-1.9, -1.2, -.3):
        pts = [(r * cos(a + .1 * (i % 2)), .1 + r * sin(a + .1 * (i % 2)), z)
               for i, (r, z) in enumerate(((.05, 1.2), (.095, 1.1), (.16, .78), (.205, .6)))]
        b.tube(pts, [.012, .016, .014, .004], "lava", 5)
    for k, (x, z, r) in enumerate(((0, 1.32, .09), (.07, 1.46, .13), (.02, 1.62, .15), (.13, 1.72, .12))):
        b.ball(x, .1, z, r, "awan", (1, 1, .8), 1, .12, k)
    b.box(-.15, -.45, .06, .2, .16, .1, "kayu")
    for x in (-.23, -.07):
        for y in (-.51, -.39):
            b.cyl(x, y, 0, .01, .07, "kayu_tua", 5)
    b.box(-.15, -.45, .16, .28, .24, .14, "pasir", top=(.45, .05))
    for x, y in ((.12, -.5), (.32, -.42), (-.38, -.36), (.25, -.55)):
        b.tree(x, y, .85, kind="palem")


def thailand(b):
    for k, (s, h) in enumerate(((.86, .07), (.72, .07), (.58, .08))):
        b.box(0, 0, .07 * k, s, s, h, "marmer")
        b.box(0, 0, .07 * k + h - .012, s + .02, s + .02, .014, "emas")

    def prang(x, y, z, s):
        p = [(.2, 0), (.2, .12), (.17, .13), (.18, .26), (.15, .28), (.15, .42), (.12, .44), (.13, .62), (.12, .86),
             (.085, 1.06), (.04, 1.18), (.015, 1.22), (.002, 1.45)]
        b.lathe(x, y, [(r * s, z + h * s) for r, h in p[:7]], "putih", 8, pi / 8)
        b.lathe(x, y, [(r * s, z + h * s) for r, h in p[6:]], "emas", 8, pi / 8)
        for h, r in ((.13, .19), (.28, .17), (.43, .15), (.7, .137), (.86, .128)):
            b.lathe(x, y, [(r * s, z + h * s), (r * s * 1.04, z + (h + .03) * s)], "oranye" if h < .5 else "merah", 8, pi / 8)
    prang(0, 0, .22, 1.2)
    for x in (-1, 1):
        for y in (-1, 1):
            prang(x * .3, y * .3, .14, .5)
    b.box(0, -.34, 0, .16, .2, .23, "batu", top=(1, .1), shift=(0, .09))
    for x in (-.35, .35):
        b.tree(x, -.53, .8, kind="palem")


def vietnam(b):
    b.cyl(0, 0, 0, .44, .035, "batu", 14)
    b.cyl(0, 0, .03, .4, .012, "air", 14)
    b.cyl(0, 0, .03, .085, .42, "batu", 8)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        b.beam((.05 * cos(a), .05 * sin(a), .24), (.24 * cos(a), .24 * sin(a), .5), .018, "kayu_tua")
    b.box(0, 0, .48, .46, .46, .05, "kayu_tua")
    b.box(0, 0, .53, .3, .3, .25, "merah_tua")
    b.box(0, -.153, .55, .1, .012, .19, "emas")
    for x in (-.2, .2):
        for y in (-.2, .2):
            b.cyl(x, y, .53, .016, .25, "merah", 6)
    b.loft([[(-.36, -.36, .84), (.36, -.36, .84), (.36, .36, .84), (-.36, .36, .84)],
            [(-.24, -.24, .82), (.24, -.24, .82), (.24, .24, .82), (-.24, .24, .82)]], "genteng")
    b.box(0, 0, .84, .72, .72, .1, "genteng", top=(.6, .6))
    b.box(0, 0, .94, .43, .43, .15, "genteng", top=(.6, .12))
    b.box(0, 0, 1.08, .3, .05, .035, "merah")
    for s in (-1, 1):
        b.tube([(s * .14, 0, 1.1), (s * .19, 0, 1.14), (s * .17, 0, 1.2)], [.022, .016, .003], "emas", 5)
    b.box(0, -.4, 0, .15, .42, .48, "batu", top=(1, .1), shift=(0, .19))
    for x, y in ((-.27, -.1), (.25, .12), (-.12, .28), (.27, -.2), (-.29, .14)):
        b.cyl(x, y, .042, .045, .006, "daun_muda", 8)
        b.ball(x, y, .06, .022, "sakura", (1, 1, .8))
    for x, y in ((-.4, .5), (.4, .5), (.4, -.52)):
        b.tree(x, y, 1.1)


def jepang(b):
    b.lathe(.02, .38, [(.4, 0), (.24, .32), (.145, .56)], "fuji", 11, .2, .55)
    b.lathe(.02, .38, [(.15, .55), (.07, .78), (.05, .76)], "salju", 11, .2, .55)
    X, Y = -.13, -.02
    b.box(X, Y, 0, .46, .46, .06, "batu")
    z, s = .06, .3
    for k in range(5):
        b.box(X, Y, z, s, s, .14, "putih")
        for q in (-1, 1):
            b.box(X, Y + q * s / 2, z, s, .014, .14, "merah", top=(1, 1)) if k == 0 else b.box(X, Y + q * s / 2, z + .02, s * .4, .014, .09, "merah")
        b.box(X, Y, z + .125, s * 1.12, s * 1.12, .02, "merah")
        b.box(X, Y, z + .145, s * 1.65, s * 1.65, .09, "genteng", top=(.5, .5))
        z += .225
        s *= .88
    b.cyl(X, Y, z - .02, .012, .34, "emas", 6, .004)
    for k in range(5):
        b.cyl(X, Y, z + .05 + .045 * k, .032 - .003 * k, .012, "emas", 8)
    tx, ty = .22, -.38
    for d in (-.14, .14):
        b.cyl(tx + d, ty, 0, .024, .36, "merah", 7, .02)
        b.cyl(tx + d, ty, 0, .03, .03, "hitam", 7)
    b.box(tx, ty, .27, .36, .025, .03, "merah")
    b.box(tx, ty, .35, .38, .04, .035, "merah", top=(1.15, 1))
    b.box(tx, ty, .385, .46, .055, .018, "hitam")
    for x, y, s in ((.33, .02, 1.5), (-.36, -.46, 1.2), (.38, -.15, 1)):
        b.tree(x, y, s, m="sakura")


def korea(b):
    b.box(0, 0, 0, .9, .56, .06, "batu")
    b.box(0, .02, .06, .82, .42, .34, "beton", top=(.94, .9))
    for x, w, h in ((0, .16, .22), (-.25, .12, .17), (.25, .12, .17)):
        b.box(x, -.185, .06, w, .06, h * .75, "hitam")
        b.box(x, -.182, .06 + h * .75, w, .05, h * .25, "hitam", top=(.5, 1))
    for y in (-.17, .21):
        for x in [-.36 + .12 * i for i in range(7)]:
            b.box(x, y, .4, .07, .03, .05, "beton")
    z = .41
    for w, d, h, rw, rd in ((.66, .28, .17, .92, .5), (.54, .2, .13, .78, .4)):
        b.box(0, .02, z, w, d, h, "hijau")
        for x in [-w / 2 + w / 6 * i for i in range(7)]:
            for s in (-1, 1):
                b.cyl(x, .02 + s * d / 2, z, .015, h, "merah", 6)
        b.box(0, .02, z + h - .015, w * 1.12, d * 1.25, .03, "biru")
        b.box(0, .02, z + h + .012, rw, rd, .09, "genteng", top=(.82, .5))
        for sx in (-1, 1):
            for sy in (-1, 1):
                b.tube([(sx * rw * .41, .02 + sy * rd * .25, z + h + .09), (sx * rw * .5, .02 + sy * rd * .5, z + h + .035),
                        (sx * rw * .54, .02 + sy * rd * .56, z + h + .08)], [.016, .016, .004], "putih", 5)
        z += h + .1
    b.gable(0, .02, z - .005, .62, .2, .14, "genteng")
    b.box(0, .02, z + .125, .6, .035, .03, "putih")
    for s in (-1, 1):
        b.ball(s * .3, -.42, .1, .07, "batu", (.8, 1, 1.2))
        b.ball(s * .3, -.46, .2, .05, "batu")
        b.tree(s * .38, .48, 1.2, kind="cemara")


def taj(b):
    b.box(0, .12, 0, .92, .8, .08, "marmer")
    b.poly([(-.29, -.1), (-.22, -.17), (.22, -.17), (.29, -.1), (.29, .34), (.22, .41), (-.22, .41), (-.29, .34)], .08, .36, "putih")
    b.box(0, .12, .08, .2, .62, .42, "marmer")
    b.box(0, .12, .08, .62, .2, .42, "marmer")
    b.box(0, -.186, .08, .12, .02, .22, "kaca_tua")
    b.box(0, -.186, .3, .12, .02, .08, "kaca_tua", top=(.05, 1))
    for x in (-.17, .17):
        for z in (.1, .28):
            b.box(x, -.165, z, .06, .02, .09, "batu")
            b.box(x, -.165, z + .09, .06, .02, .035, "batu", top=(.05, 1))

    def dome(x, y, z, r):
        b.lathe(x, y, [(r * .82, z), (r * .85, z + r * .45), (r, z + r * .8), (r * .98, z + r * 1.2), (r * .7, z + r * 1.7),
                       (r * .25, z + r * 2.05), (.004, z + r * 2.3)], "putih", 12)
        b.cyl(x, y, z + r * 2.2, r * .06, r * .5, "emas", 6, .002)
    dome(0, .12, .46, .2)
    for x in (-.2, .2):
        for y in (-.07, .31):
            dome(x, y, .44, .075)
    for x in (-.41, .41):
        for y in (-.22, .46):
            b.cyl(x, y, .08, .032, .58, "putih", 8, .024)
            for z in (.26, .45, .64):
                b.cyl(x, y, z, .042, .014, "marmer", 8)
            dome(x, y, .655, .035)
    b.box(0, -.46, 0, .16, .26, .015, "air_muda")
    for s in (-1, 1):
        for y in (-.55, -.45, -.35):
            b.tree(s * .14, y, .55, kind="cemara")


def tembok(b):
    b.lathe(0, .1, [(.47, 0), (.42, .16), (.28, .34), (.1, .44)], "rumput_tua", 9, .3, 1.05)
    b.lathe(-.22, .38, [(.24, 0), (.18, .3), (.05, .58)], "batu", 7)
    pts = [(-.42, -.42, .1), (-.24, -.3, .24), (.0, -.2, .36), (.2, -.02, .46), (.12, .2, .5), (-.02, .36, .56), (.14, .52, .5)]
    for p, q in zip(pts, pts[1:]):
        d = Vector(q) - Vector(p)
        L = Vector((d.x, d.y)).length
        nx, ny = -d.y / L, d.x / L
        w = .06
        r = lambda c, zt, ww: [(c[0] + nx * ww, c[1] + ny * ww, 0), (c[0] - nx * ww, c[1] - ny * ww, 0),
                               (c[0] - nx * ww, c[1] - ny * ww, c[2] + zt), (c[0] + nx * ww, c[1] + ny * ww, c[2] + zt)]
        b.loft([r(p, 0, w), r(q, 0, w)], "pasir")
        n = max(2, int(L / .06))
        for i in range(n):
            t = (i + .5) / n
            c = Vector(p).lerp(Vector(q), t)
            for s in (-1, 1):
                b.box(c.x + nx * w * s, c.y + ny * w * s, c.z - .03, .03, .022, .075, "batu", Vector((d.x, d.y)).angle_signed(Vector((1, 0))))
    for i, h in ((0, .3), (2, .32), (4, .34), (5, .28)):
        x, y, z = pts[i]
        b.box(x, y, 0, .18, .18, z + h * .6, "pasir", .5, top=(.88, .88))
        b.box(x, y, z + h * .6, .18, .18, .03, "batu", .5)
        for k in range(4):
            a = .5 + pi / 4 + k * pi / 2
            b.box(x + .11 * cos(a), y + .11 * sin(a), z + h * .6 + .03, .04, .04, .045, "batu", .5)
        b.box(x, y, z + h * .6 + .03, .1, .1, .07, "bata", .5)
        b.box(x, y, z + h * .6 + .1, .17, .17, .07, "genteng", .5, top=(.7, .1))
    for x, y in ((.36, -.3), (.18, -.44), (-.1, -.5), (.4, .25), (-.38, .02), (.36, -.5)):
        b.tree(x, y, .95, kind="cemara")


def basil(b):
    b.box(0, .05, 0, .82, .8, .07, "beton")
    b.box(0, .05, .07, .62, .6, .16, "bata")
    b.box(0, .05, .22, .65, .63, .025, "putih")

    def tower(x, y, h, r, c1, c2):
        b.cyl(x, y, .2, r * .85, h - .2, "bata", 8)
        for z in (.35, .55, .8):
            if z < h - .05:
                b.cyl(x, y, z, r * .92, .025, "putih", 8)
        b.cyl(x, y, h, r * .98, .025, "putih", 8)
        prof = [(.6, 0), (.95, .3), (1.08, .65), (.95, 1.05), (.55, 1.45), (.2, 1.8), (.03, 2.25)]
        n = 12
        z0 = h + .025
        for k in range(n):
            # irisan kubah belang berpuntir
            i1, i2 = b.mi(c1), b.mi(c2)
            vs = []
            for j, (pr, pz) in enumerate(prof):
                tw = j * .22
                vs.append([b.bm.verts.new(b.M @ Vector((x + pr * r * cos(2 * pi * (k + e) / n + tw), y + pr * r * sin(2 * pi * (k + e) / n + tw), z0 + pz * r))) for e in (0, 1)])
            for p, q in zip(vs, vs[1:]):
                b.bm.faces.new((p[0], p[1], q[1], q[0])).material_index = i1 if k % 2 else i2
        b.cyl(x, y, z0 + 2.15 * r, .006, .1, "emas", 5)
        b.box(x, y, z0 + 2.15 * r + .06, .045, .008, .008, "emas")
    b.cyl(0, .05, .2, .15, .55, "bata", 8)
    b.lathe(0, .05, [(.17, .75), (.17, .8), (.14, .82), (.05, 1.4)], "bata", 8, pi / 8)
    for z in (.88, 1.02, 1.16):
        b.cyl(0, .05, z, .14 - (z - .82) * .155, .025, "putih", 8)
    tower(0, .05, 1.38, .075, "emas", "emas")
    cs = [("merah", "putih"), ("biru", "putih"), ("hijau", "kuning"), ("biru_muda", "putih"), ("merah", "hijau"),
          ("kuning", "biru"), ("putih", "biru"), ("oranye", "hijau")]
    for k in range(8):
        a = k * pi / 4 + pi / 8
        big = k % 2 == 0
        tower(.29 * cos(a), .05 + .28 * sin(a), .78 if big else .55, .115 if big else .09, *cs[k])
    b.box(0, -.36, 0, .16, .16, .2, "beton", top=(1, .1), shift=(0, .07))
    for x in (-.38, .38):
        b.tree(x, -.48, 1.1, kind="cemara", m="salju")


def colosseum(b):
    n, sq = 22, 1.12
    b.lathe(0, 0, [(.46, 0), (.46, .03)], "batu", 20, 0, sq)
    b.lathe(0, 0, [(.2, .03), (.2, .045)], "pasir", 18, 0, sq)
    for r, h in ((.32, .2), (.27, .13), (.23, .08)):
        for k in range(18):
            a = 2 * pi * (k + .5) / 18
            b.box(r * cos(a), r * sq * sin(a), .03, .05, 2 * pi * r / 18 * 1.12, h, "batu", a)
    for lvl in range(4):
        z = .03 + .19 * lvl
        for k in range(n):
            a = 2 * pi * k / n
            deg = (a * 180 / pi) % 360
            if lvl >= 2 and 225 < deg < 345:   # sisi depan runtuh
                continue
            if lvl == 3 and (deg > 200 or deg < 20):
                continue
            x, y = .42 * cos(a), .42 * sq * sin(a)
            b.box(x, y, z, .075, .055, .15, "pasir", a)
            a2 = a + pi / n
            b.box(.42 * cos(a2), .42 * sq * sin(a2), z + .125, .085, .145, .062, "pasir", a2)
            if lvl == 3:
                b.box(.42 * cos(a2), .42 * sq * sin(a2), z, .06, .14, .13, "pasir", a2)
    for x, y in ((-.41, -.54), (.41, -.54), (.42, .54)):
        b.tree(x, y, 1.4, kind="cemara", m="daun")


def bigben(b):
    b.box(.1, .3, 0, .72, .42, .32, "pasir")
    b.gable(.1, .3, .32, .74, .44, .14, "genteng")
    for x in [-.2 + .1 * i for i in range(7)]:
        b.box(x, .085, .06, .035, .02, .2, "kaca_tua")
        b.cyl(x + .05, .09, 0, .012, .4, "pasir", 4, .004)
    X, Y = -.14, -.12
    b.box(X, Y, 0, .28, .28, .1, "batu")
    b.box(X, Y, .1, .22, .22, 1.02, "pasir")
    for s in (-1, 1):
        for q in (-1, 1):
            b.box(X + s * .105, Y + q * .105, .1, .04, .04, 1.02, "marmer")
        for d in (-.045, 0, .045):
            b.box(X + d, Y + s * .111, .16, .015, .01, .88, "batu_tua")
            b.box(X + s * .111, Y + d, .16, .01, .015, .88, "batu_tua")
    b.box(X, Y, 1.12, .28, .28, .04, "marmer")
    b.box(X, Y, 1.16, .26, .26, .26, "pasir")
    for k in range(4):
        M = b.M
        b.M = M @ Matrix.Translation((X, Y, 1.29)) @ Matrix.Rotation(k * pi / 2, 4, "Z") @ Matrix.Rotation(pi / 2, 4, "X")
        b.cyl(0, 0, .128, .11, .012, "emas", 16)
        b.cyl(0, 0, .136, .095, .012, "putih", 16)
        b.box(0, .03, .148, .014, .07, .006, "hitam")
        b.box(.025, 0, .148, .055, .014, .006, "hitam")
        b.M = M
    b.box(X, Y, 1.42, .3, .3, .035, "marmer")
    b.box(X, Y, 1.455, .26, .26, .16, "genteng", top=(.6, .6))
    b.box(X, Y, 1.615, .15, .15, .08, "emas")
    b.box(X, Y, 1.695, .18, .18, .26, "genteng", top=(.05, .05))
    b.cyl(X, Y, 1.93, .008, .14, "emas", 5, .002)
    # bus tingkat
    b.box(.2, -.42, .035, .3, .11, .17, "merah")
    for z in (.09, .16):
        b.box(.2, -.42, z, .27, .116, .035, "kaca_tua")
    for x in (.1, .3):
        b.box(x, -.42, 0, .05, .12, .05, "hitam")


def eiffel(b):
    b.box(0, 0, 0, .86, .86, .03, "batu")
    lev = [(0.03, .36), (.2, .285), (.42, .205), (.7, .135), (1.05, .078), (1.45, .045), (1.85, .022)]
    C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for i, ((z0, w0), (z1, w1)) in enumerate(zip(lev, lev[1:])):
        t = .045 if i < 2 else .026 if i < 4 else .016
        for k, (x, y) in enumerate(C):
            b.beam((x * w0, y * w0, z0), (x * w1, y * w1, z1), t, "besi")
            x2, y2 = C[(k + 1) % 4]
            if i >= 2:
                n = 2 if i < 5 else 3
                for j in range(n):
                    ta, tb = j / n, (j + 1) / n
                    wa, wb = w0 + (w1 - w0) * ta, w0 + (w1 - w0) * tb
                    za, zb = z0 + (z1 - z0) * ta, z0 + (z1 - z0) * tb
                    b.beam((x * wa, y * wa, za), (x2 * wb, y2 * wb, zb), .008, "besi")
                    b.beam((x2 * wa, y2 * wa, za), (x * wb, y * wb, zb), .008, "besi")
    for x, y in C:
        b.box(x * .36, y * .36, .03, .15, .15, .05, "beton")
    b.box(0, 0, .4, .52, .52, .05, "besi")
    b.box(0, 0, .45, .56, .56, .015, "besi")
    b.box(0, 0, .69, .33, .33, .04, "besi")
    for k in range(4):   # lengkungan bawah
        M = b.M
        b.M = M @ Matrix.Rotation(k * pi / 2, 4, "Z")
        b.tube([(.25 * cos(a), -.25 - .04 * (1 - sin(a)), .13 + .24 * sin(a)) for a in [pi * i / 8 for i in range(9)]], .014, "besi", 4)
        b.M = M
    b.box(0, 0, 1.82, .09, .09, .06, "besi")
    b.cyl(0, 0, 1.88, .02, .06, "lampu", 6)
    b.cyl(0, 0, 1.93, .009, .22, "besi", 5, .002)
    for x in (-.4, .4):
        for y in (-.54, .54):
            b.tree(x, y, 1, m="daun_muda")


def kincir(b):
    X, Y = 0, .15
    b.lathe(X, Y, [(.28, 0), (.26, .2), (.2, .5)], "bata", 8, pi / 8)
    b.lathe(X, Y, [(.33, .46), (.33, .49)], "kayu", 8, pi / 8)
    for k in range(8):
        a = pi / 8 + k * pi / 4
        b.cyl(X + .31 * cos(a), Y + .31 * sin(a), .49, .008, .08, "putih", 4)
    b.lathe(X, Y, [(.2, .49), (.15, .95)], "kayu_tua", 8, pi / 8)
    b.lathe(X, Y, [(.18, .95), (.15, 1.07), (.03, 1.17)], "genteng", 8, pi / 8)
    b.box(X, Y - .265, 0, .1, .04, .2, "hijau")
    for z in (.3, .65):
        b.box(X, Y - .245 + z * .12, z, .07, .05, .08, "putih")
    M = b.M
    H = (X, Y - .27, 1.0)
    b.beam((X, Y, 1.0), (X, Y - .3, 1.0), .025, "kayu_tua", 6)
    for k in range(4):
        b.M = M @ rot_about(H, .4 + k * pi / 2, "Y")
        b.box(H[0], H[1], H[2], .022, .018, .7, "kayu_tua")
        b.box(H[0] + .06, H[1] + .004, H[2] + .14, .11, .008, .54, "putih")
        for j in range(7):
            b.box(H[0] + .055, H[1] - .003, H[2] + .14 + .087 * j, .12, .01, .012, "kayu")
    b.M = M
    b.ball(*H, .035, "merah")
    for r, m in enumerate(("merah", "kuning", "pink", "oranye")):
        y = -.29 - .085 * r
        b.box(0, y, 0, .88, .045, .015, "kayu")
        for i in range(12):
            x = -.4 + .073 * i
            b.cyl(x, y, .01, .005, .05, "daun_muda", 4)
            b.cyl(x, y, .055, .014, .035, m, 5, .02)


def cntower(b):
    b.box(0, .05, 0, .6, .5, .07, "beton")
    for k in range(3):
        a = pi / 2 + k * 2 * pi / 3
        b.beam((.2 * cos(a), .05 + .2 * sin(a), .05), (.03 * cos(a), .05 + .03 * sin(a), .95), .035, "beton")
    b.cyl(0, .05, .05, .075, 1.27, "beton", 6, .045)
    b.lathe(0, .05, [(.05, 1.27), (.15, 1.34), (.17, 1.39), (.17, 1.43), (.11, 1.48), (.05, 1.5)], "putih", 12)
    b.lathe(0, .05, [(.174, 1.385), (.174, 1.42)], "kaca_tua", 12)
    b.lathe(0, .05, [(.13, 1.465), (.1, 1.5)], "merah", 12)
    b.cyl(0, .05, 1.48, .035, .25, "beton", 6)
    b.lathe(0, .05, [(.04, 1.72), (.06, 1.75), (.04, 1.79)], "putih", 10)
    b.cyl(0, .05, 1.78, .016, .42, "perak", 6, .003)
    # daun maple
    half = [(0, .5), (.09, .33), (.19, .38), (.15, .14), (.3, .26), (.33, .19), (.47, .2), (.42, .07), (.48, .01), (.26, -.16), (.29, -.25), (.03, -.21), (.03, -.45)]
    M = b.M
    b.M = M @ Matrix.Translation((.2, -.4, .22)) @ Matrix.Rotation(pi / 2, 4, "X") @ Matrix.Scale(.42, 4)
    i = b.mi("merah")
    for s in (-1, 1):
        for z in (-.06, .06):
            c = b.bm.verts.new(b.M @ Vector((0, -.05, z)))
            vs = [b.bm.verts.new(b.M @ Vector((s * p[0], p[1], z))) for p in half]
            for p, q in zip(vs, vs[1:]):
                b.bm.faces.new((c, p, q)).material_index = i
        pr = [[b.bm.verts.new(b.M @ Vector((s * p[0], p[1], z))) for p in half] for z in (-.06, .06)]
        for j in range(len(half) - 1):
            b.bm.faces.new((pr[0][j], pr[0][j + 1], pr[1][j + 1], pr[1][j])).material_index = i
    b.M = M
    b.box(.2, -.4, 0, .2, .1, .04, "batu")
    for x, y, s in ((-.36, -.42, 1.7), (-.18, -.5, 1.2), (-.38, .4, 1.6), (.36, .42, 1.8), (.4, -.1, 1.2), (-.4, -.1, 1.2)):
        b.tree(x, y, s, kind="cemara", m="rumput_tua")


def liberty(b):
    pts = []
    for k in range(16):
        a = 2 * pi * k / 16
        r = .46 if k % 2 == 0 else .34
        pts.append((r * cos(a), r * sin(a)))
    b.poly(pts, 0, .1, "batu")
    b.box(0, 0, .1, .4, .4, .1, "beton", top=(.85, .85))
    b.box(0, 0, .2, .28, .28, .36, "pasir", top=(.82, .82))
    b.box(0, 0, .56, .29, .29, .05, "beton")
    b.lathe(0, 0, [(.13, .61), (.12, .8), (.105, 1.0), (.1, 1.14), (.115, 1.24), (.075, 1.32), (.035, 1.35)], "patina", 11, 0, .85)
    for k in range(7):
        a = pi + pi * (k + .5) / 7
        b.beam((.125 * cos(a), .107 * sin(a), .61), (.1 * cos(a), .085 * sin(a), 1.15), .013, "patina")
    b.tube([(-.08, -.09, 1.22), (.0, -.11, 1.05), (.09, -.08, .92)], [.025, .03, .02], "patina", 5)
    b.cyl(0, 0, 1.33, .032, .06, "patina", 7)
    b.ball(0, -.005, 1.43, .062, "patina", (.9, 1, 1.15))
    b.cyl(0, 0, 1.46, .07, .025, "patina", 10)
    for k in range(7):
        a = pi * k / 6
        b.beam((.05 * cos(a), -.01, 1.48 + .03 * sin(a)), (.15 * cos(a), -.03, 1.49 + .13 * sin(a)), .009, "patina")
    b.tube([(-.08, 0, 1.24), (-.15, -.01, 1.36), (-.17, -.01, 1.62)], [.045, .036, .024], "patina", 6)
    b.lathe(-.17, -.01, [(.012, 1.62), (.05, 1.7), (.05, 1.72)], "patina", 8)
    b.lathe(-.17, -.01, [(.03, 1.72), (.042, 1.76), (.002, 1.87)], "lampu", 7)
    b.tube([(.09, 0, 1.23), (.15, -.03, 1.1), (.13, -.1, 1.06)], [.042, .036, .024], "patina", 6)
    b.box(.13, -.12, 1.0, .09, .03, .17, "patina", -.3)


def cristo(b):
    b.lathe(0, .1, [(.47, 0), (.4, .22), (.27, .5), (.14, .68), (.12, .7)], "rumput_tua", 9, .2, 1)
    b.lathe(.22, -.2, [(.2, 0), (.14, .2), (.03, .32)], "batu_tua", 7)
    Y = .1
    b.box(0, Y, .68, .2, .2, .12, "batu")
    b.lathe(0, Y, [(.085, .8), (.075, 1.0), (.08, 1.25), (.1, 1.36), (.05, 1.44), (.03, 1.47)], "putih", 9, 0, .75)
    for s in (-1, 1):
        b.loft([[(s * .04, Y - .045, 1.41), (s * .04, Y + .045, 1.41), (s * .04, Y + .045, 1.27), (s * .04, Y - .045, 1.27)],
                [(s * .34, Y - .03, 1.39), (s * .34, Y + .03, 1.39), (s * .34, Y + .03, 1.29), (s * .34, Y - .03, 1.29)]], "putih")
        b.box(s * .37, Y, 1.33, .08, .035, .045, "putih")
    b.ball(0, Y - .01, 1.53, .055, "putih", (.9, 1, 1.2))
    for k in range(9):
        a = k * 2.4
        r = .3 + .025 * (k % 4)
        b.tree(r * cos(a), .1 + r * sin(a), 1, z=.16 if r < .34 else .08, m="daun" if k % 2 else "daun_muda")
    b.box(0, -.5, 0, .9, .18, .02, "pasir")
    for x in (-.36, -.12, .3):
        b.tree(x, -.48, 1, kind="palem")


def opera(b):
    b.box(0, 0, 0, .92, 1.16, .02, "air")
    b.poly([(-.38, -.42), (.38, -.42), (.42, .44), (-.42, .44)], .01, .1, "bata")
    b.box(0, -.47, .01, .5, .14, .1, "batu", top=(1, .1), shift=(0, .06))

    def shell(x, y, w, L, h, d, rot=0):
        """d=-1 menghadap depan; +1 menghadap belakang"""
        M = b.M
        b.M = M @ Matrix.Translation((x, y, .11)) @ Matrix.Rotation(rot, 4, "Z")
        rings = []
        for i in range(7):
            u = i / 6
            hh, ww, yy = h * u ** .75 + .004, w * sin(pi / 2 * u) ** .8 + .003, d * L * (u - .45 + .18 * u * u)
            half = [(ww * (1 - t ** 1.9), t) for t in (0, .25, .5, .75, .92)]
            ring = [(-a, yy + d * .12 * L * t * u, hh * t) for a, t in half] + [(0, yy + d * .14 * L * u, hh)] + \
                   [(a, yy + d * .12 * L * t * u, hh * t) for a, t in half[::-1]]
            rings.append(ring)
        b.loft(rings, "putih", caps=False)
        i = b.mi("kaca_tua")
        b.bm.faces.new([b.bm.verts.new(b.M @ (Vector(p) * .97 + Vector((0, -d * .02, 0)))) for p in rings[-1]]).material_index = i
        b.M = M
    for sx, k in ((-.18, 1), (.2, .85)):
        r = .06 if sx < 0 else -.06
        shell(sx, -.24, .15 * k, .3, .42 * k, -1, r)
        shell(sx, -.03, .18 * k, .34, .62 * k, -1, r)
        shell(sx, .17, .16 * k, .3, .48 * k, -1, r)
        shell(sx, .34, .13 * k, .24, .3 * k, 1, r)
    shell(-.36, -.36, .06, .14, .15, -1)
    b.loft([[(.32, -.56, .07), (.36, -.5, .07), (.46, -.53, .07), (.36, -.58, .07)], [(.34, -.55, .015), (.36, -.52, .015), (.43, -.54, .015), (.36, -.57, .015)]], "putih")
    b.box(.38, -.545, .07, .004, .05, .16, "putih", 1.5, top=(1, .05))


def afrika(b):
    for x, y, s in ((.12, .25, .62), (-.27, .02, .4), (.3, -.12, .26)):
        for k in range(8):
            f = 1 - k / 8
            b.box(x, y, s * .72 * k / 8, s * f, s * f, s * .09 + .002, "pasir", top=(.93, .93))
        b.box(x, y, s * .72 * 7 / 8, s * .13, s * .13, s * .16, "marmer", top=(.02, .02))
    # sfinks
    b.box(-.12, -.36, 0, .16, .34, .11, "pasir", top=(.8, .92))
    for s in (-1, 1):
        b.box(-.12 + s * .055, -.52, 0, .045, .16, .05, "pasir")
    b.box(-.12, -.47, .1, .1, .09, .11, "pasir")
    b.box(-.12, -.455, .09, .17, .07, .14, "emas", top=(.6, .9))
    # akasia
    for x, y, s in ((.3, -.42, 1.2), (.4, .52, .9)):
        b.tube([(x, y, 0), (x + .02, y, .14 * s), (x - .03, y, .3 * s)], [.022, .016, .01], "kayu", 5)
        b.beam((x + .02, y, .14 * s), (x + .1 * s, y, .3 * s), .01, "kayu")
        b.ball(x, y, .32 * s, .17 * s, "daun_muda", (1, 1, .22), 1, .1, 3)
    b.tree(-.38, -.4, 1.2, kind="palem")
    b.tree(-.36, .46, 1, kind="palem")


def plane(b, x, y, z, s, rot=0, pitch=0, stripe="merah"):
    M = b.M
    b.M = M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Rotation(pitch, 4, "X") @ Matrix.Scale(s, 4)
    b.tube([(0, -.52, 0), (0, -.46, .01), (0, -.34, .02), (0, .25, .02), (0, .5, .06)], [.015, .05, .075, .075, .02], "putih", 9)
    b.box(0, -.44, .035, .06, .05, .03, "kaca_tua")
    for q in (-1, 1):
        b.loft([[(q * .05, -.12, .0), (q * .05, .1, .0), (q * .05, .1, .02), (q * .05, -.12, .02)],
                [(q * .52, .14, .04), (q * .52, .21, .04), (q * .52, .21, .05), (q * .52, .14, .05)]], "perak")
        b.loft([[(q * .02, .36, .06), (q * .02, .48, .06), (q * .02, .48, .075), (q * .02, .36, .075)],
                [(q * .19, .48, .08), (q * .19, .53, .08), (q * .19, .53, .09), (q * .19, .48, .09)]], "perak")
        b.tube([(q * .23, -.1, -.03), (q * .23, .06, -.03)], [.035, .028], "biru", 7)
    b.loft([[(-.008, .3, .08), (.008, .3, .08), (.008, .47, .07), (-.008, .47, .07)],
            [(-.006, .46, .27), (.006, .46, .27), (.006, .54, .27), (-.006, .54, .27)]], stripe)
    b.M = M


def changi(b):
    b.box(-.08, -.32, 0, .5, .5, .012, "hitam")
    for y in (-.5, -.32, -.14):
        b.box(-.08, y, .012, .02, .08, .003, "putih")
    b.box(-.1, .34, 0, .7, .3, .2, "kaca")
    b.box(-.1, .32, .2, .8, .4, .04, "putih", top=(.96, .9))
    X, Y = .32, .06
    b.cyl(X, Y, 0, .07, .85, "beton", 8, .05)
    b.lathe(X, Y, [(.05, .82), (.13, .92), (.13, .94)], "putih", 8)
    b.lathe(X, Y, [(.12, .94), (.15, 1.06)], "kaca_tua", 8)
    b.lathe(X, Y, [(.165, 1.06), (.14, 1.1), (.03, 1.13)], "putih", 8)
    b.cyl(X, Y, 1.12, .008, .2, "merah", 5)
    plane(b, -.08, -.3, .1, .62, .25)
    b.tree(.36, -.42, 1, kind="palem")


def terminal(b):
    b.box(0, .28, 0, .84, .4, .38, "kaca")
    for z in (.1, .22, .34):
        b.box(0, .28, z, .87, .43, .03, "putih")
    b.box(0, .02, .3, .84, .3, .035, "merah")
    for x in (-.36, 0, .36):
        b.cyl(x, -.1, 0, .014, .3, "baja", 6)
    # menara Tokyo mini
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.beam((.22 + sx * .13, .36 + sy * .11, .4), (.22 + sx * .035, .36 + sy * .035, .92), .013, "oranye")
    for z, w in ((.55, .2), (.75, .13)):
        b.box(.22, .36, z, w, w * .9, .02, "putih")
    b.box(.22, .36, .92, .11, .11, .05, "putih")
    b.cyl(.22, .36, .97, .025, .36, "oranye", 5, .005)
    b.box(0, -.34, 0, .92, .44, .012, "hitam")
    for x, m in ((-.2, "hijau"), (.24, "kuning")):
        b.box(x, -.32, .04, .38, .15, .16, m)
        b.box(x, -.32, .11, .385, .155, .055, "kaca_tua")
        b.box(x, -.32, .2, .34, .12, .012, "putih")
        for d in (-.12, .12):
            b.box(x + d, -.32, .012, .06, .16, .06, "hitam")


def stasiun(b):
    b.box(0, .28, 0, .9, .4, .3, "bata")
    b.gable(0, .28, .3, .94, .44, .16, "genteng")
    b.box(-.3, .2, 0, .24, .26, .62, "bata")
    b.box(-.3, .2, .62, .27, .29, .03, "putih")
    b.box(-.3, .2, .65, .25, .27, .3, "genteng", top=(.05, .05))
    M = b.M
    b.M = M @ Matrix.Translation((-.3, .07, .5)) @ Matrix.Rotation(pi / 2, 4, "X")
    b.cyl(0, 0, 0, .08, .012, "putih", 14)
    b.box(0, .022, .012, .01, .05, .005, "hitam")
    b.box(.02, 0, .012, .04, .01, .005, "hitam")
    b.M = M
    for x in (-.03, .13, .29):
        b.box(x, .075, .04, .09, .02, .15, "lampu")
    b.box(0, -.22, 0, .94, .4, .02, "batu_tua")
    for i in range(12):
        b.box(-.42 + .077 * i, -.24, .02, .03, .28, .012, "kayu_tua")
    for y in (-.32, -.16):
        b.box(0, y, .032, .94, .014, .016, "baja")
    # lokomotif uap
    b.M = M @ Matrix.Translation((0, -.24, .05))
    b.box(-.2, 0, .05, .5, .16, .03, "merah")
    b.M = b.M @ Matrix.Translation((-.24, 0, .15)) @ Matrix.Rotation(pi / 2, 4, "Y")
    b.cyl(0, 0, -.16, .07, .36, "hijau", 10)
    b.cyl(0, 0, -.18, .075, .03, "hitam", 10)
    b.M = M @ Matrix.Translation((0, -.24, .05))
    b.cyl(-.34, 0, .2, .02, .1, "hitam", 8, .03)
    b.ball(-.2, 0, .22, .03, "emas")
    b.box(.0, 0, .08, .13, .17, .2, "hijau")
    b.box(.0, 0, .28, .17, .2, .02, "hitam")
    b.box(.29, 0, .06, .3, .17, .2, "merah_tua")
    b.box(.29, 0, .14, .26, .176, .07, "lampu")
    b.box(.29, 0, .26, .33, .19, .02, "hitam")
    for x in (-.36, -.24, -.12, .0, .19, .39):
        for y in (-.075, .075):
            b.box(x, y, 0, .07, .02, .07, "hitam", top=(.8, 1))
    for k, (x, z, r) in enumerate(((-.33, .38, .05), (-.27, .48, .07), (-.18, .58, .085))):
        b.ball(x, 0, z, r, "awan", (1, 1, .85), 1, .1, k)
    b.M = M


def pelabuhan(b):
    b.box(0, 0, 0, .94, 1.16, .02, "air")
    Y = .28
    for s in (-1, 1):
        for d in (-.08, .08):
            b.box(s * .4, Y + d, 0, .1, .07, .56, "pasir", top=(.85, .85))
    N = 12
    up = [(-.37 + .74 * i / N, .34 + .5 * sin(pi * i / N)) for i in range(N + 1)]
    lo = [(-.37 + .74 * i / N, .2 + .54 * sin(pi * i / N)) for i in range(N + 1)]
    for d in (-.075, .075):
        for i in range(N):
            for P in (up, lo):
                b.beam((P[i][0], Y + d, P[i][1]), (P[i + 1][0], Y + d, P[i + 1][1]), .013, "baja")
            b.beam((up[i][0], Y + d, up[i][1]), (lo[i + 1][0], Y + d, lo[i + 1][1]), .007, "baja")
            b.beam((lo[i][0], Y + d, lo[i][1]), (up[i][0], Y + d, up[i][1]), .007, "baja")
            if lo[i][1] > .36:
                b.beam((lo[i][0], Y + d, lo[i][1]), (lo[i][0], Y + d, .33), .005, "baja")
    b.box(0, Y, .3, .92, .2, .035, "batu_tua")
    # kapal pesiar
    b.loft([[(-.4, -.25, .16), (-.3, -.35, .14), (.34, -.35, .14), (.38, -.25, .14), (.34, -.15, .14), (-.3, -.15, .14)],
            [(-.33, -.25, .02), (-.26, -.31, .02), (.3, -.31, .02), (.34, -.25, .02), (.3, -.19, .02), (-.26, -.19, .02)]], "biru_tua")
    for k, (w, x) in enumerate(((.56, .04), (.48, .06), (.36, .08))):
        b.box(x, -.25, .14 + .065 * k, w, .16 - .02 * k, .065, "putih")
        b.box(x, -.25, .165 + .065 * k, w * .96, .165 - .02 * k, .022, "kaca_tua")
    for x in (.05, .17):
        b.cyl(x, -.25, .335, .032, .1, "merah", 8)
        b.cyl(x, -.25, .41, .034, .025, "hitam", 8)


def listrik(b):
    lev = [(0, .24), (.5, .13), (.95, .055), (1.35, .03)]
    C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for (z0, w0), (z1, w1) in zip(lev, lev[1:]):
        for k, (x, y) in enumerate(C):
            x2, y2 = C[(k + 1) % 4]
            Y = .22
            b.beam((x * w0, Y + y * w0, z0), (x * w1, Y + y * w1, z1), .014, "baja")
            b.beam((x * w0, Y + y * w0, z0), (x2 * w1, Y + y2 * w1, z1), .008, "baja")
            b.beam((x2 * w0, Y + y2 * w0, z0), (x * w1, Y + y * w1, z1), .008, "baja")
    for z, w in ((.8, .36), (1.02, .3), (1.22, .22)):
        for s in (-1, 1):
            b.beam((0, .22, z + .05), (s * w, .22, z), .012, "baja")
            b.beam((0, .22, z - .03), (s * w, .22, z), .01, "baja")
            b.cyl(s * w, .22, z - .09, .018, .08, "biru_muda", 6)
    b.box(.2, -.3, 0, .32, .3, .2, "beton")
    b.box(.2, -.3, .2, .36, .34, .03, "merah")
    pts = [(-.03, .2), (.07, .2), (.02, .04), (.1, .04), (-.06, -.2), (-.02, -.03), (-.1, -.03)]
    M = b.M
    b.M = M @ Matrix.Translation((-.2, -.36, .25)) @ Matrix.Rotation(pi / 2, 4, "X")
    b.poly(pts, -.025, .05, "kuning")
    b.M = M


def airbersih(b):
    for k in range(6):
        a = k * pi / 3
        b.beam((.27 * cos(a), .15 + .27 * sin(a), 0), (.18 * cos(a), .15 + .18 * sin(a), .72), .018, "baja")
        a2 = a + pi / 3
        b.beam((.24 * cos(a), .15 + .24 * sin(a), .25), (.21 * cos(a2), .15 + .21 * sin(a2), .5), .007, "baja")
    b.cyl(0, .15, 0, .035, .75, "biru", 8)
    b.lathe(0, .15, [(.06, .68), (.25, .78), (.27, .84), (.27, 1.12), (.29, 1.13)], "biru_muda", 12)
    b.lathe(0, .15, [(.29, 1.13), (.15, 1.25), (.02, 1.31)], "biru", 12)
    b.cyl(0, .15, .93, .274, .06, "putih", 12)
    b.lathe(-.02, -.38, [(.3, 0), (.3, .06), (.27, .06), (.27, .04)], "batu", 12, 0, .6)
    b.lathe(-.02, -.38, [(.27, .035), (.27, .05)], "air_muda", 12, 0, .6)
    b.tube([(.2, .02, .16), (.2, -.2, .22), (.2, -.27, .2), (.16, -.33, .14)], .025, "perak", 7)
    b.tube([(.16, -.33, .14), (.13, -.35, .05)], [.018, .03], "air_muda", 6)


LANDMARKS = {
    "Indonesia": (monas, "Monas", "batu"), "Malaysia": (petronas, "Menara Petronas", "rumput"),
    "Singapura": (merlion, "Merlion", "beton"), "Hong Kong": (hongkong, "Victoria Harbour", "beton"),
    "Taiwan": (taipei, "Taipei 101", "rumput"), "Filipina": (mayon, "Gunung Mayon", "rumput"),
    "Thailand": (thailand, "Wat Arun", "pasir"), "Vietnam": (vietnam, "Pagoda Satu Pilar", "rumput"),
    "Jepang": (jepang, "Pagoda & Fuji", "rumput"), "Korea": (korea, "Gwanghwamun", "pasir"),
    "India": (taj, "Taj Mahal", "rumput"), "RRC": (tembok, "Tembok Besar", "rumput"),
    "Uni Soviet": (basil, "St. Basil", "salju"), "Italia": (colosseum, "Colosseum", "rumput"),
    "Inggris": (bigben, "Big Ben", "beton"), "Prancis": (eiffel, "Menara Eiffel", "rumput"),
    "Belanda": (kincir, "Kincir Angin", "rumput"), "Kanada": (cntower, "Menara CN", "salju"),
    "Amerika Serikat": (liberty, "Patung Liberty", "rumput"), "Brasil": (cristo, "Cristo Redentor", "rumput"),
    "Australia": (opera, "Opera House", "batu"), "Afrika": (afrika, "Piramida Giza", "pasir"),
    "Bandara Changi": (changi, "", "rumput"), "Terminal Bis Tokyo": (terminal, "", "beton"),
    "Stasiun London": (stasiun, "", "rumput"), "Pelabuhan Sydney": (pelabuhan, "", "batu"),
    "Perusahaan Listrik": (listrik, "", "rumput"), "Perusahaan Air": (airbersih, "", "rumput"),
}
