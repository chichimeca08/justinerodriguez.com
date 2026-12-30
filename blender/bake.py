"""Bake the scene's lighting into textures and export it for the browser.

    blender.exe -b --factory-startup -P blender/bake.py -- [--samples N] [--quick]

Writes public/scene/house.glb. Everything in it is unlit: the textures already
hold the light, so Three.js just shows them. Lettering is exported as
flat-coloured geometry so it stays sharp.

One mesh per group:
    static                    the hinge                               atlas A
    half_left, half_right     each half of the house and its rooms    atlas A
    puffs                     chimney smoke (it moves)                atlas A
    box                       the doll box and the doll               atlas B
    shelf                     the wooden shelf                        atlas S
    wall                      the wall behind; the page fades its edges into the dark   atlas W
    glass                     the box window; the page makes it clear
    screen_<project id>       bare rectangles; the page draws on them

Also writes src/scene/anchors.json: where the page's cameras and markers go.
Positions are never typed by hand anywhere else.
"""
import json
import math
import os
import sys

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import house  # noqa: E402

ROOT = os.path.dirname(HERE)
TEX = os.path.join(HERE, "out", "bake")
GLB = os.path.join(ROOT, "public", "scene", "house.glb")
ANCHOR_FILE = os.path.join(ROOT, "src", "scene", "anchors.json")

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
QUICK = "--quick" in args
SAMPLES = int(args[args.index("--samples") + 1]) if "--samples" in args else (48 if QUICK else 256)
SIZE = {"A": 2048 if QUICK else 4096, "B": 1024 if QUICK else 2048, "S": 512 if QUICK else 1024, "W": 256 if QUICK else 512}


def log(*a):
    print("[bake]", *a, flush=True)


def select(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def prepare():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    house.stage(house.INK, 0.2)
    house.house()
    house.lights()
    scene = bpy.context.scene

    # Which exported mesh each object ends up in: by its top parent, with a few exceptions.
    roots = {"half_left": "half_left", "half_right": "half_right", "doll_box": "box"}
    for o in scene.objects:
        if o.type not in {"MESH", "FONT"}:
            continue
        top = o
        while top.parent:
            top = top.parent
        g = roots.get(top.name, "static")
        if o.name.startswith("screen_"):
            g = o.name
        elif o.name.split(".")[0] == "window":
            g = "glass"
        elif o.name.split(".")[0] == "puff":
            g = "puffs"
        elif o.name in ("shelf", "wall"):
            g = o.name
        o["group"] = g
        if o.type == "FONT":
            o.data.resolution_u = 3

    # Real meshes everywhere, in world coordinates: text becomes geometry, parents and transforms are applied.
    meshes = [o for o in scene.objects if o.type in {"MESH", "FONT"}]
    select(meshes)
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.convert(target="MESH")
    for o in [o for o in scene.objects if o.type == "EMPTY"]:
        bpy.data.objects.remove(o, do_unlink=True)
    select([o for o in scene.objects if o.type == "MESH"])
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                scene.cycles.device = "GPU"
                break
        except Exception as e:
            print("gpu setup:", kind, e)
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88


def bake(atlas, objs, gids):
    """Join objs into one mesh, unwrap it into one atlas and bake combined light into it.
    Each face remembers its group in the "gid" attribute so the groups can be split apart again."""
    scene = bpy.context.scene
    size = SIZE[atlas]
    img = bpy.data.images.new(f"atlas_{atlas}", size, size, float_buffer=True, alpha=False)
    for o in objs:
        attr = o.data.attributes.new("gid", "INT", "FACE")
        attr.data.foreach_set("value", [gids[o["group"]]] * len(o.data.polygons))
    select(objs)
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = f"atlas_{atlas}"
    uv = o.data.uv_layers.new(name="bake")
    o.data.uv_layers.active = uv
    log(f"atlas {atlas}: joined {len(objs)} objects, {len(o.data.polygons)} faces; unwrapping")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
    bpy.ops.object.mode_set(mode="OBJECT")
    for m in {sl.material for sl in o.material_slots if sl.material}:
        nt = m.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
    select([o])
    log(f"atlas {atlas}: baking at {size}px, {SAMPLES} samples")
    bpy.ops.object.bake(type="COMBINED", margin=6, use_clear=True)
    path = os.path.join(TEX, f"atlas_{atlas}.jpg")
    img.save_render(path, scene=scene)
    edge = None
    if atlas == "W":  # the colour the wall fades to at its far corners, for the page's background
        px = img.pixels[:]
        acc, n = [0.0, 0.0, 0.0], 0
        poly = o.data.polygons[0]
        uvs = [o.data.uv_layers["bake"].data[i].uv for i in poly.loop_indices]
        mid = sum((u for u in uvs), uvs[0] * 0) / len(uvs)
        for u in uvs:
            q = u + (mid - u) * 0.04
            i = (min(size - 1, int(q.y * size)) * size + min(size - 1, int(q.x * size))) * 4
            for k in range(3):
                acc[k] += px[i + k]
            n += 1
        edge = [round(max(0.0, c / n), 5) for c in acc]
    log(f"atlas {atlas}: saved")
    return o, path, edge


def split(obj, gids):
    """Undo the join: one object per group."""
    for name, gid in gids.items():
        select([obj])
        bpy.ops.object.mode_set(mode="EDIT")
        bm = bmesh.from_edit_mesh(obj.data)
        layer = bm.faces.layers.int["gid"]
        hit = 0
        for f in bm.faces:
            f.select_set(f[layer] == gid)
            hit += f[layer] == gid
        bm.select_flush_mode()
        bmesh.update_edit_mesh(obj.data)
        if hit == 0 or hit == len(bm.faces):
            bpy.ops.object.mode_set(mode="OBJECT")
            if hit:
                obj["group"] = name
            continue
        before = set(bpy.context.scene.objects)
        bpy.ops.mesh.separate(type="SELECTED")
        bpy.ops.object.mode_set(mode="OBJECT")
        (set(bpy.context.scene.objects) - before).pop()["group"] = name


def flat(name, color, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = 1.0
    return m


def baked_material(atlas, path):
    m = bpy.data.materials.new(f"baked_{atlas}")
    m.use_nodes = True
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path)
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 1.0
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    return m


def main():
    os.makedirs(TEX, exist_ok=True)
    os.makedirs(os.path.dirname(GLB), exist_ok=True)
    os.makedirs(os.path.dirname(ANCHOR_FILE), exist_ok=True)
    prepare()
    scene = bpy.context.scene
    all_meshes = [o for o in scene.objects if o.type == "MESH"]
    unbaked = lambda o: o.get("is_text") or o["group"] == "glass" or o["group"].startswith("screen_")
    for o in all_meshes:  # the window and the page's rectangles must not shade the bake
        if o["group"] == "glass" or o["group"].startswith("screen_"):
            o.hide_render = True
    atlases = {
        "A": [o for o in all_meshes if not unbaked(o) and o["group"] not in ("box", "shelf", "wall")],
        "B": [o for o in all_meshes if not unbaked(o) and o["group"] == "box"],
        "S": [o for o in all_meshes if o["group"] == "shelf"],
        "W": [o for o in all_meshes if o["group"] == "wall"],
    }
    bg = [0, 0, 0]
    moving = ("half_left", "half_right", "puffs", "static")
    for a, objs in atlases.items():
        gids = {g: i for i, g in enumerate(sorted({o["group"] for o in objs}))}
        # The house swings on its hinge, so its shadow cannot be painted onto the shelf:
        # the page draws a soft one that moves with it. Keep the house out of the shelf bake.
        for o in scene.objects:
            if o.type == "MESH" and o.get("group") in moving:
                o.hide_render = a == "S"
        joined, path, edge = bake(a, objs, gids)
        if edge:
            bg = edge
        for layer in [l for l in joined.data.uv_layers if l.name != "bake"]:
            joined.data.uv_layers.remove(layer)
        joined.data.materials.clear()
        joined.data.materials.append(baked_material(a, path))
        for p in joined.data.polygons:
            p.material_index = 0
        split(joined, gids)

    inks = {}
    for o in scene.objects:
        if o.type != "MESH":
            continue
        if o.get("is_text"):
            color = tuple(round(c, 3) for c in o["flat"])
            key = "flat_" + "_".join(str(c) for c in color)
            inks.setdefault(key, flat(key, color))
            o.data.materials.clear()
            o.data.materials.append(inks[key])
        elif o["group"] == "glass":
            o.hide_render = False
            o.data.materials.clear()
            o.data.materials.append(inks.setdefault("glass", flat("glass", (1, 1, 1))))
        elif o["group"].startswith("screen_"):
            o.hide_render = False

    names = sorted({o["group"] for o in scene.objects if o.type == "MESH"})
    exported = []
    for g in names:
        objs = [o for o in scene.objects if o.type == "MESH" and o.get("group") == g]
        objs.sort(key=lambda o: bool(o.get("is_text")))
        select(objs)
        if len(objs) > 1:
            bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = o.data.name = g
        exported.append(o)

    # Positions for the page, in three.js axes: Blender (x, y, z) is three (x, z, -y).
    def three(v):
        return [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]

    def conv(d):
        return {k: (three(v) if k in ("center", "dir") else v) for k, v in d.items()}

    A = house.ANCHORS
    sx, sy, sz = A["dust"]["size"]
    data = {
        "theta": round(A["theta"], 4),
        "bg": bg,
        "items": {k: conv(v) for k, v in A["items"].items()},
        "shots": {k: conv(v) for k, v in A["shots"].items()},
        "dust": {"center": three(A["dust"]["center"]), "size": [sx, sz, sy]},
    }
    with open(ANCHOR_FILE, "w") as fh:
        json.dump(data, fh, indent=1)
        fh.write("\n")
    log("anchors written")

    select(exported)
    bpy.ops.export_scene.gltf(
        filepath=GLB, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
        export_normals=False, export_cameras=False, export_lights=False, export_extras=False,
        export_image_format="AUTO", export_jpeg_quality=88,
    )
    tris = sum(len(p.vertices) - 2 for o in exported for p in o.data.polygons)
    log("exported", [o.name for o in exported], "triangles:", tris)
    log("glb bytes:", os.path.getsize(GLB))


main()
