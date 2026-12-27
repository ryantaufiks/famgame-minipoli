"""Alat bantu pemodelan low poly: material, pembangun mesh, dan teks."""
import bpy, bmesh, math, random
from math import sin, cos, pi, radians
from mathutils import Matrix, Vector

PREFIX = "MI_"

# nama: (hex, roughness, metallic, emisi)
PALETTE = {
    "krem": ("F3E7CB", .55, 0, 0), "navy": ("0E1B33", .35, 0, 0), "tinta": ("1A1A22", .6, 0, 0),
    "emas": ("E2A93B", .22, 1, 0), "perak": ("C9CED6", .25, 1, 0), "perunggu": ("B06A3A", .3, 1, 0),
    "putih": ("F2F0EA", .45, 0, 0), "marmer": ("EFE8DC", .25, 0, 0), "batu": ("A79F92", .8, 0, 0),
    "batu_tua": ("6B665F", .85, 0, 0), "pasir": ("DDB873", .9, 0, 0), "bata": ("A8492F", .8, 0, 0),
    "beton": ("C4C2BC", .75, 0, 0), "baja": ("8C97A5", .3, .8, 0), "kaca": ("4C93B8", .1, .35, 0),
    "kaca_tua": ("1D3A52", .1, .4, 0), "rumput": ("6E9F3C", .9, 0, 0), "rumput_tua": ("3F7432", .9, 0, 0),
    "daun": ("3E7D3A", .85, 0, 0), "daun_muda": ("7DB046", .85, 0, 0), "sakura": ("F2A3BD", .8, 0, 0),
    "kayu": ("8A5A34", .7, 0, 0), "kayu_tua": ("4E2F1C", .6, 0, 0), "salju": ("F7FAFF", .5, 0, 0),
    "merah": ("C8282D", .45, 0, 0), "merah_tua": ("8E1B1F", .5, 0, 0), "oranye": ("EE8322", .5, 0, 0),
    "kuning": ("F5C928", .45, 0, 0), "hijau": ("1F9A50", .45, 0, 0), "biru": ("2461C9", .4, 0, 0),
    "biru_muda": ("7CC8EC", .45, 0, 0), "pink": ("D9478F", .45, 0, 0), "cokelat": ("8B5130", .5, 0, 0),
    "biru_tua": ("1B2F86", .4, 0, 0), "ungu": ("7040A8", .5, 0, 0), "patina": ("63AE98", .7, 0, 0),
    "besi": ("7A5539", .45, .5, 0), "genteng": ("35514E", .6, 0, 0), "hitam": ("17171A", .4, 0, 0),
    "air": ("0F7F9E", .08, 0, 0), "air_muda": ("6FD0E0", .1, 0, 0), "buih": ("DDF6F7", .5, 0, 0),
    "lampu": ("FFC66B", .4, 0, 5), "lava": ("FF5A1A", .5, 0, 7), "singa": ("E3A548", .6, 0, 0), "surai": ("8E4217", .7, 0, 0), "harimau": ("F28A1E", .6, 0, 0),
    "rubah": ("DC5518", .6, 0, 0), "kelinci": ("D9D2CB", .7, 0, 0), "panther": ("20222B", .35, 0, 0),
    "panther2": ("454957", .5, 0, 0), "pipi": ("F2A0A6", .6, 0, 0), "mata": ("FFD62E", .2, 0, .4), "balon": ("FFFFFF", .6, 0, .35),
    "u10": ("F3EFE4", .7, 0, 0), "u20": ("F4B6C2", .7, 0, 0), "u50": ("9CD3EE", .7, 0, 0), "u100": ("A9D98A", .7, 0, 0),
    "u200": ("F7DD6B", .7, 0, 0), "u500": ("F3A152", .7, 0, 0), "u1000": ("C3A2E0", .7, 0, 0), "u5000": ("EE7F78", .7, 0, 0),
    "fuji": ("55789F", .75, 0, 0), "awan": ("FFFFFF", .95, 0, 0),
}


def _lin(h):
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)
    return (*out, 1)


def mat(name):
    m = bpy.data.materials.get(PREFIX + name)
    if m:
        return m
    hx, rough, metal, emit = PALETTE[name]
    m = bpy.data.materials.new(PREFIX + name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = _lin(hx)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = _lin(hx)
        p.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = _lin(hx)
    return m


class B:
    """Mengumpulkan banyak bentuk menjadi satu objek."""

    def __init__(self, name):
        self.name, self.bm, self.mats, self.M = name, bmesh.new(), [], Matrix()

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def loft(self, rings, m, caps=True):
        i = self.mi(m)
        vs = [[self.bm.verts.new(self.M @ Vector(p)) for p in r] for r in rings]
        n = len(vs[0])
        fs = []
        for a, b in zip(vs, vs[1:]):
            for k in range(n):
                fs.append(self.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])))
        if caps:
            fs.append(self.bm.faces.new(vs[0][::-1]))
            fs.append(self.bm.faces.new(vs[-1]))
        for f in fs:
            f.material_index = i

    def box(self, x, y, z, sx, sy, sz, m, rot=0, top=(1, 1), shift=(0, 0)):
        """z adalah dasar kotak; top = skala sisi atas."""
        c, s = cos(rot), sin(rot)
        rings = []
        for zz, (tx, ty), (ox, oy) in ((z, (1, 1), (0, 0)), (z + sz, top, shift)):
            r = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                px, py = a * sx / 2 * tx + ox, b * sy / 2 * ty + oy
                r.append((x + px * c - py * s, y + px * s + py * c, zz))
            rings.append(r)
        self.loft(rings, m)

    def lathe(self, x, y, prof, m, n=10, rot=0, sq=1, caps=True):
        """prof = [(radius, z), ...]"""
        self.loft([[(x + max(r, .002) * cos(rot + 2 * pi * k / n), y + sq * max(r, .002) * sin(rot + 2 * pi * k / n), z)
                    for k in range(n)] for r, z in prof], m, caps)

    def cyl(self, x, y, z, r, h, m, n=10, r2=None):
        self.lathe(x, y, [(r, z), (r if r2 is None else r2, z + h)], m, n)

    def ball(self, x, y, z, r, m, s=(1, 1, 1), sub=1, jit=0, seed=0):
        rnd = random.Random(seed)
        i = self.mi(m)
        g = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r)
        for v in g["verts"]:
            k = 1 + rnd.uniform(-jit, jit)
            v.co = self.M @ Vector((x + v.co.x * s[0] * k, y + v.co.y * s[1] * k, z + v.co.z * s[2] * k))
        for f in {f for v in g["verts"] for f in v.link_faces}:
            f.material_index = i

    def tube(self, pts, radii, m, n=6):
        pts = [Vector(p) for p in pts]
        if not hasattr(radii, "__len__"):
            radii = [radii] * len(pts)
        rings = []
        ref = None
        for k, p in enumerate(pts):
            d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
            if ref is None:
                ref = Vector((1, 0, 0)) if abs(d.x) < .8 else Vector((0, 1, 0))
            u = (ref - d * ref.dot(d)).normalized()
            w = d.cross(u)
            ref = u
            rings.append([p + (u * cos(2 * pi * j / n) + w * sin(2 * pi * j / n)) * radii[k] for j in range(n)])
        self.loft(rings, m)

    def beam(self, a, b, r, m, n=4):
        self.tube([a, b], r, m, n)

    def gable(self, x, y, z, sx, sy, h, m, axis="x"):
        self.box(x, y, z, sx, sy, h, m, top=(1, .02) if axis == "x" else (.02, 1))

    def poly(self, pts, z, h, m):
        self.loft([[(px, py, z) for px, py in pts], [(px, py, z + h) for px, py in pts]], m)

    # --- potongan yang sering dipakai ---
    def tree(self, x, y, s=1, z=0, kind="bulat", m="daun"):
        self.cyl(x, y, z, .018 * s, .12 * s, "kayu", 5)
        if kind == "cemara":
            for k in range(3):
                self.cyl(x, y, z + (.08 + .09 * k) * s, (.1 - .025 * k) * s, .13 * s, m, 6, .003)
        elif kind == "palem":
            self.tube([(x, y, z), (x + .02 * s, y, z + .16 * s), (x + .05 * s, y, z + .32 * s)], .012 * s, "kayu", 5)
            for k in range(6):
                a = k * pi / 3
                self.tube([(x + .05 * s, y, z + .32 * s), (x + (.05 + .08 * cos(a)) * s, y + .08 * s * sin(a), z + .35 * s),
                           (x + (.05 + .16 * cos(a)) * s, y + .16 * s * sin(a), z + .27 * s)],
                          [.012 * s, .022 * s, .003], m, 4)
        else:
            self.ball(x, y, z + .19 * s, .1 * s, m, (1, 1, 1.05), 1, .13, int(abs(x * 997 + y * 571)))

    def finish(self, coll, M=None, bevel=0):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(PREFIX + self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(mat(m))
        ob = bpy.data.objects.new(PREFIX + self.name, me)
        if M is not None:
            ob.matrix_world = M
        coll.objects.link(ob)
        if bevel:
            md = ob.modifiers.new("Bevel", "BEVEL")
            md.width, md.segments, md.limit_method = bevel, 2, "ANGLE"
        return ob


class Texts:
    """Antrean teks; dikonversi menjadi mesh sekaligus agar cepat."""

    def __init__(self, coll):
        self.q, self.coll = [], coll

    def add(self, s, M, size, maxw, m="tinta", extrude=.004, bold=.012, group="Teks", align="CENTER"):
        c = bpy.data.curves.new(PREFIX + "tmp", "FONT")
        c.body, c.size = s, 1
        c.align_x, c.align_y = align, "CENTER"
        c.offset, c.resolution_u, c.space_line = bold, (4 if size < .9 else 8) if extrude else 2, .85 if extrude else 1.05
        c.space_character = 1 if size < .9 else 1.12
        o = bpy.data.objects.new(PREFIX + "tmp", c)
        self.coll.objects.link(o)
        self.q.append((o, M, size, maxw, m, extrude, group))

    def build(self, vl):
        vl.update()
        dg = vl.depsgraph
        groups = {}
        for o, M, size, maxw, m, ext, g in self.q:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
            b = g if isinstance(g, B) else groups.setdefault(g, B(g))
            xs = [v.co.x for v in me.vertices]
            k = min(size, maxw / max(max(xs) - min(xs), .001)) if xs else size
            n0, f0 = len(b.bm.verts), len(b.bm.faces)
            b.bm.from_mesh(me)
            b.bm.verts.ensure_lookup_table()
            b.bm.faces.ensure_lookup_table()
            i = b.mi(m)
            faces = b.bm.faces[f0:]
            bmesh.ops.remove_doubles(b.bm, verts=b.bm.verts[n0:], dist=1e-5)
            b.bm.faces.ensure_lookup_table()
            faces = b.bm.faces[f0:]
            for f in faces:
                f.material_index = i
            if ext:
                r = bmesh.ops.extrude_face_region(b.bm, geom=faces)
                for v in (e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)):
                    v.co.z += ext / k
            b.bm.verts.ensure_lookup_table()
            T = M @ Matrix.Scale(k, 4)
            for v in b.bm.verts[n0:]:
                v.co = T @ v.co
            for f in b.bm.faces[f0:]:
                f.material_index = i
            bpy.data.meshes.remove(me)
            c = o.data
            bpy.data.objects.remove(o)
            bpy.data.curves.remove(c)
        return [b.finish(self.coll) for b in groups.values()]
