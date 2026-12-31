"""The steppe's tall grass (doc 266): fourteen clumps, each a grass of its own — feather grass, rye gone wild, reeds, bromes,
sedge, foxtail, old grass, and herbs dry among the blades — about a cell across and chest high to a man, dense enough that
a field of them closes and a man in it is half hidden. Built from kit/meadow.py; used by plants_steppe.py."""
import math

from mathutils import Vector

from kit import flora as F
from kit import materials as M
from kit import meadow as G
from kit import shapes as S
from kit import steppe_mats as SM

BLADE, HEAD, HERB, DARK = G.BLADE, G.HEAD, G.HERB, G.DARK


def start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    SM.steppe_floor()
    p = F.Plant(seed)
    p.phase = seed * 1.7 % 6.28
    return r, p


def done(p, r, name, blade=SM.TALL, herb=SM.GREEN, dark=SM.UMBER, head=SM.HEADS):
    p.obj(name, [SM.grass('s_blade', blade, glow=0.28), SM.grass('s_head', head, trans=0.35, glow=0.4), SM.grass('s_herb', herb), SM.grass('s_dark', dark, trans=0.05)],
          r, smooth=False, clip=0.0)


def _clump(name, seed, build, tall=0.62, **tones):
    def setup():
        r, p = start(name, seed)
        build(p)
        done(p, r, name, **tones)
        return (0.15, 0.0, tall * 0.4), 1.75
    return setup


def feather(p):
    """Feather grass: a low fine tussock, and silky plumes streaming off it to the east."""
    G.blades(p, 1140, 0.48, 0.4, half=0.0045, spread=0.7, bend=0.9, hi=0.72)
    for pts in G.stalks(p, 63, 0.4, 0.46, spread=0.45, bend=0.35):
        G.plume(p, pts, 0.24, 0.0075, 0.82)


def rye(p):
    """Rye gone wild: straw standing close, heavy ears nodding over it."""
    G.blades(p, 570, 0.48, 0.36, half=0.0062, spread=0.4, bend=0.6)
    G.stalks(p, 246, 0.47, 0.48, spread=0.28, bend=0.12, tone=(0.1, 0.82))
    for pts in G.stalks(p, 127, 0.45, 0.5, spread=0.3, bend=0.2, tone=(0.1, 0.85)):
        G.ear(p, pts, 0.105, 0.0135, p.r.uniform(0.35, 0.75), nod=p.r.uniform(0.5, 1.6))


def reeds(p):
    """A stand of reeds: stout stems over a man's head, blades blown out like pennants, dull plumes."""
    G.blades(p, 645, 0.47, 0.34, half=0.0062, bend=0.6, hi=0.66)
    for pts in G.stalks(p, 78, 0.44, 0.68, spread=0.2, bend=0.16, half=0.0075, tone=(0.12, 0.62), steps=8):
        for k in (3, 4, 5, 6):
            way = Vector((0.9, p.r.uniform(-0.55, 0.55), p.r.uniform(0.35, 0.9)))
            G.ribbon(p, G.path(pts[k], way, p.r.uniform(0.17, 0.28), 1.1, 4), 0.0115, BLADE, 0.4, p.r.uniform(0.6, 0.95))
        if p.r.random() < 0.72:
            G.tuft_head(p, pts, 0.15, 0.03, 34, p.r.uniform(0.35, 0.65), mat=DARK)


def brome(p):
    """Drooping brome: loose panicles hanging to one side, a haze of spikelets over soft blades."""
    G.blades(p, 1050, 0.49, 0.42, half=0.0055, spread=0.55, bend=0.85)
    for pts in G.stalks(p, 66, 0.43, 0.55, spread=0.4, bend=0.75):
        G.panicle(p, pts, 0.24, 13, p.r.uniform(0.45, 0.8), size=0.04)


def thistles(p):
    """Three dry thistles in the grass, their heads bristling, two burst into down."""
    G.blades(p, 1080, 0.49, 0.39, half=0.0058, spread=0.55)
    G.stalks(p, 87, 0.47, 0.46, tone=(0.1, 0.9))
    for x, y, h in ((-0.19, 0.1, 0.6), (0.24, 0.0, 0.54), (-0.02, -0.22, 0.42)):
        thistle(p, Vector((x, y, 0)), h)


def thistle(p, at, h, heads=5):
    """One dry thistle: a ribbed stalk, jagged leaves hung dead along it, a head on every branch."""
    pts = G.path(at, (0.12, 0.02, 1), h, 0.1, 8)
    F.tube(p, pts, F.taper(9, 0.013, 0.008), DARK, 0.55, sides=5, wobble=0.12)
    for k in range(1, 8):
        for s in (0, 1):
            a = k * 2.2 + s * 3.1 + p.r.uniform(-0.3, 0.3)
            for j in (-0.5, 0, 0.5):  # a leaf's jags
                F.leaf(p, pts[k], (math.cos(a + j), math.sin(a + j), 0.25 - 0.3 * abs(j)), F.UP, p.r.uniform(0.07, 0.13), 0.013, DARK, p.r.uniform(0.6, 1.0),
                       droop=0.9, segs=3, shape=F.lance)
    G.thistle_head(p, pts[-1], pts[-1] - pts[-2], 0.036, 0.35, down=heads > 3)
    for k in range(heads):
        a, q = k * 2.4 + 0.5, pts[4 + k % 4]
        e = q + Vector((math.cos(a) * 0.13, math.sin(a) * 0.13, 0.13 + 0.03 * (k % 3)))
        arm = F.curve(q, e, (math.cos(a) * 0.02, math.sin(a) * 0.02, -0.02), n=4)
        F.tube(p, arm, F.taper(5, 0.008, 0.006), DARK, 0.5, sides=4)
        G.thistle_head(p, e, arm[-1] - arm[-2], p.r.uniform(0.026, 0.034), 0.3, down=k == 1)


def fountain(p):
    """Two great tussocks, blades falling away on every side from a tight foot, thin stalks in a haze above."""
    for (x, y), n, ln, rad in (((-0.2, 0.07), 900, 0.6, 0.18), ((0.27, -0.09), 560, 0.48, 0.14), ((-0.05, -0.27), 260, 0.34, 0.1)):
        start_at = len(p.bm.verts)
        G.blades(p, n, rad, ln, half=0.0056, spread=1.0, bend=1.05, hi=0.86, low=0.2, steps=6)
        for pts in G.stalks(p, 31, rad * 0.8, ln * 1.05, spread=0.7, bend=0.4, half=0.0035):
            G.panicle(p, pts, 0.17, 9, 0.75, size=0.024)
        p.bm.verts.ensure_lookup_table()
        for v in p.bm.verts[start_at:]:
            v.co += Vector((x, y, 0))
    G.blades(p, 345, 0.51, 0.22, bend=0.8, hi=0.6)


def windswept(p):
    """A stand the wind has half laid: the west side combed flat toward the east, the rest still up."""
    G.blades(p, 495, 0.44, 0.5, half=0.0058, spread=0.4, bend=0.5)
    for _ in range(900):
        a, u, at = G.foot(p, 0.49)
        at.x -= 0.06
        way = Vector((p.r.uniform(0.9, 1.7), 0.5 * math.sin(at.y * 9) + p.r.gauss(0, 0.14), p.r.uniform(0.5, 1.0)))
        k = p.r.gauss(0, 0.12)
        G.ribbon(p, G.path(at, way, p.r.uniform(0.34, 0.54), 0.55, 5), 0.006, BLADE, 0.12, 0.88 + k)
    for pts in G.stalks(p, 49, 0.43, 0.5, spread=0.25, bend=1.1, tone=(0.1, 0.9)):
        G.spike(p, pts, 0.09, 0.0095, p.r.uniform(0.5, 0.85))


def sedge(p):
    """Sedge: broad keeled blades that kept some green, black-brown spikes among them."""
    for _ in range(560):
        a, u, at = G.foot(p, 0.47)
        ln = p.r.uniform(0.3, 0.54) * (1 - 0.35 * u ** 3)
        G.ribbon(p, G.path(at, G.way(p, a, u, 0.75), ln, p.r.uniform(0.5, 1.2), 6), p.r.uniform(0.009, 0.013), HERB, 0.08, p.r.uniform(0.62, 1.05))
    G.blades(p, 390, 0.49, 0.32, hi=0.8)
    for pts in G.stalks(p, 43, 0.37, 0.52, spread=0.45, bend=0.3, tone=(0.15, 0.55)):
        G.spike(p, pts, 0.06, 0.0125, 0.25, mat=DARK)
        G.spike(p, pts[:-1], 0.05, 0.0105, 0.4, mat=DARK)


def foxtail(p):
    """Foxtail: a close brush of straight stalks, every one with a round tan spike."""
    G.blades(p, 720, 0.48, 0.3, half=0.0055, bend=0.6, hi=0.7)
    for pts in G.stalks(p, 217, 0.48, 0.48, spread=0.3, bend=0.1, tone=(0.1, 0.72)):
        G.spike(p, pts, p.r.uniform(0.07, 0.115), 0.0115, p.r.uniform(0.35, 0.95))


def old_grass(p):
    """Last year's grass: bleached grey, stalks snapped and hanging, a little new olive at the foot."""
    G.blades(p, 450, 0.49, 0.2, bend=0.7, lo=0.15, hi=0.75, mat=HERB)
    G.blades(p, 645, 0.48, 0.44, half=0.0062, spread=0.7, bend=0.9, lo=0.15, hi=0.9)
    for pts in G.stalks(p, 137, 0.45, 0.52, spread=0.4, bend=0.15, tone=(0.2, 0.9)):
        if p.r.random() < 0.55:
            q, a = pts[-1], p.r.uniform(-1.3, 1.3)
            e = q + Vector((math.cos(a) * 0.13, math.sin(a) * 0.13, -p.r.uniform(0.02, 0.17)))
            G.ribbon(p, [q, e], 0.0045, BLADE, 0.8, 1.0, shape=lambda t: 1 - 0.4 * t)


def wormwood(p):
    """Wormwood: three silver-grey bushes, finely cut, standing up out of straw."""
    G.blades(p, 840, 0.49, 0.34, half=0.0056, hi=0.8)
    for x, y, h in ((-0.25, 0.05, 0.54), (0.12, 0.17, 0.62), (0.22, -0.19, 0.48)):
        for k in range(9):
            a = k * 2.4
            pts = G.path((x, y, 0), (math.cos(a) * 0.3 + 0.1, math.sin(a) * 0.3, 1), h * p.r.uniform(0.75, 1.1), 0.12, 7)
            F.tube(p, pts, F.taper(8, 0.0055, 0.003), DARK, 0.7, sides=3)
            for q in pts[2:]:
                F.cluster(p, q, (0.04, 0.04, 0.04), 15, 0.046, HERB, p.r.uniform(0.45, 0.95), shape=F.lance, aspect=0.2)


def umbels(p):
    """Wild carrot gone to seed: brown umbels curled up like birds' nests over the blades."""
    G.blades(p, 1110, 0.49, 0.41, half=0.0056, spread=0.55)
    for i in range(17):
        a, u, at = G.foot(p, 0.41)
        pts = G.path(at, G.way(p, a, u, 0.35), p.r.uniform(0.48, 0.66), 0.1, 6)
        F.tube(p, pts, F.taper(7, 0.007, 0.005), DARK, 0.6, sides=4)
        G.umbel(p, pts[-1], pts[-1] - pts[-2], p.r.uniform(0.055, 0.085), 21, 0.4, cup=p.r.uniform(0.1, 0.8))


def dock(p):
    """Dock: rust-red spires of seed in olive and straw."""
    G.blades(p, 1050, 0.49, 0.4, half=0.0058, spread=0.55)
    for i in range(9):
        a, u, at = G.foot(p, 0.39)
        pts = G.path(at, G.way(p, a, u, 0.25), p.r.uniform(0.44, 0.62), 0.08, 9)
        F.tube(p, pts, F.taper(10, 0.0075, 0.004), DARK, 0.4, sides=4)
        for k, q in enumerate(pts[4:]):
            wide = 0.024 * (1.15 - k / 7)
            F.cluster(p, q, (wide, wide, 0.03), 22, 0.021, DARK, p.r.uniform(0.35, 0.75), aspect=0.65)


def moor(p):
    """Moor grass: a low dark cushion, and thin straight stalks a man's height in a fan over it."""
    G.blades(p, 1080, 0.47, 0.27, half=0.0052, spread=0.75, bend=0.9, hi=0.6)
    for pts in G.stalks(p, 120, 0.34, 0.74, spread=0.6, bend=0.2, half=0.0052, tone=(0.25, 1.0), steps=7):
        G.panicle(p, pts, 0.17, 9, p.r.uniform(0.2, 0.6), size=0.026)


ITEMS = [('grass_a', _clump('grass_a', 801, feather)), ('grass_b', _clump('grass_b', 802, rye)), ('grass_c', _clump('grass_c', 803, reeds, 0.8, dark=SM.UMBER)),
         ('grass_d', _clump('grass_d', 804, brome)), ('grass_e', _clump('grass_e', 805, thistles)), ('grass_f', _clump('grass_f', 806, fountain)),
         ('grass_g', _clump('grass_g', 807, windswept)), ('grass_h', _clump('grass_h', 808, sedge)), ('grass_i', _clump('grass_i', 809, foxtail)),
         ('grass_j', _clump('grass_j', 810, old_grass, blade=SM.WORN)), ('grass_k', _clump('grass_k', 811, wormwood, herb=SM.SILVER)),
         ('grass_l', _clump('grass_l', 812, umbels)), ('grass_m', _clump('grass_m', 813, dock, dark=SM.DOCK)), ('grass_n', _clump('grass_n', 814, moor))]
