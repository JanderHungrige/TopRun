"""The farm Camp Confidence has moved into (doc 265): the settlers' barn, log house and silo (the game's own ruins), the
wind wheel that still turns with two blades missing, a fence of farm gates; tents mended with other tents, the cinema's torn
and sewn sheet, a buggy on blocks. Metres."""
import importlib
import math

import bpy
from mathutils import Vector

import ground as G
import people
import props as P
from assets import ruins_steppe as RU
from assets import ruins_steppe_iron as RI
from assets import ruins_steppe_wheels as RW
from assets import steppe_left as SL
from kit import camp as K
from kit import materials as M
from kit import paint
from kit import sacks as SK
from kit import shapes as S
from kit import steppe_mats as SM
from kit import timber as TB

R90 = math.radians(90)
GREY = (0.3, 0.26, 0.19)  # the vehicles' dull grey-brown
BUGGY = (3.7, 18.2)
GATES = [  # x, y, turn, width, rails
    (6.4, 15.6, 14, 2.6, 5), (9.2, 16.4, 22, 2.8, 4), (12.6, 13.6, -52, 2.7, 5), (-6.6, 15.8, -8, 2.5, 4), (-13.8, 17.2, 34, 2.8, 5), (-16.8, 15.0, 40, 2.8, 4),
]


def stand(build, x, y, turn, s, z=0.0, drop=('apron',)):
    """A game model built and set down at (x, y), its sprite's patch of earth taken away."""
    before = set(bpy.data.objects)
    build()
    M.set_reference(None)
    new = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in new if o.parent is None)
    for o in new:
        if any(o.name.startswith(d) for d in drop):
            bpy.data.objects.remove(o)
    root.location = (x, y, float(G.height(x, y)) + z)
    root.rotation_euler.z = math.radians(turn)
    root.scale = (s, s, s)
    return root


def buildings():
    stand(RU.ruin_barn, -14.6, 33.5, 16, 6.4)
    stand(RU.ruin_farmhouse, -3.6, 52.0, -8, 5.2)
    stand(RI.ruin_silo, 22.0, 36.0, 24, 5.4)
    stand(RW.ruin_harvester, 13.4, 39.0, -22, 4.2)
    for x, y, turn, s in ((-9.4, 21.6, 40, 2.9), (-20.5, 27.0, 100, 3.0), (17.6, 22.4, -30, 2.9), (4.4, 30.6, 75, 2.8)):
        stand(SL.bale, x, y, turn, s)


def windwheel(m, x, y, h=12.5):
    """The pump's mast of angle iron, its wheel mended with what there was: two blades gone, two bent, the tail vane blue once."""
    o = P.put(None, (x, y, float(G.height(x, y))), 12)
    rust, zinc = SM.iron('mast_rust', foot=0.0), SM.zinc('wheel_zinc', 0.45)

    def leg(k, z):
        w, a = 1.5 * (1 - 0.88 * z / h), k * R90 + R90 / 2
        return Vector((math.cos(a) * w, math.sin(a) * w, z))
    levels = [h * (1 - (1 - i / 8) ** 1.2) for i in range(9)]
    for k in range(4):
        S.pipe('mast', [leg(k, z) for z in levels], 0.06, rust, o)
        for z0, z1 in zip(levels, levels[1:]):
            S.pipe('lattice', [leg(k, z0), leg((k + 1) % 4, z1)], 0.03, rust, o)
            S.pipe('girt', [leg(k, z0), leg((k + 1) % 4, z0)], 0.032, rust, o)
    head = Vector((0, 0, h + 0.15))
    S.box('gear', (0.5, 0.8, 0.45), head, rust, o)
    S.pipe('tail', [head, head + Vector((0.35, 3.0, 0.1))], 0.05, rust, o)
    TB.sheet('vane', lambda u, v: (0.3 + 0.1 * u, 2.3 + 1.5 * u, h + 0.25 + (v - 0.5) * (0.7 + 0.8 * u)), SM.iron('vane', SM.PALE_BLUE, 0.6), o, 12, 8,
             lambda u, v: u > 0.8 and v < 0.3, 0.02)
    wheel = RI._blades('wheel', o, zinc, rust, {4, 11}, {7, 15})
    wheel.location, wheel.rotation_euler, wheel.scale = head + Vector((0, -0.75, 0)), (R90, 0.35, 0), (3.6, 3.6, 3.6)
    S.pipe('pump_rod', [head, (0, 0, 0.4)], 0.03, rust, o)
    S.cyl('pump', 0.16, 1.3, (0, 0, 0.65), rust, o, verts=12, bevel=0.0)
    return x, y, h


def gates(rnd):
    """The camp's fence: farm gates of every kind, wired together, one hanging, a gap for the road."""
    t = TB.Timber(17)
    for x, y, turn, w, rails in GATES:
        a = math.radians(turn)
        along, z, lean = Vector((math.cos(a), math.sin(a), 0)), float(G.height(x, y)), rnd.uniform(-0.1, 0.12)
        base, paint_it = Vector((x, y, z)), rnd.choice((0, 1, 2))
        for i in range(rails):
            h = 0.28 + i * 1.0 / (rails - 1)
            t.plank(base + Vector((0, lean * h, h)), base + along * w + Vector((0, lean * h, h + rnd.uniform(-0.05, 0.04))), 0.13, 0.03, up=(-along.y, along.x, 0), mat=paint_it,
                    broken=(0, 0.25 if rnd.random() < 0.15 else 0))
        t.plank(base + Vector((0, 0, 0.3)), base + along * w + Vector((0, 0, 1.25)), 0.11, 0.03, up=(-along.y, along.x, 0.01), mat=paint_it)
        for s in (0.04, 0.96):
            t.pole(base + along * w * s + Vector((0, 0.05, -0.2)), base + along * w * s + Vector((lean, 0.05, 1.55)), 0.08, 0.065, mat=0)
    t.obj('gates', [SM.boards('gate_plain'), SM.boards('gate_white', (0.55, 0.53, 0.47), 0.45), SM.boards('gate_red', SM.OXBLOOD, 0.5)])


def patch(o, rnd, w, l, wall, ridge, cloths):
    """Patches on a tent's roof: pieces of other tents, sewn on where it had holes."""
    roof = next(c for c in o.children if c.name.startswith('roof'))
    for k, mat in enumerate(cloths):
        roof.data.materials.append(mat)
        side, y0 = rnd.choice((-1, 1)), rnd.uniform(-0.42, 0.1) * l
        long, a0, deep = rnd.uniform(0.9, 2.0), rnd.uniform(0.05, 0.4), rnd.uniform(0.3, 0.5)
        for f in roof.data.polygons:
            x, y = f.center.x * side / (w / 2 + 0.28), f.center.y
            if a0 < x < a0 + deep and y0 + 0.12 * math.sin(x * 9) < y < y0 + long + 0.1 * math.sin(x * 7 + 1):
                f.material_index = k + 1


def torn_sheet(o, m, cloths, rnd):
    """What happened to the cinema's sheet (props.cinema's, on the same holder): a tear sewn up with cable, two patches."""
    for x, z, w, h, turn, mat in ((-1.5, 2.15, 0.85, 0.6, 0.12, cloths[0]), (1.75, 3.7, 0.6, 0.75, -0.2, cloths[1])):
        S.box('patch', (w, 0.012, h), (x, -0.19, z), mat, o, bevel=0.0, rot=(0, turn, 0))
    tear = [Vector((0.55 + 0.42 * k + 0.1 * math.sin(k * 2.3), -0.175 + 0.006 * k, 4.32 - 0.36 * k)) for k in range(6)]
    for k, (a, b) in enumerate(zip(tear, tear[1:])):
        S.pipe('tear', [a, b], 0.075 - 0.011 * k, m['black'], o)
        c, d = (a + b) / 2, (b - a).normalized()
        S.pipe('stitch', [c + Vector((-d.z, -0.012, d.x)) * 0.17 + Vector((0, -0.08, 0)), c - Vector((-d.z, 0.012, d.x)) * 0.17 + Vector((0, -0.08, 0))], 0.022, m['rope'], o)
    S.pipe('loose', [(-2.6, -0.02, 1.5), (-2.95, -0.25, 1.15), (-2.85, -0.4, 0.75)], 0.03, m['sheet'], o)


def _painted(module, x, y, turn, z=0.0, **kw):
    plain = paint.unit_paint
    paint.unit_paint = lambda name, level, panels=True, base=None: plain(name, level, panels, GREY)
    try:
        parts = importlib.import_module(module).build(**kw)
        people._place(parts['root'], x, y, turn, z=z)
        M.set_reference(None)
        return parts
    finally:
        paint.unit_paint = plain


def vehicles(m, rnd):
    """A buggy on blocks, three wheels gone to the other buggy; a tank under a tarpaulin's worth of net, its gun drooping."""
    _painted('assets.buggy', *BUGGY, 122, 0.42)
    for o in [o for o in bpy.data.objects if o.name.startswith('tyre') and not o.name.startswith('tyre-11')]:
        bpy.data.objects.remove(o)
    for dx, dy in ((-1.1, -0.9), (1.2, -0.6), (-0.8, 1.0), (1.4, 1.1)):
        for k in range(3):
            S.box('block', (0.55, 0.3, 0.16), (BUGGY[0] + dx, BUGGY[1] + dy, float(G.height(*BUGGY)) + 0.09 + k * 0.17), m['plank' if k % 2 else 'wood'], None, bevel=0.01, rot=(0, 0, rnd.uniform(-0.3, 0.3) + (k % 2) * R90))
    tank = _painted('assets.tank_light', 12.6, 20.4, 152, level=1)
    tank['turret_root'].rotation_euler.z = math.radians(-20)


def nest(m, k, rnd, x=19.0, y=32.4, h=7.6):
    """The lookout: a floor of planks on scaffold poles against the silo, sandbags round it, a searchlight, an aerial."""
    o = P.put(None, (x, y, float(G.height(x, y))), 18)
    for sx in (-1.1, 1.1):
        for sy in (-1.0, 1.0):
            S.pipe('leg', [(sx * 1.15, sy * 1.15, 0), (sx, sy, h + 0.9)], 0.07, m['iron'], o)
    for z in (2.0, 4.6, h - 0.1):
        for a, b in (((-1.1, -1), (1.1, -1)), ((1.1, -1), (1.1, 1)), ((-1.1, 1), (-1.1, -1))):
            S.pipe('rail', [(*a, z), (*b, z)], 0.045, m['iron'], o)
            S.pipe('brace', [(*a, z - 1.9), (*b, z)], 0.032, m['iron'], o)
    for i in range(9):
        S.box('floor', (0.27, 2.5, 0.07), (-1.15 + i * 0.29, rnd.uniform(-0.08, 0.08), h), m['plank'], o, bevel=0.0)
    bags = SK.sand_mat()
    for c in range(3):
        for i in range(5):
            S.sandbag('bag', (-1.1 + i * 0.55 + (c % 2) * 0.15, -1.15, h + 0.16 + c * 0.2), bags, o, rnd.uniform(-0.1, 0.1), 0.36)
        for i in range(3):
            S.sandbag('bag', (-1.25, -0.5 + i * 0.6, h + 0.16 + c * 0.2), bags, o, R90, 0.36)
    for sx in (-0.24, 0.24):
        S.pipe('ladder', [(sx, -2.2, 0), (sx, -1.2, h)], 0.04, m['wood'], o)
    for i in range(19):
        t = (i + 0.5) / 19
        S.cyl('rung', 0.025, 0.5, (0, -2.2 + t, h * t), m['plank'], o, rot=(0, R90, 0), verts=6, bevel=0.0)
    S.cyl('searchlight', 0.24, 0.3, (0.9, -1.2, h + 1.0), m['iron'], o, rot=(R90 + 0.25, 0, 0.3), verts=16, r2=0.2)
    S.cyl('searchlight_glass', 0.2, 0.02, (0.85, -1.36, h + 0.96), m['bulb'], o, rot=(R90 + 0.25, 0, 0.3), verts=16, bevel=0.0)
    S.pipe('aerial', [(1.0, 1.0, h), (1.05, 1.05, h + 5.4)], 0.03, m['iron'], o)
    K.put(o, k, K.crates, -2.4, -0.9, 0.3, 3.2, n=5)
    bpy.context.view_layer.update()
    return o.matrix_world @ Vector((1.05, 1.05, h + 5.4))
