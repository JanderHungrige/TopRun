"""The green's undergrowth beyond the first four bushes (doc 242), a cell across and knee to head high for a soldier:
elephant ears, a grass tussock, torch gingers, a creeper mound, horsetails, fan grass, a shrub in yellow blossom, a
thicket of arching thorn canes, a wet-leaved bird's nest, a young tree fern. Used by plants_jungle.py."""
import math

from mathutils import Vector

from assets import jungle_giants as G
from kit import flora as F
from kit import flora_mats as FM

LEAF, STALK, BLOOM = 0, 1, 2
GOLD = [(0.0, (0.35, 0.2, 0.02, 1)), (1.0, (0.66, 0.46, 0.08, 1))]


def _done(p, r, name, tones, stalk=FM.FERN, bloom=None, rough=0.45, coat=0.0, bark=None):
    mats = [FM.leaf('j_leaf', tones, rough=rough, coat=coat), FM.bark('j_wood', bark, lichen=0.0, moss=0.2) if bark
            else FM.leaf('j_stalk', stalk, trans=0.1)]
    if bloom:
        mats.append(FM.leaf('j_bloom', bloom, rough=0.5, trans=0.3))
    p.obj(name, mats, r, clip=0.0)


def _polar(p, reach):
    a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
    return a, Vector((math.cos(a) * d, math.sin(a) * d, 0.0))


def brush_e():
    """Elephant ears: great heart-shaped leaves on thick stalks, held out and tipped."""
    r, p = G.start('brush_e', 311)
    for i in range(17):
        a = i * 2.4
        h, out = p.r.uniform(0.2, 0.62), p.r.uniform(0.08, 0.32)
        top = Vector((math.cos(a) * out, math.sin(a) * out, h))
        F.tube(p, F.curve((math.cos(a) * 0.04, math.sin(a) * 0.04, 0), top, (0, 0, 0.05), n=5), F.taper(6, 0.017, 0.009), STALK, 0.6, sides=6)
        size = p.r.uniform(0.27, 0.4)
        d = Vector((math.cos(a), math.sin(a), p.r.uniform(-0.6, -0.15)))
        F.leaf(p, top - d * size * 0.15, d, F.UP + d * 0.25, size, size * 0.55, LEAF, p.r.uniform(0.3, 0.85), droop=0.3, fold=0.16,
               segs=6, shape=F.heart)
    _done(p, r, 'brush_e', FM.BROAD, rough=0.62)
    return (0.2, 0.0, 0.25), 1.6


def _tussock(p, n, reach, length, width, rv, spread=0.8):
    for _ in range(n):
        a, foot = _polar(p, reach)
        out = p.r.uniform(0.1, spread)
        F.leaf(p, foot, (math.cos(a) * out, math.sin(a) * out, 1.0), (math.cos(a), math.sin(a), 0.2), length * p.r.uniform(0.6, 1.15),
               width, LEAF, min(1, max(0, p.r.gauss(rv, 0.16))), droop=0.45 * out + 0.12, fold=0.3, segs=5, shape=F.lance)


def brush_f():
    """Tall grass: one dense tussock, seed heads nodding over it."""
    r, p = G.start('brush_f', 312)
    _tussock(p, 330, 0.2, 0.62, 0.012, 0.5)
    for _ in range(16):
        a, foot = _polar(p, 0.12)
        pts = F.arch(foot, a, p.r.uniform(0.6, 0.78), 1.35, steps=6, gravity=0.35)
        F.tube(p, pts, F.taper(7, 0.005, 0.003), STALK, 0.8, sides=3)
        F.cluster(p, pts[-1], (0.025, 0.025, 0.06), 22, 0.04, LEAF, 0.95, shape=F.lance, aspect=0.2)
    _done(p, r, 'brush_f', FM.REED)
    return (0.2, 0.0, 0.25), 1.6


def brush_g():
    """Torch gingers: leafy canes and, between them, red cones on bare stalks."""
    r, p = G.start('brush_g', 313)
    for i in range(20):
        a, foot = _polar(p, 0.2)
        pts = F.arch(foot, a, p.r.uniform(0.5, 0.72), 1.4, steps=7, gravity=0.45)
        rv = p.r.uniform(0.3, 0.8)
        F.tube(p, pts, F.taper(8, 0.011, 0.006), STALK, rv, sides=5)
        for k in range(2, 8):
            for s in (-1, 1):
                b = a + s * 1.4
                F.leaf(p, pts[k], (math.cos(b), math.sin(b), 0.35), F.UP, 0.21, 0.034, LEAF, rv, droop=0.5, segs=3)
    for i in range(6):
        a, foot = _polar(p, 0.26)
        top = foot + Vector((0, 0, p.r.uniform(0.3, 0.46)))
        F.tube(p, [foot, top], [0.01, 0.008], STALK, 0.5, sides=5)
        F.cluster(p, top + Vector((0, 0, 0.04)), (0.035, 0.035, 0.055), 55, 0.04, BLOOM, 0.4, aspect=0.6, up_bias=0.3)
    _done(p, r, 'brush_g', FM.BROAD, bloom=G.FLAME)
    return (0.2, 0.0, 0.25), 1.6


def brush_h():
    """A creeper mound: something fallen long ago, buried under a skin of small leaves."""
    r, p = G.start('brush_h', 314)
    for c, rad in (((0, 0, 0.1), (0.36, 0.28, 0.2)), ((0.2, -0.1, 0.06), (0.24, 0.2, 0.14)), ((-0.2, 0.1, 0.12), (0.2, 0.2, 0.22))):
        F.blob(p, c, tuple(x * 0.86 for x in rad), LEAF, 0.04, subdiv=3, rough=0.12)
        F.cluster(p, c, rad, 520, 0.05, LEAF, p.r.uniform(0.35, 0.6), aspect=0.6, up_bias=0.7)
    for i in range(12):
        a = i * 0.53
        pts = [Vector((math.cos(a) * d, math.sin(a) * d * 0.8, 0.014 + max(0, 0.18 - d * 0.35))) for d in (0.25, 0.34, 0.43, 0.54)]
        F.tube(p, pts, [0.006] * 4, STALK, 0.4, sides=4)
        for q in pts[1:]:
            F.cluster(p, q, (0.05, 0.05, 0.015), 7, 0.045, LEAF, 0.6, aspect=0.6)
    _done(p, r, 'brush_h', FM.BROAD)
    return (0.2, 0.0, 0.12), 1.7


def brush_i():
    """Horsetails: a stand of jointed green rods with whorls of needles."""
    r, p = G.start('brush_i', 315)
    for _ in range(26):
        a, foot = _polar(p, 0.25)
        h = p.r.uniform(0.3, 0.66)
        top = foot + Vector((math.cos(a) * 0.06, math.sin(a) * 0.06, h))
        rv = p.r.uniform(0.3, 0.85)
        pts = F.curve(foot, top, (0.01, 0, 0), n=8)
        F.tube(p, pts, F.taper(9, 0.011, 0.005), STALK, rv, sides=6)
        for k in range(2, 9):
            for j in range(9):
                b = j * 0.7 + k
                F.leaf(p, pts[k], (math.cos(b), math.sin(b), 0.45), F.UP, 0.12 * (1.15 - k / 9), 0.004, LEAF, rv, droop=0.35, segs=2, shape=F.lance)
    _done(p, r, 'brush_i', FM.FERN)
    return (0.2, 0.0, 0.25), 1.5


def brush_j():
    """Fan grass: pleated blades as broad as a hand, arching out all round."""
    r, p = G.start('brush_j', 316)
    for i in range(34):
        a = i * 2.4
        rise = p.r.uniform(0.6, 1.4)
        d = Vector((math.cos(a) * math.cos(rise), math.sin(a) * math.cos(rise), math.sin(rise)))
        F.leaf(p, (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.0), d, F.UP - d * 0.5, p.r.uniform(0.45, 0.68), 0.05, LEAF, p.r.uniform(0.25, 0.9),
               droop=0.55, fold=0.35, segs=7)
    _done(p, r, 'brush_j', FM.PALM)
    return (0.2, 0.0, 0.2), 1.6


def brush_k():
    """A shrub in yellow blossom."""
    r, p = G.start('brush_k', 317)
    for i in range(7):
        a = i * 0.9
        c = Vector((math.cos(a) * 0.2 * (i > 0), math.sin(a) * 0.18 * (i > 0), 0.28 + 0.1 * (i == 0) - 0.05 * (i % 2)))
        F.tube(p, F.curve((0, 0, 0), c, (0, 0, 0.02), n=3), [0.014, 0.011, 0.009, 0.006], STALK, 0.3, sides=5)
        F.blob(p, c, (0.1, 0.1, 0.08), LEAF, 0.05, rough=0.2)
        F.cluster(p, c, (0.15, 0.15, 0.12), 230, 0.055, LEAF, p.r.uniform(0.3, 0.65), aspect=0.42)
        F.cluster(p, c + Vector((0, 0, 0.015)), (0.155, 0.155, 0.125), 46, 0.03, BLOOM, 0.5, aspect=0.9, up_bias=1.2)
    _done(p, r, 'brush_k', FM.CANOPY, bloom=GOLD, bark=(0.09, 0.075, 0.055))
    return (0.2, 0.0, 0.2), 1.4


def brush_l():
    """Thorn canes arching over each other, bare below, leaves in threes above."""
    r, p = G.start('brush_l', 318)
    for i in range(24):
        a, foot = _polar(p, 0.22)
        pts = F.arch(foot, a + p.r.uniform(-1, 1), p.r.uniform(0.6, 0.9), p.r.uniform(1.0, 1.4), steps=9, gravity=1.05)
        pts = [Vector((q.x, q.y, max(0.01, q.z))) for q in pts]
        F.tube(p, pts, F.taper(10, 0.012, 0.004), STALK, p.r.uniform(0.3, 0.8), sides=5)
        for q in pts[3:]:
            for _ in range(4):
                b = p.r.uniform(0, 6.3)
                F.leaf(p, q, (math.cos(b), math.sin(b), 0.2), F.UP, 0.08, 0.026, LEAF, p.r.uniform(0.2, 0.9), segs=2)
    _done(p, r, 'brush_l', G.OLIVE, bark=(0.15, 0.08, 0.06))
    return (0.2, 0.0, 0.2), 1.6


def brush_m():
    """A bird's-nest fern as big as a cart wheel: undivided wet leaves in one wide rosette."""
    r, p = G.start('brush_m', 319)
    for i in range(27):
        a = i * 2.4
        rise = 0.35 + 1.0 * i / 27
        d = Vector((math.cos(a) * math.cos(rise), math.sin(a) * math.cos(rise), math.sin(rise)))
        F.leaf(p, (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.05), d, F.UP - d * 0.4, p.r.uniform(0.42, 0.56), 0.075, LEAF,
               0.35 + 0.5 * i / 27, droop=0.35, fold=0.22, segs=7, shape=lambda t: math.sin(math.pi * min(1, t) ** 1.25) ** 0.8)
    _done(p, r, 'brush_m', FM.FERN, rough=0.32, coat=0.12)
    return (0.2, 0.0, 0.2), 1.6


def brush_n():
    """A young tree fern, its crown still at a man's shoulder."""
    r, p = G.start('brush_n', 320)
    F.tube(p, [(0, 0, -0.02), (0.01, 0, 0.26)], [0.055, 0.045], STALK, 0.3, sides=8, wobble=0.25)
    for i in range(15):
        F.frond(p, (0.01, 0, 0.26), i * 2.4, p.r.uniform(0.42, 0.56), p.r.uniform(0.4, 1.2), (LEAF, LEAF), p.r.uniform(0.3, 0.85), leaflets=18,
                leaflet=0.13, width=0.019, gravity=1.05, spread=1.3, droop=0.2, rachis=0.006, sides=3)
    _done(p, r, 'brush_n', FM.FERN, bark=(0.06, 0.045, 0.03))
    return (0.2, 0.0, 0.2), 1.6


ITEMS = [('brush_e', brush_e), ('brush_f', brush_f), ('brush_g', brush_g), ('brush_h', brush_h), ('brush_i', brush_i),
         ('brush_j', brush_j), ('brush_k', brush_k), ('brush_l', brush_l), ('brush_m', brush_m), ('brush_n', brush_n)]
