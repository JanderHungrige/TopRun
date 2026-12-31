"""The steppe's small growth (doc 266) — tufts, feather grass, thistles, yarrow, a mullein, dry shrubs — what people and beasts
left there (steppe_left.py) and what a fire leaves of tall grass: ash and stubble. Used by plants_steppe.py."""
import math

from mathutils import Vector

from assets import plants_desert as PD
from assets import rocks_steppe as RS
from assets import steppe_grass as SG
from assets import steppe_left as SL
from kit import flora as F
from kit import meadow as G
from kit import steppe_mats as SM

BLADE, HEAD, HERB, DARK = G.BLADE, G.HEAD, G.HERB, G.DARK


def _item(name, seed, build, frame=((0.15, 0.0, 0.08), 1.0), **tones):
    def setup():
        r, p = SG.start(name, seed)
        build(p)
        SG.done(p, r, name, **tones)
        return frame
    return setup


def _moved(p, x, y, make):
    """What `make` grows, moved to (x, y)."""
    first = len(p.bm.verts)
    make()
    p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[first:]:
        v.co += Vector((x, y, 0))


def tuft_a(p):
    """One low tussock and its two offspring."""
    for x, y, n, ln in ((0, 0.03, 150, 0.25), (0.17, -0.07, 70, 0.17), (-0.15, -0.06, 55, 0.13)):
        _moved(p, x, y, lambda: G.blades(p, n, 0.055, ln, spread=1.0, bend=0.95, low=0.1))


def tuft_b(p):
    """A thin green-gold tuft with a few ears."""
    G.blades(p, 210, 0.12, 0.24, spread=0.8, bend=0.8, mat=HERB, hi=0.95)
    for pts in G.stalks(p, 17, 0.1, 0.33, spread=0.6, bend=0.5):
        G.spike(p, pts, 0.05, 0.008, 0.7)


def tuft_c(p):
    """Grass that grew in a ring, its middle dead."""
    for k in range(210):
        a = p.r.uniform(0, 6.3)
        gap = 0.65 + 0.35 * math.sin(3 * a + 1)
        if p.r.random() > gap:
            continue
        w = p.r.gauss(0.21, 0.022)
        G.ribbon(p, G.path((math.cos(a) * w, math.sin(a) * w * 0.85, 0), G.way(p, a, 0.6, 0.6), p.r.uniform(0.08, 0.17), 0.8, 4), 0.0055, BLADE, 0.1,
                 0.85 + p.r.gauss(0, 0.1))
    G.blades(p, 60, 0.15, 0.06, lo=0.3, hi=0.5, mat=HERB)


def feather(n, reach, length):
    """Young feather grass, all plume."""
    def build(p):
        G.blades(p, 130, reach, length * 0.8, half=0.0045, spread=0.9, bend=0.9)
        for pts in G.stalks(p, n, reach * 0.8, length, spread=0.6, bend=0.4):
            G.plume(p, pts, 0.17, 0.007, 0.85, strands=6)
    return build


def thistle_a(p):
    """A thistle as tall as a man's hip."""
    SG.thistle(p, Vector((0, 0, 0)), 0.42, heads=5)
    G.blades(p, 45, 0.12, 0.13, spread=0.9)


def thistle_b(p):
    """A low thistle: its rosette of jagged leaves flat on the ground, three heads close over it."""
    for k in range(13):
        a, ln = k * 2.4, p.r.uniform(0.13, 0.21)
        pts = [Vector((math.cos(a) * ln * t, math.sin(a) * ln * t, 0.012 + 0.05 * t * (1 - t))) for t in (0, 0.33, 0.66, 1)]
        G.ribbon(p, pts, 0.012, HERB, 0.35, 0.8)
        for q in pts[1:]:
            for s in (-1, 1):
                b = a + s * 0.95
                F.leaf(p, q, (math.cos(b), math.sin(b), 0.3), F.UP, 0.055, 0.011, HERB, p.r.uniform(0.4, 0.9), droop=0.2, segs=1, shape=lambda t: 1 - t)
    for x, y, h in ((0, 0, 0.14), (0.05, -0.03, 0.09), (-0.05, 0.02, 0.08)):
        G.thistle_head(p, Vector((x, y, h)), Vector((x, y, 0.2)), 0.034, 0.3, down=h > 0.1)
        F.tube(p, [(x * 0.4, y * 0.4, 0), (x, y, h)], [0.009, 0.008], DARK, 0.5, sides=4)


def yarrow(p):
    """Yarrow: flat dun umbels on wiry stalks."""
    G.blades(p, 60, 0.16, 0.14, spread=0.8)
    for _ in range(12):
        a, u, at = G.foot(p, 0.19)
        pts = G.path(at, G.way(p, a, u, 0.4), p.r.uniform(0.2, 0.33), 0.1, 5)
        F.tube(p, pts, F.taper(6, 0.0055, 0.004), DARK, 0.7, sides=4)
        for q in pts[1:-1]:
            F.cluster(p, q, (0.02, 0.02, 0.02), 4, 0.04, HERB, 0.55, shape=F.lance, aspect=0.2)
        G.umbel(p, pts[-1], pts[-1] - pts[-2], p.r.uniform(0.045, 0.068), 19, 0.5, cup=0.03, mat=HEAD)


def mullein(p):
    """Mulleins gone to seed: tall dark candles, one bent, grey flannel leaves about their feet."""
    for x, y, h, lean in ((0, 0.02, 0.86, 0.05), (0.15, -0.07, 0.62, 0.3), (-0.14, -0.04, 0.4, -0.05)):
        pts = G.path((x, y, 0), (lean, 0.03, 1), h, 0.12 + abs(lean) * 0.5, 9)
        F.tube(p, pts, [0.013, 0.012, 0.011, 0.012, 0.019, 0.022, 0.022, 0.019, 0.014, 0.004], DARK, 0.35, sides=7, wobble=0.12)
        for q in pts[4:-1]:
            F.cluster(p, q, (0.021, 0.021, 0.045), 26, 0.022, DARK, p.r.uniform(0.35, 0.7), aspect=0.6)
        for k in range(int(9 + 8 * h)):
            a, ln = k * 2.4, p.r.uniform(0.1, 0.19) * (0.6 + 0.5 * h)
            F.leaf(p, (x, y, 0.02 + 0.02 * (k % 4)), (math.cos(a), math.sin(a), p.r.uniform(0.1, 0.8)), F.UP, ln, ln * 0.15, HERB, p.r.uniform(0.0, 0.7),
                   droop=0.85, fold=0.35, segs=4)


def _shrub(stems, length, leaves):
    """A low shrub the wind keeps down, all its twigs run out to the east."""
    def build(p):
        tips = []
        for i in range(stems):
            a = i * 2.4
            PD._limb(p, (math.cos(a) * 0.03, math.sin(a) * 0.03, 0), (math.cos(a) * 0.8 + 0.5, math.sin(a) * 0.8, p.r.uniform(0.5, 1.1)), length, 0.012, 2,
                     tips=tips)
        for t in tips:
            for _ in range(leaves):
                b = p.r.uniform(0, 6.3)
                F.leaf(p, t + Vector((p.r.uniform(-0.05, 0.04), p.r.uniform(-0.04, 0.04), p.r.uniform(-0.05, 0.02))), (math.cos(b), math.sin(b), 0.3), F.UP, 0.034,
                       0.011, HERB, p.r.random(), segs=2)
        for f in p.bm.faces:
            if f.material_index == PD.BARK:
                f.material_index = DARK
        G.blades(p, 60, 0.2, 0.15, spread=0.7)
    return build


def _setup_ground(name, seed, build, frame, mats):
    """An item with materials of its own."""
    def setup():
        r, p = SG.start(name, seed)
        build(p, r)
        p.obj(name, mats(), r, smooth=True, clip=0.0)
        return frame
    return setup


def molehills(p, r):
    """Five heaps of fresh black earth, all crumbs, the oldest settled and sprouting."""
    RS.apron(r, 0.72, 0.34, 842, 0.6, rag=0.5)
    for x, y, s in ((-0.25, 0.07, 0.12), (0.02, 0.15, 0.085), (0.2, -0.03, 0.135), (-0.05, -0.13, 0.095), (0.38, 0.13, 0.065)):
        for k in range(int(3600 * s)):
            a, d = p.r.uniform(0, 6.3), s * (p.r.random() ** 0.6 * 1.15 if k % 4 else p.r.uniform(1.0, 1.75))
            d *= 1 + 0.2 * math.sin(3 * a + 40 * s)
            c = p.r.uniform(0.006, 0.021) * (1.1 if k % 4 else 0.6)
            z = s * 0.52 * max(0.0, 1 - d / (1.2 * s)) ** 0.85
            F.blob(p, (x + math.cos(a) * d, y + math.sin(a) * d * 0.95, z), (c, c, c * 0.8), 0, p.r.random(), subdiv=1, rough=0.3)
    _moved(p, 0.38, 0.13, lambda: G.blades(p, 30, 0.05, 0.11, spread=0.9, mat=1))


def burnt(stubs, reach, tall, crowns, singed, flakes):
    """Burnt grass: the crowns of the tussocks black and bristling, stubs between, stalks the fire only singed, and ash
    lying in drifts, pale and fine."""
    def build(p, r):
        RS.apron(r, reach * 1.05, reach * 0.9, stubs, 0.85, SM.SOOT, 1.0)
        for _ in range(crowns):
            _a, _u, at = G.foot(p, reach * 0.95)
            s = p.r.uniform(0.03, 0.065)
            F.blob(p, at, (s, s * 0.85, s * 0.2), 0, 0.2, subdiv=2, rough=0.3)
            for _ in range(46):
                b, d = p.r.uniform(0, 6.3), s * 1.1 * math.sqrt(p.r.random())
                q = at + Vector((math.cos(b) * d, math.sin(b) * d, 0))
                G.ribbon(p, G.path(q, G.way(p, b, 0.8, 0.9), p.r.uniform(0.03, 0.07), 0.6, 2), 0.0058, 0, 0.1, p.r.uniform(0.2, 0.75))
        for _ in range(flakes):
            k = p.r.randrange(7)
            at = Vector((math.cos(k * 2.4) * 0.09 * k ** 0.6 * reach / 0.4, math.sin(k * 2.4) * 0.09 * k ** 0.6 * reach / 0.4, 0.008))
            at += Vector((p.r.gauss(0, 0.075), p.r.gauss(0, 0.06), 0))
            F.leaf(p, at, (p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-0.1, 0.25)), F.UP, p.r.uniform(0.02, 0.05), 0.011, 2, p.r.uniform(0.2, 1.0),
                   droop=0, segs=1, shape=lambda t: 1 - 0.5 * t)
        G.blades(p, stubs, reach, tall, half=0.0055, spread=0.45, bend=0.45, lo=0.1, hi=0.8, mat=0, steps=4)
        G.blades(p, singed, reach * 0.95, tall * 1.7, half=0.0055, spread=0.6, bend=1.0, lo=0.1, hi=0.85, mat=1)
    return build


def _burnt_mats():
    return [SM.grass('s_char', SM.CHAR, trans=0.0, rough=0.9), SM.grass('s_singed', SM.UMBER, trans=0.05), SM.grass('s_ash', SM.ASH, trans=0.0)]


SMALL = [
    ('tuft_a', _item('tuft_a', 831, tuft_a)), ('tuft_b', _item('tuft_b', 832, tuft_b)), ('tuft_c', _item('tuft_c', 833, tuft_c)),
    ('feather_a', _item('feather_a', 834, feather(20, 0.1, 0.3))), ('feather_b', _item('feather_b', 835, feather(11, 0.19, 0.22))),
    ('thistle_a', _item('thistle_a', 836, thistle_a, ((0.15, 0.0, 0.16), 1.1))), ('thistle_b', _item('thistle_b', 837, thistle_b, herb=SM.SILVER)),
    ('yarrow', _item('yarrow', 838, yarrow)), ('mullein', _item('mullein', 839, mullein, ((0.25, 0.0, 0.3), 1.5), herb=SM.FLANNEL)),
    ('dryshrub_a', _item('dryshrub_a', 840, _shrub(9, 0.21, 4), ((0.25, 0.0, 0.15), 1.4), dark=SM.UMBER, herb=SM.DOCK)),
    ('dryshrub_b', _item('dryshrub_b', 841, _shrub(11, 0.21, 0), ((0.25, 0.0, 0.14), 1.4), dark=SM.WORN))]
BURNT = [
    ('ash_a', _setup_ground('ash_a', 821, burnt(330, 0.47, 0.08, 15, 22, 700), ((0.0, 0.0, 0.05), 1.3), _burnt_mats)),
    ('ash_b', _setup_ground('ash_b', 822, burnt(160, 0.44, 0.06, 21, 6, 1100), ((0.0, 0.0, 0.05), 1.3), _burnt_mats)),
    ('stubble_a', _setup_ground('stubble_a', 823, burnt(520, 0.46, 0.17, 9, 110, 260), ((0.0, 0.0, 0.08), 1.3), _burnt_mats)),
    ('stubble_b', _setup_ground('stubble_b', 824, burnt(330, 0.45, 0.23, 7, 210, 90), ((0.0, 0.0, 0.1), 1.35), _burnt_mats))]
ITEMS = [*BURNT, *SMALL, *SL.ITEMS,
         ('molehills', _setup_ground('molehills', 842, molehills, ((0.05, 0.0, 0.04), 1.3), lambda: [SM.earth('s_molehill', 1.5), SM.grass('s_blade', SM.GREEN)]))]
