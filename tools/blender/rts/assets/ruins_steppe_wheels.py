"""The steppe's ruins that once rolled (doc 266): a railway boxcar tipped off its wheels, a combine harvester left standing
in the last field it cut. Used by props_steppe.py."""
import math

import bpy
from mathutils import Vector

from assets import ruins_steppe as RU
from kit import flora as F
from kit import shapes as S
from kit import steppe_mats as SM
from kit import timber as TB

TAU = 2 * math.pi


def _group(r, loc, rot):
    """A joint for what stands askew as one piece."""
    o = bpy.data.objects.new('askew', None)
    bpy.context.scene.collection.objects.link(o)
    o.parent, o.location, o.rotation_euler = r, loc, rot
    return o


def _wheelset(r, mat, loc, rot):
    """Two flanged wheels on their axle, lying where they rolled to."""
    g = _group(r, loc, rot)
    for s in (-1, 1):
        S.cyl('tread', 0.19, 0.06, (0, s * 0.3, 0), mat, g, rot=(math.pi / 2, 0, 0), verts=32)
        S.cyl('flange', 0.215, 0.02, (0, s * 0.265, 0), mat, g, rot=(math.pi / 2, 0, 0), verts=32)
        S.cyl('dish', 0.13, 0.08, (0, s * 0.3, 0), SM.dark(), g, rot=(math.pi / 2, 0, 0), verts=24)
        S.cyl('nave', 0.07, 0.12, (0, s * 0.3, 0), mat, g, rot=(math.pi / 2, 0, 0), verts=16)
    S.cyl('axle', 0.03, 0.86, (0, 0, 0), mat, g, rot=(math.pi / 2, 0, 0), verts=12)


def _car_box(t, L, W, H):
    """The car's boarded box: battens over upright boards, the south door open, boards gone from the walls."""
    n = 46
    door = set(range(17, 29))
    t.boarding((-L / 2, -W / 2, 0), (1, 0, 0), (0, 0, 1), n, L / n, H, mat=RU.PAINT, gone=door | {5, 38, 39}, short={6, 33}, out=(0, -1, 0), gap=0.002, warp=0.004)
    t.boarding((-L / 2, W / 2, 0), (1, 0, 0), (0, 0, 1), n, L / n, H, mat=RU.PAINT, gone={12, 13, 30}, out=(0, 1, 0), gap=0.002, warp=0.004)
    for x, gone in ((-L / 2, {3, 9}), (L / 2, {5})):
        t.boarding((x, -W / 2, 0), (0, 1, 0), (0, 0, 1), 16, W / 16, lambda f: H + 0.1 * math.sin(math.pi * f), mat=RU.PAINT, gone=gone,
                   out=(-1 if x < 0 else 1, 0, 0), gap=0.002, warp=0.004)
    for k in range(30):  # its floor, holed
        if k not in (11, 12, 19):
            x = -L / 2 + L * (k + 0.5) / 30
            t.plank((x, -W / 2, 0.02), (x, W / 2, 0.02), L / 30 - 0.004, 0.02, segs=1)
    for k in range(9):  # the door, slid along its rail and off the lower one
        x = 0.3 + 0.056 * k
        t.plank((x, -W / 2 - 0.05, 0.0 - 0.012 * k), (x + 0.02, -W / 2 - 0.045, H * 0.93 - 0.012 * k), 0.054, 0.014, up=(0, -1, 0), mat=RU.PAINT, segs=2)
    for a, b in ((0.08, 0.62), (0.62, 0.08)):
        t.plank((0.28, -W / 2 - 0.07, a), (0.78, -W / 2 - 0.066, b), 0.05, 0.014, up=(0, -1, 0), mat=RU.PAINT, segs=1)


def _car_frame(g, rust, L, W, H):
    """Sills, corner irons, the door's rail, buffers and the last of the brake gear."""
    for y in (-W / 2 - 0.02, W / 2 + 0.02):
        S.box('sill', (L + 0.06, 0.05, 0.1), (0, y, -0.04), rust, g, bevel=0.006)
        S.box('plate', (L + 0.04, 0.04, 0.05), (0, y, H), rust, g, bevel=0.005)
        for x in (-L / 2, -0.44 * L / 2, 0.28 * L / 2, 0.64 * L / 2, L / 2):
            S.box('post', (0.045, 0.035, H), (x, y, H / 2), rust, g, bevel=0.004)
    S.pipe('door_rail', [(-0.5, -W / 2 - 0.075, H * 0.96), (0.95, -W / 2 - 0.075, H * 0.95)], 0.012, rust, g)
    for x in (-1, 1):
        S.box('beam', (0.06, W + 0.06, 0.13), (x * (L / 2 + 0.03), 0, -0.05), rust, g, bevel=0.006)
        for y in (-0.24, 0.24):
            S.cyl('buffer_neck', 0.03, 0.12, (x * (L / 2 + 0.1), y, -0.03), rust, g, rot=(0, math.pi / 2, 0), verts=12)
            S.cyl('buffer', 0.075, 0.025, (x * (L / 2 + 0.17), y, -0.03), rust, g, rot=(0, math.pi / 2, 0), verts=20)
    for k in range(4):
        S.pipe('step', [(-L / 2 + 0.06, -W / 2 - 0.05, 0.12 + 0.15 * k), (-L / 2 + 0.06, -W / 2 - 0.09, 0.12 + 0.15 * k),
                        (-L / 2 + 0.2, -W / 2 - 0.09, 0.12 + 0.15 * k), (-L / 2 + 0.2, -W / 2 - 0.05, 0.12 + 0.15 * k)], 0.008, rust, g)


def ruin_wagon():
    """A boxcar off its wheels and down on one side, its door slid open on nothing, thirty years of grass along it."""
    r, p, t, rnd = RU.start('ruin_wagon', 895, 3, 2)
    rust, L, W, H = SM.iron('s_rust'), 2.3, 0.84, 0.86
    g = _group(r, (0.0, 0.16, 0.2), (-0.17, 0.05, 0.13))  # over to the north, its south side to the sky
    _car_box(t, L, W, H)
    _car_frame(g, rust, L, W, H)

    def roof(u, v):
        y = (v - 0.5) * (W + 0.12)
        return (u - 0.5) * (L + 0.1), y, H + 0.02 + 0.13 * math.cos(y / (W + 0.12) * math.pi) + 0.006 * (math.floor(u * 9) % 2) - 0.09 * math.exp(-((u - 0.4) / 0.08) ** 2 - ((v - 0.45) / 0.3) ** 2)
    TB.sheet('car_roof', roof, SM.zinc('s_zinc_car', 1.0), g, 160, 60, lambda u,
             v: math.hypot((u - 0.41) / 0.075, (v - 0.35) / 0.2) < 0.9 + 0.8 * TB.ragged(u * 2, v, 5, 2) or u > 0.9 + 0.12 * TB.ragged(u, v, 6,
                                                                      9) and v < 0.45 + 0.4 * TB.ragged(u, v, 5, 4), 0.008)
    for k in range(5):  # the brakeman's walk along the ridge, two boards of it gone
        if k not in (2, 3):
            t.plank((-L / 2 + 0.46 * k, 0.05, H + 0.185), (-L / 2 + 0.46 * k + 0.45, 0.05, H + 0.185), 0.13, 0.016, broken=(0.0, 0.08), segs=2)
    S.box('dark', (L * 0.9, W * 0.6, 0.02), (0, 0.12, 0.05), SM.dark(), g, bevel=0.0)
    car = t.obj('car', [SM.boards('s_wood'), SM.boards('s_car_paint', SM.OXBLOOD, 0.62)], g)
    car.location = (0, 0, 0)
    _wheelset(r, rust, (0.8, -0.76, 0.2), (0.1, 0.06, 0.95))
    lying = TB.Timber(896)
    for k in range(5):  # sleepers and lost boards
        a = rnd.uniform(-0.4, 0.5)
        x, y = -0.55 + 0.26 * k, -0.66 - 0.05 * (k % 2)
        lying.plank((x, y, 0.03), (x + 0.36 * math.cos(a), y + 0.36 * math.sin(a), 0.03), 0.07, 0.03, mat=RU.PAINT if k % 2 else RU.PLAIN, broken=(0.03, 0.08))
    RU.weeds(p, rnd, 2.9, 1.7, 15, [(-0.1, -0.48, 260, 0.2, 0.36), (0.95, -0.45, 190, 0.13, 0.36), (-1.25, 0.1, 190, 0.13, 0.38), (0.1, 0.1, 90, 0.12, 0.5)])
    RU.finish(p, lying, r, 'ruin_wagon', SM.OXBLOOD, 0.5)
    return (0.1, 0.0, 0.5), 4.4


def _reel(g, mat, wood, x, y0, y1, rad, z):
    """The reel that laid the corn on the table: five bats on spiders, one bat gone, one hanging."""
    S.cyl('reel_axle', 0.022, y1 - y0 + 0.1, (x, (y0 + y1) / 2, z), mat, g, rot=(math.pi / 2, 0, 0), verts=10)
    for k in range(6):
        a = k * TAU / 6 + 0.3
        q = Vector((x + math.cos(a) * rad, 0, z + math.sin(a) * rad))
        for y in (y0 + 0.05, (y0 + y1) / 2, y1 - 0.05):
            S.pipe('spider', [(x, y, z), (q.x, y, q.z)], 0.009, mat, g)
        if k == 2:
            continue
        drop = 0.16 if k == 4 else 0.0
        wood.plank((q.x, y0, q.z - drop), (q.x + 0.02, y1, q.z), 0.075, 0.014, up=(math.cos(a), 0, math.sin(a)), mat=RU.PAINT, broken=(0.1 if drop else 0.01, 0.01))
        for i in range(9):
            y = y0 + (i + 0.5) * (y1 - y0) / 9
            S.pipe('tine', [(q.x, y, q.z), (q.x + 0.03, y, q.z - 0.09)], 0.004, mat, g)


def _table(g, coat, rust, y0, y1):
    """The cutting table: a trough of sheet with the cutter bar's fingers before it."""
    TB.sheet('table', lambda u, v: (-1.36 + 0.5 * u, y0 + (y1 - y0) * v, 0.13 + 0.3 * max(0.0, u - 0.42) ** 1.2 * 1.4 - 0.05 * math.sin(math.pi * min(1, u * 1.6))),
             coat, g, 20, 30,
             lambda u, v: math.hypot((u - 0.3) / 0.22, (v - 0.72) / 0.12) < 0.8 + 0.6 * TB.ragged(u, v, 6, 3), 0.012)
    for y in (y0, y1):
        S.prism('divider', [(-1.52, 0.05), (-0.86, 0.09), (-0.86, 0.46), (-1.1, 0.36)], 0.03, (0, y, 0), coat, g, bevel=0.006, axis='Y')
    S.box('cutter', (0.05, y1 - y0, 0.025), (-1.37, (y0 + y1) / 2, 0.11), rust, g, bevel=0.004)
    for i in range(20):
        if i not in (6, 13, 14):
            S.pipe('finger', [(-1.36, y0 + 0.05 + (y1 - y0 - 0.1) * i / 19, 0.11), (-1.46, y0 + 0.05 + (y1 - y0 - 0.1) * i / 19, 0.095)], 0.008, rust, g)


def _pulleys(g, rust, belt):
    """The near side's pulleys, a chain still on two of them, the big belt torn and hanging."""
    y = -0.345
    for x, z, rad in ((-0.32, 0.5, 0.11), (0.08, 0.62, 0.17), (0.42, 0.42, 0.09), (0.66, 0.66, 0.12), (-0.02, 0.33, 0.07)):
        S.cyl('pulley', rad, 0.05, (x, y, z), rust, g, rot=(math.pi / 2, 0, 0), verts=28)
        S.cyl('face', rad * 0.72, 0.056, (x, y, z), SM.dark(), g, rot=(math.pi / 2, 0, 0), verts=24)
        S.cyl('hub', rad * 0.3, 0.09, (x, y, z), rust, g, rot=(math.pi / 2, 0, 0), verts=12)
        for k in range(4):
            a = k * TAU / 4 + x
            S.pipe('arm', [(x, y - 0.03, z), (x + math.cos(a) * rad * 0.85, y - 0.03, z + math.sin(a) * rad * 0.85)], rad * 0.09, rust, g)
    S.pipe('chain', [(0.42, y - 0.02, 0.33), (0.66, y - 0.02, 0.54)], 0.008, rust, g)
    S.pipe('chain', [(0.36, y - 0.02, 0.48), (0.57, y - 0.02, 0.73)], 0.008, rust, g)
    line = [Vector(q) for q in ((-0.34, y, 0.61), (-0.1, y, 0.72), (0.06, y, 0.8), (0.2, y - 0.01, 0.74), (0.25, y - 0.02, 0.6), (0.27, y - 0.03, 0.4),
                                (0.25, y - 0.07, 0.22), (0.31, y - 0.12, 0.1), (0.42, y - 0.18, 0.04), (0.52, y - 0.17, 0.03))]
    TB.sheet('belt', lambda u, v: F._along(line, u) + Vector((0, (v - 0.5) * 0.045, 0)), belt, g, 40, 1, None, 0.008)


def _body(g, coat, rust, tin):
    """The threshing body, the grain tank on it, the straw hood behind, engine, stack, platform, seat and wheel."""
    S.prism('body', [(-0.62, 0.3), (0.72, 0.36), (0.98, 0.5), (1.02, 0.82), (0.5, 0.86), (-0.5, 0.84), (-0.66, 0.6)], 0.6, (0, 0, 0), coat, g, bevel=0.012, axis='Y')
    S.prism('feeder', [(-0.94, 0.2), (-0.56, 0.36), (-0.52, 0.72), (-0.92, 0.46)], 0.36, (0, 0.04, 0), coat, g, bevel=0.01, axis='Y')
    for x in (-0.42, -0.12, 0.2, 0.52, 0.8):  # ribs pressed into the sheet
        S.box('rib', (0.025, 0.625, 0.4), (x, 0, 0.64), coat, g, bevel=0.006)
    TB.sheet('hood', lambda u, v: (0.98 + 0.36 * u, (v - 0.5) * 0.62, 0.84 - 0.32 * u * u + 0.05 * math.sin(math.pi * v)), coat, g, 12, 16, lambda u,
             v: u > 0.75 + 0.3 * TB.ragged(u, v, 5, 7), 0.01)
    TB.sheet('bin', lambda u, v: (0.3 + (0.3 + 0.06 * v) * max(-1, min(1, 1.35 * math.cos(u * TAU))),
                                  0.02 + (0.24 + 0.05 * v) * max(-1, min(1, 1.35 * math.sin(u * TAU))), 0.84 + 0.3 * v), tin, g, 48, 8,
             lambda u, v: v > 0.55 and 0.7 < u < 0.78, 0.01)
    S.box('bin_in', (0.5, 0.4, 0.02), (0.3, 0.02, 0.93), SM.dark(), g, bevel=0.0)
    S.box('engine', (0.3, 0.34, 0.2), (0.78, 0.04, 0.92), rust, g)
    S.pipe('stack', [(0.8, 0.1, 1.0), (0.81, 0.1, 1.28), (0.86, 0.1, 1.36)], 0.022, rust, g)
    S.box('deck', (0.36, 0.56, 0.02), (-0.36, 0, 0.87), rust, g)
    S.pipe('column', [(-0.5, 0.06, 0.86), (-0.44, 0.06, 1.1)], 0.012, rust, g)
    S.pipe('steering', [(-0.44 + 0.03 * math.cos(a), 0.06 + 0.1 * math.sin(a), 1.11 + 0.09 * math.cos(a) * 0.35) for a in (k * TAU / 20 for k in range(21))], 0.009,
           rust, g)
    S.pipe('seat_leg', [(-0.24, 0.06, 0.86), (-0.22, 0.06, 1.0)], 0.014, rust, g)
    S.sphere('seat', 0.085, (-0.2, 0.06, 1.02), rust, g, scale=(1.0, 1.1, 0.3))
    S.pipe('handrail', [(-0.52, -0.27, 0.87), (-0.52, -0.27, 1.13), (-0.2, -0.27, 1.12), (-0.16, -0.29, 0.94)], 0.01, rust, g)
    S.pipe('auger', [(0.42, -0.2, 0.96), (0.46, -0.34, 1.12), (0.86, -0.46, 0.86), (1.18, -0.56, 0.62)], 0.045, tin, g)


def ruin_harvester():
    """A combine that stopped in the middle of a field: pale blue once, its reel ragged, the big belt torn and hanging, one
    wheel sunk to the axle, the corn it did not cut grown up through the table."""
    r, p, t, rnd = RU.start('ruin_harvester', 897, 3, 2)
    rust, coat, tin = SM.iron('s_rust'), SM.iron('s_blue', SM.PALE_BLUE, 0.46), SM.zinc('s_zinc', 0.6)
    g = _group(r, (0.06, 0.08, -0.02), (0.05, -0.02, 0.06))
    y0, y1 = -0.78, 0.74
    _table(g, coat, rust, y0, y1)
    wood = TB.Timber(898)
    _reel(g, rust, wood, -1.16, y0 + 0.05, y1 - 0.05, 0.26, 0.47)
    wood.obj('bats', [SM.boards('s_wood'), SM.boards('s_bat', SM.OXBLOOD, 0.5)], g)
    _body(g, coat, rust, tin)
    _pulleys(g, rust, SM.dark('s_belt'))
    for y, z in ((-0.46, 0.3), (0.44, 0.33)):
        TB.wheel('drive', 0.33, 0.11, rust, g, (-0.42, y, z), (math.pi / 2, 0.2 if y > 0 else 0.0, 0), spokes=10, rim=0.035, hub=0.065)
        for k in range(16):  # lugs
            a = k * TAU / 16
            S.box('lug', (0.035, 0.13, 0.025), (-0.42 + math.cos(a) * 0.345, y, z + math.sin(a) * 0.345), rust, g, bevel=0.0, rot=(0, math.pi / 2 - a, 0))
    for y, z in ((-0.36, 0.14), (0.34, 0.17)):
        TB.wheel('steer', 0.18, 0.08, rust, g, (0.82, y, z), (math.pi / 2, 0.0, 0.35), spokes=6, rim=0.028, hub=0.045)
    S.cyl('rear_axle', 0.025, 0.76, (0.82, 0, 0.16), rust, g, rot=(math.pi / 2, 0, 0), verts=10)
    for k in range(4):
        S.pipe('ladder', [(-0.62, -0.3 - 0.03, 0.8 - 0.14 * k), (-0.76, -0.3 - 0.03, 0.8 - 0.14 * k)], 0.009, rust, g)
    RU._hay(p, (1.22, -0.05), 0.2, 420)
    RU.weeds(p, rnd, 2.85, 1.75, 14, [(-1.12, -0.35, 230, 0.16, 0.48), (-1.05, 0.4, 170, 0.14, 0.44), (0.25, -0.42, 170, 0.14, 0.3), (0.95, -0.4, 150, 0.12, 0.34)])
    RU.finish(p, t, r, 'ruin_harvester', SM.PALE_BLUE)
    return (0.1, 0.0, 0.5), 4.5


ITEMS = [('ruin_harvester', ruin_harvester), ('ruin_wagon', ruin_wagon)]
