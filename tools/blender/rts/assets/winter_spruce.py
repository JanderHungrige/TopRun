"""Spruces (doc 273): a trunk, whorls of boughs that sag under their snow, needles hanging from every twig like a fringe, the
snow lying on the boughs in long pillows, the dark showing between the storeys. Twelve young ones for the map's green,
eight tall ones for its woods and its edge."""
import math

from mathutils import Vector

from assets import winter_snow as WS
from kit import flora as F
from kit import materials as M
from kit import meadow as G
from kit import shapes as S
from kit import winter_mats as WM

NEEDLE, SNOW, BARK, STRAW = 0, 1, 2, 3


def start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    WM.winter_floor()
    p = F.Plant(seed)
    p.phase = seed * 1.7 % 6.28
    return r, p


def finish(p, r, name, needles=WM.NEEDLES, straw=WM.STRAW):
    p.obj(name, [FM_leaf('w_needle', needles), WM.snow('w_load'), WM.bark(), FM_leaf('w_straw', straw, 0.2)], r, clip=0.0)


def FM_leaf(name, tones, trans=0.08):
    from kit import flora_mats as FM
    return FM.leaf(name, tones, rough=0.7, trans=trans, mottle=0.06)


def _pillow(p, pts, wide, thick, load):
    """The snow along a bough's upper side: a flat lumpy ridge, torn off where the bough bends down most."""
    n = len(pts)
    for i in range(2 * n - 3):
        if p.r.random() > load:
            continue
        t = (i + 1.2) / (2 * n - 1)
        q, d = F._along(pts, t), F._along(pts, min(1, t + 0.14)) - F._along(pts, max(0, t - 0.14))
        ln = d.length * 0.42
        k = 0.5 + 0.6 * math.sin(math.pi * t ** 0.8)
        side = wide * k * p.r.uniform(0.6, 1.0)
        q = q + Vector((-d.y, d.x, 0)).normalized() * p.r.uniform(-0.25, 0.25) * wide
        a = math.atan2(d.y, d.x)
        slope = math.asin(max(-1, min(1, d.z / max(1e-5, d.length))))
        verts = F.blob(p, (0, 0, 0), (ln * 1.25, side, thick * k * 0.62), SNOW, 0.5, subdiv=2, rough=0.16)
        ca, sa, cs, ss = math.cos(a), math.sin(a), math.cos(slope), math.sin(slope)
        for v in verts:
            x, y, z = v.co
            x, z = x * cs - z * ss, x * ss + z * cs
            v.co = Vector((x * ca - y * sa, x * sa + y * ca, z)) + q + Vector((0, 0, thick * 0.5))


def bough(p, base, a, length, sag, wide, load, tone=0.4, thick=0.05):
    """One bough from the trunk outward: its twigs to both sides, needles hanging under them, snow on top."""
    d = Vector((math.cos(a), math.sin(a), 0))
    pts = []
    for i in range(7):
        t = i / 6
        up = 0.1 * math.sin(t * math.pi) - sag * t ** 1.7 + 0.1 * max(0, t - 0.75)
        pts.append(Vector(base) + d * (length * t) + Vector((0, 0, length * up)))
    F.tube(p, pts, F.taper(7, 0.012 + length * 0.012, 0.004), BARK, 0.3, sides=4, cap=False)
    side = Vector((-d.y, d.x, 0))
    n = max(6, int(length * 34))
    for i in range(n):
        t = 0.12 + 0.88 * (i + p.r.random() * 0.8) / n
        q = F._along(pts, min(1, t))
        w = wide * math.sin(math.pi * min(1, 0.16 + 0.84 * t) ** 0.7) ** 0.7 * p.r.uniform(0.8, 1.15)
        for s in (-1, 1):
            way = (d * 0.75 + side * s + Vector((0, 0, -0.28 - 0.35 * t))).normalized()
            F.leaf(p, q, way, F.UP, w * 1.2, 0.021, NEEDLE, min(1, max(0, tone + p.r.gauss(0, 0.13) + 0.2 * t)), droop=0.3, fold=0.25, segs=2, shape=F.lance)
            hang = (way * 0.45 + Vector((0, 0, -1))).normalized()
            F.leaf(p, q + way * w * 0.4, hang, way, 0.075 + 0.09 * length, 0.016, NEEDLE, max(0, tone - 0.2 + p.r.gauss(0, 0.1)), droop=0.0, segs=1, shape=lambda u: 1 - u * 0.8)
    F.leaf(p, pts[-1] - d * 0.02, d + Vector((0, 0, 0.1)), F.UP, 0.1 + 0.06 * length, 0.026, NEEDLE, min(1, tone + 0.35), droop=0.2, segs=2, shape=F.lance)
    _pillow(p, pts, wide * 0.62, thick, load)


def crown(p, trunk, low, reach, storeys, load, sag=0.34, tone=0.4, gaps=(), kink=0.0, thick=0.05):
    """The storeys from `low` (a share of the trunk) to the top: the boughs of each a third shorter toward the tip. `gaps`:
    (share from, to, angle, half width) where the boughs are gone."""
    for k in range(storeys):
        t = low + (0.97 - low) * (k / max(1, storeys - 1)) ** 0.88
        full = reach * (1.02 - ((t - low) / (1 - low)) ** 0.85) + 0.05
        n = max(4, round(4 + 6.5 * full / max(0.25, reach)))
        for i in range(n):
            a = i * 2 * math.pi / n + k * 1.1 + p.r.uniform(-0.2, 0.2)
            if any(lo < t < hi and abs((a - at + math.pi) % (2 * math.pi) - math.pi) < half for lo, hi, at, half in gaps):
                continue
            ln = full * p.r.uniform(0.78, 1.15) * (1 + kink * math.cos(a))
            bough(p, F._along(trunk, t), a, ln, sag * p.r.uniform(0.7, 1.3), 0.06 + 0.17 * ln, load, tone + p.r.gauss(0, 0.05), thick * (0.7 + 0.5 * ln))


def well(r, size, seed=0, deep=0.07):
    """The snow round the foot, heaped to the lee side, melting out into the ground."""
    WS.drift(r, size * 1.5, size * 1.25, 1100 + seed, deep, soft=0.4)


def _spire(p, height, lean=(0.0, 0.0), r0=0.05, snapped=False):
    trunk = F.curve((0, 0, -0.02), (lean[0], lean[1], height), (0, 0, 0), n=10, jitter=0.006, rnd=p.r)
    radii = F.taper(11, r0, 0.006, 0.9)
    if snapped:
        trunk, radii = trunk[:7], radii[:7]
        for k in range(5):
            a = k * 1.26
            F.tube(p, [trunk[-1], trunk[-1] + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0.1 + 0.05 * (k % 3)))], [0.022, 0.003], BARK, 0.95, sides=4)
    F.tube(p, trunk, radii, BARK, 0.5, sides=8, wobble=0.06, tip_rv=1.0)
    return trunk


def _tip(p, top):
    """The leader: a bristle of needles and a dab of snow."""
    for i in range(9):
        a = i * 2.4
        F.leaf(p, top - Vector((0, 0, 0.05)), (math.cos(a) * 0.35, math.sin(a) * 0.35, 1), F.UP, 0.11, 0.013, NEEDLE, 0.6, droop=0.0, segs=2, shape=F.lance)
    F.blob(p, top + Vector((0.005, 0, 0.0)), (0.022, 0.022, 0.03), SNOW, 0.5, subdiv=1, rough=0.1)


def _young(name, seed, trees, load=0.75, tone=0.42):
    """A young spruce or a few of them: (x, y, height, reach, storeys) each; together about a cell wide and chest high."""
    def setup():
        r, p = start(name, seed)
        for x, y, h, reach, storeys in trees:
            first = len(p.bm.verts)
            trunk = _spire(p, h, (p.r.uniform(-0.05, 0.05), p.r.uniform(-0.04, 0.04)), 0.02 + 0.014 * h)
            crown(p, trunk, 0.12, reach, storeys, load, tone=tone, thick=0.036)
            _tip(p, trunk[-1])
            p.bm.verts.ensure_lookup_table()
            for v in p.bm.verts[first:]:
                v.co += Vector((x, y, 0))
        well(r, max(abs(t[0]) + t[3] * 0.8 for t in trees), seed, 0.05)
        finish(p, r, name)
        tall = max(t[2] for t in trees)
        return (0.12, 0.0, tall * 0.42), max(1.6, tall * 1.5 + 0.5)
    return setup


YOUNG = [(f[0], _young(*f)) for f in [
    ('brush_a', 1001, [(0, 0, 0.95, 0.46, 7)]), ('brush_b', 1002, [(-0.16, 0.08, 0.82, 0.36, 6), (0.24, -0.1, 0.6, 0.29, 5)]),
    ('brush_c', 1003, [(0, 0.02, 0.7, 0.5, 5)], 0.95), ('brush_d', 1004, [(-0.24, 0.1, 0.62, 0.28, 5), (0.06, -0.14, 0.52, 0.26, 4), (0.28, 0.12, 0.72, 0.28, 5)]),
    ('brush_e', 1005, [(0.02, 0, 1.12, 0.42, 8)], 0.55, 0.5), ('brush_f', 1006, [(0.16, 0.06, 0.9, 0.38, 6), (-0.24, -0.1, 0.46, 0.27, 4)], 0.85),
    ('brush_g', 1007, [(0, 0, 0.56, 0.46, 4)], 1.0), ('brush_h', 1008, [(-0.18, -0.04, 1.0, 0.36, 7), (0.2, 0.06, 0.84, 0.33, 6)], 0.6),
    ('brush_i', 1009, [(0.05, 0.03, 0.8, 0.48, 6)], 0.4, 0.55), ('brush_j', 1010, [(-0.27, -0.06, 0.48, 0.26, 4), (0, 0.12, 0.66, 0.28, 5), (0.27, -0.08, 0.5, 0.26, 4)], 0.9),
    ('brush_k', 1011, [(0, 0, 1.05, 0.5, 7)], 0.9), ('brush_l', 1012, [(0.2, 0, 0.72, 0.34, 5), (-0.2, 0.04, 0.68, 0.34, 5)], 0.7, 0.36)]]


def _tall(name, seed, height, reach, storeys, load=0.8, lean=(0.0, 0.0), low=0.1, tone=0.36, gaps=(), sag=0.36, top=True, kink=0.0):
    def setup():
        r, p = start(name, seed)
        trunk = _spire(p, height, lean, 0.045 + 0.02 * height, not top)  # snapped off: what is left ends in splinters
        crown(p, trunk, low, reach, storeys, load, sag, tone, gaps, kink, thick=0.06)
        if top:
            _tip(p, trunk[-1])
        well(r, reach * 0.8, seed)
        G.blades(p, 40, reach * 0.7, 0.14, mat=STRAW, half=0.005)
        finish(p, r, name)
        return (0.4, 0.0, height * 0.42), height * 1.12 + 0.9
    return setup


def broken():
    """An old one the snow has broken: a stump with a few storeys, its crown lying beside it."""
    r, p = start('spruce_h', 1028)
    stub = F.curve((0, 0, -0.02), (0.05, 0.02, 1.15), n=6, jitter=0.01, rnd=p.r)
    F.tube(p, stub, F.taper(7, 0.1, 0.075), BARK, 0.5, sides=10, wobble=0.1, tip_rv=1.0)
    for k in range(5):
        a = k * 1.26
        F.tube(p, [stub[-1], stub[-1] + Vector((math.cos(a) * 0.05, math.sin(a) * 0.05, 0.13 + 0.05 * (k % 3)))], [0.024, 0.003], BARK, 0.95, sides=4)
    crown(p, stub, 0.3, 0.72, 4, 0.8, 0.42, 0.33)
    log = F.curve((0.16, -0.12, 0.62), (1.35, -0.62, 0.09), (0, 0, -0.06), n=10, jitter=0.01, rnd=p.r)
    F.tube(p, log, F.taper(11, 0.07, 0.01), BARK, 0.4, sides=8, wobble=0.08)
    for i in range(34):
        t = 0.24 + 0.74 * i / 34
        a = (i * 2.4) % 6.283
        if math.sin(a) < -0.5:
            continue
        q = F._along(log, t)
        bough(p, q, math.atan2(math.sin(a) * 0.7 - 0.3, math.cos(a) * 0.35 + 0.65), 0.52 * (1.1 - 0.75 * t), 0.2 - 0.12 * math.sin(a), 0.12, 0.85, 0.34)
    well(r, 0.6, 8)
    finish(p, r, 'spruce_h')
    return (0.6, 0.0, 0.6), 3.0


TALL = [('spruce_a', _tall('spruce_a', 1021, 3.1, 0.82, 15)), ('spruce_b', _tall('spruce_b', 1022, 2.6, 0.95, 12, 0.95)),
        ('spruce_c', _tall('spruce_c', 1023, 3.5, 0.7, 17, 0.7, (0.1, 0.0), 0.16)), ('spruce_d', _tall('spruce_d', 1024, 2.2, 0.72, 11, 0.9, (-0.06, 0.05))),
        ('spruce_e', _tall('spruce_e', 1025, 2.9, 0.78, 14, 0.5, (0.0, 0.0), 0.2, 0.44, ((0.3, 0.62, 3.2, 0.9),))),
        ('spruce_f', _tall('spruce_f', 1026, 3.2, 0.9, 15, 1.0, (0.06, -0.04), 0.06, 0.33, (), 0.48)),
        ('spruce_g', _tall('spruce_g', 1027, 3.3, 0.86, 13, 0.75, (0, 0), 0.14, 0.36, (), 0.36, False)), ('spruce_h', broken)]
