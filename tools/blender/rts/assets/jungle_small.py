"""The jungle's small growth (doc 242), along the green's edges, at cliff feet and river banks: grass tufts, small ferns,
seedlings, mushrooms, mossy logs, a heap of fallen leaves; and two charred snags for burnt green. Used by
plants_jungle.py."""
import math

from mathutils import Vector

from assets import jungle_brush as B
from assets import jungle_giants as G
from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM

LEAF, BARK, MOSS, VINE = 0, 1, 2, 3


def _tuft(name, seed, n, length, tones, rv):
    def setup():
        r, p = G.start(name, seed)
        for _ in range(3):
            _a, at = B._polar(p, 0.16)
            start = len(p.bm.verts)
            B._tussock(p, n, 0.06, length * p.r.uniform(0.7, 1.1), 0.009, rv, spread=1.0)
            p.bm.verts.ensure_lookup_table()
            for v in p.bm.verts[start:]:
                v.co += at
        p.obj(name, [FM.leaf('j_grass', tones)], r, clip=0.0)
        return (0.15, 0.0, 0.08), 1.0
    return setup


def _fern(name, seed, spots, n, size):
    def setup():
        r, p = G.start(name, seed)
        for x, y in spots:
            for i in range(n):
                F.frond(p, (x, y, 0), i * 2.4, size * p.r.uniform(0.8, 1.15), p.r.uniform(0.5, 1.2), (0, 0), p.r.uniform(0.3, 0.9), leaflets=12,
                        leaflet=0.07, width=0.013, gravity=1.1, spread=1.25, droop=0.2, rachis=0.004, sides=3)
        p.obj(name, [FM.leaf('j_fern', FM.FERN, rough=0.5)], r, clip=0.0)
        return (0.15, 0.0, 0.08), 1.0
    return setup


def sprouts():
    """Seedlings: a few pairs of new leaves on thin stalks."""
    r, p = G.start('sprouts', 335)
    for _ in range(9):
        _a, at = B._polar(p, 0.3)
        h = p.r.uniform(0.06, 0.17)
        F.tube(p, [at, at + Vector((0, 0, h))], [0.006, 0.004], 0, 0.7, sides=4)
        for k in range(5):
            b = k * 1.26 + h * 20
            F.leaf(p, at + Vector((0, 0, h)), (math.cos(b), math.sin(b), 0.3), F.UP, p.r.uniform(0.07, 0.12), 0.026, 0, p.r.uniform(0.6, 0.95), droop=0.4)
    p.obj('sprouts', [FM.leaf('j_leaf', FM.BROAD)], r, clip=0.0)
    return (0.15, 0.0, 0.05), 1.0


def _cap(p, at, h, r0, rv):
    at = Vector(at)
    F.tube(p, [at, at + Vector((0.01, 0, h * 0.6)), at + Vector((0.0, 0, h))], [r0 * 0.28, r0 * 0.2, r0 * 0.2], 1, 0.6, sides=7)
    rings = [(at + Vector((0, 0, h - r0 * 0.25 + r0 * 0.75 * math.sin(k / 5 * math.pi / 2))), r0 * math.cos(k / 5 * math.pi / 2) + 0.001) for k in range(6)]
    F.tube(p, [q for q, _ in rings], [w for _, w in rings], 0, rv, sides=14)


def shrooms_a():
    """A ring of brown caps in the litter."""
    r, p = G.start('shrooms_a', 336)
    for i in range(13):
        a = i * 0.55
        d = 0.22 + p.r.uniform(-0.05, 0.05)
        _cap(p, (math.cos(a) * d, math.sin(a) * d * 0.8, 0), p.r.uniform(0.05, 0.12), p.r.uniform(0.03, 0.065), p.r.random())
    caps = FM.leaf('j_cap', [(0.0, (0.2, 0.09, 0.035, 1)), (1.0, (0.42, 0.25, 0.11, 1))], rough=0.4, trans=0.05)
    p.obj('shrooms_a', [caps, FM.leaf('j_stem', [(0, (0.4, 0.34, 0.24, 1)), (1, (0.5, 0.44, 0.32, 1))], trans=0.1)], r, clip=0.0)
    return (0.1, 0.0, 0.04), 0.9


def shrooms_b():
    """Pale slim mushrooms crowding a rotten stub."""
    r, p = G.start('shrooms_b', 337)
    F.tube(p, [(0, 0, -0.02), (0.02, 0, 0.16)], [0.11, 0.085], 2, 0.4, sides=11, wobble=0.18)
    for i in range(24):
        a, d = p.r.uniform(0, 6.3), p.r.uniform(0.05, 0.17)
        z = 0.14 if d < 0.08 else 0.0
        _cap(p, (math.cos(a) * d, math.sin(a) * d, z), p.r.uniform(0.05, 0.11), p.r.uniform(0.018, 0.034), p.r.random())
    caps = FM.leaf('j_cap', [(0.0, (0.5, 0.42, 0.25, 1)), (1.0, (0.62, 0.55, 0.4, 1))], rough=0.35, trans=0.2)
    p.obj('shrooms_b', [caps, caps, FM.bark('j_rot', (0.08, 0.055, 0.035))], r, clip=0.0)
    return (0.1, 0.0, 0.06), 0.8


def _log(name, seed, a, b, r0, r1):
    def setup():
        r, p = G.start(name, seed)
        va, vb = Vector(a), Vector(b)
        pts = F.curve(va, vb, (0, 0, 0.01), n=9, jitter=0.012, rnd=p.r)
        F.tube(p, pts, F.taper(10, r0, r1), BARK, 0.5, sides=13, wobble=0.09)
        F.blob(p, va, (0.02, r0 * 0.8, r0 * 0.8), BARK, 0.05, rough=0.15)
        for _ in range(3):
            q = va.lerp(vb, p.r.uniform(0.3, 0.8))
            G.limb_to(p, q, q + Vector((p.r.uniform(-0.1, 0.2), p.r.choice((-1, 1)) * p.r.uniform(0.12, 0.25), 0.12)), 0.025, 0.01, 0.02)
        for k in range(9):
            q = va.lerp(vb, (k + 0.5) / 9)
            F.blob(p, q + Vector((0, p.r.uniform(-0.03, 0.03), r0 * 0.72)), (0.075, 0.05, 0.028), MOSS, 0.4, rough=0.25)
        T._ferns_at_foot(p, 3, 0.2, VINE, LEAF, size=0.8)
        G.done(p, r, name, FM.BROAD, bark=(0.11, 0.085, 0.06))
        return (0.15, 0.0, 0.08), 1.9
    return setup


def litter():
    """A drift of fallen leaves."""
    r, p = G.start('litter', 340)
    for _ in range(330):
        a, at = B._polar(p, 0.38)
        at.z = 0.012 + 0.05 * max(0, 1 - at.length / 0.38) * p.r.random()
        F.leaf(p, at, (math.cos(a * 5), math.sin(a * 5), p.r.uniform(-0.1, 0.25)), F.UP, p.r.uniform(0.05, 0.1), 0.02, 0, p.r.random(), droop=0.1, fold=-0.1, segs=2, curl=0.15)
    p.obj('litter', [FM.leaf('j_litter', FM.LITTER, rough=0.75, trans=0.05)], r, clip=0.0)
    return (0.1, 0.0, 0.03), 1.1


def _snag(name, seed, h, forks):
    """A charred trunk left standing in burnt green."""
    def setup():
        r, p = G.start(name, seed)
        top = Vector((0.06, 0.02, h))
        F.tube(p, F.curve((0, 0, -0.02), top, (0.04, 0, 0), n=7, jitter=0.012, rnd=p.r), F.taper(8, 0.075, 0.035), 0, 0.3, sides=9, wobble=0.16, tip_rv=1.0)
        for i in range(forks):
            q = Vector((0.03, 0, h * p.r.uniform(0.45, 0.85)))
            a = i * 2.2 + 0.5
            F.tube(p, F.curve(q, q + Vector((math.cos(a) * 0.26, math.sin(a) * 0.26, p.r.uniform(0.1, 0.28))), (0, 0, -0.03), n=4, jitter=0.01, rnd=p.r),
                   F.taper(5, 0.026, 0.01), 0, 0.3, sides=6, wobble=0.15, tip_rv=1.0)
        from assets import props_jungle as J
        J._stalks(p, 26, 0.36, 0.013, (0.03, 0.14), 0)
        J._ash(p, 9, 0.36, 0)
        p.obj(name, [FM.char('j_char')], r, clip=0.0)
        return (0.2, 0.0, 0.3), 1.7
    return setup


ITEMS = [('tuft_a', _tuft('tuft_a', 331, 45, 0.24, FM.REED, 0.35)), ('tuft_b', _tuft('tuft_b', 332, 60, 0.16, FM.FERN, 0.6)),
         ('fern_a', _fern('fern_a', 333, [(0, 0)], 11, 0.3)), ('fern_b', _fern('fern_b', 334, [(0.12, 0.08), (-0.14, -0.05)], 8, 0.21)),
         ('sprouts', sprouts), ('shrooms_a', shrooms_a), ('shrooms_b', shrooms_b),
         ('log_a', _log('log_a', 338, (-0.6, 0.06, 0.08), (0.58, -0.08, 0.06), 0.1, 0.07)),
         ('log_b', _log('log_b', 339, (-0.32, -0.3, 0.07), (0.38, 0.32, 0.05), 0.08, 0.05)), ('litter', litter),
         ('snag_burnt_a', _snag('snag_burnt_a', 341, 0.85, 3)), ('snag_burnt_b', _snag('snag_burnt_b', 342, 0.5, 2))]
