"""The desert's plants (doc 242), `desert/plants`: three dead trees, one flat-crowned living one, thorn bushes, dry grass,
succulents, a dry flower stalk, sprigs, and old bones of a big animal. One frame each, 96 px a cell, dusty at the foot."""
import math

from mathutils import Vector

from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

SET = 'desert'
LEAF, BARK = 0, 1
DRY = [(0.0, (0.16, 0.115, 0.055, 1)), (0.5, (0.36, 0.27, 0.13, 1)), (1.0, (0.55, 0.43, 0.23, 1))]
DUSTY = [(0.0, (0.07, 0.08, 0.035, 1)), (0.5, (0.15, 0.16, 0.075, 1)), (1.0, (0.3, 0.28, 0.14, 1))]
AGAVE = [(0.0, (0.13, 0.16, 0.105, 1)), (0.6, (0.26, 0.3, 0.2, 1)), (1.0, (0.45, 0.38, 0.21, 1))]
BONE = [(0.0, (0.45, 0.38, 0.27, 1)), (1.0, (0.7, 0.63, 0.5, 1))]
GREY = (0.3, 0.24, 0.18)


def _start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    return r, F.Plant(seed)


def _done(p, r, name, tones, bark=GREY, rough=0.7):
    wood = FM.bark('d_bark', bark, lichen=0.0, moss=0.0)
    wood['nodust'] = False
    p.obj(name, [FM.leaf('d_leaf', tones, rough=rough, trans=0.12), wood], r, clip=0.0)


def _polar(p, reach):
    a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
    return a, Vector((math.cos(a) * d, math.sin(a) * d, 0.0))


def _limb(p, a, d, length, r0, depth, flat=0.0, tips=None):
    """A dry limb and its forks, crooked, thinning to bare twigs; `flat` bends the forks level, `tips` collects ends."""
    d = Vector(d).normalized()
    b = Vector(a) + d * length
    F.tube(p, F.curve(a, b, Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-0.5, 0.5))) * length * 0.12, n=5, jitter=length * 0.02, rnd=p.r),
           F.taper(6, r0, r0 * 0.6), BARK, p.r.uniform(0.3, 0.8), sides=max(4, 9 - 2 * (3 - depth)), wobble=0.1)
    if depth == 0:
        if tips is not None:
            tips.append(b)
        return
    for _ in range(p.r.randint(2, 3)):
        way = d + Vector((p.r.uniform(-0.9, 0.9), p.r.uniform(-0.9, 0.9), p.r.uniform(-0.25, 0.65) * (1 - flat)))
        way.z *= 1 - flat
        _limb(p, b, way, length * p.r.uniform(0.55, 0.8), r0 * 0.6, depth - 1, flat, tips)


def _roots(p, n, reach, r0):
    for i in range(n):
        a = i * 2 * math.pi / n + p.r.uniform(-0.3, 0.3)
        far = reach * p.r.uniform(0.7, 1.2)
        F.tube(p, [(math.cos(a) * 0.03, math.sin(a) * 0.03, 0.05), (math.cos(a) * far * 0.5, math.sin(a) * far * 0.5, 0.015),
                   (math.cos(a + 0.2) * far, math.sin(a + 0.2) * far, -0.01)], [r0, r0 * 0.6, r0 * 0.2], BARK, 0.5, sides=6, wobble=0.12)


def dead_a():
    """A dead tree: a twisted grey trunk and bare forks against the sky."""
    r, p = _start('dead_a', 501)
    _roots(p, 6, 0.32, 0.045)
    F.tube(p, F.curve((0, 0, -0.02), (0.1, 0.02, 0.62), (-0.09, 0.03, 0), n=7, jitter=0.012, rnd=p.r), F.taper(8, 0.095, 0.06), BARK, 0.5, sides=11, wobble=0.13)
    for a in (0.4, 2.3, 4.3):
        _limb(p, (0.1, 0.02, 0.58), (math.cos(a) * 0.8, math.sin(a) * 0.8, 0.9), 0.36, 0.045, 3)
    _done(p, r, 'dead_a', DRY)
    return (0.4, 0.0, 0.6), 2.5


def dead_b():
    """A dead tree split down to its foot, one half lying."""
    r, p = _start('dead_b', 502)
    _roots(p, 5, 0.28, 0.04)
    _limb(p, (0.02, 0, -0.02), (0.25, 0.1, 1.0), 0.6, 0.08, 3)
    _limb(p, (-0.04, 0, 0.1), (-1.0, -0.2, 0.08), 0.5, 0.06, 2, flat=0.9)
    _done(p, r, 'dead_b', DRY, bark=(0.25, 0.19, 0.14))
    return (0.0, 0.0, 0.45), 2.9


def dead_c():
    """A dry trunk long fallen, half in the sand."""
    r, p = _start('dead_c', 503)
    F.tube(p, F.curve((-0.62, 0.1, 0.06), (0.5, -0.12, 0.1), (0, 0, 0.02), n=8, jitter=0.012, rnd=p.r), F.taper(9, 0.1, 0.06), BARK, 0.6, sides=11, wobble=0.12)
    for i in range(9):
        a = i * 0.7
        F.tube(p, F.curve((-0.6, 0.1, 0.08), (-0.72 + p.r.uniform(-0.1, 0.05), 0.1 + math.cos(a) * 0.24, 0.1 + abs(math.sin(a)) * 0.24), (0, 0, 0.03), n=3, jitter=0.012, rnd=p.r),
               F.taper(4, 0.028, 0.006), BARK, 0.4, sides=5)
    _limb(p, (0.45, -0.1, 0.1), (0.8, 0.3, 0.5), 0.28, 0.04, 2)
    _limb(p, (0.2, -0.05, 0.1), (0.3, -0.9, 0.35), 0.22, 0.03, 1)
    _done(p, r, 'dead_c', DRY)
    return (0.2, 0.0, 0.12), 2.2


def umbrella():
    """A living tree of the dry land: a forked trunk under one flat, thin, dusty crown."""
    r, p = _start('umbrella', 504)
    _roots(p, 5, 0.25, 0.04)
    F.tube(p, F.curve((0, 0, -0.02), (0.05, 0, 0.5), (-0.05, 0.02, 0), n=5), F.taper(6, 0.08, 0.055), BARK, 0.4, sides=10, wobble=0.1)
    tips = []
    for a in (0.2, 1.5, 2.8, 4.0, 5.2):
        _limb(p, (0.05, 0, 0.46), (math.cos(a), math.sin(a), 0.95), 0.4, 0.034, 2, flat=0.55, tips=tips)
    for t in tips:
        F.cluster(p, (t.x, t.y, 0.98 + p.r.uniform(-0.03, 0.05)), (0.15, 0.15, 0.035), 130, 0.032, LEAF, p.r.uniform(0.3, 0.7), aspect=0.4, up_bias=0.9)
    _done(p, r, 'umbrella', DUSTY, bark=(0.17, 0.12, 0.085))
    return (0.4, 0.0, 0.55), 2.5


def _thorn(name, seed, stems, length, leaves, tones):
    def setup():
        r, p = _start(name, seed)
        tips = []
        for i in range(stems):
            a = i * 2.4
            _limb(p, (math.cos(a) * 0.03, math.sin(a) * 0.03, 0.0), (math.cos(a) * 0.9, math.sin(a) * 0.9, p.r.uniform(0.5, 1.2)), length, 0.013, 2, tips=tips)
        for t in tips:
            for _ in range(leaves):
                b = p.r.uniform(0, 6.3)
                F.leaf(p, t + Vector((p.r.uniform(-0.05, 0.05), p.r.uniform(-0.05, 0.05), p.r.uniform(-0.05, 0.02))), (math.cos(b), math.sin(b), 0.4), F.UP,
                       0.035, 0.009, LEAF, p.r.random(), segs=2)
        _done(p, r, name, tones, bark=(0.24, 0.17, 0.11))
        return (0.2, 0.0, 0.15), 1.5
    return setup


def _grass(name, seed, tufts, n, length):
    def setup():
        r, p = _start(name, seed)
        for k in range(tufts):
            _a, at = _polar(p, 0.0 if tufts == 1 else 0.26)
            for _ in range(n):
                a, foot = _polar(p, 0.05)
                out = p.r.uniform(0.15, 1.1)
                F.leaf(p, at + foot, (math.cos(a) * out, math.sin(a) * out, 1.0), (math.cos(a), math.sin(a), 0.2), length * p.r.uniform(0.5, 1.15), 0.006, LEAF,
                       p.r.random(), droop=0.3 * out + 0.1, fold=0.3, segs=4, shape=F.lance)
        p.obj(name, [FM.leaf('d_grass', DRY, rough=0.8, trans=0.2)], r, clip=0.0)
        return (0.15, 0.0, 0.1), 1.0
    return setup


def _rosette(p, at, n, length, width, rv):
    for i in range(n):
        a = i * 2.4
        rise = 0.25 + 1.15 * i / n
        d = Vector((math.cos(a) * math.cos(rise), math.sin(a) * math.cos(rise), math.sin(rise)))
        F.leaf(p, Vector(at) + d * 0.02, d, F.UP - d * 0.4, length * (1 - 0.35 * i / n) * p.r.uniform(0.9, 1.1), width, LEAF, min(1, rv + p.r.uniform(-0.15, 0.15)),
               droop=0.05, fold=-0.35, segs=5, shape=lambda t: (1 - t) ** 0.6 * min(1, 0.55 + 2 * t))


def agave_a():
    r, p = _start('agave_a', 511)
    _rosette(p, (0, 0, 0.02), 30, 0.36, 0.038, 0.45)
    _rosette(p, (0.3, -0.16, 0.0), 16, 0.17, 0.02, 0.6)
    _done(p, r, 'agave_a', AGAVE, rough=0.5)
    return (0.15, 0.0, 0.12), 1.2


def agave_b():
    """One past its bloom: the leaves drying, its tall stalk with the empty seed heads still up."""
    r, p = _start('agave_b', 512)
    _rosette(p, (0, 0, 0.02), 24, 0.3, 0.034, 0.92)
    pts = F.curve((0, 0, 0.05), (0.07, 0.02, 1.05), (0.03, 0, 0), n=9)
    F.tube(p, pts, F.taper(10, 0.022, 0.009), BARK, 0.6, sides=7)
    for k in range(4, 10):
        for s in range(3):
            a = k * 1.1 + s * 2.1
            tip = pts[k] + Vector((math.cos(a), math.sin(a), 0.35)) * 0.15 * (1.25 - k / 10)
            F.tube(p, [pts[k], tip], [0.006, 0.004], BARK, 0.5, sides=4)
            F.cluster(p, tip, (0.035, 0.035, 0.025), 14, 0.026, LEAF, 0.95, aspect=0.7)
    _done(p, r, 'agave_b', AGAVE, bark=(0.3, 0.2, 0.12), rough=0.55)
    return (0.25, 0.0, 0.45), 1.9


def _ribbed(p, base, top, r0, rv, ribs=11):
    """A ribbed column with a round end (a succulent's stem)."""
    base, top = Vector(base), Vector(top)
    rings, sides = [], ribs * 4
    for i in range(13):
        t = i / 12
        w = r0 * (0.75 + 0.25 * min(1, t * 5)) * math.sqrt(max(0.0004, 1 - max(0, (t - 0.72) / 0.28) ** 2))
        q = base.lerp(top, t)
        rings.append([p.vert(q + Vector((math.cos(2 * math.pi * k / sides), math.sin(2 * math.pi * k / sides), 0)) * w * (1 + 0.13 * math.cos(ribs * 2 * math.pi * k / sides)))
                      for k in range(sides)])
    for a, b in zip(rings, rings[1:]):
        for k in range(sides):
            p.face([a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]], LEAF, rv)
    p.face(rings[-1], LEAF, rv)
    for i in range(1, 12):  # pale spines along the ribs
        for k in range(ribs):
            a = 2 * math.pi * k / ribs
            q = base.lerp(top, i / 12) + Vector((math.cos(a), math.sin(a), 0)) * r0 * 1.08
            F.leaf(p, q, (math.cos(a), math.sin(a), 0.4), F.UP, 0.03, 0.003, BARK, 1.0, droop=0, segs=1)


def barrels():
    r, p = _start('barrels', 513)
    for (x, y), w, h in (((0, 0), 0.13, 0.24), ((0.24, -0.1), 0.09, 0.15), ((-0.2, -0.12), 0.07, 0.1), ((0.1, 0.2), 0.08, 0.13)):
        _ribbed(p, (x, y, -0.02), (x, y, h), w, p.r.uniform(0.2, 0.6), ribs=9)
    _done(p, r, 'barrels', AGAVE, bark=(0.55, 0.45, 0.3), rough=0.55)
    return (0.15, 0.0, 0.1), 1.1


def columns():
    """Candle succulents: ribbed stems standing in a group, one toppled and dry."""
    r, p = _start('columns', 514)
    for (x, y), h, w in (((0, 0), 0.72, 0.06), ((0.13, 0.05), 0.5, 0.052), ((-0.12, 0.03), 0.58, 0.055), ((0.04, -0.13), 0.34, 0.05), ((-0.16, -0.12), 0.2, 0.045)):
        _ribbed(p, (x * 0.8, y * 0.8, -0.02), (x * 1.3, y * 1.3, h), w, p.r.uniform(0.15, 0.6), ribs=7)
    F.tube(p, [(0.16, -0.2, 0.04), (0.5, -0.3, 0.035)], [0.045, 0.03], LEAF, 1.0, sides=9, wobble=0.1)
    _done(p, r, 'columns', AGAVE, bark=(0.5, 0.4, 0.27), rough=0.55)
    return (0.25, 0.0, 0.3), 1.6


def bones_a():
    """The ribs and backbone of a big beast, bleached, half drifted over."""
    r, p = _start('bones_a', 515)
    for i in range(15):
        t = i / 14
        F.blob(p, (-0.62 + 1.15 * t, 0.05 * math.sin(3 * t), 0.05 + 0.13 * math.sin(math.pi * t)), (0.036, 0.045, 0.04), 0, p.r.random(), rough=0.15)
    for i in range(8):
        x = -0.42 + 0.1 * i
        top = 0.16 + 0.02 * math.sin(i)
        size = 0.2 + 0.08 * math.sin(math.pi * i / 7)
        for s in (-1, 1):
            if (i, s) in ((2, 1), (6, -1)):
                continue
            pts = [Vector((x + 0.03 * math.sin(a), s * size * math.sin(a), top - size * 0.95 * (1 - math.cos(a)) * 0.75)) for a in (0.1, 0.5, 0.9, 1.3, 1.7, 2.1)]
            F.tube(p, pts, F.taper(6, 0.016, 0.008), 0, p.r.random(), sides=6)
    p.obj('bones_a', [FM.leaf('d_bone', BONE, rough=0.7, trans=0.0)], r, clip=0.0)
    return (0.2, 0.0, 0.1), 1.9


def bones_b():
    """A long horned skull and two leg bones."""
    r, p = _start('bones_b', 516)
    F.tube(p, [(-0.16, 0.03, 0.09), (-0.05, 0.02, 0.1), (0.08, -0.01, 0.07), (0.2, -0.04, 0.04)], [0.075, 0.095, 0.06, 0.03], 0, 0.7, sides=11, wobble=0.08)
    for s in (-1, 1):
        F.tube(p, [(-0.1, 0.02 + s * 0.07, 0.14), (-0.16, 0.02 + s * 0.2, 0.2), (-0.1, 0.02 + s * 0.3, 0.3)], [0.026, 0.018, 0.004], 0, 0.3, sides=7)
        F.blob(p, (0.0, 0.015 + s * 0.072, 0.115), (0.024, 0.014, 0.022), 1, 0.0, rough=0.05)
    for a, b in (((-0.35, -0.25, 0.025), (-0.05, -0.3, 0.025)), ((0.2, 0.2, 0.025), (0.42, 0.1, 0.02))):
        F.tube(p, F.curve(a, b, (0, 0, 0.01), n=4), [0.03, 0.016, 0.014, 0.017, 0.03], 0, 0.6, sides=8)
    p.obj('bones_b', [FM.leaf('d_bone', BONE, rough=0.7, trans=0.0), M.plain('d_socket', (0.05, 0.035, 0.025), rough=1.0)], r, clip=0.0)
    return (0.15, 0.0, 0.08), 1.2


def build():
    return {'root': S.root('plants'), 'hull': []}


ITEMS = [('dead_a', dead_a), ('dead_b', dead_b), ('dead_c', dead_c), ('umbrella', umbrella),
         ('thorn_a', _thorn('thorn_a', 505, 9, 0.24, 5, DUSTY)), ('thorn_b', _thorn('thorn_b', 506, 7, 0.17, 0, DRY)),
         ('thorn_c', _thorn('thorn_c', 507, 13, 0.2, 9, DUSTY)), ('grass_a', _grass('grass_a', 508, 1, 110, 0.3)),
         ('grass_b', _grass('grass_b', 509, 4, 42, 0.2)), ('grass_c', _grass('grass_c', 510, 7, 20, 0.13)),
         ('agave_a', agave_a), ('agave_b', agave_b), ('barrels', barrels), ('columns', columns), ('bones_a', bones_a), ('bones_b', bones_b)]
SHEETS = [{'name': 'plants', 'items': ITEMS, 'px': 96, 'q': 82, 'alpha_q': 80}]
