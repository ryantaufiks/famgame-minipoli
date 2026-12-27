"""Blender -b file.blend --python render.py -- <folder> <skala%> <sampel> [kamera ...]"""
import bpy, sys
out, pct, spp, *names = sys.argv[sys.argv.index("--") + 1:]
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "METAL"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "METAL"
jobs = [(o.name.split("Kamera_")[1], sc, o) for sc in bpy.data.scenes for o in sc.objects if o.type == "CAMERA" and "Kamera_" in o.name]
for n, sc, o in sorted(jobs, key=lambda j: j[0]):
    if names and n[:2] not in names:
        continue
    sc.render.resolution_percentage, sc.cycles.samples = int(pct), int(spp)
    sc.render.image_settings.file_format = "PNG"
    sc.camera = o
    for x in sc.objects:                    # balon nama selalu menghadap kamera aktif
        if "Hadap Kamera" in x.constraints:
            x.constraints["Hadap Kamera"].target = o
    if n[:2] <= "06":
        sc.render.resolution_x, sc.render.resolution_y = (1600, 1600) if n[:2] == "02" else (1920, 1080)
    sc.render.filepath = f"{out}/{n}.png"
    bpy.ops.render.render(write_still=True, scene=sc.name)
    print("SELESAI", n, flush=True)
