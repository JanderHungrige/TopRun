"""The windbreaks' tall trees (doc 266): three poplars, bare and thin as brooms, and two birches bent to the east by the wind,
their last yellow leaves streaming. Used by trees_steppe.py, with the parts for steppe_thorns.py."""
import math

from mathutils import Vector

from assets import steppe_grass as SG
from kit import flora as F
from kit import flora_mats as FM
from kit import meadow as G
from kit import steppe_mats as SM

BLADE, BARK, LEAF, DARK = 0, 1, 2, 3
YELLOW = [(0.0, (0.33, 0.18, 0.035, 1)), (0.5, (0.68, 0.45, 0.07, 1)), (1.0, (0.88, 0.7, 0.18, 1))]
GREY_BARK = (0.2, 0.19, 0.165)


def finish(p, r, name, bark, leaves=YELLOW, dark=SM.UMBER):
    p.obj(name, [SM.grass('s_blade', SM.TALL, glow=0.14), bark, SM.grass('s_leaf', leaves, trans=0.35), SM.grass('s_dark', dark, trans=0.0)], r, clip=0.0)


def bare_bark(name='s_bark', base=GREY_BARK, lichen=0.45):
    return FM.bark(name, base, lichen=lichen, moss=0.0)


def branch(p, a, d, length, r0, depth, pull, kids=(2, 3), wild=0.5, tips=None, shrink=(0.55, 0.8), start=0.35, mat=BARK):
    """A limb and its forks: every fork leaves along the limb's last part, goes on roughly its way, and is drawn along by
    `pull` (up for a poplar, east for a tree in the wind)."""
    d = Vector(d).normalized()
    b = Vector(a) + (d + pull * 0.35).normalized() * length
    pts = F.curve(a, b, Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-0.6, 0.6))) * length * 0.09, n=5, jitter=length * 0.02, rnd=p.r)
    F.tube(p, pts, F.taper(6, r0, max(0.0032, r0 * 0.5)), mat, p.r.uniform(0.3, 0.8), sides=max(3, min(8, 3 + 2 * depth)), wobble=0.08, cap=depth > 0)
    if depth == 0:
        if tips is not None:
            tips.append((b, (b - Vector(a)).normalized()))
        return
    for k in range(p.r.randint(*kids)):
        way = d + pull + Vector((p.r.gauss(0, wild), p.r.gauss(0, wild), p.r.gauss(0, wild * 0.7)))
        at = F._along(pts, 1.0 if k == 0 else p.r.uniform(start, 0.95))
        branch(p, at, way, length * p.r.uniform(*shrink), max(0.004, r0 * 0.52), depth - 1, pull, kids, wild, tips, shrink, start, mat)


def roots(p, n, reach, r0):
    for i in range(n):
        a, far = i * 2 * math.pi / n + p.r.uniform(-0.3, 0.3), reach * p.r.uniform(0.7, 1.2)
        c, s = math.cos(a), math.sin(a)
        F.tube(p, [(c * r0, s * r0, r0 * 1.6), (c * far * 0.5, s * far * 0.5, r0 * 0.35), (c * far, s * far, -0.01)], [r0, r0 * 0.6, r0 * 0.2], BARK, 0.5, sides=7,
               wobble=0.12)


def _foot_grass(p, n=170, reach=0.3, length=0.22):
    G.blades(p, n, reach, length, spread=0.8, bend=0.8)


def _broom(p, trunk, r0, low, limbs, reach, skip=()):
    """A poplar's limbs, all swept up close to the trunk, shorter toward the top."""
    for i in range(limbs):
        t = low + (0.97 - low) * (i / limbs) ** 0.9
        if any(lo < t < hi for lo, hi in skip):
            continue
        a, q = i * 2.4 + p.r.uniform(-0.3, 0.3), F._along(trunk, t)
        d = Vector((math.cos(a) * 0.62 + 0.06, math.sin(a) * 0.62, 1.0))
        branch(p, q, d, reach * (1.05 - 0.75 * t) * p.r.uniform(0.75, 1.15), r0 * (1.05 - 0.8 * t) * 0.36, 3, Vector((0.08, 0, 0.6)), kids=(2, 4), wild=0.33,
               shrink=(0.45, 0.72), start=0.2)


def poplar_a():
    """A poplar in its full height, balls of mistletoe high in it."""
    r, p = SG.start('poplar_a', 851)
    trunk = F.curve((0, 0, -0.02), (0.1, 0.02, 3.05), (-0.03, 0.02, 0), n=14, jitter=0.012, rnd=p.r)
    F.tube(p, trunk, F.taper(15, 0.085, 0.008, 0.8), BARK, 0.5, sides=11, wobble=0.07)
    roots(p, 6, 0.24, 0.045)
    _broom(p, trunk, 0.085, 0.13, 46, 0.8)
    for t, a, s in ((0.62, 0.6, 0.085), (0.71, 3.4, 0.065), (0.5, 4.6, 0.055)):
        c = F._along(trunk, t) + Vector((math.cos(a) * 0.17, math.sin(a) * 0.12, 0.05))
        F.cluster(p, c, (s, s, s * 0.9), int(1700 * s), 0.035, BLADE, 0.42, aspect=0.25, droop=0.4)
    _foot_grass(p)
    finish(p, r, 'poplar_a', bare_bark())
    return (1.15, 0.0, 1.35), 3.4


def poplar_b():
    """An old one the storm has topped: its crown snapped and hanging, limbs gone on one side, a crows' nest in the fork."""
    r, p = SG.start('poplar_b', 852)
    trunk = F.curve((0, 0, -0.02), (-0.06, 0.03, 2.25), (0.06, 0, 0), n=11, jitter=0.014, rnd=p.r)
    F.tube(p, trunk, F.taper(12, 0.105, 0.045, 0.9), BARK, 0.4, sides=12, wobble=0.09, tip_rv=1.0)
    roots(p, 7, 0.3, 0.055)
    _broom(p, trunk, 0.105, 0.24, 31, 0.92, skip=((0.36, 0.52),))
    top = trunk[-1]
    fallen = F.curve(top + Vector((0.02, -0.01, 0)), top + Vector((0.42, -0.12, -0.72)), (0.1, 0, 0.16), n=8, jitter=0.012, rnd=p.r)
    F.tube(p, fallen, F.taper(9, 0.036, 0.006), BARK, 0.6, sides=7, wobble=0.1)
    for k in range(2, 9):
        branch(p, fallen[k], (p.r.uniform(-0.2, 0.6), p.r.uniform(-0.5, 0.5), -0.8), 0.24, 0.009, 1, Vector((0.1, 0, -0.4)), kids=(3, 4), wild=0.4)
    for k in range(3):  # splinters where it broke
        a = k * 2.1
        F.tube(p, [top, top + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0.14 + 0.04 * k))], [0.018, 0.002], BARK, 0.9, sides=4)
    nest = F._along(trunk, 0.66) + Vector((-0.13, -0.05, 0.08))
    for _ in range(170):
        a, z = p.r.uniform(0, 6.3), p.r.uniform(-0.045, 0.04)
        q = nest + Vector((math.cos(a) * 0.085, math.sin(a) * 0.085, z))
        G.ribbon(p, [q - Vector((-math.sin(a), math.cos(a), 0.2)) * 0.06, q + Vector((-math.sin(a), math.cos(a), 0.25)) * 0.06], 0.004, DARK, 0.2, 0.7)
    _foot_grass(p)
    finish(p, r, 'poplar_b', bare_bark(base=(0.17, 0.16, 0.14), lichen=0.65))
    return (1.0, 0.0, 1.05), 3.0


def poplar_c():
    """Two young poplars from one root, leaning apart, a few leaves left in their tips."""
    r, p = SG.start('poplar_c', 853)
    for (x, y), top, r0, n in (((-0.06, 0.02), (-0.13, 0.08, 2.45), 0.055, 34), ((0.09, -0.04), (0.42, -0.1, 1.85), 0.043, 25)):
        trunk = F.curve((x, y, -0.02), top, (0.03, 0, 0), n=12, jitter=0.01, rnd=p.r)
        F.tube(p, trunk, F.taper(13, r0, 0.006, 0.8), BARK, 0.6, sides=9, wobble=0.07)
        _broom(p, trunk, r0, 0.16, n, 0.6)
        for k in range(70):
            q = F._along(trunk, p.r.uniform(0.7, 1.0)) + Vector((p.r.gauss(0.03, 0.07), p.r.gauss(0, 0.05), p.r.gauss(0, 0.05)))
            F.leaf(p, q, (p.r.uniform(-0.2, 1), p.r.uniform(-0.6, 0.6), -0.4), F.UP, 0.035, 0.013, LEAF, p.r.random(), droop=0.2, segs=2)
    roots(p, 5, 0.2, 0.035)
    _foot_grass(p, 140, 0.26)
    finish(p, r, 'poplar_c', bare_bark(base=(0.24, 0.23, 0.195), lichen=0.3))
    return (1.0, 0.0, 1.1), 2.9


def _birch_stem(p, a, b, bend, r0, limbs, leaves, low=0.35):
    """A birch stem leaning off downwind, its limbs run out east and their twigs hanging in a mane."""
    trunk = F.curve(a, b, bend, n=12, jitter=0.012, rnd=p.r)
    F.tube(p, trunk, F.taper(13, r0, 0.008, 0.85), BARK, 0.6, sides=11, wobble=0.06)
    tips = []
    for i in range(limbs):
        t = low + (1 - low) * i / limbs
        way = Vector((0.75, p.r.uniform(-0.75, 0.75), p.r.uniform(0.15, 0.75)))
        branch(p, F._along(trunk, t), way, p.r.uniform(0.28, 0.48) * (1.15 - 0.45 * t), r0 * 0.25 * (1.1 - 0.6 * t), 2, Vector((0.5, 0, -0.1)), kids=(3, 5),
               wild=0.5, tips=tips, mat=DARK)
    for q, d in tips:
        ln = p.r.uniform(0.09, 0.22)
        hang = F.curve(q, q + Vector((0.55 * ln + d.x * 0.05, d.y * 0.05, -ln)), (0.02, 0, 0.02), n=4)
        F.tube(p, hang, [0.0034] * 5, DARK, 0.3, sides=3, cap=False)
        for _ in range(leaves):
            if p.r.random() < 0.8:
                F.leaf(p, F._along(hang, p.r.random()), (1.0, p.r.uniform(-0.7, 0.7), p.r.uniform(-0.8, 0.2)), F.UP, p.r.uniform(0.03, 0.046), 0.0155, LEAF,
                       p.r.random(), droop=0.2, segs=2)
    return trunk


def birch_a():
    """A birch the west wind has bent for forty years."""
    r, p = SG.start('birch_a', 854)
    _birch_stem(p, (-0.1, 0, -0.02), (0.95, 0.05, 1.75), (-0.27, 0, 0.12), 0.078, 24, 4, low=0.38)
    roots(p, 6, 0.24, 0.04)
    _foot_grass(p, 200, 0.32)
    finish(p, r, 'birch_a', SM.birch())
    return (1.15, 0.0, 0.85), 3.0


def birch_b():
    """Three birch stems from one stool: one bent, one straight, one snapped off and bleached."""
    r, p = SG.start('birch_b', 855)
    _birch_stem(p, (0.07, -0.04, -0.02), (0.78, -0.2, 1.4), (-0.15, 0, 0.1), 0.058, 17, 4)
    _birch_stem(p, (-0.07, 0.05, -0.02), (0.2, 0.2, 2.0), (-0.1, 0, 0), 0.066, 20, 3, low=0.42)
    stub = F.curve((-0.12, -0.05, -0.02), (-0.36, -0.12, 0.78), (0.03, 0, 0.02), n=6, jitter=0.012, rnd=p.r)
    F.tube(p, stub, F.taper(7, 0.055, 0.04), BARK, 0.9, sides=10, wobble=0.1, tip_rv=0.0)
    log = F.curve((-0.5, -0.24, 0.035), (0.28, -0.42, 0.04), (0, 0, 0.02), n=7, jitter=0.012, rnd=p.r)
    F.tube(p, log, F.taper(8, 0.042, 0.018), BARK, 0.7, sides=9, wobble=0.08)
    for k in (3, 5, 6):
        branch(p, log[k], (0.5, p.r.uniform(-1, 1), 0.5), 0.16, 0.01, 1, Vector((0.2, 0, 0)))
    roots(p, 7, 0.26, 0.038)
    _foot_grass(p, 230, 0.36)
    finish(p, r, 'birch_b', SM.birch())
    return (1.0, 0.0, 0.95), 3.0


ITEMS = [('poplar_a', poplar_a), ('poplar_b', poplar_b), ('poplar_c', poplar_c), ('birch_a', birch_a), ('birch_b', birch_b)]
