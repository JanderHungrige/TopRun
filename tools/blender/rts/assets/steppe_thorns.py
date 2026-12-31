"""The windbreaks' low trees (doc 266): two thorn trees combed flat by the wind, a hollow snag, an old stump, two lengths of
hedge run wild. Used by trees_steppe.py."""
import math

from mathutils import Vector

from assets import steppe_grass as SG
from assets import steppe_trees as ST
from kit import flora as F
from kit import meadow as G
from kit import steppe_mats as SM
from kit import timber as TB

BLADE, BARK, LEAF, DARK = ST.BLADE, ST.BARK, ST.LEAF, ST.DARK
RUST_LEAF = [(0.0, (0.09, 0.04, 0.022, 1)), (0.5, (0.23, 0.11, 0.045, 1)), (1.0, (0.4, 0.23, 0.09, 1))]
EAST = Vector((0.5, 0, 0.05))


def _leaves(p, tips, n, reach, size=0.034):
    for q, _d in tips:
        for _ in range(n):
            at = q + Vector((p.r.gauss(0, reach), p.r.gauss(0, reach), p.r.gauss(-0.01, reach * 0.7)))
            F.leaf(p, at, (p.r.uniform(-0.3, 1), p.r.uniform(-0.8, 0.8), p.r.uniform(-0.5, 0.4)), F.UP, size * p.r.uniform(0.7, 1.2), size * 0.36, LEAF,
                   p.r.random(), segs=2)


def _haws(p, tips, share):
    """Haws: dark red berries in threes at the twigs' ends."""
    for q, _d in tips:
        if p.r.random() < share:
            for _ in range(3):
                F.blob(p, q + Vector((p.r.gauss(0, 0.015), p.r.gauss(0, 0.015), p.r.uniform(-0.03, 0))), (0.0085,) * 3, DARK, p.r.uniform(0.4, 0.9), subdiv=1,
                       rough=0.05)


def thorntree_a():
    """An old hawthorn: a trunk like a rope, its crown a wedge pointing downwind, haws and rust-brown leaves in it."""
    r, p = SG.start('thorntree_a', 861)
    top = Vector((0.12, 0.02, 0.52))
    for k in range(3):  # strands twisted together
        a = k * 2.1
        pts = [Vector((0.12 * t + math.cos(a + 3.2 * t) * 0.042 * (1.3 - t), math.sin(a + 3.2 * t) * 0.042 * (1.3 - t), 0.54 * t - 0.02)) for t in (0, 0.2, 0.4,
                                                                      0.6, 0.8, 1)]
        F.tube(p, pts, F.taper(6, 0.062, 0.045), BARK, 0.35 + 0.2 * k, sides=9, wobble=0.12)
    ST.roots(p, 7, 0.27, 0.04)
    tips = []
    for k in range(11):
        a = -1.9 + 3.8 * k / 10
        d = Vector((math.cos(a) * 0.9 + 0.25, math.sin(a) * 0.95, p.r.uniform(0.35, 1.15)))
        ST.branch(p, top - Vector((0.02, 0, 0.12 * (k % 3))), d, p.r.uniform(0.32, 0.44), 0.034, 3, EAST * 0.7, kids=(3, 4), wild=0.62, tips=tips)
    _leaves(p, tips, 2, 0.032)
    _haws(p, tips, 0.2)
    ST._foot_grass(p, 180, 0.34)
    ST.finish(p, r, 'thorntree_a', ST.bare_bark(base=(0.13, 0.115, 0.095), lichen=0.7), RUST_LEAF, SM.DOCK)
    return (0.75, 0.0, 0.5), 2.3


def thorntree_b():
    """A blackthorn split at the foot: one half lying along the ground and grown on, bare and spined, lichen-grey."""
    r, p = SG.start('thorntree_b', 862)
    ST.roots(p, 6, 0.24, 0.035)
    tips = []
    F.tube(p, F.curve((0, 0.02, -0.02), (0.08, 0.12, 0.4), (-0.05, 0, 0), n=6, jitter=0.012, rnd=p.r), F.taper(7, 0.062, 0.04), BARK, 0.5, sides=9, wobble=0.14)
    low = F.curve((0.02, -0.02, 0.05), (0.72, -0.2, 0.2), (0, 0, -0.03), n=8, jitter=0.014, rnd=p.r)
    F.tube(p, low, F.taper(9, 0.055, 0.02), BARK, 0.6, sides=9, wobble=0.13)
    for k in range(8):
        a = -1.7 + 3.4 * k / 7
        ST.branch(p, (0.08, 0.12, 0.33 + 0.02 * (k % 3)), (math.cos(a) * 0.8 + 0.2, math.sin(a) * 0.9, p.r.uniform(0.4, 1.2)), 0.33, 0.026, 3, EAST * 0.75,
                  kids=(3, 4), wild=0.62, tips=tips)
    for k in range(3, 9):
        ST.branch(p, low[k], (0.4, p.r.uniform(-0.8, 0.8), 1.0), 0.25, 0.017, 2, EAST * 0.6, kids=(2, 4), wild=0.6, tips=tips)
    for q, d in tips:  # spines
        F.tube(p, [q, q + d * 0.045 + Vector((0, 0, 0.01))], [0.0035, 0.001], BARK, 0.9, sides=3, cap=False)
    ST._foot_grass(p, 260, 0.38, 0.2)
    ST.finish(p, r, 'thorntree_b', ST.bare_bark(base=(0.15, 0.145, 0.125), lichen=1.0))
    return (0.65, 0.0, 0.42), 2.5


def _hollow_trunk(p, sides, rows):
    """The snag's shell: fluted, its rim torn in long splinters, a hole rotted through on the south side."""
    rings = []
    for i in range(rows):
        t, row = i / (rows - 1), []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            w = (0.165 + 0.1 * (1 - t) ** 4) * (1 + 0.1 * math.sin(3 * a + 1.5 * t) + 0.05 * math.sin(8 * a + 2 * t) + p.r.uniform(-0.02, 0.02))
            top = 0.98 + 0.26 * math.sin(a + 0.6) + 0.09 * math.sin(5 * a) + 0.07 * math.sin(13 * a) + p.r.uniform(-0.03, 0.03)
            row.append(p.vert((math.cos(a) * w + 0.06 * t * t, math.sin(a) * w, t * top - 0.02)))
        rings.append(row)
    for i, (a, b) in enumerate(zip(rings, rings[1:])):
        for k in range(sides):
            u, v = (k / sides - 0.76) / 0.055, ((i + 0.5) / rows - 0.42) / 0.2
            if u * u + v * v + 0.35 * math.sin(4 * v + k) > 1:
                p.face([a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]], BARK, 0.5)


def snag_a():
    """A dead willow, thick as a barrel, broken off and hollow; its limb lies where it fell."""
    r, p = SG.start('snag_a', 863)
    _hollow_trunk(p, 44, 30)
    F.tube(p, [(0.02, 0.02, 0.0), (0.04, 0.02, 1.0)], [0.12, 0.12], DARK, 0.0, sides=10)
    ST.roots(p, 8, 0.42, 0.075)
    for z, a, ln in ((0.75, 2.6, 0.34), (0.95, 0.3, 0.42), (0.55, 5.0, 0.16)):
        ST.branch(p, (0.05 + math.cos(a) * 0.12, math.sin(a) * 0.12, z), (math.cos(a), math.sin(a), 0.75), ln, 0.05, 2 if ln > 0.2 else 0, Vector((0.12, 0, 0.1)),
                  kids=(1, 3), wild=0.6)
    ST.branch(p, (0.3, -0.36, 0.05), (1.0, 0.12, 0.05), 0.55, 0.055, 2, Vector((0.25, 0, 0.12)), kids=(2, 3), wild=0.55)
    for z, a in ((0.3, 3.9), (0.37, 4.15), (0.5, 3.8)):  # brackets of fungus
        F.blob(p, (math.cos(a) * 0.19, math.sin(a) * 0.19, z), (0.05, 0.045, 0.014), LEAF, 0.7, rough=0.08)
    ST._foot_grass(p, 330, 0.44)
    ST.finish(p, r, 'snag_a', ST.bare_bark(base=(0.24, 0.225, 0.2), lichen=0.5), [(0.0, (0.3, 0.2, 0.1, 1)), (1.0, (0.55, 0.45, 0.3, 1))])
    return (0.7, 0.0, 0.5), 2.4


def stump_a():
    """A felled trunk's stump, sawn half through and torn the rest of the way, shoots round it, a wedge left in the cut."""
    r, p = SG.start('stump_a', 864)
    sides = 24
    rows = [[p.vert((math.cos(a) * w * (1 + 0.09 * math.sin(4 * a)), math.sin(a) * w * (1 + 0.09 * math.sin(4 * a)), z + (0.02 * math.sin(a) if z > 0.1 else 0)))
             for a in (2 * math.pi * k / sides for k in range(sides))] for w, z in ((0.27, -0.02), (0.215, 0.06), (0.195, 0.2), (0.18, 0.205))]
    for a, b in zip(rows, rows[1:]):
        for k in range(sides):
            p.face([a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]], BARK, 0.5)
    for j in range(7):  # the cut's rings, paler and darker
        w0, w1 = 0.18 * (1 - j / 7), 0.18 * (1 - (j + 1) / 7)
        for k in range(sides):
            a, b = 2 * math.pi * k / sides, 2 * math.pi * (k + 1) / sides
            q = [(math.cos(t) * w, math.sin(t) * w * 0.98, 0.207 + 0.02 * math.sin(t) * w / 0.18 + 0.001 * j) for t, w in ((a, w0), (b, w0), (b, w1), (a, w1))]
            p.face([p.vert(c) for c in q], LEAF, 0.35 + 0.35 * (j % 2) + p.r.uniform(-0.1, 0.1))
    for k in range(9):  # the hinge, torn up
        x = -0.12 + 0.03 * k
        F.tube(p, [(x, 0.06, 0.19), (x + 0.01, 0.075, 0.24 + 0.09 * p.r.random())], [0.016, 0.003], LEAF, p.r.uniform(0.4, 0.9), sides=4)
    ST.roots(p, 8, 0.45, 0.06)
    for k in range(16):
        a = k * 2.4
        ST.branch(p, (math.cos(a) * 0.22, math.sin(a) * 0.2, 0.0), (math.cos(a) * 0.35 + 0.15, math.sin(a) * 0.35, 1), p.r.uniform(0.13, 0.27), 0.007, 1,
                  Vector((0.1, 0, 0.3)), kids=(1, 2), wild=0.3)
    ST._foot_grass(p, 240, 0.4, 0.17)
    ST.finish(p, r, 'stump_a', ST.bare_bark(base=(0.16, 0.14, 0.115)), [(0.0, (0.2, 0.16, 0.11, 1)), (1.0, (0.66, 0.58, 0.44, 1))])
    return (0.2, 0.0, 0.1), 1.4


def _hedge(p, xs, height, tips):
    for x, y in xs:
        for k in range(p.r.randint(4, 6)):
            a = p.r.uniform(0, 6.3)
            ST.branch(p, (x + p.r.gauss(0, 0.04), y + p.r.gauss(0, 0.04), -0.01), (math.cos(a) * 0.45, math.sin(a) * 0.45, 1), height * p.r.uniform(0.4, 0.62),
                      0.012, 2, Vector((0.16, 0, 0.12)),
                      kids=(3, 4), wild=0.55, tips=tips, start=0.15)


def hedge_a():
    """Two cells of thorn hedge grown together: a thicket of twigs, brown leaves held inside, hips along the top."""
    r, p = SG.start('hedge_a', 865)
    tips = []
    _hedge(p, [(-0.9 + 0.225 * k, 0.06 * math.sin(k * 1.7)) for k in range(9)], 0.62, tips)
    _leaves(p, tips, 3, 0.03, 0.03)
    _haws(p, tips, 0.16)
    for k in range(5):
        def at(q, x=-0.85 + 0.42 * k):
            return Vector((q.x + x, q.y - 0.06, q.z))
        first = len(p.bm.verts)
        G.blades(p, 95, 0.24, 0.25, spread=0.7, bend=0.8)
        p.bm.verts.ensure_lookup_table()
        for v in p.bm.verts[first:]:
            v.co = at(v.co)
    ST.finish(p, r, 'hedge_a', ST.bare_bark(base=(0.12, 0.1, 0.08), lichen=0.5), RUST_LEAF, SM.DOCK)
    return (0.15, 0.0, 0.25), 2.75


def hedge_b():
    """A hedge with a gap in it: somebody closed it with a post and two rails, and the rails have come down."""
    r, p = SG.start('hedge_b', 866)
    tips = []
    _hedge(p, [(-0.92, 0), (-0.72, 0.04), (-0.52, -0.02), (0.55, 0.03), (0.78, -0.02), (0.95, 0.02)], 0.5, tips)
    _leaves(p, tips[::2], 3, 0.03, 0.03)
    for x in (-0.75, 0.0, 0.75):
        first = len(p.bm.verts)
        G.blades(p, 130, 0.3, 0.3, spread=0.7, bend=0.9)
        p.bm.verts.ensure_lookup_table()
        for v in p.bm.verts[first:]:
            v.co = v.co + Vector((x, -0.05, 0))
    ST.finish(p, r, 'hedge_b', ST.bare_bark(base=(0.13, 0.115, 0.09), lichen=0.8), RUST_LEAF, SM.DOCK)
    w = TB.Timber(866)
    w.pole((-0.32, 0.0, -0.03), (-0.37, 0.02, 0.5), 0.032, 0.028)
    w.pole((0.36, -0.02, -0.03), (0.42, -0.1, 0.43), 0.03, 0.026)
    w.pole((-0.5, -0.03, 0.4), (0.3, -0.12, 0.05), 0.02, 0.016)
    w.pole((-0.42, -0.05, 0.2), (0.62, -0.05, 0.24), 0.021, 0.015, sag=0.03)
    w.obj('hedge_rails', [SM.boards('s_rail')], r, clip=0.0)
    return (0.15, 0.0, 0.2), 2.75


ITEMS = [('thorntree_a', thorntree_a), ('thorntree_b', thorntree_b), ('snag_a', snag_a), ('stump_a', stump_a), ('hedge_a', hedge_a), ('hedge_b', hedge_b)]
