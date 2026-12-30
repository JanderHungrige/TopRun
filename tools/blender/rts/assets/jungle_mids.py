"""The jungle's middle storey (doc 242): palms, tree ferns, candelabra trees, a breadfruit, a screw pine on stilts, a
tree in pale blossom, dead and fallen trees. Crowns 1.2 to 1.8 cells across, 1.2 to 2.2 tall. Used by trees_jungle.py."""
import math

from mathutils import Vector

from assets import jungle_giants as G
from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM

LEAF, BARK, MOSS, VINE, BLOOM = 0, 1, 2, 3, 4


def _palm_done(p, r, name, tones=FM.PALM):
    trunk = FM.cane('j_palm_trunk', [(0.0, (0.1, 0.085, 0.065, 1)), (1.0, (0.2, 0.17, 0.13, 1))], rings=26.0)
    trunk['mud'] = True
    fibre = FM.bark('j_fibre', base=(0.2, 0.13, 0.07), lichen=0.0, moss=0.0)
    p.obj(name, [FM.leaf('j_palm', tones, rough=0.4), trunk, fibre, FM.leaf('j_vine', FM.FERN)], r, clip=0.0)
    FM.mud_low(r)


def fan_leaf(p, base, heading, reach, rise, rv, blades=17, size=0.42):
    """A fan palm's leaf: a stalk and a round fan of stiff blades."""
    pts = F.arch(base, heading, reach, rise, steps=5, gravity=0.35)
    F.tube(p, pts, F.taper(6, 0.012, 0.007), LEAF, rv, sides=4, cap=False)
    d = (pts[-1] - pts[-2]).normalized()
    side = d.cross(F.UP).normalized()
    for k in range(blades):
        a = (k / (blades - 1) - 0.5) * 3.9
        way = d * math.cos(a) + side * math.sin(a)
        F.leaf(p, pts[-1], way, F.UP + d * 0.4, size * (1 - 0.12 * abs(a)), 0.034, LEAF, min(1, max(0, rv + p.r.gauss(0, 0.05))),
               droop=0.35, fold=0.5, segs=4, shape=F.lance)


def palm_fan():
    r, p = G.start('palm_fan', 421)
    pts = F.curve((0, 0, -0.02), (0.1, 0.04, 1.7), (0.05, 0, 0), n=9)
    F.tube(p, pts, F.taper(10, 0.085, 0.06), BARK, 0.5, sides=10)
    for i in range(26):
        old = i > 20
        fan_leaf(p, pts[-1] + Vector((0, 0, 0.02 - 0.1 * old)), i * 2.4, p.r.uniform(0.32, 0.5),
                 -0.9 if old else p.r.uniform(0.0, 1.35), 0.97 if old else p.r.uniform(0.2, 0.7))
    T._ferns_at_foot(p, 3, 0.2, VINE, LEAF)
    _palm_done(p, r, 'palm_fan')
    return (0.5, 0.0, 1.05), 3.2


def palm_lean():
    r, p = G.start('palm_lean', 422)
    T._palm(p, (0.1, 0.0, 0.0), (0.42, -0.12), 1.75, 13, 0.85, 0.5)
    T._palm(p, (-0.05, 0.05, 0.0), (-0.35, 0.12), 1.35, 11, 0.78, 0.35)
    _palm_done(p, r, 'palm_lean')
    return (0.5, 0.0, 1.0), 3.7


def palm_stilt():
    """A slim palm on a cone of stilt roots, its few long fronds held high."""
    r, p = G.start('palm_stilt', 423)
    for i in range(11):
        a = i * 2 * math.pi / 11
        foot = Vector((math.cos(a), math.sin(a), 0)) * p.r.uniform(0.22, 0.32)
        F.tube(p, F.curve((0, 0, 0.5), foot + Vector((0, 0, -0.02)), (0, 0, 0.03), n=4), [0.016] * 5, BARK, 0.4, sides=5)
    T._palm(p, (0, 0, 0.42), (0.04, 0.02), 1.55, 10, 0.95, 0.6, dead=1)
    _palm_done(p, r, 'palm_stilt', FM.BROAD)
    return (0.5, 0.0, 1.1), 3.4


def _tree_fern(p, foot, lean, h, n, flen):
    pts = F.curve((*foot, -0.02), (foot[0] + lean[0], foot[1] + lean[1], h), (lean[0] * 0.2, 0, 0), n=7)
    F.tube(p, pts, F.taper(8, 0.075, 0.05), BARK, 0.3, sides=9, wobble=0.22)
    for i in range(n):
        F.frond(p, pts[-1], i * 2.4, flen * p.r.uniform(0.8, 1.1), p.r.uniform(0.5, 1.05), (LEAF, MOSS), p.r.uniform(0.25, 0.8),
                leaflets=24, leaflet=0.2, width=0.026, gravity=1.0, spread=1.35, droop=0.2, rachis=0.009, sides=3)
    for i in range(6):  # last year's fronds, hanging down the trunk
        F.frond(p, pts[-1], i * 1.05, flen * 0.6, -0.7, (VINE, MOSS), 0.98, leaflets=10, leaflet=0.09, width=0.012, gravity=1.0,
                spread=0.7, rachis=0.007, sides=3)


def _fern_done(p, r, name):
    litter = FM.leaf('j_litter', FM.LITTER, rough=0.8, trans=0.05)
    p.obj(name, [FM.leaf('j_fern', FM.FERN, rough=0.5), FM.bark('j_fern_trunk', (0.06, 0.045, 0.03), lichen=0.1),
                 FM.leaf('j_stalk', FM.FERN, trans=0.1), litter], r, clip=0.0)


def treefern_a():
    r, p = G.start('treefern_a', 424)
    _tree_fern(p, (0, 0), (0.06, 0.02), 1.1, 17, 0.85)
    _fern_done(p, r, 'treefern_a')
    return (0.4, 0.0, 0.7), 2.9


def treefern_b():
    r, p = G.start('treefern_b', 425)
    for foot, lean, h, n, fl in (((0.18, 0.12), (0.15, 0.05), 1.25, 13, 0.66), ((-0.22, 0.05), (-0.18, 0.0), 0.8, 12, 0.6),
                                 ((0.05, -0.25), (0.05, -0.1), 0.45, 11, 0.55)):
        _tree_fern(p, foot, lean, h, n, fl)
    _fern_done(p, r, 'treefern_b')
    return (0.4, 0.0, 0.7), 2.9


def candelabra():
    """A pale, ringed trunk whose few arms turn up, each with a parasol of big lobed leaves."""
    r, p = G.start('candelabra', 426)
    F.tube(p, F.curve((0, 0, -0.02), (0.02, 0, 1.15), (0.04, 0, 0), n=6), F.taper(7, 0.075, 0.055), BARK, 0.6, sides=10)
    tips = [Vector((0.02, 0, 1.95))]
    for i in range(6):
        a, d = i * 1.05 + 0.3, p.r.uniform(0.42, 0.62)
        tips.append(Vector((math.cos(a) * d, math.sin(a) * d, p.r.uniform(1.5, 1.85))))
    for t in tips:
        G.limb_to(p, (0.02, 0, 1.0 + 0.1 * p.r.random()), t, 0.036, 0.02, -0.12)
        rv = p.r.uniform(0.3, 0.75)
        for k in range(9):
            a = k * 2.4
            stalk = t + Vector((math.cos(a), math.sin(a), 0.35)) * p.r.uniform(0.12, 0.2)
            F.tube(p, [t, stalk], [0.007, 0.005], LEAF, rv, sides=3, cap=False)
            for j in range(8):
                b = a + (j - 3.5) * 0.72
                F.leaf(p, stalk, (math.cos(b), math.sin(b), -0.15), F.UP, 0.17, 0.034, LEAF, min(1, max(0, rv + p.r.gauss(0, 0.06))),
                       droop=0.35, fold=0.2, segs=3)
    G.done(p, r, 'candelabra', FM.BROAD, bark=(0.3, 0.28, 0.23))
    return (0.45, 0.0, 1.0), 3.0


def breadfruit():
    """A round tree of very large glossy leaves with pale fruit among them."""
    r, p = G.start('breadfruit', 427)
    F.tube(p, F.curve((0, 0, -0.02), (0, 0, 1.0), (0.03, 0, 0), n=5), F.taper(6, 0.1, 0.07), BARK, 0.5, sides=11, wobble=0.06)
    lob = T._lobes(p, 9, 0.6, 1.25, 0.3, flat=0.8, dome=0.35)
    T._limbs(p, (0, 0, 0.9), lob, r0=0.045)
    for c, rad in lob[0]:
        F.blob(p, c, tuple(x * 0.7 for x in rad), LEAF, 0.05, rough=0.2)
        F.cluster(p, c, rad, 70, 0.27, LEAF, p.r.uniform(0.25, 0.7), droop=0.4, aspect=0.42, shape=F.heart)
        F.blob(p, Vector(c) + Vector((rad[0] * 0.7, -rad[1] * 0.8, -0.05)), (0.05, 0.05, 0.055), MOSS, 0.6, subdiv=2, rough=0.04)
    G.done(p, r, 'breadfruit', FM.BROAD, rough=0.36, coat=0.12)
    return (0.45, 0.0, 0.8), 2.8


def pandanus():
    """A screw pine: a fork on a cone of stilts, each arm ending in a spiral of sword leaves."""
    r, p = G.start('pandanus', 428)
    for i in range(12):
        a = i * 0.524 + p.r.uniform(-0.1, 0.1)
        F.tube(p, [(math.cos(a) * 0.05, math.sin(a) * 0.05, p.r.uniform(0.3, 0.5)),
                   (math.cos(a) * p.r.uniform(0.2, 0.34), math.sin(a) * 0.3, -0.02)], [0.018, 0.024], BARK, 0.5, sides=6)
    F.tube(p, [(0, 0, 0.25), (0, 0, 0.75)], [0.06, 0.05], BARK, 0.5, sides=9)
    for i in range(5):
        a, d = i * 1.26, p.r.uniform(0.25, 0.42)
        tip = Vector((math.cos(a) * d, math.sin(a) * d, p.r.uniform(0.95, 1.35)))
        G.limb_to(p, (0, 0, 0.7), tip, 0.04, 0.032, -0.05)
        for k in range(38):
            b = k * 2.2
            F.leaf(p, tip + Vector((0, 0, 0.12 * k / 38)), (math.cos(b), math.sin(b), 0.2 + 1.3 * k / 38), F.UP, p.r.uniform(0.32, 0.46),
                   0.02, LEAF, p.r.uniform(0.3, 0.8), droop=0.85, fold=0.6, segs=5, shape=F.lance)
    G.done(p, r, 'pandanus', G.BLUE, bark=(0.2, 0.17, 0.13))
    return (0.4, 0.0, 0.7), 2.6


def bloom_b():
    """A small tree of open layers in pale blossom."""
    r, p = G.start('bloom_b', 429)
    F.tube(p, F.curve((0, 0, -0.02), (0.08, 0, 0.85), (-0.1, 0.03, 0), n=6), F.taper(7, 0.085, 0.055), BARK, 0.4, sides=9, wobble=0.1)
    lob = T._lobes(p, 11, 0.72, 1.2, 0.26, flat=0.45, dome=0.4)
    T._limbs(p, (0.08, 0, 0.8), lob, r0=0.04)
    T._crown(p, lob, 330, 0.05, 0.3, 0.7)
    for c, rad in lob[0] + lob[1]:
        F.cluster(p, Vector(c) + Vector((0, 0, 0.02)), rad, int(520 * (rad[0] / 0.4) ** 2), 0.034, BLOOM, p.r.uniform(0.3, 0.8),
                  aspect=0.8, up_bias=1.0)
    G.done(p, r, 'bloom_b', FM.CANOPY, bark=(0.1, 0.08, 0.065), bloom=G.BLUSH)
    return (0.45, 0.0, 0.75), 2.8


def _bare(p, a, d, length, r0, depth):
    """A dead limb and its forks, no leaves, broken ends."""
    b = Vector(a) + Vector(d).normalized() * length
    G.limb_to(p, a, b, r0, r0 * 0.55, 0.02)
    if depth == 0:
        return
    for _ in range(p.r.randint(2, 3)):
        way = Vector(d).normalized() + Vector((p.r.uniform(-0.8, 0.8), p.r.uniform(-0.8, 0.8), p.r.uniform(-0.1, 0.6)))
        _bare(p, b, way, length * p.r.uniform(0.5, 0.75), r0 * 0.5, depth - 1)


def snag_a():
    """A dead giant: grey bare forks, bracket fungus, creepers climbing it."""
    r, p = G.start('snag_a', 430)
    f = G.fins(p, 4, (0.2, 0.35), (0.3, 0.5))
    T.buttress(p, 1.0, 0.1, f)
    T._roots(p, f, extra=3)
    for i in range(4):
        a = i * 1.6 + 0.4
        _bare(p, (0, 0, 0.95), (math.cos(a) * 0.6, math.sin(a) * 0.6, 1.0), p.r.uniform(0.45, 0.65), 0.06, 2)
    for i in range(3):
        T._liana(p, (0.3 * math.cos(i * 2), -0.2, 1.5), (0.1 * math.cos(i * 2), -0.1, 0.0), turns=1.2 + i * 0.4)
    for z in (0.35, 0.5, 0.6, 0.85):
        F.blob(p, (p.r.uniform(-0.08, 0.08), -0.13, z), (0.07, 0.05, 0.018), MOSS, 0.6, rough=0.1)
    G.done(p, r, 'snag_a', FM.BROAD, bark=(0.23, 0.215, 0.185))
    return (0.45, 0.0, 0.95), 2.9


def fallen():
    """A tree half fallen, propped on its own limbs: its root plate torn up, one side of its crown still green."""
    r, p = G.start('fallen', 431)
    a, b = Vector((-0.75, 0.05, 0.16)), Vector((0.62, -0.08, 0.62))
    F.tube(p, F.curve(a, b, (0, 0, 0.05), n=8, jitter=0.012, rnd=p.r), F.taper(9, 0.13, 0.07), BARK, 0.5, sides=12, wobble=0.08)
    F.blob(p, a + Vector((-0.06, 0, 0.12)), (0.09, 0.3, 0.3), BARK, 0.1, rough=0.35)
    for i in range(16):
        t = i * 0.4
        end = a + Vector((-0.08 + p.r.uniform(-0.12, 0.05), math.cos(t) * 0.45, 0.14 + math.sin(t) * 0.42))
        F.tube(p, F.curve(a, end, (-0.06, 0, 0.04), n=4, jitter=0.02, rnd=p.r), F.taper(5, 0.03, 0.008), BARK, 0.4, sides=5)
    for c, rad in (((0.62, 0.12, 0.8), 0.27), ((0.85, -0.08, 0.6), 0.24), ((0.55, -0.22, 0.5), 0.2)):
        G.limb_to(p, b - Vector((0.1, 0, 0.05)), c, 0.04, 0.015)
        T._crown(p, ([(c, (rad, rad, rad * 0.7))], []), 700, 0.055, 0.4, 0.95)
    for x in (-0.4, -0.1, 0.2):
        F.blob(p, (x, -0.02, 0.36 + 0.24 * x), (0.12, 0.07, 0.03), MOSS, 0.4, rough=0.25)
        T._ferns_at_foot(p, 1, 0.05, VINE, LEAF, z=0.3 + 0.3 * x)
    G.done(p, r, 'fallen', FM.CANOPY)
    return (0.3, 0.0, 0.35), 2.9


ITEMS = [('palm_fan', palm_fan), ('palm_lean', palm_lean), ('palm_stilt', palm_stilt), ('treefern_a', treefern_a),
         ('treefern_b', treefern_b), ('candelabra', candelabra), ('breadfruit', breadfruit), ('pandanus', pandanus),
         ('bloom_b', bloom_b), ('snag_a', snag_a), ('fallen', fallen)]
