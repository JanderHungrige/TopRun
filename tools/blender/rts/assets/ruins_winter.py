"""The winter's ruins (doc 273): a research winter that ended in a hurry. A hut of faded orange panels, a greenhouse with snow
on its dead beds, a shelter of cloth over hoops with its stove gone cold. No signs, no letters, nobody. Used by
props_winter.py; what stood and drove is in ruins_winter_iron.py."""
import math
import random

from mathutils import Vector

from assets import winter_small as WT
from assets import winter_snow as WN
from assets import winter_spruce as WS
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import meadow as G
from kit import shapes as S
from kit import timber as TB
from kit import winter_mats as WM

WOOD, PAINT = 0, 1
LOAD, ICE, STRAW = 0, 1, 2
ORANGE, TEAL, RED = (0.5, 0.16, 0.05), (0.09, 0.2, 0.22), (0.36, 0.06, 0.045)


def start(name, seed, w, h, high=0.14):
    """The model's root, its loose snow, its timber and a random source, in a drift."""
    r, p = WS.start(name, seed)
    WN.drift(r, w, h, seed, high, soft=0.4)
    return r, p, TB.Timber(seed), random.Random(seed)


def finish(p, t, r, name, paint=ORANGE, left=0.4):
    TB.sink(r)
    p.obj(name + '_snow', [WM.snow('w_load'), WM.ice('w_icicle', 0.2), FM.leaf('w_straw', WM.STRAW, rough=0.7, trans=0.2)], r, clip=0.0)
    t.obj(name, [WM.boards('w_wood'), WM.boards('w_wood_paint', paint, left)], r, clip=0.0)


def painted(name, col, left=0.75, much=1.0):
    """Sheet metal with most of its paint left, rust where it went, snow on top."""
    return WM.iron(name, col, left, much=much)


def roof_snow(p, x0, x1, y0, y1, at, thick=0.07, n=26, torn=None):
    """Snow lying on a roof whose height is `at`(x, y): pillows run into one another, one corner slid off."""
    for i in range(n):
        x, y = p.r.uniform(x0, x1), p.r.uniform(y0, y1)
        if torn and torn(x, y):
            continue
        s = p.r.uniform(0.2, 0.42)
        F.blob(p, (x, y, at(x, y) + thick * 0.1), (s, s * 0.7, thick * p.r.uniform(0.55, 0.9)), LOAD, 0.5, subdiv=3, rough=0.04)


def _panels(r, rnd, x0, x1, y, z0, z1, n, skin, gone=(), gap=0.012, side=-1):
    """A wall of insulated panels with pressed ribs; the `gone` ones fell out."""
    w = (x1 - x0) / n
    for i in range(n):
        if i in gone:
            continue
        x = x0 + w * (i + 0.5)
        S.box('panel', (w - gap, 0.05, z1 - z0), (x, y, (z0 + z1) / 2), skin, r, 0.012, (rnd.uniform(-0.012, 0.012), 0, 0))
        for k in (-0.25, 0.25):
            S.box('rib', (0.02, 0.012, (z1 - z0) * 0.86), (x + k * w, y + side * 0.03, (z0 + z1) / 2), skin, r, 0.004)


def _hut_front(r, p, rnd, skin, dark, y):
    """The south wall: a door ajar, a window out, one panel on the snow before it."""
    _panels(r, rnd, -1.22, 1.22, y, 0.14, 0.86, 7, skin, {2, 4})
    S.box('hole', (0.33, 0.02, 0.7), (0.35, y + 0.05, 0.5), dark, r, 0.0)
    S.box('door_dark', (0.33, 0.02, 0.7), (-0.35, y + 0.05, 0.5), dark, r, 0.0)
    S.box('door', (0.32, 0.035, 0.68), (-0.5, y - 0.13, 0.48), painted('w_teal', TEAL, 0.6), r, 0.01, (0, 0, -1.0))
    S.box('sill', (0.36, 0.06, 0.24), (0.35, y, 0.26), skin, r, 0.01)
    S.box('frame', (0.36, 0.05, 0.03), (0.35, y - 0.01, 0.4), dark, r, 0.005)
    S.box('fallen', (0.34, 0.05, 0.7), (0.72, y - 0.24, 0.07), skin, r, 0.012, (1.35, 0.06, 0.25))
    for k in range(3):
        S.box('step', (0.36, 0.1, 0.03), (-0.36, y - 0.1 - 0.1 * k, 0.13 - 0.045 * k), dark, r, 0.004)
    WN.icicles(p, (-1.25, y - 0.09, 0.88), (1.25, y - 0.09, 0.88), 34, 0.24, ICE)


def ruin_hut():
    """The hut: faded orange panels on a low steel frame, its flue bent, its flat roof sagging under the snow."""
    r, p, t, rnd = start('ruin_hut', 1081, 3, 2, 0.2)
    skin, dark, rust = painted('w_orange', ORANGE, 0.72), M.plain('w_hole', (0.012, 0.013, 0.016), rough=1.0), WM.iron('w_rust')
    y0, y1 = -0.58, 0.62
    S.box('frame', (2.5, 1.24, 0.09), (0, 0.02, 0.09), rust, r, 0.01)
    _hut_front(r, p, rnd, skin, dark, y0)
    _panels(r, rnd, -1.22, 1.22, y1, 0.14, 0.86, 7, skin, side=1)
    for x in (-1.24, 1.24):
        S.box('gable', (0.05, 1.2, 0.72), (x, 0.02, 0.5), skin, r, 0.012)
    S.box('roof', (2.66, 1.42, 0.06), (0, 0.02, 0.9), rust, r, 0.02, (0.03, 0, 0))
    S.box('edge', (2.68, 0.03, 0.09), (0, y0 - 0.1, 0.87), painted('w_teal', TEAL, 0.6), r, 0.006)

    def top(x, y):
        return 0.93 - 0.05 * math.exp(-((x - 0.3) / 0.5) ** 2)
    roof_snow(p, -1.2, 1.2, -0.5, 0.62, top, 0.1, 44, lambda x, y: x > 0.72 and y < -0.1)
    S.pipe('flue', [(-0.82, 0.3, 0.85), (-0.82, 0.3, 1.25), (-0.74, 0.28, 1.42), (-0.5, 0.24, 1.5)], 0.045, rust, r)
    S.cyl('hatch', 0.17, 0.08, (0.95, -0.28, 0.96), skin, r)
    for x, a in ((1.5, 0.2), (1.42, -0.25)):  # drums at the gable
        S.cyl('drum', 0.12, 0.34, (x, a, 0.16), painted('w_red', RED, 0.5), r, (0.06, 0.04, 0))
    t.plank((-1.45, -0.3, 0.02), (-1.3, 0.35, 0.34), 0.1, 0.02, mat=WOOD)
    t.plank((-1.55, -0.1, 0.02), (-1.3, 0.45, 0.3), 0.1, 0.02, mat=PAINT)
    finish(p, t, r, 'ruin_hut')
    return (0.3, 0.0, 0.4), 4.5


def _arch(x, half, high, n=16):
    return [(x, -half * math.cos(a), high * math.sin(a) ** 0.8) for a in (math.pi * i / n for i in range(n + 1))]


def _panes(r, rnd, xs, half, high, glass, gone):
    """Glass between the ribs; many panes out, a few cracked and hanging."""
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        for k in range(6):
            if (i, k) in gone:
                continue
            a0, a1 = math.pi * k / 6 + 0.02, math.pi * (k + 1) / 6 - 0.02
            TB.sheet('pane', lambda u, v, a=a, b=b, a0=a0, a1=a1: (a + 0.015 + (b - a - 0.03) * u, -half * math.cos(a0 + (a1 - a0) * v), high * max(0, math.sin(a0 + (a1 - a0) * v)) ** 0.8),
                     glass, r, 6, 5, (lambda u, v, s=i * 7 + k: TB.ragged(u, v, 3.0, s) > 0.25) if (i + k) % 3 == 0 else None, 0.005)


def ruin_greenhouse():
    """A greenhouse: arched ribs, half its glass in, snow on the beds, brown stalks still tied to their sticks."""
    r, p, t, rnd = start('ruin_greenhouse', 1082, 3, 2, 0.1)
    glass = M.Tree('w_glass')
    glass.bsdf.inputs['Base Color'].default_value = (0.34, 0.46, 0.5, 1)
    glass.bsdf.inputs['Roughness'].default_value = 0.12
    glass.bsdf.inputs['Alpha'].default_value = 0.42
    glass.mat['nodust'] = True
    frame, half, high = painted('w_white', (0.5, 0.52, 0.5), 0.6), 0.72, 0.98
    xs = [-1.3 + 0.433 * i for i in range(7)]
    for i, x in enumerate(xs):
        pts = _arch(x + (0.1 if i == 5 else 0), half, high)
        S.pipe('rib', pts[:12] if i == 5 else pts, 0.018, frame, r)
    for k in range(1, 6):
        a = math.pi * k / 6
        S.pipe('rail', [(x, -half * math.cos(a), high * math.sin(a) ** 0.8) for x in (xs[:5] if k == 4 else xs)], 0.011, frame, r)
    _panes(r, rnd, xs, half, high, glass.mat, {(1, 1), (1, 2), (2, 1), (4, 1), (4, 2), (4, 3), (4, 4), (5, 3), (5, 4), (5, 1), (3, 3), (0, 2), (2, 4)})
    for y in (-0.36, 0.34):  # beds
        for s in (-0.16, 0.16):
            t.plank((-1.2, y + s, 0.1), (1.2, y + s, 0.1), 0.19, 0.022, up=(0, 1, 0), segs=6)
        F.blob(p, (0, y, 0.15), (1.16, 0.15, 0.06), LOAD, 0.5, subdiv=4, rough=0.03)
        for k in range(13):
            x = -1.1 + 0.18 * k + rnd.uniform(-0.03, 0.03)
            t.pole((x, y, 0.1), (x + rnd.uniform(-0.05, 0.05), y, 0.5 + rnd.uniform(0, 0.15)), 0.007, 0.005, sides=5, segs=2)
            for _ in range(7):
                G.ribbon(p, G.path(Vector((x, y, rnd.uniform(0.25, 0.5))), Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0.1)).normalized(), 0.11, 1.2, 4), 0.013, STRAW, 0.05, 0.4)
    roof_snow(p, -1.2, 0.2, 0.0, 0.25, lambda x, y: high * math.sin(math.acos(min(1, abs(y) / half))) ** 0.8, 0.05, 16)
    WN.icicles(p, (xs[0], -0.5, 0.74), (xs[3], -0.5, 0.74), 14, 0.16, ICE)
    finish(p, t, r, 'ruin_greenhouse')
    r.rotation_euler = (0, 0, -0.42)  # its arched end shows
    return (0.3, 0.0, 0.35), 4.4


def ruin_shelter():
    """A shelter of cloth over hoops, its west end torn open and flapping stiff with ice; skis stuck upright in the snow, a
    ring of stones with black logs."""
    r, p, t, _rnd = start('ruin_shelter', 1083, 2, 2, 0.09)
    cloth, rust = WM.snowed(M.canvas((0.34, 0.13, 0.06)), 0.5, 0.8), WM.iron('w_rust')
    half, high, low = 0.6, 0.84, 0.06

    def at(u, v):
        a, x = math.pi * v, -0.5 + 1.15 * u
        sag = 1 - 0.06 * math.sin(u * 3 * math.pi) ** 2
        flap = 0.16 * max(0, 0.16 - u) / 0.16
        return x - flap * math.sin(5 * a), 0.28 - half * math.cos(a) * sag - flap * math.cos(a), max(0.0, high * math.sin(a)) ** 0.9 * sag

    def torn(u, v):
        return u < 0.34 - 0.5 * abs(v - 0.35) + 0.14 * TB.ragged(u, v, 6.0, 2.0)
    TB.sheet('cloth', at, cloth, r, 46, 36, torn, 0.012)
    for x in (-0.48, -0.1, 0.28, 0.64):
        S.pipe('hoop', [(x, 0.28 + y * half * 0.98, z * high * 0.98) for _x, y, z in _arch(0, 1, 1)], 0.011, rust, r)
    S.box('floor', (1.1, 0.9, 0.03), (0.06, 0.28, 0.03), M.plain('w_hole', (0.012, 0.013, 0.016), rough=1.0), r, 0.0)
    roof_snow(p, 0.0, 0.5, 0.2, 0.42, lambda x, y: high * 0.96, 0.05, 7)
    for k, (x, lean) in enumerate(((-0.82, 0.05), (-0.74, -0.06), (0.86, 0.1))):  # skis
        t.plank((x, 0.62, -0.02), (x + lean, 0.66, 0.8), 0.04, 0.012, up=(0, -1, 0), mat=PAINT, segs=6)
    for k in range(9):  # the cold hearth
        a = k * 0.7
        F.blob(t, (-0.2 + math.cos(a) * 0.19, -0.62 + math.sin(a) * 0.16, low + 0.035), (0.055, 0.045, 0.045), WOOD, 0.2, subdiv=2, rough=0.2)
    for a, b in (((-0.34, -0.66, 0.1), (-0.05, -0.56, 0.16)), ((-0.28, -0.51, 0.1), (-0.1, -0.74, 0.17))):
        F.tube(p, [a, b], [0.028, 0.022], STRAW, 0.0, sides=7)
    S.cyl('pot', 0.085, 0.1, (0.16, -0.68, 0.11), rust, r, (0.5, 0.2, 0))
    WT.crate(t, (0.7, -0.52, low), 0.28, 0.3)
    finish(p, t, r, 'ruin_shelter', RED, 0.5)
    return (0.2, 0.0, 0.34), 3.6


ITEMS = [('ruin_hut', ruin_hut), ('ruin_greenhouse', ruin_greenhouse), ('ruin_shelter', ruin_shelter)]
