"""Builds the doll box and the dream house from code and renders stills.

    blender.exe -b --factory-startup -P blender/house.py -- [wide box house] [--samples N] [--scale PCT]

Stills go to blender/out/. blender/bake.py imports this file to build the same scene.
Everything is modelled here; nothing is downloaded. Sizes are in metres at toy
scale (the house is about 0.7 m wide when open).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
FONT_PATH = r"C:\Windows\Fonts\Montserrat-Black.ttf"  # OFL; falls back to Blender's font

# Palette: from her site and résumé.
INK, CREAM, MAG, LIME, WHITE = "15151b", "f4f1ed", "d027b6", "99ce27", "ffffff"
SKIN, HAIR = "9a6a4c", "1a1412"
GOLD, SILVER, BRONZE = "f2c14e", "cfd3d8", "d08a55"

# ponytail: counts typed here for the rough stills; read them from the data file
# (a JSON export of src/content.ts) before any words or counts ship in the scene.
MEDALS = [GOLD] * 4 + [SILVER] * 4 + [BRONZE]


def rgb(h):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), 1.0)


_mats = {}


def mat(h, rough=0.5, metal=0.0, emit=0.00, glass=False, coat=0.0):
    key = (h, rough, metal, emit, glass, coat)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f"m_{h}_{len(_mats)}")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(h)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = rgb(h)
        b.inputs["Emission Strength"].default_value = emit
    if glass:
        b.inputs["Transmission Weight"].default_value = 1.0
        b.inputs["IOR"].default_value = 1.15
    _mats[key] = m
    return m


def plastic(h):
    return mat(h, rough=0.32, coat=0.4)


def obj(name, bm, material, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, smooth=False, bevel=0.0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = loc, rot, parent
    me.materials.append(material)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
    if smooth and not bevel:
        mod = o.modifiers.new("split", "EDGE_SPLIT")
        mod.split_angle = math.radians(50)
    return o


def box(name, size, loc, material, parent=None, rot=(0, 0, 0), bevel=0.0015):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return obj(name, bm, material, loc, rot, parent, bevel=min(bevel, min(size) * 0.45))


def cyl(name, r, depth, loc, material, parent=None, rot=(0, 0, 0), r2=None, seg=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    return obj(name, bm, material, loc, rot, parent, smooth=True)


def ball(name, r, loc, material, parent=None, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r)
    o = obj(name, bm, material, loc, parent=parent, smooth=True)
    o.scale = scale
    return o


def disc(name, pts, loc, material, parent=None, rot=(math.radians(90), 0, 0)):
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
    return obj(name, bm, material, loc, rot, parent)


_font = None


def text(name, body, size, loc, material, parent=None, rot=(math.radians(90), 0, 0), align="CENTER", extrude=0.0006):
    global _font
    if _font is None:
        try:
            _font = bpy.data.fonts.load(FONT_PATH)
        except Exception:
            _font = bpy.data.fonts[0] if bpy.data.fonts else False
    cu = bpy.data.curves.new(name, "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = body, size, align, "CENTER", extrude
    if _font:
        cu.font = _font
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = loc, rot, parent
    cu.materials.append(material)
    o["is_text"] = True
    o["flat"] = list(material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value)[:3]
    return o


def empty(name, loc=(0, 0, 0), rz=0.0, parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = loc, (0, 0, rz), parent
    return o


def mark(P, loc, r):
    """Her mark: a magenta sun with an eye. Faces -Y."""
    n = 12
    pts = [((r if i % 2 == 0 else r * 0.66) * math.cos(i * math.pi / n), (r if i % 2 == 0 else r * 0.66) * math.sin(i * math.pi / n)) for i in range(2 * n)]
    x, y, z = loc
    disc("mark_sun", pts, (x, y, z), mat(MAG, 0.4), P)
    eye = [(r * 0.5 * math.cos(a), r * 0.27 * math.sin(a)) for a in [i * math.tau / 32 for i in range(32)]]
    disc("mark_eye", eye, (x, y - 0.0006, z), mat(WHITE, 0.4), P)
    pupil = [(r * 0.2 * math.cos(a), r * 0.2 * math.sin(a)) for a in [i * math.tau / 24 for i in range(24)]]
    disc("mark_pupil", pupil, (x, y - 0.0012, z), mat("000000", 0.3), P)


def medal(P, loc, color, r=0.013):
    x, y, z = loc
    box("ribbon", (r * 0.9, 0.002, r * 1.6), (x, y, z + r * 1.5), plastic(MAG), P, bevel=0)
    cyl("medal", r, 0.004, (x, y, z), mat(color, 0.25, metal=1.0), P, rot=(math.radians(90), 0, 0))
    cyl("medal_in", r * 0.62, 0.005, (x, y, z), mat(color, 0.45, metal=1.0), P, rot=(math.radians(90), 0, 0))


def cup(P, loc, color, h=0.05):
    x, y, z = loc
    m = mat(color, 0.2, metal=1.0)
    box("cup_base", (h * 0.5, h * 0.5, h * 0.18), (x, y, z + h * 0.09), plastic(INK), P)
    cyl("cup_stem", h * 0.06, h * 0.3, (x, y, z + h * 0.33), m, P)
    cyl("cup_bowl", h * 0.1, h * 0.5, (x, y, z + h * 0.72), m, P, r2=h * 0.3)


# ---------------------------------------------------------------- the doll

def doll(P, base, h=0.25):
    """A stylised Justine: dark curly hair with a centre part, black top."""
    x, y, z = base
    skin, hair, black = mat(SKIN, 0.55), mat(HAIR, 0.8), plastic("0d0d10")
    u = h / 0.25
    for sx in (-1, 1):
        cyl("leg", 0.008 * u, 0.1 * u, (x + sx * 0.013 * u, y, z + 0.06 * u), skin, P)
        box("shoe", (0.016 * u, 0.03 * u, 0.012 * u), (x + sx * 0.013 * u, y - 0.004 * u, z + 0.006 * u), plastic(MAG), P, bevel=0.004)
        cyl("arm", 0.0065 * u, 0.085 * u, (x + sx * 0.04 * u, y, z + 0.155 * u), skin, P, rot=(0, sx * math.radians(14), 0))
        ball("hand", 0.008 * u, (x + sx * 0.05 * u, y, z + 0.113 * u), skin, P)
        ball("sleeve", 0.012 * u, (x + sx * 0.031 * u, y, z + 0.19 * u), black, P)
    cyl("skirt", 0.04 * u, 0.06 * u, (x, y, z + 0.115 * u), plastic(MAG), P, r2=0.022 * u)
    cyl("top", 0.022 * u, 0.06 * u, (x, y, z + 0.17 * u), black, P, r2=0.028 * u)
    cyl("neck", 0.007 * u, 0.02 * u, (x, y, z + 0.207 * u), skin, P)
    hz = z + 0.232 * u
    ball("head", 0.026 * u, (x, y, hz), skin, P, scale=(1, 0.95, 1.08))
    for sx in (-1, 1):
        ball("eye", 0.0032 * u, (x + sx * 0.0095 * u, y - 0.0235 * u, hz + 0.002 * u), mat("120c0a", 0.2), P)
        ball("cheek", 0.005 * u, (x + sx * 0.015 * u, y - 0.02 * u, hz - 0.007 * u), mat("c9705f", 0.6), P, scale=(1, 0.4, 0.7))
        # hair: two swept halves either side of the part, then curls behind
        ball("hair_side", 0.021 * u, (x + sx * 0.012 * u, y + 0.004 * u, hz + 0.012 * u), hair, P, scale=(1, 1.1, 0.95))
        for i, (dx, dy, dz, r) in enumerate([(0.026, 0.012, 0.0, 0.014), (0.03, 0.018, -0.016, 0.015), (0.024, 0.024, -0.032, 0.014), (0.012, 0.03, 0.006, 0.016), (0.014, 0.034, -0.02, 0.016)]):
            ball(f"curl{i}", r * u, (x + sx * dx * u, y + dy * u, hz + dz * u), hair, P)
    ball("hair_back", 0.024 * u, (x, y + 0.016 * u, hz + 0.004 * u), hair, P)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=16, radius1=0.008 * u, radius2=0.008 * u, depth=0.002 * u)
    obj("smile", bm, mat("5a2a22", 0.5), (x, y - 0.0245 * u, hz - 0.01 * u), (math.radians(90), 0, 0), P).scale = (1, 0.35, 1)


def doll_box(name, loc, rz):
    """A fashion-doll box: card frame, clear window, the doll and her things inside."""
    P = empty(name, loc, rz)
    W, D, H, T = 0.21, 0.075, 0.36, 0.004
    card, pink = mat(CREAM, 0.6), mat(INK, 0.45, coat=0.3)
    box("back", (W, T, H), (0, D / 2, H / 2), card, P)
    box("inner", (W - 2 * T, 0.001, H - 2 * T), (0, D / 2 - T, H / 2), mat(CREAM, 0.7), P, bevel=0)
    for sx in (-1, 1):
        box("side", (T, D, H), (sx * (W / 2 - T / 2), 0, H / 2), pink, P)
        box("frame_side", (0.016, T, H), (sx * (W / 2 - 0.008), -D / 2, H / 2), pink, P)
    box("bottom", (W, D, T), (0, 0, T / 2), pink, P)
    box("top", (W, D, T), (0, 0, H - T / 2), pink, P)
    box("band_top", (W, T, 0.07), (0, -D / 2, H - 0.035), pink, P)
    box("band_bottom", (W, T, 0.085), (0, -D / 2, 0.0425), pink, P)
    box("window", (W - 0.03, 0.0008, H - 0.155), (0, -D / 2 + 0.001, 0.085 + (H - 0.155) / 2), mat(WHITE, 0.02, glass=True), P, bevel=0)
    box("hang_tab", (0.07, T, 0.035), (0, D / 2, H + 0.0175), card, P)
    f = -D / 2 - T / 2 - 0.0004
    text("name1", "JUSTINE", 0.03, (0, f, H - 0.022), mat(WHITE, 0.5), P)
    text("name2", "RODRIGUEZ", 0.0225, (0, f, H - 0.05), mat(WHITE, 0.5), P)
    box("role_pill", (0.16, 0.002, 0.026), (0, f + 0.0006, 0.062), mat(MAG, 0.4), P, bevel=0.012)
    text("role", "COPYWRITER", 0.015, (0, f - 0.001, 0.062), mat(WHITE, 0.5), P)
    text("inc", "INCLUDES", 0.0075, (-0.062, f, 0.04), mat(LIME, 0.5, emit=0.10), P)
    for i, c in enumerate(MEDALS):
        cyl("inc_medal", 0.0065, 0.002, (-0.085 + i * 0.0165, f, 0.021), mat(c, 0.25, metal=1.0), P, rot=(math.radians(90), 0, 0))
    mark(P, (0.08, f, 0.03), 0.014)
    doll(P, (-0.018, 0.012, 0.012), h=0.25)
    # her things, held to the backing card like doll accessories
    jx, jz = 0.062, 0.2
    box("journal", (0.04, 0.008, 0.055), (jx, D / 2 - 0.01, jz), plastic(LIME), P, rot=(0, math.radians(-8), 0), bevel=0.003)
    box("journal_band", (0.005, 0.009, 0.055), (jx + 0.011, D / 2 - 0.0105, jz - 0.002), plastic(INK), P, rot=(0, math.radians(-8), 0), bevel=0)
    cyl("pencil", 0.0035, 0.085, (jx + 0.004, D / 2 - 0.012, 0.115), plastic(GOLD), P, rot=(0, math.radians(20), 0), seg=6)
    cyl("pencil_tip", 0.0035, 0.01, (jx + 0.004 + math.sin(math.radians(20)) * 0.0475, D / 2 - 0.012, 0.115 + math.cos(math.radians(20)) * 0.0475), plastic(INK), P, rot=(0, math.radians(20), 0), r2=0.0003, seg=6)
    medal(P, (jx, D / 2 - 0.012, 0.045), GOLD, r=0.015)
    return P


# ---------------------------------------------------------------- the house

W, D, H, A, T = 0.36, 0.17, 0.5, 0.2, 0.008  # half width, depth, eaves height, attic height, wall


def room_art_of_waiting(P, s, z):
    """A street ad display and a row of waiting-room chairs."""
    x = s * 0.1
    box("mupi_post", (0.016, 0.012, 0.03), (x, -0.07, z + 0.015), plastic(SILVER), P)
    box("mupi_base", (0.05, 0.03, 0.006), (x, -0.07, z + 0.003), plastic(SILVER), P)
    box("mupi", (0.072, 0.014, 0.12), (x, -0.07, z + 0.09), plastic(SILVER), P, bevel=0.005)
    box("mupi_screen", (0.06, 0.002, 0.105), (x, -0.078, z + 0.09), mat("fff6e6", 0.3, emit=0.77), P, bevel=0)
    for i in range(3):
        cx = s * (0.2 + i * 0.045)
        c = plastic([MAG, LIME, CREAM][i])
        box("seat", (0.034, 0.034, 0.005), (cx, -0.05, z + 0.03), c, P, bevel=0.002)
        box("chair_back", (0.034, 0.005, 0.04), (cx, -0.035, z + 0.052), c, P, bevel=0.002)
        for lx in (-1, 1):
            box("chair_leg", (0.004, 0.03, 0.03), (cx + lx * 0.014, -0.05, z + 0.015), plastic(INK), P, bevel=0)


def room_trophies(P, s, z):
    """Every medal and trophy she has won, on two shelves."""
    for k, sz in enumerate((0.07, 0.155)):
        box("shelf", (0.28, 0.05, 0.006), (s * W / 2, -0.03, z + sz), plastic(WHITE), P)
    for i, c in enumerate([GOLD, GOLD, GOLD, GOLD]):
        cup(P, (s * (0.075 + i * 0.07), -0.035, z + 0.158), c, h=0.055)
    for i, c in enumerate([SILVER] * 4 + [BRONZE]):
        medal(P, (s * (0.07 + i * 0.055), -0.045, z + 0.1), c)
    box("plinth", (0.07, 0.07, 0.03), (s * W / 2, -0.1, z + 0.015), plastic(MAG), P)
    cup(P, (s * W / 2, -0.1, z + 0.03), GOLD, h=0.085)


def room_love_language(P, s, z):
    """A big toy phone showing two-player flashcards, and hearts."""
    x = s * 0.15
    lean = math.radians(-10)
    box("phone", (0.085, 0.012, 0.16), (x, -0.06, z + 0.085), plastic("3a3a44"), P, rot=(lean, 0, 0), bevel=0.006)
    box("phone_screen", (0.073, 0.002, 0.145), (x, -0.067, z + 0.086), mat("8fe01f", 0.3, emit=0.56), P, rot=(lean, 0, 0), bevel=0)
    for k, (dz, c) in enumerate(((0.035, "d7f7ff"), (-0.035, "ffe1e1"))):
        box("card", (0.058, 0.002, 0.055), (x, -0.0685 + dz * 0.17, z + 0.086 + dz), mat(c, 0.4, emit=0.42), P, rot=(lean, 0, 0), bevel=0)
    for i, (dx, dz, r) in enumerate(((0.1, 0.16, 0.016), (0.135, 0.11, 0.011), (0.105, 0.06, 0.008), (-0.085, 0.13, 0.012))):
        ball("heart_bubble", r, (x + s * dx, -0.05, z + dz), mat(WHITE, 0.3), P)
        ball("heart", r * 0.55, (x + s * dx, -0.05 - r * 0.7, z + dz), mat("ff4b4b", 0.3), P)
    box("rug", (0.2, 0.1, 0.002), (s * W / 2, -0.085, z + 0.001), plastic(LIME), P, bevel=0)


def room_factory(P, s, z):
    """A small machine that makes emotions, with a screen for the film."""
    x = s * 0.2
    coral = plastic("d45d68")
    box("machine", (0.17, 0.08, 0.1), (x, -0.06, z + 0.05), coral, P, bevel=0.006)
    box("tv_frame", (0.085, 0.006, 0.065), (x - s * 0.03, -0.102, z + 0.055), plastic(INK), P, bevel=0.003)
    box("tv", (0.075, 0.002, 0.055), (x - s * 0.03, -0.106, z + 0.055), mat("ee8f98", 0.3, emit=0.63), P, bevel=0)
    ball("face", 0.02, (x - s * 0.03, -0.107, z + 0.052), mat("e9bca6", 0.5, emit=0.21), P, scale=(1, 0.08, 1))
    ball("face_hair", 0.021, (x - s * 0.03, -0.1065, z + 0.062), mat("3a3a3a", 0.6), P, scale=(1.05, 0.08, 0.7))
    for i, c in enumerate((LIME, GOLD, MAG)):
        cyl("dial", 0.008, 0.006, (x + s * (0.035 + i * 0.0), -0.101, z + 0.08 - i * 0.025), plastic(c), P, rot=(math.radians(90), 0, 0))
    for i, hgt in enumerate((0.07, 0.045)):
        cx = x + s * (0.02 + i * 0.04)
        cyl("chimney", 0.011, hgt, (cx, -0.045, z + 0.1 + hgt / 2), plastic(CREAM), P)
        for j in range(3):
            ball("puff", 0.011 + j * 0.004, (cx + s * j * 0.008, -0.045, z + 0.115 + hgt + j * 0.022), mat(WHITE, 0.9), P)
    box("belt", (0.14, 0.03, 0.012), (s * 0.07, -0.11, z + 0.02), plastic(INK), P, bevel=0.004)
    for i, c in enumerate(("ffd23f", "5aa9ff", "ff4b4b", "99ce27")):
        ball("emotion", 0.011, (s * (0.02 + i * 0.033), -0.11, z + 0.037), plastic(c), P)


def attic_desk(P, s, z):
    """Where she writes: journal, pencil, lamp."""
    x = s * 0.12
    box("desk_top", (0.12, 0.06, 0.006), (x, -0.06, z + 0.055), plastic(WHITE), P)
    for lx in (-1, 1):
        box("desk_leg", (0.006, 0.05, 0.052), (x + lx * 0.052, -0.06, z + 0.026), plastic(MAG), P, bevel=0)
    box("desk_journal", (0.04, 0.03, 0.006), (x - 0.02, -0.062, z + 0.061), plastic(LIME), P, rot=(0, 0, 0.3), bevel=0.002)
    cyl("desk_pencil", 0.0025, 0.04, (x + 0.025, -0.07, z + 0.061), plastic(GOLD), P, rot=(math.radians(90), 0, 0.9), seg=6)
    cyl("lamp_stem", 0.0025, 0.04, (x + 0.045, -0.045, z + 0.078), plastic(INK), P)
    cyl("lamp_shade", 0.016, 0.02, (x + 0.045, -0.045, z + 0.105), mat("ffe6a8", 0.4, emit=0.88), P, r2=0.008)
    box("stool", (0.035, 0.035, 0.03), (x, -0.11, z + 0.015), plastic(MAG), P, bevel=0.006)


def quad(name, P, center, hw, hh, rot=(0, 0, 0)):
    """A bare rectangle with 0-1 UVs, facing -Y. The page draws on it."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)], [], [(0, 1, 2, 3)])
    layer = me.uv_layers.new()
    for loop, co in zip(layer.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = co
    me.materials.append(mat("101014", 0.5))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = center, rot, P
    return o


def half(name, s, theta):
    """One half of the clamshell. s = +1 right, -1 left. Hinge at the local origin."""
    P = empty(name, (0, 0, 0), -s * theta)
    wall, trim = plastic(CREAM), plastic(WHITE)
    papers = {(-1, 0): "dff0b8", (-1, 1): "f3d9d2", (1, 0): "e4e1ee", (1, 1): "2a2a34"}
    box("lawn", (W + 0.03, D + 0.1, 0.012), (s * W / 2, -D / 2 - 0.035, -0.006), plastic(LIME), P, bevel=0.005)
    box("back", (W, T, H), (s * W / 2, T / 2, H / 2), wall, P)
    box("side", (T, D, H), (s * (W - T / 2), -D / 2, H / 2), wall, P)
    for k, z in enumerate((T / 2, H / 2, H - T / 2)):
        box("floor", (W, D, T), (s * W / 2, -D / 2, z), trim, P)
        box("floor_lip", (W, 0.006, 0.014), (s * W / 2, -D - 0.003, z), plastic(INK), P, bevel=0.002)
    for lvl in (0, 1):
        z0 = T + lvl * (H / 2 - T / 2)
        box("paper", (W - T, 0.001, H / 2 - 1.5 * T), (s * (W - T) / 2, -0.0006, z0 + (H / 2 - 1.5 * T) / 2), mat(papers[(s, lvl)], 0.7), P, bevel=0)
    wx = s * (W - 0.07)  # a window on the upper back wall: a frame and a pane of evening light
    box("win_frame", (0.07, 0.006, 0.09), (wx, -0.003, H * 0.75 + 0.02), trim, P, bevel=0.002)
    box("win_pane", (0.058, 0.002, 0.078), (wx, -0.0065, H * 0.75 + 0.02), mat("bfe3ff", 0.2, emit=0.42), P, bevel=0)
    box("win_bar", (0.004, 0.003, 0.078), (wx, -0.008, H * 0.75 + 0.02), trim, P, bevel=0)
    bm = bmesh.new()  # attic: a triangle of wall under a sloping roof, peak at the hinge
    bm.faces.new([bm.verts.new(p) for p in ((0, 0, H), (s * W, 0, H), (0, 0, H + A))][:: s])
    obj("attic_wall", bm, mat("efe6d6" if s < 0 else CREAM, 0.7), parent=P)
    L, phi = math.hypot(W, A), math.atan2(A, W)
    box("roof", (L + 0.05, D + 0.03, 0.012), (s * W / 2, -D / 2, H + A / 2 + 0.008), plastic(INK), P, rot=(0, s * phi, 0), bevel=0.004)
    for i in range(7):  # scalloped trim along the front edge of the roof
        f = (i + 0.5) / 7
        ball("scallop", 0.016, (s * W * f, -D - 0.012, H + A * (1 - f) + 0.004), plastic(MAG), P, scale=(1, 0.35, 1))
    return P


THETA = math.radians(14)  # how far each half is folded toward the viewer when the house is open
BOX_AT, BOX_RZ = (-0.6, -0.3, 0), math.radians(-16)
ANCHORS = {}


def house():
    """Builds the open house and the doll box, and fills ANCHORS for the page."""
    L, R = half("half_left", -1, THETA), half("half_right", 1, THETA)
    up = H / 2 + T / 2
    room_love_language(L, -1, T)
    room_factory(L, -1, up)
    attic_desk(L, -1, H)
    room_art_of_waiting(R, 1, T)
    room_trophies(R, 1, up)
    mark(R, (0.1, -0.001, H + 0.075), 0.045)
    box("chimney", (0.05, 0.05, 0.1), (0.24, -D / 2, H + 0.13), plastic(CREAM), R, bevel=0.004)
    cyl("hinge", 0.008, H + A, (0, 0.006, (H + A) / 2), plastic(WHITE), None)
    box("mail_post", (0.01, 0.01, 0.07), (0.3, -D - 0.06, 0.035), plastic(WHITE), R, bevel=0)
    box("mailbox", (0.05, 0.03, 0.03), (0.3, -D - 0.06, 0.085), plastic(MAG), R, bevel=0.008)
    box("mail_flag", (0.004, 0.02, 0.03), (0.327, -D - 0.06, 0.1), plastic(LIME), R, bevel=0)
    B = doll_box("doll_box", BOX_AT, BOX_RZ)

    # Rectangles the page draws her work on. Each sits just in front of a lit screen.
    lean = math.radians(-10)
    quad("screen_art-of-waiting", R, (0.1, -0.0795, T + 0.09), 0.03, 0.0525)
    quad("screen_love-language-lessons", L, (-0.15, -0.0712, T + 0.086), 0.0365, 0.0725, rot=(lean, 0, 0))
    quad("screen_factory-of-emotions", L, (-0.2 + 0.03, -0.1075, up + 0.055), 0.0375, 0.0275)

    bpy.context.view_layer.update()

    def at(P, p):
        return [round(v, 4) for v in P.matrix_world @ Vector(p)]

    def facing(P, tilt=0.14):
        return [round(v, 4) for v in (P.matrix_world.to_3x3() @ Vector((0, -1, tilt))).normalized()]

    def item(P, p, w, h, half_name, tilt=0.14):
        return {"center": at(P, p), "dir": facing(P, tilt), "w": w, "h": h, "half": half_name}

    ANCHORS.clear()
    ANCHORS.update({
        "theta": THETA,
        "items": {
            "about": item(B, (0, -0.04, 0.19), 0.3, 0.44, None, 0.05),
            "awards": item(R, (W / 2, -D / 2, up + 0.115), 0.42, 0.28, "half_right"),
            "art-of-waiting": item(R, (W / 2, -D / 2, T + 0.105), 0.42, 0.28, "half_right"),
            "love-language-lessons": item(L, (-W / 2, -D / 2, T + 0.105), 0.42, 0.28, "half_left"),
            "factory-of-emotions": item(L, (-W / 2, -D / 2, up + 0.105), 0.42, 0.28, "half_left"),
            "experience": item(L, (-0.12, -D / 2, H + 0.07), 0.3, 0.2, "half_left"),
            "contact": item(R, (0.3, -D - 0.06, 0.07), 0.26, 0.2, "half_right", 0.3),
        },
        "shots": {
            "aisle": {"center": [-0.1, 0, 0.36], "dir": [0, -0.985, 0.17], "w": 3.4, "h": 1.7},
            "wide": {"center": [-0.1, -0.05, 0.36], "dir": [0, -0.99, 0.13], "w": 1.8, "h": 0.92},
            "box": {"center": at(B, (0, -0.04, 0.19)), "dir": facing(B, 0.08), "w": 0.42, "h": 0.5},
            "house": {"center": [0.0, -0.1, 0.36], "dir": [0, -0.99, 0.13], "w": 0.86, "h": 0.8},
        },
        "dust": {"center": [-0.05, -0.25, 0.45], "size": [1.6, 0.9, 0.9]},
    })
    return L, R


def lights():
    area("key", (-0.9, -1.6, 1.5), (0, 0, 0.3), 52, "fff1dc", 1.2)
    area("fill", (1.4, -1.2, 0.6), (0, 0, 0.3), 14, "ffd9f6", 1.5)
    area("rim", (0.6, 1.0, 1.2), (0, 0, 0.4), 36, MAG, 0.8)



# ---------------------------------------------------------------- stage and camera

def area(name, loc, target, watts, color=WHITE, size=1.0):
    li = bpy.data.lights.new(name, "AREA")
    li.energy, li.size, li.color = watts, size, rgb(color)[:3]
    o = bpy.data.objects.new(name, li)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def stage(floor, sky, sky_strength):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12)
    obj("floor", bm, mat(floor, 0.35, coat=0.3), (0, 0, -0.012))
    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = rgb(sky)
    bg.inputs["Strength"].default_value = sky_strength
    bpy.context.scene.world = world


def camera(loc, target, lens, focus=None, fstop=2.8):
    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.clip_start, cam.clip_end = lens, 0.01, 50
    if focus:
        cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, (Vector(focus) - Vector(loc)).length, fstop
    o = bpy.data.objects.new("cam", cam)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o


def compose(name):
    """The chosen composition: on the shelf at night, the toys lit like a shop window."""
    stage(INK, INK, 0.25)
    house()
    lights()
    if name == "wide":
        camera((0.0, -2.15, 0.62), (-0.08, 0, 0.33), 50)
    elif name == "box":
        camera((-0.75, -0.95, 0.24), (-0.6, -0.3, 0.19), 50)
    else:  # house
        camera((0.05, -1.3, 0.5), (0.02, 0, 0.36), 50)


def render(name, samples, scale):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    global _font
    _font = None
    compose(name)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                print("render device:", kind)
                break
        except Exception:
            pass
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1600, 900, scale
    sc.render.image_settings.file_format = "PNG"
    os.makedirs(OUT, exist_ok=True)
    sc.render.filepath = os.path.join(OUT, f"still-{name}.png")
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath)


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    samples, scale, names = 96, 100, []
    it = iter(args)
    for a in it:
        if a == "--samples":
            samples = int(next(it))
        elif a == "--scale":
            scale = int(next(it))
        else:
            names.append(a)
    for n in names or ["wide", "box", "house"]:
        render(n, samples, scale)


if __name__ == "__main__":
    main()
