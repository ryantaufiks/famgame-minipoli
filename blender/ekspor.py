"""Ekspor ke web. Blender -b monopoli_internasional.blend --python ekspor.py
Tidak menyimpan .blend. Benda statis digabung agar ringan di browser."""
import bpy, bmesh, os, shutil
from mathutils import Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath)))
OUT = os.path.join(ROOT, "web", "aset")
os.makedirs(OUT, exist_ok=True)
src = bpy.data.scenes["Monopoli Internasional"]
dg = src.view_layers[0].depsgraph
src.view_layers[0].update()
SKIP = ("MI_Bidak_", "MI_Alas_", "MI_Balon_", "MI_Nama_", "MI_Dadu_", "MI_Rakit_Dadu", "MI_Rumah_Hotel", "MI_Meja")
GERAK = ("MI_Laguna", "MI_Bola_Dunia", "MI_Pesawat_Awan", "MI_Kapal")


def gabung(name, objs, local=False):
    """Satukan beberapa objek (dengan modifier) menjadi satu mesh multi-material."""
    bm, mats = bmesh.new(), []
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        n0, f0 = len(bm.verts), len(bm.faces)
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        if not local:
            for v in bm.verts[n0:]:
                v.co = o.matrix_world @ v.co
        idx = []
        for m in o.data.materials:
            if m not in mats:
                mats.append(m)
            idx.append(mats.index(m))
        for f in bm.faces[f0:]:
            f.material_index = idx[min(f.material_index, len(idx) - 1)]
        ev.to_mesh_clear()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    return bpy.data.objects.new(name, me)


def simpan(fname, objs):
    sc = bpy.data.scenes.new("ekspor_" + fname)
    for o in objs:
        sc.collection.objects.link(o)
    bpy.context.window.scene = sc
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, fname), export_format="GLB", use_active_scene=True,
                              export_normals=False, export_texcoords=False, export_animations=False, export_yup=True)
    print("EKSPOR", fname, os.path.getsize(os.path.join(OUT, fname)) // 1024, "KB",
          sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons), "segitiga", flush=True)


meshes = [o for o in src.objects if o.type == "MESH" and not o.name.startswith(SKIP)]
statis = [o for o in meshes if not o.name.startswith(GERAK) and not (o.matrix_world.translation.y < -6.6)]
papan = [gabung("Papan", statis)]
for n in GERAK:
    s = src.objects[n]
    o = gabung(n[3:], [s], local=True)
    o.matrix_world = s.matrix_world
    papan.append(o)
bidak = [gabung("Bidak_" + h, [src.objects["MI_Bidak_" + h]], True) for h in ("Singa", "Harimau", "Rubah", "Kelinci", "Panther")]
bidak.append(gabung("Alas", [src.objects["MI_Alas_Panther"]], True))
dadu = [gabung(f"Dadu_{k}", [src.objects[f"MI_Dadu_{k}"], src.objects[f"MI_Dadu_{k}_Titik"]], True) for k in (1, 2)]
simpan("papan.glb", papan)
simpan("bidak.glb", bidak)
simpan("dadu.glb", dadu)
shutil.copy(os.path.join(ROOT, "data", "permainan.json"), os.path.join(OUT, "permainan.json"))
