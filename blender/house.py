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
LILAC, MINT, BUTTER, SKY, BLUSH, CORAL, PLUM, WOOD = "cdb8f5", "9fe3d0", "ffe38a", "8fc8ff", "ffc4dd", "e2616d", "2a1630", "5a3a26"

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
        mod.width, mod.segments, mod.limit_method = bevel, 2, "ANGLE"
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


def cyl(name, r, depth, loc, material, parent=None, rot=(0, 0, 0), r2=None, seg=20):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    return obj(name, bm, material, loc, rot, parent, smooth=True)


def ball(name, r, loc, material, parent=None, scale=(1, 1, 1)):
    bm = bmesh.new()
    # small things get fewer faces: the browser has to download every one
    u, v = (10, 6) if r < 0.008 else (16, 9) if r < 0.02 else (24, 13)
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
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


def metal(h):
    # Half metal: a baked texture cannot hold a mirror, so let the colour show.
    return mat(h, rough=0.28, metal=0.55, coat=0.3)


def limb(name, a, b, r, material, P, r2=None):
    """A cylinder from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    return cyl(name, r, d.length, tuple((a + b) / 2), material, P, rot=tuple(Vector((0, 0, 1)).rotation_difference(d).to_euler()), r2=r2, seg=16)


def medal(P, loc, color, r=0.013):
    x, y, z = loc
    box("ribbon", (r * 0.9, 0.002, r * 1.6), (x, y, z + r * 1.5), plastic(MAG), P, bevel=0)
    cyl("medal", r, 0.004, (x, y, z), metal(color), P, rot=(math.radians(90), 0, 0))
    cyl("medal_in", r * 0.62, 0.0055, (x, y, z), mat(color, 0.5, metal=0.3), P, rot=(math.radians(90), 0, 0))


def cup(P, loc, color, h=0.05):
    x, y, z = loc
    m = metal(color)
    box("cup_base", (h * 0.5, h * 0.5, h * 0.18), (x, y, z + h * 0.09), plastic(INK), P)
    cyl("cup_stem", h * 0.06, h * 0.3, (x, y, z + h * 0.33), m, P)
    cyl("cup_bowl", h * 0.1, h * 0.5, (x, y, z + h * 0.72), m, P, r2=h * 0.3)
    for sx in (-1, 1):  # handles
        ball("cup_handle", h * 0.1, (x + sx * h * 0.3, y, z + h * 0.74), m, P, scale=(0.45, 0.3, 1))


def pendant(P, x, y, ztop, color=BUTTER, drop=0.04):
    """A ceiling lamp. The bulb is real light in the bake."""
    cyl("lamp_cord", 0.0012, drop, (x, y, ztop - drop / 2), plastic(INK), P, seg=8)
    cyl("lamp_shade", 0.02, 0.018, (x, y, ztop - drop - 0.009), plastic(color), P, r2=0.007)
    ball("lamp_bulb", 0.007, (x, y, ztop - drop - 0.02), mat("fff0c8", 0.3, emit=6.0), P)


def plant(P, x, y, z, s=1.0):
    cyl("pot", 0.014 * s, 0.022 * s, (x, y, z + 0.011 * s), plastic(CORAL), P, r2=0.018 * s)
    for dx, dz, r in ((0, 0.045, 0.02), (-0.014, 0.034, 0.014), (0.015, 0.036, 0.015), (0.002, 0.066, 0.013)):
        ball("leaf", r * s, (x + dx * s, y, z + dz * s), plastic("4fae5a"), P, scale=(1, 0.8, 1.15))


def flower(P, x, y, z, color):
    cyl("stem", 0.0015, 0.03, (x, y, z + 0.015), plastic("4fae5a"), P, seg=8)
    for i in range(5):
        a = i * math.tau / 5
        ball("petal", 0.006, (x + 0.006 * math.cos(a), y, z + 0.033 + 0.006 * math.sin(a)), plastic(color), P, scale=(1, 0.5, 1))
    ball("flower_eye", 0.004, (x, y - 0.002, z + 0.033), plastic(BUTTER), P)


# ---------------------------------------------------------------- the doll

def doll(P, base, h=0.25):
    """A stylised Justine: dark curls with a centre part, black top, magenta skirt."""
    x, y, z = base
    u = h / 0.25
    skin, hair, black = mat(SKIN, 0.5, coat=0.2), mat(HAIR, 0.75), plastic("101014")

    def p(dx, dy, dz):
        return (x + dx * u, y + dy * u, z + dz * u)

    for sx in (-1, 1):
        limb("leg", p(sx * 0.013, 0, 0.1), p(sx * 0.015, 0, 0.022), 0.0085 * u, skin, P, r2=0.0068 * u)
        box("boot", (0.019 * u, 0.034 * u, 0.02 * u), p(sx * 0.015, -0.005, 0.01), black, P, bevel=0.006 * u)
        box("boot_cuff", (0.021 * u, 0.024 * u, 0.006 * u), p(sx * 0.015, 0, 0.024), plastic(MAG), P, bevel=0.002 * u)
        ball("sleeve", 0.0135 * u, p(sx * 0.031, 0, 0.19), black, P)
        limb("upper_arm", p(sx * 0.033, 0, 0.188), p(sx * 0.046, -0.003, 0.152), 0.0068 * u, skin, P)
        ball("elbow", 0.0068 * u, p(sx * 0.046, -0.003, 0.152), skin, P)
        limb("forearm", p(sx * 0.046, -0.003, 0.152), p(sx * 0.042, -0.02, 0.122), 0.0064 * u, skin, P, r2=0.0054 * u)
        ball("hand", 0.0078 * u, p(sx * 0.0415, -0.022, 0.118), skin, P, scale=(0.9, 0.9, 1.15))
        ball("earring", 0.0034 * u, p(sx * 0.027, -0.004, 0.222), metal(GOLD), P)
    cyl("skirt", 0.043 * u, 0.058 * u, p(0, 0, 0.113), plastic(MAG), P, r2=0.023 * u)
    cyl("skirt_hem", 0.0445 * u, 0.006 * u, p(0, 0, 0.086), plastic("a81f93"), P)
    cyl("top", 0.0225 * u, 0.062 * u, p(0, 0, 0.17), black, P, r2=0.028 * u)
    cyl("belt", 0.0235 * u, 0.007 * u, p(0, 0, 0.141), plastic(LIME), P)
    cyl("neck", 0.0075 * u, 0.02 * u, p(0, 0, 0.207), skin, P)
    hz = 0.233
    ball("head", 0.027 * u, p(0, 0, hz), skin, P, scale=(1, 0.95, 1.07))
    for sx in (-1, 1):
        ball("eye_white", 0.0062 * u, p(sx * 0.0098, -0.0222, hz + 0.003), mat(WHITE, 0.2), P, scale=(1, 0.5, 1.1))
        ball("pupil", 0.0038 * u, p(sx * 0.0098, -0.0248, hz + 0.0025), mat("1c0f0a", 0.15, coat=1.0), P, scale=(1, 0.5, 1.1))
        ball("glint", 0.0012 * u, p(sx * 0.0098 + 0.0014, -0.0266, hz + 0.0042), mat(WHITE, 0.2, emit=1.0), P)
        box("brow", (0.009 * u, 0.002 * u, 0.0018 * u), p(sx * 0.0098, -0.0245, hz + 0.0115), hair, P, rot=(0, sx * 0.22, 0), bevel=0)
        ball("cheek", 0.0052 * u, p(sx * 0.0155, -0.0205, hz - 0.0065), mat("cf7362", 0.6), P, scale=(1, 0.35, 0.7))
        ball("hair_top", 0.0195 * u, p(sx * 0.0125, 0.008, hz + 0.0185), hair, P, scale=(1, 1.1, 0.9))
    ball("nose", 0.003 * u, p(0, -0.0262, hz - 0.002), mat("8a5c40", 0.5), P)
    ball("mouth", 0.0062 * u, p(0, -0.0243, hz - 0.0118), mat("5a221c", 0.4), P, scale=(1, 0.3, 0.42))
    ball("lip", 0.0064 * u, p(0, -0.0236, hz - 0.0098), skin, P, scale=(1.05, 0.3, 0.3))
    # curls: rows of small balls round the sides and back, falling to the shoulders; the face and the part stay clear
    for row, (dz, rr, r, clear) in enumerate(((0.015, 0.0245, 0.0105, 72), (0.002, 0.0285, 0.0115, 74), (-0.012, 0.03, 0.012, 70), (-0.026, 0.03, 0.012, 62), (-0.04, 0.0285, 0.0115, 56), (-0.053, 0.026, 0.0105, 60))):
        for k in range(-7, 8):
            a = math.radians(k * 22 + (11 if row % 2 else 0))
            if abs(a) < math.radians(clear) or abs(a) > math.radians(176):
                continue
            ball("curl", r * u, p(math.sin(a) * rr, -math.cos(a) * rr + 0.004, hz + dz), hair, P)
    ball("hair_back", 0.026 * u, p(0, 0.014, hz + 0.004), hair, P)


def doll_box(name, loc, rz):
    """A fashion-doll box: card frame, clear window, the doll and her things inside."""
    P = empty(name, loc, rz)
    W, D, H, T = 0.21, 0.075, 0.36, 0.004
    card, shell = mat(CREAM, 0.6), mat(INK, 0.35, coat=0.6)
    box("back", (W, T, H), (0, D / 2, H / 2), shell, P)
    box("inner", (W - 2 * T, 0.001, H - 2 * T), (0, D / 2 - T, H / 2), card, P, bevel=0)
    for i in range(7):  # a sunburst printed on the backing card, behind the doll
        a = math.radians(-36 + i * 15)
        box("ray", (0.011, 0.0006, 0.12), (-0.02 + math.sin(a) * 0.075, D / 2 - T - 0.0008, 0.215 + math.cos(a) * 0.075), mat(BLUSH if i % 2 else BUTTER, 0.7), P, rot=(0, a, 0), bevel=0)
    for sx in (-1, 1):
        box("side", (T, D, H), (sx * (W / 2 - T / 2), 0, H / 2), shell, P)
        box("frame_side", (0.016, T, H), (sx * (W / 2 - 0.008), -D / 2, H / 2), shell, P)
        for k in range(9):  # a barcode on each side
            box("bar", (0.0006, 0.002 + (k * 7 % 3) * 0.001, 0.03), (sx * (W / 2 + 0.0002), -0.02 + k * 0.005, 0.03), mat(WHITE, 0.5), P, bevel=0)
    box("bottom", (W, D, T), (0, 0, T / 2), shell, P)
    box("top", (W, D, T), (0, 0, H - T / 2), shell, P)
    box("band_top", (W, T, 0.075), (0, -D / 2, H - 0.0375), shell, P)
    box("band_bottom", (W, T, 0.085), (0, -D / 2, 0.0425), shell, P)
    box("band_trim_top", (W, T + 0.001, 0.004), (0, -D / 2, H - 0.077), mat(MAG, 0.4), P, bevel=0)
    box("band_trim_bottom", (W, T + 0.001, 0.004), (0, -D / 2, 0.087), mat(MAG, 0.4), P, bevel=0)
    box("window", (W - 0.03, 0.0008, H - 0.16), (0, -D / 2 + 0.001, 0.085 + (H - 0.16) / 2), mat(WHITE, 0.02, glass=True), P, bevel=0)
    box("hang_tab", (0.07, T, 0.04), (0, D / 2, H + 0.02), card, P, bevel=0.003)
    cyl("hang_hole", 0.008, T + 0.001, (0, D / 2, H + 0.024), mat("050506", 0.8), P, rot=(math.radians(90), 0, 0))
    f = -D / 2 - T / 2 - 0.0004
    text("name1", "JUSTINE", 0.033, (0, f, H - 0.024), mat(WHITE, 0.5), P)
    text("name2", "RODRIGUEZ", 0.0245, (0, f, H - 0.054), mat(WHITE, 0.5), P)
    box("role_pill", (0.165, 0.002, 0.028), (0, f + 0.0006, 0.06), mat(MAG, 0.4), P, bevel=0.013)
    text("role", "COPYWRITER", 0.0155, (0, f - 0.001, 0.06), mat(WHITE, 0.5), P)
    for i, c in enumerate(MEDALS):
        cyl("inc_medal", 0.0068, 0.002, (-0.088 + i * 0.0168, f, 0.022), metal(c), P, rot=(math.radians(90), 0, 0))
    mark(P, (0.082, f, 0.024), 0.014)
    # a sticker on the window, the way toy boxes shout one thing. Her own line.
    S = empty("sticker", (0.064, f - 0.0012, H - 0.118), 0, P)
    S.rotation_euler = (0, math.radians(-12), 0)
    n = 14
    pts = [((0.034 if i % 2 == 0 else 0.027) * math.cos(i * math.pi / n), (0.034 if i % 2 == 0 else 0.027) * math.sin(i * math.pi / n)) for i in range(2 * n)]
    disc("sticker_burst", pts, (0, 0, 0), mat(LIME, 0.4), S)
    text("sticker1", "HONEST", 0.0095, (0, -0.0006, 0.006), mat(INK, 0.5), S)
    text("sticker2", "WORK.", 0.0095, (0, -0.0006, -0.007), mat(INK, 0.5), S)
    doll(P, (-0.02, 0.012, 0.012), h=0.25)
    # her things, held to the backing card like doll accessories
    jx, jz = 0.064, 0.165
    box("journal", (0.042, 0.009, 0.058), (jx, D / 2 - 0.011, jz), plastic(LIME), P, rot=(0, math.radians(-8), 0), bevel=0.003)
    box("journal_band", (0.005, 0.0095, 0.058), (jx + 0.012, D / 2 - 0.0115, jz - 0.002), plastic(INK), P, rot=(0, math.radians(-8), 0), bevel=0)
    box("journal_label", (0.02, 0.0095, 0.012), (jx - 0.006, D / 2 - 0.0115, jz + 0.012), mat(CREAM, 0.6), P, rot=(0, math.radians(-8), 0), bevel=0)
    pa, pb = (jx - 0.018, D / 2 - 0.013, 0.058), (jx + 0.014, D / 2 - 0.013, 0.128)
    limb("pencil", pa, pb, 0.0036, plastic(GOLD), P)
    limb("pencil_tip", pa, (pa[0] - 0.0045, pa[1], pa[2] - 0.0098), 0.0036, plastic(CREAM), P, r2=0.0004)
    limb("pencil_rubber", pb, (pb[0] + 0.0032, pb[1], pb[2] + 0.007), 0.0037, plastic(BLUSH), P)
    medal(P, (jx + 0.008, D / 2 - 0.013, 0.215), GOLD, r=0.014)
    return P


# ---------------------------------------------------------------- the house

W, D, H, A, T = 0.36, 0.17, 0.5, 0.2, 0.008  # half width, depth, eaves height, attic height, wall


def room_art_of_waiting(P, s, z):
    """A waiting room: the street display from her campaign, chairs, a clock, a rope queue."""
    for i in range(6):  # checkered floor
        for j in range(3):
            if (i + j) % 2 == 0:
                box("tile", (0.057, 0.054, 0.0008), (s * (0.03 + i * 0.058), -0.028 - j * 0.054, z + 0.0004), mat(LILAC, 0.4, coat=0.5), P, bevel=0)
    x = s * 0.085
    box("mupi_post", (0.016, 0.012, 0.03), (x, -0.07, z + 0.015), plastic(SILVER), P)
    box("mupi_base", (0.05, 0.03, 0.006), (x, -0.07, z + 0.003), plastic(SILVER), P)
    box("mupi", (0.072, 0.014, 0.12), (x, -0.07, z + 0.09), plastic(SILVER), P, bevel=0.005)
    box("mupi_screen", (0.06, 0.002, 0.105), (x, -0.078, z + 0.09), mat("fff6e6", 0.3, emit=0.8), P, bevel=0)
    for i in range(3):
        cx = s * (0.2 + i * 0.045)
        c = plastic([MAG, LIME, CREAM][i])
        box("seat", (0.034, 0.034, 0.006), (cx, -0.05, z + 0.03), c, P, bevel=0.0025)
        box("chair_back", (0.034, 0.006, 0.042), (cx, -0.034, z + 0.053), c, P, bevel=0.0025)
        for lx in (-1, 1):
            for ly in (-1, 1):
                cyl("chair_leg", 0.0022, 0.03, (cx + lx * 0.013, -0.05 + ly * 0.013, z + 0.015), plastic(INK), P, seg=8)
    cx, cz = s * 0.215, z + 0.172  # the clock everyone watches
    cyl("clock_rim", 0.031, 0.006, (cx, -0.004, cz), plastic(INK), P, rot=(math.radians(90), 0, 0))
    cyl("clock_face", 0.027, 0.007, (cx, -0.0045, cz), mat(WHITE, 0.4), P, rot=(math.radians(90), 0, 0))
    for k in range(12):
        a = k * math.tau / 12
        ball("clock_tick", 0.0016, (cx + 0.022 * math.sin(a), -0.0085, cz + 0.022 * math.cos(a)), plastic(INK), P)
    box("clock_hand", (0.003, 0.002, 0.02), (cx + 0.004, -0.009, cz + 0.008), plastic(INK), P, rot=(0, 0.45, 0), bevel=0)
    box("clock_hand2", (0.0024, 0.002, 0.014), (cx - 0.006, -0.009, cz + 0.002), plastic(MAG), P, rot=(0, -1.2, 0), bevel=0)
    box("ticket_sign", (0.05, 0.006, 0.022), (s * 0.3, -0.004, z + 0.185), plastic(INK), P, bevel=0.003)
    box("ticket_glow", (0.042, 0.002, 0.014), (s * 0.3, -0.008, z + 0.185), mat("ff5fd9", 0.3, emit=2.5), P, bevel=0)
    posts = [(s * 0.165, -0.132), (s * 0.245, -0.132), (s * 0.325, -0.132)]  # rope queue
    for px, py in posts:
        cyl("post_foot", 0.011, 0.003, (px, py, z + 0.0015), metal(GOLD), P)
        cyl("post", 0.003, 0.045, (px, py, z + 0.0225), metal(GOLD), P, seg=12)
        ball("post_top", 0.0052, (px, py, z + 0.047), metal(GOLD), P)
    for (ax, ay), (bx, by) in zip(posts, posts[1:]):
        mx = (ax + bx) / 2
        limb("rope", (ax, ay, z + 0.042), (mx, ay, z + 0.034), 0.0022, plastic(MAG), P)
        limb("rope", (mx, ay, z + 0.034), (bx, by, z + 0.042), 0.0022, plastic(MAG), P)
    plant(P, s * 0.335, -0.035, z)
    pendant(P, s * 0.18, -0.08, z + 0.238, SKY)


def room_trophies(P, s, z):
    """Every medal and trophy she has won, on two shelves, with the big one on a plinth."""
    for sz in (0.07, 0.155):
        box("shelf", (0.28, 0.05, 0.006), (s * W / 2, -0.03, z + sz), plastic(WHITE), P)
        for bx in (-0.12, 0.12):
            box("bracket", (0.006, 0.04, 0.012), (s * (W / 2 + bx), -0.025, z + sz - 0.009), metal(GOLD), P, bevel=0.002)
    for i in range(4):
        cup(P, (s * (0.075 + i * 0.07), -0.035, z + 0.158), GOLD, h=0.055)
    for i, c in enumerate([SILVER] * 4 + [BRONZE]):
        medal(P, (s * (0.07 + i * 0.055), -0.045, z + 0.1), c)
    box("carpet", (0.09, 0.15, 0.0015), (s * W / 2, -0.09, z + 0.0008), plastic(MAG), P, bevel=0)
    box("plinth", (0.07, 0.07, 0.03), (s * W / 2, -0.1, z + 0.015), plastic(CREAM), P)
    box("plinth_top", (0.076, 0.076, 0.005), (s * W / 2, -0.1, z + 0.0325), metal(GOLD), P, bevel=0.002)
    cup(P, (s * W / 2, -0.1, z + 0.035), GOLD, h=0.085)
    for i in range(14):  # confetti stuck to the dark wall
        fx, fz = s * (0.03 + (i * 0.0613) % 0.3), z + 0.185 + ((i * 37) % 11) * 0.0045
        ball("confetti", 0.0035, (fx, -0.002, fz), plastic([GOLD, MAG, LIME, SKY][i % 4]), P, scale=(1, 0.3, 1))
    for lx in (0.1, 0.26):  # two spotlights in the ceiling
        cyl("spot_can", 0.011, 0.012, (s * lx, -0.07, z + 0.232), plastic(INK), P)
        ball("spot_bulb", 0.007, (s * lx, -0.07, z + 0.225), mat("fff3d0", 0.3, emit=7.0), P)


def room_love_language(P, s, z):
    """A big toy phone showing the two-player flashcards, two seats to play from, and hearts."""
    box("rug", (0.24, 0.12, 0.002), (s * 0.18, -0.085, z + 0.001), plastic(BLUSH), P, bevel=0)
    x = s * 0.15
    lean = math.radians(-10)
    box("phone", (0.085, 0.012, 0.16), (x, -0.06, z + 0.085), plastic("3a3a44"), P, rot=(lean, 0, 0), bevel=0.006)
    box("phone_screen", (0.073, 0.002, 0.145), (x, -0.067, z + 0.086), mat("8fe01f", 0.3, emit=0.56), P, rot=(lean, 0, 0), bevel=0)
    box("phone_foot", (0.06, 0.03, 0.006), (x, -0.045, z + 0.003), plastic("3a3a44"), P, bevel=0.002)
    for dx, r, c in ((0.085, 0.03, LILAC), (-0.075, 0.021, BUTTER)):  # a big seat and a small one: parent and child
        cyl("pouf", r, r * 1.05, (x + s * dx, -0.115, z + r * 0.52), plastic(c), P)
        ball("pouf_top", r, (x + s * dx, -0.115, z + r * 1.0), plastic(c), P, scale=(1, 1, 0.35))
    for i, (dx, dz, c, rot) in enumerate(((0.115, 0.185, "d7f7ff", 0.2), (0.165, 0.14, "ffe1e1", -0.25), (-0.1, 0.18, BUTTER, -0.15))):
        box("flashcard", (0.04, 0.003, 0.05), (x + s * dx, -0.004, z + dz), mat(c, 0.5), P, rot=(0, rot, 0), bevel=0.004)
        ball("flashcard_heart", 0.007, (x + s * dx, -0.007, z + dz), mat("ff4b4b", 0.3), P, scale=(1, 0.4, 1))
    for dx, dz, r in ((0.1, 0.085, 0.015), (0.14, 0.05, 0.01), (-0.09, 0.1, 0.012), (-0.115, 0.055, 0.008)):
        ball("heart_bubble", r, (x + s * dx, -0.05, z + dz), mat(WHITE, 0.25, coat=0.6), P)
        ball("heart", r * 0.55, (x + s * dx, -0.05 - r * 0.7, z + dz), mat("ff4b4b", 0.3), P)
    pendant(P, s * 0.26, -0.08, z + 0.238, BLUSH)


def room_factory(P, s, z):
    """A small machine that makes emotions, with a screen for the film."""
    x = s * 0.2
    coral = plastic(CORAL)
    box("machine", (0.17, 0.08, 0.1), (x, -0.06, z + 0.05), coral, P, bevel=0.007)
    box("machine_skirt", (0.176, 0.086, 0.012), (x, -0.06, z + 0.006), plastic("b84852"), P, bevel=0.003)
    box("tv_frame", (0.085, 0.006, 0.065), (x - s * 0.03, -0.102, z + 0.055), plastic(INK), P, bevel=0.003)
    box("tv", (0.075, 0.002, 0.055), (x - s * 0.03, -0.106, z + 0.055), mat("ee8f98", 0.3, emit=0.63), P, bevel=0)
    for i, c in enumerate((LIME, GOLD, MAG)):
        cyl("dial", 0.008, 0.006, (x + s * 0.035, -0.101, z + 0.08 - i * 0.025), plastic(c), P, rot=(math.radians(90), 0, 0))
        box("dial_mark", (0.002, 0.002, 0.007), (x + s * 0.035, -0.1045, z + 0.082 - i * 0.025), plastic(INK), P, rot=(0, i * 0.8, 0), bevel=0)
    for i, hgt in enumerate((0.07, 0.045)):
        cx = x + s * (0.02 + i * 0.04)
        cyl("chimney", 0.011, hgt, (cx, -0.045, z + 0.1 + hgt / 2), plastic(CREAM), P)
        cyl("chimney_band", 0.0125, 0.006, (cx, -0.045, z + 0.1 + hgt - 0.006), plastic(MAG), P)
        for j in range(3):
            ball("puff", 0.011 + j * 0.004, (cx + s * j * 0.008, -0.045, z + 0.115 + hgt + j * 0.022), mat(WHITE, 0.9), P)
    box("belt", (0.14, 0.03, 0.012), (s * 0.07, -0.11, z + 0.02), plastic(INK), P, bevel=0.004)
    for rx in (0.012, 0.128):
        cyl("roller", 0.009, 0.032, (s * rx, -0.11, z + 0.02), plastic(SILVER), P, rot=(math.radians(90), 0, 0))
    for i, c in enumerate(("ffd23f", "5aa9ff", "ff4b4b", "99ce27")):  # emotions coming off the line, each with a face
        ex = s * (0.02 + i * 0.033)
        ball("emotion", 0.0115, (ex, -0.11, z + 0.0375), plastic(c), P)
        for sx in (-1, 1):
            ball("emotion_eye", 0.0017, (ex + sx * 0.004, -0.1208, z + 0.04), plastic(INK), P)
    for gx, gz, r in ((0.3, 0.17, 0.028), (0.262, 0.2, 0.018)):  # gears on the wall
        cyl("gear", r, 0.006, (s * gx, -0.004, z + gz), plastic(BUTTER if r > 0.02 else MINT), P, rot=(math.radians(90), 0, 0))
        cyl("gear_hub", r * 0.3, 0.008, (s * gx, -0.005, z + gz), plastic(INK), P, rot=(math.radians(90), 0, 0))
        for k in range(8):
            a = k * math.tau / 8
            box("tooth", (r * 0.32, 0.006, r * 0.3), (s * gx + math.sin(a) * r * 1.05, -0.004, z + gz + math.cos(a) * r * 1.05), plastic(BUTTER if r > 0.02 else MINT), P, rot=(0, a, 0), bevel=0.001)
    limb("pipe", (s * 0.34, -0.012, z + 0.02), (s * 0.34, -0.012, z + 0.13), 0.007, plastic(SILVER), P)
    limb("pipe", (s * 0.34, -0.012, z + 0.13), (s * 0.285, -0.012, z + 0.13), 0.007, plastic(SILVER), P)
    ball("pipe_elbow", 0.0085, (s * 0.34, -0.012, z + 0.13), plastic(SILVER), P)
    pendant(P, s * 0.09, -0.08, z + 0.238, MINT)


def attic_desk(P, s, z):
    """Where she writes: journal, pencils, lamp, notes pinned up, books on the floor."""
    x = s * 0.12
    box("desk_top", (0.12, 0.06, 0.006), (x, -0.06, z + 0.055), plastic(WHITE), P)
    for lx in (-1, 1):
        box("desk_leg", (0.006, 0.05, 0.052), (x + lx * 0.052, -0.06, z + 0.026), plastic(MAG), P, bevel=0)
    box("desk_journal", (0.04, 0.03, 0.006), (x - 0.02, -0.062, z + 0.061), plastic(LIME), P, rot=(0, 0, 0.3), bevel=0.002)
    box("desk_page", (0.03, 0.022, 0.001), (x - 0.02, -0.062, z + 0.0645), mat(WHITE, 0.6), P, rot=(0, 0, 0.3), bevel=0)
    cyl("mug", 0.008, 0.016, (x + 0.02, -0.05, z + 0.066), plastic(SKY), P)
    for i, c in enumerate((GOLD, MAG, LIME)):
        limb("mug_pencil", (x + 0.02 + (i - 1) * 0.003, -0.05, z + 0.066), (x + 0.02 + (i - 1) * 0.008, -0.05, z + 0.092), 0.0016, plastic(c), P)
    cyl("lamp_base", 0.009, 0.003, (x + 0.045, -0.045, z + 0.0595), plastic(INK), P)
    limb("lamp_stem", (x + 0.045, -0.045, z + 0.06), (x + 0.04, -0.045, z + 0.095), 0.002, plastic(INK), P)
    cyl("lamp_shade", 0.016, 0.02, (x + 0.036, -0.045, z + 0.103), plastic(BUTTER), P, r2=0.008)
    ball("lamp_bulb", 0.006, (x + 0.036, -0.045, z + 0.094), mat("fff0c8", 0.3, emit=6.0), P)
    box("stool", (0.035, 0.035, 0.03), (x, -0.115, z + 0.015), plastic(MAG), P, bevel=0.007)
    for i, (c, w) in enumerate(((SKY, 0.05), (CORAL, 0.045), (BUTTER, 0.04))):  # a stack of books
        box("book", (w, 0.035, 0.009), (s * 0.235, -0.06, z + 0.0045 + i * 0.0092), plastic(c), P, rot=(0, 0, (i - 1) * 0.2), bevel=0.0015)
    for i, c in enumerate((BUTTER, BLUSH, MINT, SKY)):  # notes pinned to the wall
        box("note", (0.018, 0.001, 0.018), (x - 0.035 + i * 0.022, -0.002, z + 0.088 + (i % 2) * 0.012), mat(c, 0.6), P, rot=(0, (i - 1.5) * 0.1, 0), bevel=0)
    for px, py in ((0.06, -0.13), (0.075, -0.11), (0.05, -0.1)):  # drafts that did not make it
        ball("paper_ball", 0.006, (s * px, py, z + 0.006), mat(WHITE, 0.8), P, scale=(1, 0.9, 0.85))


def attic_keepsakes(P, s, z):
    """The other side of the attic: her mark on the wall, fairy lights, a trunk."""
    mark(P, (s * 0.1, -0.001, z + 0.075), 0.045)
    box("trunk", (0.07, 0.045, 0.03), (s * 0.215, -0.06, z + 0.015), plastic(SKY), P, bevel=0.005)
    box("trunk_lid", (0.072, 0.047, 0.008), (s * 0.215, -0.06, z + 0.033), plastic(LILAC), P, bevel=0.003)
    box("trunk_clasp", (0.01, 0.003, 0.012), (s * 0.215, -0.084, z + 0.028), metal(GOLD), P, bevel=0.001)
    for i in range(7):  # fairy lights under the slope of the roof
        f = (i + 0.7) / 8
        ball("fairy", 0.0045, (s * W * f, -0.02, z + A * (1 - f) - 0.022), mat([BUTTER, BLUSH, SKY][i % 3], 0.3, emit=3.0), P)


def half(name, s, theta):
    """One half of the clamshell. s = +1 right, -1 left. Hinge at the local origin."""
    P = empty(name, (0, 0, 0), -s * theta)
    wall, trim = plastic(CREAM), plastic(WHITE)
    papers = {(-1, 0): "e6f2c4", (-1, 1): "f6dcd5", (1, 0): "e6e2f2", (1, 1): "2a2a36"}
    accents = {(-1, 0): "cfe69a", (-1, 1): "efc3ba", (1, 0): "d2ccea", (1, 1): "3a3a4a"}
    box("lawn", (W + 0.03, D + 0.1, 0.012), (s * W / 2, -D / 2 - 0.035, -0.006), plastic(LIME), P, bevel=0.005)
    box("back", (W, T, H), (s * W / 2, T / 2, H / 2), wall, P)
    box("side", (T, D, H), (s * (W - T / 2), -D / 2, H / 2), wall, P)
    for z in (T / 2, H / 2, H - T / 2):
        box("floor", (W, D, T), (s * W / 2, -D / 2, z), trim, P)
        box("floor_lip", (W, 0.006, 0.014), (s * W / 2, -D - 0.003, z), plastic(INK), P, bevel=0.002)
    for lvl in (0, 1):
        z0 = T + lvl * (H / 2 - T / 2)
        hh = H / 2 - 1.5 * T
        box("paper", (W - T, 0.001, hh), (s * (W - T) / 2, -0.0006, z0 + hh / 2), mat(papers[(s, lvl)], 0.7), P, bevel=0)
        box("paper_side", (0.001, D - 0.004, hh), (s * (W - T - 0.0006), -D / 2, z0 + hh / 2), mat(papers[(s, lvl)], 0.7), P, bevel=0)
        acc = mat(accents[(s, lvl)], 0.7)
        if (s, lvl) in ((-1, 1), (1, 0)):  # stripes
            for k in range(9):
                box("stripe", (0.012, 0.0006, hh), (s * (0.03 + k * 0.038), -0.0014, z0 + hh / 2), acc, P, bevel=0)
        else:  # dots
            for k in range(40):
                disc("dot", [(0.006 * math.cos(i * math.tau / 10), 0.006 * math.sin(i * math.tau / 10)) for i in range(10)], (s * (0.025 + (k % 8) * 0.042 + (k // 8 % 2) * 0.021), -0.0012, z0 + 0.03 + (k // 8) * 0.045), acc, P)
        box("skirting", (W - T, 0.004, 0.012), (s * (W - T) / 2, -0.002, z0 + 0.006), trim, P, bevel=0.001)
        if lvl == 1 or s < 0:  # floorboards (the waiting room has tiles instead)
            for k in range(1, 5):
                box("board_gap", (W - T, 0.0012, 0.0005), (s * (W - T) / 2, -k * D / 5, z0 + 0.0003), mat("d9d2c6", 0.6), P, bevel=0)
    wx = s * (W - 0.07)  # a window on the upper back wall: a frame, a sill and a pane of evening light
    box("win_frame", (0.074, 0.007, 0.094), (wx, -0.003, H * 0.75 + 0.02), trim, P, bevel=0.002)
    box("win_pane", (0.058, 0.002, 0.078), (wx, -0.007, H * 0.75 + 0.02), mat("9fc6ff", 0.2, emit=0.9), P, bevel=0)
    box("win_bar", (0.004, 0.003, 0.078), (wx, -0.0085, H * 0.75 + 0.02), trim, P, bevel=0)
    box("win_bar2", (0.058, 0.003, 0.004), (wx, -0.0085, H * 0.75 + 0.02), trim, P, bevel=0)
    box("win_sill", (0.084, 0.014, 0.005), (wx, -0.008, H * 0.75 - 0.028), trim, P, bevel=0.002)
    bm = bmesh.new()  # attic: a triangle of wall under a sloping roof, peak at the hinge
    bm.faces.new([bm.verts.new(p) for p in ((0, 0, H), (s * W, 0, H), (0, 0, H + A))][:: s])
    obj("attic_wall", bm, mat("f1e7d8" if s < 0 else "efe9f6", 0.7), parent=P)
    L, phi = math.hypot(W, A), math.atan2(A, W)
    roof_c = Vector((s * W / 2, -D / 2, H + A / 2 + 0.008))
    box("roof", (L + 0.05, D + 0.03, 0.012), tuple(roof_c), plastic(INK), P, rot=(0, s * phi, 0), bevel=0.004)
    down, up = Vector((s * math.cos(phi), 0, -math.sin(phi))), Vector((s * math.sin(phi), 0, math.cos(phi)))
    for k in range(9):  # rows of shingles
        t = -L / 2 + (k + 0.6) * L / 9
        box("shingle", (0.03, D + 0.034, 0.005), tuple(roof_c + down * t + up * 0.007), plastic("26262f" if k % 2 else "1d1d24"), P, rot=(0, s * phi, 0), bevel=0.002)
    for i in range(7):  # scalloped trim along the front edge of the roof
        f = (i + 0.5) / 7
        ball("scallop", 0.016, (s * W * f, -D - 0.012, H + A * (1 - f) + 0.004), plastic(MAG), P, scale=(1, 0.35, 1))
    for i, c in enumerate((MAG, BUTTER, SKY, BLUSH)):  # flowers along the front of the lawn
        flower(P, s * (0.05 + i * 0.07), -D - 0.07, 0, c)
    for i in range(3):  # stepping stones
        cyl("stone", 0.016, 0.003, (s * (0.03 + i * 0.045), -D - 0.04 + (i % 2) * 0.012, 0.0005), mat("d9d2c6", 0.6), P)
    return P


THETA = math.radians(14)  # how far each half is folded toward the viewer when the house is open
GROUND = -0.012  # the shelf top: the lawn sits on it
BOX_AT, BOX_RZ = (-0.6, -0.3, GROUND), math.radians(-16)
ANCHORS = {}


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


def house():
    """Builds the open house and the doll box, and fills ANCHORS for the page."""
    L, R = half("half_left", -1, THETA), half("half_right", 1, THETA)
    up = H / 2 + T / 2
    room_love_language(L, -1, T)
    room_factory(L, -1, up)
    attic_desk(L, -1, H)
    room_art_of_waiting(R, 1, T)
    room_trophies(R, 1, up)
    attic_keepsakes(R, 1, H)
    box("chimney", (0.05, 0.05, 0.1), (0.24, -D / 2, H + 0.13), plastic(CREAM), R, bevel=0.004)
    box("chimney_cap", (0.06, 0.06, 0.008), (0.24, -D / 2, H + 0.182), plastic(INK), R, bevel=0.002)
    cyl("hinge", 0.008, H + A, (0, 0.006, (H + A) / 2), metal(GOLD), None)
    for hz in (0.06, 0.25, 0.44):
        cyl("hinge_knuckle", 0.011, 0.03, (0, 0.006, hz), metal(GOLD), None)
    mx, my = 0.3, -D - 0.06  # the mailbox: contact
    box("mail_post", (0.01, 0.01, 0.075), (mx, my, 0.0375), plastic(WHITE), R, bevel=0.001)
    box("mailbox", (0.06, 0.036, 0.034), (mx, my, 0.092), plastic(MAG), R, bevel=0.012)
    box("mail_slot", (0.034, 0.002, 0.004), (mx, my - 0.0185, 0.096), plastic(INK), R, bevel=0)
    box("mail_flag_arm", (0.003, 0.003, 0.03), (mx + 0.032, my, 0.1), plastic(WHITE), R, bevel=0)
    box("mail_flag", (0.003, 0.02, 0.014), (mx + 0.032, my - 0.008, 0.112), plastic(LIME), R, bevel=0.001)
    box("letter", (0.03, 0.0015, 0.02), (mx - 0.004, my - 0.019, 0.104), mat(WHITE, 0.6), R, rot=(0, 0.25, 0), bevel=0)
    ball("letter_seal", 0.003, (mx - 0.004, my - 0.0202, 0.104), plastic(MAG), R, scale=(1, 0.4, 1))
    B = doll_box("doll_box", BOX_AT, BOX_RZ)

    # Rectangles the page draws her work on. Each sits just in front of a lit screen.
    lean = math.radians(-10)
    quad("screen_art-of-waiting", R, (0.085, -0.0795, T + 0.09), 0.03, 0.0525)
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
            "aisle": {"center": [-0.12, -0.05, 0.36], "dir": [0.05, -0.985, 0.16], "w": 2.05, "h": 1.12},
            "aisle_tall": {"center": [-0.02, -0.1, 0.34], "dir": [0.04, -0.985, 0.16], "w": 1.02, "h": 1.2},
            "wide": {"center": [-0.1, -0.05, 0.36], "dir": [0, -0.99, 0.13], "w": 1.8, "h": 0.92},
            "box": {"center": at(B, (0, -0.04, 0.19)), "dir": facing(B, 0.08), "w": 0.42, "h": 0.5},
            "house": {"center": [0.0, -0.1, 0.36], "dir": [0, -0.99, 0.13], "w": 0.86, "h": 0.8},
        },
        "dust": {"center": [-0.05, -0.25, 0.45], "size": [1.6, 0.9, 0.9]},
    })
    return L, R


def lights():
    area("key", (-0.9, -1.6, 1.5), (0, 0, 0.3), 58, "fff1dc", 1.0)
    area("fill", (1.4, -1.2, 0.6), (0, 0, 0.3), 12, "ffd9f6", 1.5)
    area("rim", (0.6, 0.25, 1.3), (0, -0.1, 0.4), 30, MAG, 0.6)
    area("wall_wash", (-0.2, -0.4, 1.9), (-0.2, 0.42, 0.9), 26, "c9a8ff", 1.6)
    area("box_kiss", (-0.95, -1.0, 0.5), (-0.6, -0.3, 0.2), 9, "fff1dc", 0.5)


# ---------------------------------------------------------------- stage and camera

def area(name, loc, target, watts, color=WHITE, size=1.0):
    li = bpy.data.lights.new(name, "AREA")
    li.energy, li.size, li.color = watts, size, rgb(color)[:3]
    o = bpy.data.objects.new(name, li)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def wood(name, dark, light):
    """Shelf wood: two browns pulled along the grain."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.45
    b.inputs["Coat Weight"].default_value = 0.25
    coord, mapping = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    noise, ramp = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeValToRGB")
    mapping.inputs["Scale"].default_value = (1.2, 22.0, 22.0)
    noise.inputs["Scale"].default_value = 3.0
    noise.inputs["Detail"].default_value = 6.0
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = rgb(dark), rgb(light)
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.35, 0.7
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def stage(sky, sky_strength):
    """A wooden shelf against a dark wall: somewhere for the toys to stand."""
    box("shelf", (3.6, 1.35, 0.06), (-0.1, -0.225, GROUND - 0.03), wood("shelf_wood", "3b2317", "6b452c"), bevel=0.008)
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(p) for p in ((-9, 0.45, -3), (9, 0.45, -3), (9, 0.45, 6), (-9, 0.45, 6))])
    obj("wall", bm, mat(PLUM, 0.85))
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
    stage(INK, 0.2)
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
