"""The jungle's big trees beyond the first three (doc 242): giants with crowns in tiers, in a flat umbrella, doubled on
two trunks or hung with curtains, a banyan on its own prop roots, a tree in blossom, a clump of giant bamboo. About 2.6
cells tall, crowns to 2.7 cells across; built from jungle_trees.py's parts. Used by trees_jungle.py."""
import math

from mathutils import Vector

from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

LEAF, BARK, MOSS, VINE, BLOOM = 0, 1, 2, 3, 4

OLIVE = [(0.0, (0.03, 0.05, 0.015, 1)), (0.4, (0.08, 0.11, 0.025, 1)), (0.8, (0.17, 0.2, 0.045, 1)),
         (1.0, (0.33, 0.27, 0.07, 1))]
BLUE = [(0.0, (0.014, 0.045, 0.022, 1)), (0.45, (0.035, 0.09, 0.04, 1)), (0.85, (0.085, 0.16, 0.065, 1)),
        (1.0, (0.18, 0.24, 0.09, 1))]
FLAME = [(0.0, (0.2, 0.025, 0.012, 1)), (0.5, (0.46, 0.085, 0.02, 1)), (1.0, (0.66, 0.24, 0.05, 1))]
BLUSH = [(0.0, (0.35, 0.2, 0.19, 1)), (0.5, (0.6, 0.45, 0.4, 1)), (1.0, (0.78, 0.7, 0.58, 1))]
PALE = (0.24, 0.22, 0.18)


def start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    FM.jungle_floor()
    return r, F.Plant(seed)


def done(p, r, name, tones, bark=(0.13, 0.11, 0.085), bloom=None, rough=0.45, coat=0.0):
    mats = T._mats(tones, rough=rough, coat=coat, bark=bark)
    if bloom:
        mats.append(FM.leaf('j_bloom', bloom, rough=0.55, trans=0.3))
    p.obj(name, mats, r, clip=0.0)
    FM.mud_low(r)


def fins(p, n, reach, climb):
    return [(2 * math.pi * i / n + p.r.uniform(-0.25, 0.25), p.r.uniform(*reach), p.r.uniform(*climb)) for i in range(n)]


def limb_to(p, a, b, r0, r1, sag=0.1):
    pts = F.curve(a, b, (0, 0, sag), n=5, jitter=0.025, rnd=p.r)
    F.tube(p, pts, F.taper(len(pts), r0, r1), BARK, 0.5, sides=7, wobble=0.08)
    return pts


def giant_b():
    """A pagoda: a straight pale trunk with flat tiers of leaves, wider below, sky between them."""
    r, p = start('giant_b', 411)
    f = fins(p, 4, (0.3, 0.45), (0.4, 0.6))
    T.buttress(p, 2.7, 0.11, f)
    T._roots(p, f, extra=4)
    for z, reach, n, rad in ((1.4, 1.1, 15, 0.31), (1.9, 0.9, 11, 0.31), (2.35, 0.62, 7, 0.3), (2.75, 0.25, 3, 0.26)):
        lob = T._lobes(p, n, reach, z, rad, flat=0.3, dome=0.05)
        for c, _rad in lob[0]:
            limb_to(p, (0, 0, z - 0.15), Vector(c), 0.045, 0.015, 0.03)
        T._crown(p, (lob[0], []), 620, 0.06, 0.2, 0.7)
    done(p, r, 'giant_b', BLUE, bark=PALE)
    return (0.85, 0.0, 1.35), 4.6


def giant_c():
    """An umbrella: bare forked limbs high up under one wide, thin, almost flat crown."""
    r, p = start('giant_c', 412)
    f = fins(p, 5, (0.35, 0.6), (0.5, 0.75))
    T.buttress(p, 1.55, 0.13, f)
    T._roots(p, f)
    lob = T._lobes(p, 22, 1.28, 2.35, 0.32, flat=0.34, dome=0.22)
    for i in range(7):
        a = i * 0.9 + p.r.uniform(-0.2, 0.2)
        fork = Vector((math.cos(a) * 0.45, math.sin(a) * 0.45, 2.0))
        limb_to(p, (0, 0, 1.5), fork, 0.075, 0.05, 0.05)
        near = sorted(lob[0], key=lambda c: (Vector(c[0]) - fork).length)[:4]
        for c, _rad in near:
            limb_to(p, fork, Vector(c) - Vector((0, 0, 0.06)), 0.04, 0.015, 0.04)
    T._crown(p, lob, 640, 0.052, 0.25, 0.8)
    T._liana(p, (0.6, -0.2, 2.2), (0.15, -0.1, 0.0))
    done(p, r, 'giant_c', OLIVE)
    return (0.85, 0.0, 1.35), 4.8


def giant_d():
    """Two trunks from one foot leaning apart, a dome of leaves on each, a third small one between."""
    r, p = start('giant_d', 413)
    T._roots(p, fins(p, 6, (0.35, 0.5), (0.3, 0.4)))
    for lean, h, n, reach, rv in ((Vector((0.55, 0.12, 0)), 1.75, 9, 0.68, (0.35, 0.8)),
                                  (Vector((-0.5, -0.1, 0)), 1.45, 8, 0.62, (0.2, 0.6)),
                                  (Vector((0.0, 0.35, 0)), 1.35, 4, 0.36, (0.3, 0.7))):
        top = lean + Vector((0, 0, h))
        pts = F.curve((lean.x * 0.15, lean.y * 0.15, -0.02), top, (-lean.x * 0.15, 0, 0), n=8, jitter=0.02, rnd=p.r)
        F.tube(p, pts, F.taper(9, 0.17, 0.075), BARK, 0.5, sides=12, wobble=0.07)
        main, subs = T._lobes(p, n, reach, h + 0.3, 0.33)
        move = lambda q: ((q[0][0] + lean.x, q[0][1] + lean.y, q[0][2]), q[1])  # noqa: E731
        lob = [move(q) for q in main], [move(q) for q in subs]
        for c, _rad in lob[0]:
            limb_to(p, top - Vector((0, 0, 0.1)), Vector(c), 0.05, 0.018)
        T._crown(p, lob, 800, 0.058, *rv)
    T._ferns_at_foot(p, 5, 0.42, VINE, LEAF)
    done(p, r, 'giant_d', FM.CANOPY)
    return (0.85, 0.0, 1.2), 4.7


def fig_b():
    """A banyan: a low wide crown standing on a dozen prop roots of its own round a wrung trunk."""
    r, p = start('fig_b', 414)
    T._strangler(p, n=10, height=1.25)
    lob = T._lobes(p, 20, 1.25, 1.55, 0.36, flat=0.5, dome=0.35)
    T._limbs(p, (0, 0, 1.2), lob, r0=0.07)
    T._crown(p, lob, 880, 0.055, 0.15, 0.6)
    for c, _rad in lob[0]:
        if math.hypot(c[0], c[1]) < 0.4:
            continue
        for _ in range(p.r.randint(1, 3)):
            x, y = c[0] + p.r.uniform(-0.12, 0.12), c[1] + p.r.uniform(-0.12, 0.12)
            thick = p.r.uniform(0.012, 0.038)
            F.tube(p, F.curve((x, y, c[2]), (x + p.r.uniform(-0.08, 0.08), y, -0.02), (0.03, 0, 0), n=6, jitter=0.012, rnd=p.r),
                   [thick * k for k in (0.7, 0.7, 0.75, 0.8, 0.9, 1.1, 1.6)], BARK, 0.45, sides=6, wobble=0.1)
    done(p, r, 'fig_b', FM.FIG, bark=(0.17, 0.155, 0.125), rough=0.42, coat=0.08)
    return (0.8, 0.0, 1.0), 4.5


def bloom_a():
    """A flame tree: a spreading crown half leaves, half orange-red blossom, petals fallen round its foot."""
    r, p = start('bloom_a', 415)
    f = fins(p, 5, (0.25, 0.4), (0.3, 0.45))
    T.buttress(p, 1.35, 0.13, f)
    T._roots(p, f)
    lob = T._lobes(p, 15, 1.1, 1.85, 0.37, flat=0.45, dome=0.3)
    T._limbs(p, (0, 0, 1.25), lob, r0=0.075)
    T._crown(p, lob, 560, 0.05, 0.3, 0.75)
    for c, rad in lob[0] + lob[1]:
        if p.r.random() < 0.72:
            F.cluster(p, Vector(c) + Vector((0, 0, rad[2] * 0.25)), rad, int(620 * (rad[0] / 0.4) ** 2), 0.036, BLOOM,
                      p.r.uniform(0.35, 0.75), aspect=0.75, up_bias=1.3)
    for _ in range(130):
        a, d = p.r.uniform(0, 6.3), 1.15 * math.sqrt(p.r.random())
        F.leaf(p, (math.cos(a) * d, math.sin(a) * d, 0.012), (math.cos(a * 7), math.sin(a * 7), 0), F.UP, 0.035, 0.014, BLOOM,
               p.r.random(), droop=0.0, segs=2)
    done(p, r, 'bloom_a', FM.CANOPY, bark=(0.16, 0.13, 0.1), bloom=FLAME)
    return (0.85, 0.0, 1.05), 4.5


def weeper():
    """A tree hung with curtains: strands of leaves fall from every limb nearly to the ground."""
    r, p = start('weeper', 416)
    T._roots(p, fins(p, 6, (0.3, 0.5), (0.3, 0.4)))
    F.tube(p, F.curve((0, 0, -0.02), (0.05, 0.05, 1.7), (0.08, 0, 0), n=8, jitter=0.02, rnd=p.r), F.taper(9, 0.19, 0.1), BARK, 0.5,
           sides=14, wobble=0.09)
    lob = T._lobes(p, 13, 0.85, 2.0, 0.34, flat=0.55, dome=0.35)
    T._limbs(p, (0.05, 0.05, 1.6), lob, r0=0.06)
    T._crown(p, lob, 700, 0.055, 0.3, 0.7)
    for _ in range(95):
        a, d = p.r.uniform(0, 6.3), p.r.uniform(0.55, 1.18)
        top = Vector((math.cos(a) * d, math.sin(a) * d, 2.05 - 0.35 * d))
        fall = p.r.uniform(0.7, 1.55)
        pts = [top + Vector((math.cos(a) * 0.08 * math.sin(k / 3), 0, -fall * k / 9)) for k in range(10)]
        F.tube(p, pts, [0.006] * 10, BARK, 0.3, sides=3, cap=False)
        rv = p.r.uniform(0.3, 0.8)
        for q in pts[1:]:
            for _ in range(4):
                b = p.r.uniform(0, 6.3)
                F.leaf(p, q, (math.cos(b) * 0.5, math.sin(b) * 0.5, -1.0), F.UP, 0.09, 0.015, LEAF, rv, droop=0.4, segs=2,
                       shape=F.lance)
    done(p, r, 'weeper', FM.PALM)
    return (0.8, 0.0, 1.2), 4.4


def bamboo_a():
    """Giant bamboo: thick jointed culms fanning out of one clump, feathery at the top, bending under their leaves."""
    r, p = start('bamboo_a', 417)
    for i in range(34):
        a, d = p.r.uniform(0, 6.3), 0.38 * math.sqrt(p.r.random())
        foot = Vector((math.cos(a) * d, math.sin(a) * d, -0.01))
        h, out = p.r.uniform(1.7, 2.7), 0.25 + d * p.r.uniform(1.0, 2.2)
        pts = [foot + Vector((math.cos(a) * out * t ** 2.4, math.sin(a) * out * t ** 2.4, h * (t - 0.12 * t ** 4)))
               for t in (k / 12 for k in range(13))]
        rv = 0.95 if i % 9 == 0 else p.r.uniform(0.25, 0.75)
        F.tube(p, pts, F.taper(13, 0.034, 0.01), BARK, rv, sides=8)
        for k in range(5, 13):
            for _ in range(9 if k > 8 else 4):
                b = p.r.uniform(0, 6.3)
                q = pts[k] + Vector((math.cos(b), math.sin(b), 0.3)) * p.r.uniform(0.0, 0.16)
                F.leaf(p, q, (math.cos(b), math.sin(b), p.r.uniform(-0.3, 0.4)), F.UP, p.r.uniform(0.14, 0.22), 0.016, LEAF,
                       p.r.uniform(0.3, 0.8), droop=0.7, segs=3, shape=F.lance)
    p.obj('bamboo_a', [FM.leaf('j_bamboo', FM.PALM, rough=0.45), FM.cane('j_culm', FM.REED, rings=5.0)], r, clip=0.0)
    return (0.8, 0.0, 1.3), 4.4


ITEMS = [('giant_b', giant_b), ('giant_c', giant_c), ('giant_d', giant_d), ('fig_b', fig_b), ('bloom_a', bloom_a),
         ('weeper', weeper), ('bamboo_a', bamboo_a)]
