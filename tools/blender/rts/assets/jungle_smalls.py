"""The jungle's young and low trees (doc 242): saplings, bananas, a young palm, a slim bamboo, a round bush tree, a mossy
broken trunk. Crowns 0.7 to 1.1 cells across, 0.7 to 1.3 tall. Used by trees_jungle.py."""
import math

from mathutils import Vector

from assets import jungle_giants as G
from assets import jungle_mids as D
from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM

LEAF, BARK, MOSS, VINE = 0, 1, 2, 3


def _sapling(name, seed, stems, tones, n, size, rv):
    r, p = G.start(name, seed)
    for foot, lean, h, rad in stems:
        top = Vector((foot[0] + lean[0], foot[1] + lean[1], h))
        F.tube(p, F.curve((*foot, -0.02), top, (lean[1] * 0.4, -lean[0] * 0.3, 0), n=6, jitter=0.01, rnd=p.r), F.taper(7, 0.034, 0.014),
               BARK, 0.5, sides=7, wobble=0.06)
        for k in range(4):
            a = k * 1.7 + h
            c = top + Vector((math.cos(a) * rad * 0.7, math.sin(a) * rad * 0.7, p.r.uniform(-0.18, 0.12)))
            G.limb_to(p, top - Vector((0, 0, 0.18)), c, 0.014, 0.006, 0.02)
            T._crown(p, ([(c, (rad * 0.62, rad * 0.62, rad * 0.42))], []), n, size, *rv)
    G.done(p, r, name, tones)
    return (0.25, 0.0, 0.5), 2.0


def sapling_a():
    return _sapling('sapling_a', 441, [((0, 0), (0.05, 0.03), 1.0, 0.36)], FM.CANOPY, 900, 0.055, (0.5, 0.9))


def sapling_b():
    return _sapling('sapling_b', 442, [((0.05, 0.05), (0.18, 0.05), 0.95, 0.26), ((-0.05, 0), (-0.2, -0.02), 0.75, 0.24)], G.BLUE,
                    760, 0.06, (0.3, 0.8))


def sapling_c():
    return _sapling('sapling_c', 443, [((0.1, 0.08), (0.1, 0.05), 1.05, 0.2), ((-0.12, 0.05), (-0.1, 0.05), 0.85, 0.19),
                                       ((0.0, -0.12), (0.02, -0.1), 0.62, 0.2)], G.OLIVE, 700, 0.05, (0.3, 0.85))


def paddle(p, base, heading, length, rise, width, rv, torn=True):
    """A banana's leaf: a midrib arching over, its blade torn into strips along the veins."""
    pts = F.arch(base, heading, length, rise, steps=10, gravity=0.85)
    F.tube(p, pts, F.taper(11, 0.016, 0.004), LEAF, 0.95, sides=4, cap=False)
    side = Vector((-math.sin(heading), math.cos(heading), 0))
    for s in (-1, 1):
        for k in range(26):
            t = 0.1 + 0.9 * k / 26
            q = F._along(pts, t)
            d = (F._along(pts, min(1, t + 0.05)) - q)
            w = width * math.sin(math.pi * min(1, t ** 0.7)) ** 0.6 * (p.r.uniform(0.75, 1.05) if torn else 1)
            way = side * s + d.normalized() * 0.35 + Vector((0, 0, -0.25 - (0.35 * p.r.random() if torn else 0)))
            F.leaf(p, q, way, F.UP, w + 0.01, length * 0.026, LEAF, min(1, max(0, rv + p.r.gauss(0, 0.04))), droop=0.2, fold=0.05,
                   segs=2, shape=lambda u: 1.0 - 0.35 * u ** 3)


def _banana(name, seed, plants, dead):
    r, p = G.start(name, seed)
    for foot, h, n, length in plants:
        F.tube(p, [(*foot, -0.02), (foot[0], foot[1], h * 0.6), (foot[0], foot[1], h)], [0.075, 0.055, 0.035], BARK, 0.6, sides=10)
        for i in range(n):
            paddle(p, (foot[0], foot[1], h), i * 2.4, length * p.r.uniform(0.8, 1.1), p.r.uniform(0.6, 1.35), 0.17, p.r.uniform(0.35, 0.8))
        for i in range(dead):
            paddle(p, (foot[0], foot[1], h * 0.9), i * 2.0 + 1, length * 0.6, -0.8, 0.09, 1.0)
    G.done(p, r, name, FM.PALM, bark=(0.17, 0.17, 0.09), rough=0.38)
    return (0.3, 0.0, 0.5), 2.4


def banana_a():
    return _banana('banana_a', 444, [((0, 0), 0.6, 9, 0.72)], 3)


def banana_b():
    return _banana('banana_b', 445, [((0.16, 0.1), 0.55, 7, 0.55), ((-0.17, 0.02), 0.4, 7, 0.5), ((0.05, -0.2), 0.2, 5, 0.4)], 1)


def palm_young():
    r, p = G.start('palm_young', 446)
    F.tube(p, [(0, 0, -0.02), (0.01, 0, 0.22)], [0.06, 0.05], BARK, 0.5, sides=9)
    for i in range(15):
        D.fan_leaf(p, (0.01, 0, 0.22), i * 2.4, p.r.uniform(0.2, 0.42), p.r.uniform(0.35, 1.4), p.r.uniform(0.3, 0.8), blades=13, size=0.27)
    G.done(p, r, 'palm_young', FM.PALM)
    return (0.25, 0.0, 0.35), 1.9


def bamboo_b():
    r, p = G.start('bamboo_b', 447)
    for i in range(19):
        a, d = p.r.uniform(0, 6.3), 0.16 * math.sqrt(p.r.random())
        h = p.r.uniform(0.8, 1.35)
        pts = [Vector((math.cos(a) * (d + 0.28 * t ** 2.2), math.sin(a) * (d + 0.28 * t ** 2.2), h * t - 0.01)) for t in (k / 8 for k in range(9))]
        F.tube(p, pts, F.taper(9, 0.015, 0.006), BARK, p.r.uniform(0.3, 0.95), sides=6)
        for k in range(3, 9):
            for _ in range(5):
                b = p.r.uniform(0, 6.3)
                F.leaf(p, pts[k], (math.cos(b), math.sin(b), p.r.uniform(-0.2, 0.5)), F.UP, p.r.uniform(0.11, 0.19), 0.014, LEAF,
                       p.r.uniform(0.35, 0.9), droop=0.7, segs=3, shape=F.lance)
    p.obj('bamboo_b', [FM.leaf('j_bamboo', FM.REED, rough=0.45), FM.cane('j_culm', FM.PALM, rings=9.0)], r, clip=0.0)
    return (0.3, 0.0, 0.6), 2.0


def bush_tree():
    """A round tree, leaves almost to the ground."""
    r, p = G.start('bush_tree', 448)
    for a in (0.3, 2.3, 4.4):
        F.tube(p, F.curve((math.cos(a) * 0.04, math.sin(a) * 0.04, -0.02), (math.cos(a) * 0.2, math.sin(a) * 0.2, 0.5), (0, 0, 0.02), n=4),
               F.taper(5, 0.035, 0.016), BARK, 0.4, sides=7)
    lob = T._lobes(p, 9, 0.36, 0.48, 0.23, flat=0.85, dome=0.3)
    T._crown(p, lob, 820, 0.055, 0.15, 0.65)
    G.done(p, r, 'bush_tree', FM.FIG, rough=0.4, coat=0.08)
    return (0.25, 0.0, 0.35), 1.9


def stump_moss():
    """A broken trunk, hollow and split, deep in moss, ferns growing out of it."""
    r, p = G.start('stump_moss', 449)
    f = G.fins(p, 6, (0.22, 0.4), (0.25, 0.4))
    T.buttress(p, 0.45, 0.17, f, rings=16)
    T._roots(p, f, extra=5)
    for i in range(13):
        a = i * 0.483
        h = p.r.uniform(0.1, 0.42) * (1.5 if i in (3, 4, 5) else 0.8)
        q = Vector((math.cos(a) * 0.16, math.sin(a) * 0.16, 0.42))
        F.tube(p, [q, q + Vector((math.cos(a) * 0.02, math.sin(a) * 0.02, h))], [0.05, 0.012], BARK, 0.75, sides=5, wobble=0.2)
    F.blob(p, (0, 0, 0.42), (0.13, 0.13, 0.03), BARK, 0.02, rough=0.2)
    for i in range(9):
        a = i * 0.7
        F.blob(p, (math.cos(a) * 0.2, math.sin(a) * 0.2, p.r.uniform(0.05, 0.35)), (0.08, 0.08, 0.05), MOSS, 0.5, rough=0.25)
    T._ferns_at_foot(p, 6, 0.32, VINE, LEAF, size=1.2)
    T._ferns_at_foot(p, 2, 0.08, VINE, LEAF, z=0.45)
    G.done(p, r, 'stump_moss', FM.FERN, bark=(0.12, 0.095, 0.07))
    return (0.25, 0.0, 0.25), 1.9


ITEMS = [('sapling_a', sapling_a), ('sapling_b', sapling_b), ('sapling_c', sapling_c), ('banana_a', banana_a), ('banana_b', banana_b),
         ('palm_young', palm_young), ('bamboo_b', bamboo_b), ('bush_tree', bush_tree), ('stump_moss', stump_moss)]
