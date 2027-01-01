"""The winter's ruins that stood, drove or floated (doc 273): a weather mast the wind has laid over its instrument box, a tracked
snow tractor sunk to its cab, a cargo sledge left with its load, a boat the lake has lifted in its ice. Used by props_winter.py."""
import math

from mathutils import Vector

from assets import ruins_winter as RW
from assets import winter_small as WT
from assets import winter_snow as WN
from kit import flora as F
from kit import materials as M
from kit import shapes as S
from kit import timber as TB
from kit import winter_mats as WM

WOOD, PAINT = RW.WOOD, RW.PAINT
LOAD, ICE, STRAW = RW.LOAD, RW.ICE, RW.STRAW
YELLOW = (0.5, 0.33, 0.05)


def _lattice(r, mat, a, b, wide0, wide1, n, thick=0.014):
    """A three-legged lattice mast from a to b."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized()
    v = d.cross(u)

    def leg(k, t):
        w, c = (wide0 + (wide1 - wide0) * t) / 2, k * 2 * math.pi / 3
        return a.lerp(b, t) + (u * math.cos(c) + v * math.sin(c)) * w
    for k in range(3):
        S.pipe('leg', [leg(k, t / 6) for t in range(7)], thick, mat, r)
        zig = [leg((k + i) % 3 if i % 2 else k, i / n) for i in range(n + 1)]
        S.pipe('brace', zig, thick * 0.55, mat, r)


def ruin_mast():
    """The mast snapped above its foot and lying southward over the fence of its garden; the cups and the vane in the snow; the
    white instrument box on its legs still standing."""
    r, p, t, rnd = RW.start('ruin_mast', 1091, 2, 3, 0.1)
    red, white, dark = RW.painted('w_red', RW.RED, 0.6), RW.painted('w_white', (0.55, 0.57, 0.56), 0.8), M.plain('w_hole', (0.012, 0.013, 0.016), rough=1.0)
    _lattice(r, red, (-0.5, 0.95, 0.0), (-0.46, 0.93, 0.62), 0.3, 0.27, 5)
    _lattice(r, red, (-0.42, 0.78, 0.6), (0.42, -1.2, 0.14), 0.26, 0.12, 15)
    S.box('foot', (0.44, 0.44, 0.1), (-0.5, 0.95, 0.06), M.concrete(), r, 0.02)
    tip = Vector((0.46, -1.28, 0.16))
    S.pipe('yard', [tip + Vector((-0.34, 0.06, 0.0)), tip + Vector((0.3, -0.1, 0.1))], 0.012, dark, r)
    for k in range(3):  # the wind cups
        a = k * 2.1 + 0.4
        q = tip + Vector((0.3 + 0.12 * math.cos(a), -0.1 + 0.12 * math.sin(a), 0.12))
        S.pipe('arm', [tip + Vector((0.3, -0.1, 0.12)), q], 0.006, dark, r)
        S.sphere('cup', 0.04, q, white, r, (1, 1, 0.7))
    box = Vector((0.55, 0.62, 0.0))  # the instrument box: louvres, a roof, one door open
    for x in (-0.17, 0.17):
        for y in (-0.13, 0.13):
            t.plank(box + Vector((x, y, 0)), box + Vector((x * 0.9, y * 0.9, 0.62)), 0.035, 0.035, mat=WOOD, up=(0, 1, 0), segs=2)
    S.box('inside', (0.34, 0.26, 0.32), box + Vector((0, 0, 0.74)), dark, r, 0.0)
    for k in range(7):
        S.box('louvre', (0.38, 0.03, 0.035), box + Vector((0, -0.15, 0.61 + 0.045 * k)), white, r, 0.003, (0.5, 0, 0))
        S.box('louvre', (0.03, 0.3, 0.035), box + Vector((0.18, 0, 0.61 + 0.045 * k)), white, r, 0.003, (0, 0.5, 0))
    S.box('lid', (0.5, 0.42, 0.03), box + Vector((0, 0, 0.95)), white, r, 0.005, (0.1, 0, 0))
    F.blob(p, box + Vector((0, 0.02, 0.985)), (0.23, 0.19, 0.045), LOAD, 0.5, subdiv=3, rough=0.05)
    for a, b in (((-0.45, 0.93, 0.6), (-0.95, 0.3, 0.05)), ((-0.42, 0.9, 0.62), (0.6, 1.25, 0.03)), ((0.1, -0.5, 0.3), (0.8, -0.72, 0.05))):  # stays, slack
        S.pipe('stay', F.curve(a, b, (0, 0, -0.1), n=8), 0.005, dark, r)
    for k in range(5):
        t.pole((-0.95, 1.1 - 0.46 * k, 0.0), (-0.95 + rnd.uniform(-0.08, 0.08), 1.1 - 0.46 * k, 0.34), 0.016, 0.014, sides=6, segs=2)
    RW.finish(p, t, r, 'ruin_mast')
    return (0.2, 0.0, 0.35), 4.2


def _track(r, x0, x1, y, wide, mat, dark):
    """A broad snow track: a belt with bars, wheels inside, its lower run under the snow."""
    pts = [(x0 + 0.02, 0.08), (x0 + 0.16, 0.0), (x1 - 0.16, 0.0), (x1 - 0.02, 0.1), (x1 - 0.05, 0.27), (x1 - 0.2, 0.33), (x0 + 0.2, 0.31), (x0 + 0.05, 0.24)]
    S.prism('belt', pts, wide, (0, y, 0.02), dark, r, 0.03, axis='Y')
    n = 17
    for i in range(n):
        x = x0 + 0.1 + (x1 - x0 - 0.2) * i / (n - 1)
        S.box('bar', (0.03, wide + 0.03, 0.03), (x, y, 0.35 - 0.06 * abs(2 * i / (n - 1) - 1) ** 3), mat, r, 0.006)
    for i in range(5):
        S.cyl('wheel', 0.1, 0.03, (x0 + 0.24 + (x1 - x0 - 0.48) * i / 4, y - wide / 2 - 0.01, 0.16), mat, r, (math.pi / 2, 0, 0), 16)


def ruin_snowcat():
    """A tracked snow tractor in worn yellow, nose down in a drift, its cab door open, the blade still raised."""
    r, p, t, _rnd = RW.start('ruin_snowcat', 1092, 3, 2, 0.2)
    skin, rust, dark = RW.painted('w_yellow', YELLOW, 0.72), WM.iron('w_rust'), M.plain('w_hole', (0.012, 0.013, 0.016), rough=1.0)
    body = S.root('cat')
    body.parent = r
    for y in (-0.5, 0.5):
        _track(body, -1.0, 0.95, y, 0.34, rust, M.rubber())
    S.box('hull', (1.86, 0.62, 0.3), (-0.02, 0, 0.34), skin, body, 0.03)
    S.prism('cab', [(-0.12, 0.48), (0.68, 0.48), (0.72, 0.7), (0.5, 1.05), (-0.1, 1.07)], 0.72, (0, 0, 0), skin, body, 0.03, axis='Y')
    glass = M.Tree('w_cabglass')
    glass.bsdf.inputs['Base Color'].default_value = (0.03, 0.05, 0.06, 1)
    glass.bsdf.inputs['Roughness'].default_value = 0.15
    glass.mat['nodust'] = True
    S.box('side_glass', (0.42, 0.02, 0.26), (0.22, -0.365, 0.85), glass.mat, body, 0.01)
    S.box('front_glass', (0.02, 0.6, 0.3), (0.63, 0, 0.87), dark, body, 0.01, (0, -0.55, 0))
    S.box('door', (0.38, 0.03, 0.56), (-0.24, -0.53, 0.78), skin, body, 0.01, (0, 0, 1.0))
    S.box('bed', (0.86, 0.7, 0.04), (-0.58, 0, 0.52), rust, body, 0.01)
    for y in (-0.34, 0.34):
        S.box('board', (0.86, 0.03, 0.16), (-0.58, y, 0.6), skin, body, 0.008)
    for k, (x, y) in enumerate(((-0.8, -0.1), (-0.78, 0.17), (-0.46, 0.08))):
        S.cyl('drum', 0.11, 0.3, (x, y, 0.69), RW.painted('w_teal' if k else 'w_red', RW.TEAL if k else RW.RED, 0.5), body, (0.02, 0.03, 0))
    S.prism('blade', [(1.16, 0.06), (1.26, 0.1), (1.2, 0.3), (1.26, 0.52), (1.2, 0.54), (1.12, 0.3)], 1.34, (0, 0, 0), rust, body, 0.01, axis='Y')
    for y in (-0.3, 0.3):
        S.pipe('arm', [(0.8, y, 0.3), (1.14, y, 0.28)], 0.03, rust, body)
    S.pipe('exhaust', [(-0.16, 0.3, 0.6), (-0.16, 0.3, 1.2), (-0.22, 0.3, 1.27)], 0.026, rust, body)
    for y in (-0.2, 0.2):
        S.cyl('lamp', 0.05, 0.05, (0.56, y, 1.1), dark, body, (0, math.pi / 2, 0), 14)
    body.rotation_euler, body.location = (0.05, 0.07, 0.24), (0, 0.02, -0.07)
    RW.roof_snow(p, -0.05, 0.36, -0.2, 0.26, lambda x, y: 1.0, 0.07, 9)
    for at, s in (((1.15, 0.25, 0.1), (0.5, 0.6, 0.2)), ((-0.2, 0.78, 0.08), (0.9, 0.26, 0.24))):  # the drift over its nose and its lee side
        F.blob(p, at, s, LOAD, 0.5, subdiv=4, rough=0.03)
    RW.finish(p, t, r, 'ruin_snowcat')
    return (0.3, 0.0, 0.4), 4.5


def ruin_sledge():
    """A long cargo sledge, one runner broken, its crates still under a tarpaulin that has come loose; the traces run off into
    the snow."""
    r, p, t, rnd = RW.start('ruin_sledge', 1093, 2, 2, 0.07)
    tarp = WM.snowed(M.canvas((0.16, 0.19, 0.17)), 0.45, 0.75)
    lift = 0.16
    for y in (-0.3, 0.3):
        run = [(-0.92, y, 0.06), (-0.5, y, 0.04), (0.55, y, 0.05), (0.84, y, 0.14), (0.96, y, 0.32), (0.9, y, 0.42)]
        for a, b in zip(run, run[1:]):
            if not (y < 0 and a[0] == -0.92):
                t.plank(a, b, 0.05, 0.03, up=(0, 1, 0), mat=WOOD, warp=0.0, segs=2)
        for x in (-0.55, 0.0, 0.5):
            t.plank((x, y, 0.05), (x, y * 0.9, lift + 0.03), 0.05, 0.03, up=(0, 1, 0), segs=1)
    for k in range(7):
        t.plank((-0.75 + 0.22 * k, -0.4, lift + 0.04), (-0.75 + 0.22 * k, 0.4, lift + 0.04), 0.12, 0.022, mat=PAINT if k % 3 == 1 else WOOD)
    for at, s, a in (((-0.5, 0.1, lift + 0.05), 0.34, 0.1), ((-0.48, -0.24, lift + 0.05), 0.26, -0.2), ((0.34, 0.06, lift + 0.05), 0.36, 0.15)):
        WT.crate(t, at, s, a)

    def at(u, v):
        x, y = -0.32 + 0.92 * u, -0.5 + 1.0 * v
        over = math.exp(-((x - 0.36) / 0.3) ** 4 - ((y - 0.06) / 0.28) ** 4)
        z = lift + 0.07 + 0.36 * over + 0.02 * TB.ragged(u, v, 4.0, 1.0)
        if y < -0.3:
            z -= (-0.3 - y) * 0.9
        return x, y, max(0.05, z)
    TB.sheet('tarp', at, tarp, r, 34, 34, lambda u, v: u < 0.12 + 0.16 * TB.ragged(u, v, 5.0, 4.0), 0.01)
    for y in (-0.28, 0.28):
        S.pipe('rope', F.curve((-0.3, y, lift + 0.12), (0.66, -y * 0.4, lift + 0.16), (0, 0, 0.32), n=10), 0.008, WM.iron('w_rust'), r)
    S.pipe('trace', [(0.9, -0.28, 0.3), (1.05, -0.5, 0.1), (0.9, -0.78, 0.07), (0.5, -0.86, 0.07), (0.3, -0.74, 0.07)], 0.009, M.canvas((0.3, 0.26, 0.2)), r)
    S.cyl('can', 0.08, 0.18, (-0.9, -0.55, 0.11), RW.painted('w_red', RW.RED, 0.5), r, (1.3, 0, 0.5))
    F.blob(p, (0.36, 0.08, lift + 0.44), (0.22, 0.18, 0.035), LOAD, 0.5, subdiv=3, rough=0.05)
    F.blob(p, (-0.48, 0.3, lift + 0.3), (0.2, 0.14, 0.05), LOAD, 0.5, subdiv=3, rough=0.05)
    RW.finish(p, t, r, 'ruin_sledge', (0.1, 0.2, 0.3), 0.3)
    return (0.1, 0.0, 0.25), 3.4


def _floe(r, x, y, size, tilt, turn, mat, seed):
    """One plate of ice, pushed up on edge."""
    pts = [Vector((math.cos(a) * size * (0.8 + 0.35 * math.sin(seed + 3 * k)), math.sin(a) * size * 0.8 * (0.85 + 0.3 * math.cos(seed * 2 + 2 * k)), 0))
           for k, a in enumerate(i * math.pi / 3 for i in range(6))]
    o = S.prism('floe', [(q.x, q.y) for q in pts], 0.06, (0, 0, 0), mat, r, 0.012, axis='Y')
    o.rotation_euler, o.location = (math.pi / 2 + tilt, 0, turn), (x, y, 0.06 + size * 0.45 * math.sin(abs(tilt)))


def ruin_boat():
    """A fishing boat the ice has squeezed up and laid on its side; planks sprung, the ribs showing, plates of ice round it."""
    r, p, t, rnd = RW.start('ruin_boat', 1094, 3, 2, 0.06)
    roll, n = 0.42, 18

    def hull(u, v, out=0.0):
        """u from stern to bow, v from the keel to the gunwale on the south (v > 0) or north side."""
        beam = (0.5 + out) * math.sin(math.pi * min(1, 0.2 + 0.8 * (1 - u)) ** 0.8) ** 0.75 if u > 0.2 else 0.47 + out
        x = -1.15 + 2.35 * u + 0.16 * abs(v) * u ** 3
        y, z = beam * math.sin(v * 1.45) / math.sin(1.45), 0.56 * (1 - math.cos(v * 1.45)) * (1 + 0.35 * u ** 3)
        c, s = math.cos(roll), math.sin(roll)
        return Vector((x, y * c + z * s * 0.8 - 0.1, -y * s + z * c + 0.02))
    for side in (-1, 1):
        for k in range(8):  # planks, some sprung
            v0 = side * (k + 0.5) / 8
            for a, b in ((0.0, 0.5), (0.5, 1.0)):
                if (side, k, a) in ((-1, 3, 0.5), (-1, 4, 0.5), (1, 5, 0.0), (-1, 4, 0.0), (1, 6, 0.0)):
                    continue
                m = 7
                for i in range(m):
                    u0, u1 = a + (b - a) * i / m, a + (b - a) * (i + 1) / m
                    q0, q1 = hull(u0, v0), hull(u1, v0)
                    nrm = hull(u0, v0, 0.1) - hull(u0, v0) + Vector((0, 0.001 * side, 0.02))
                    t.plank(q0, q1, 0.118 * (0.45 + 0.55 * math.sin(math.pi * min(1, 0.2 + 0.8 * (1 - (u0 + u1) / 2)))) if u0 > 0.2 else 0.118, 0.016,
                            up=nrm, mat=PAINT if k > 3 else WOOD, warp=0.0, segs=1, rv=0.1 * k)
    for i in range(1, n):  # ribs
        u = i / n
        F.tube(t, [hull(u, -1 + 2 * k / 12, -0.03) for k in range(13)], [0.014] * 13, WOOD, 0.3, sides=4)
    for v in (-1, 1):
        F.tube(t, [hull(k / 14, v) + Vector((0, 0, 0.01)) for k in range(15)], [0.022] * 15, PAINT, 0.5, sides=5)
    for u in (0.3, 0.62):
        t.plank(hull(u, -0.8), hull(u, 0.8), 0.13, 0.02, mat=WOOD)
    t.pole(hull(0.55, 0.0), hull(0.55, 0.0) + Vector((0.1, 0.6, 1.0)), 0.03, 0.018)
    ice = WM.ice('w_floe', 0.15)
    for k in range(13):
        a = k * 2 * math.pi / 13
        _floe(r, 1.28 * math.cos(a) + 0.05, 0.72 * math.sin(a) - 0.1, rnd.uniform(0.16, 0.3), rnd.uniform(-0.5, 0.5), a, ice, k)
    for k in range(7):  # snow banked along the keel
        F.blob(p, (-1.05 + 0.34 * k, -0.4 - 0.05 * math.sin(k * 2.0), 0.03), (0.36, 0.2, 0.2 + 0.04 * math.cos(k * 3.0)), LOAD, 0.5, subdiv=3, rough=0.05)
    F.blob(p, (-0.2, 0.06, 0.2), (0.7, 0.2, 0.09), LOAD, 0.5, subdiv=4, rough=0.05)
    RW.finish(p, t, r, 'ruin_boat', (0.07, 0.2, 0.27), 0.5)
    return (0.25, 0.0, 0.35), 4.4


ITEMS = [('ruin_mast', ruin_mast), ('ruin_snowcat', ruin_snowcat), ('ruin_sledge', ruin_sledge), ('ruin_boat', ruin_boat)]
