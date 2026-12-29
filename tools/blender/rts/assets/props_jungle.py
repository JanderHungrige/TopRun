"""The jungle's prop sheet (doc 224), `jungle/props` with its shadow sheet: the big trees and the mossy boulder drawn
over a jungle map's blocked cells (jungle_trees.py), the green's undergrowth — brush_a (a fern clump), brush_b (a
broad-leaf shrub), brush_c (young palms), brush_d (a stand of canes) — about a cell across and knee to head high for a
soldier, drawn one a green cell, and stumps_a / stumps_b, the black stalks of burnt green. One frame each, anchored on
the ground under its middle."""
import math

from mathutils import Vector

from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

SET = 'jungle'
LEAF, STALK = 0, 1


def _start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    FM.jungle_floor()
    return r, F.Plant(seed)


def brush_a():
    """A fern clump: tall fronds standing up in the middle, the rest arching out and down, fiddleheads unrolling."""
    r, p = _start('brush_a', 301)
    for i in range(22):
        a = i * 2 * math.pi / 22 + p.r.uniform(-0.15, 0.15)
        inner = i % 3 == 0
        F.frond(p, (math.cos(a) * 0.04, math.sin(a) * 0.04, 0.0), a, p.r.uniform(0.42, 0.5) if inner else
                p.r.uniform(0.5, 0.62), p.r.uniform(1.35, 1.5) if inner else p.r.uniform(1.0, 1.3), (LEAF, STALK),
                p.r.uniform(0.25, 0.85), leaflets=17, leaflet=0.13, width=0.019, gravity=0.9 if inner else 1.15,
                spread=1.25, droop=0.25, rachis=0.006, sides=3)
    for i in range(3):
        a = i * 2.1
        pts = [Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0.0)),
               Vector((math.cos(a) * 0.05, math.sin(a) * 0.05, 0.14))]
        for k in range(6):
            b = k * 0.9
            pts.append(pts[1] + Vector((math.cos(a) * 0.03 * (1 + math.sin(b)), math.sin(a) * 0.03,
                                        0.03 * math.cos(b))))
        F.tube(p, pts, F.taper(len(pts), 0.008, 0.012), STALK, 0.7, sides=5)
    p.obj('brush_a', [FM.leaf('j_fern', FM.FERN, rough=0.5), FM.leaf('j_fern_stalk', FM.FERN, trans=0.1)], r, clip=0.0)
    return (0.2, 0.0, 0.15), 1.3


def brush_b():
    """A broad-leaf shrub: a mound of glossy leaves on woody twigs, big heart-shaped leaves on long stalks held out
    round it and tipped down."""
    r, p = _start('brush_b', 302)
    for c, rad in (((0.0, 0.02, 0.24), (0.24, 0.22, 0.16)), ((0.16, -0.1, 0.17), (0.18, 0.17, 0.13)),
                   ((-0.15, -0.08, 0.16), (0.18, 0.16, 0.12)), ((0.02, 0.18, 0.18), (0.18, 0.16, 0.12))):
        F.tube(p, F.curve((c[0] * 0.3, c[1] * 0.3, 0.0), c, (0, 0, 0.02), n=3), [0.014, 0.012, 0.01, 0.008], STALK, 0.2,
               sides=5)
        F.blob(p, c, tuple(x * 0.75 for x in rad), LEAF, 0.05, subdiv=2, rough=0.2)
        F.cluster(p, c, rad, 260, 0.065, LEAF, p.r.uniform(0.3, 0.6), droop=0.3, aspect=0.5)
    for i in range(9):
        a = i * 2 * math.pi / 9 + p.r.uniform(-0.25, 0.25)
        h, reach = p.r.uniform(0.18, 0.36), p.r.uniform(0.2, 0.32)
        top = Vector((math.cos(a) * reach, math.sin(a) * reach, h))
        pts = F.curve((math.cos(a) * 0.04, math.sin(a) * 0.04, 0.0), top, (0, 0, 0.05), n=5)
        F.tube(p, pts, F.taper(len(pts), 0.011, 0.006), STALK, 0.5, sides=5)
        d = Vector((math.cos(a), math.sin(a), p.r.uniform(-0.5, -0.1)))
        size = p.r.uniform(0.24, 0.32)
        F.leaf(p, top, d, F.UP + d * 0.2, size, size * 0.5, LEAF, p.r.uniform(0.3, 0.8), droop=0.35, fold=0.22,
               segs=5, shape=F.heart)
    p.obj('brush_b', [FM.leaf('j_broad', FM.BROAD, rough=0.45, coat=0.05, trans=0.25),
                      FM.bark('j_twig', (0.09, 0.08, 0.05),
                      lichen=0.0, moss=0.0)], r, clip=0.0)
    return (0.2, 0.0, 0.2), 1.3


def brush_c():
    """Young palms: three short trunks, their fronds arching out over the cell."""
    r, p = _start('brush_c', 303)
    for (x, y), h, n, fl in (((0.0, 0.05), 0.24, 9, 0.5), ((0.18, -0.12), 0.12, 8, 0.42),
                             ((-0.17, -0.08), 0.06, 8, 0.38)):
        pts = [Vector((x, y, 0.0)), Vector((x + 0.01, y, h * 0.5)), Vector((x + 0.02, y + 0.01, h))]
        F.tube(p, pts, [0.03, 0.026, 0.022], STALK, 0.5, sides=8)
        for i in range(n):
            a = i * 2 * math.pi / n + p.r.uniform(-0.2, 0.2)
            F.frond(p, pts[-1], a, fl * p.r.uniform(0.85, 1.1), p.r.uniform(0.7, 1.25), (LEAF, LEAF),
                    p.r.uniform(0.3, 0.75), leaflets=14, leaflet=0.15, width=0.016, gravity=1.0, spread=1.2, droop=0.55,
                    rachis=0.006, sides=3)
    trunk = FM.cane('j_young_trunk', [(0.0, (0.1, 0.09, 0.06, 1)), (1.0, (0.16, 0.14, 0.09, 1))], rings=40.0)
    p.obj('brush_c', [FM.leaf('j_palm', FM.PALM, rough=0.4), trunk], r, clip=0.0)
    return (0.2, 0.0, 0.2), 1.4


def brush_d():
    """A stand of canes: jointed stems leaning out of one clump, narrow leaves hanging from the upper joints, a few
    dry and broken."""
    r, p = _start('brush_d', 304)
    for i in range(42):
        a, d = p.r.uniform(0, 6.3), 0.24 * math.sqrt(p.r.random())
        foot = Vector((math.cos(a) * d, math.sin(a) * d, -0.01))
        h = p.r.uniform(0.4, 0.72)
        broken = p.r.random() < 0.12
        if broken:
            h *= 0.4
        lean = Vector((math.cos(a) * (d + 0.05), math.sin(a) * (d + 0.05), 0.0)) * p.r.uniform(0.3, 0.9)
        top = foot + Vector((0, 0, h)) + lean * h
        pts = F.curve(foot, top, lean * 0.08, n=6)
        dry = p.r.random() < 0.18
        rv = p.r.uniform(0.85, 1.0) if dry else p.r.uniform(0.3, 0.8)
        F.tube(p, pts, F.taper(len(pts), 0.014, 0.009), STALK, rv, sides=6)
        if broken:
            continue
        for k in (2, 3, 3, 4, 4, 5, 5, 6, 6):
            b = p.r.uniform(0, 6.3)
            F.leaf(p, pts[k], (math.cos(b), math.sin(b), p.r.uniform(0.3, 0.7)), F.UP, p.r.uniform(0.16, 0.26), 0.017,
                   LEAF, rv + p.r.uniform(-0.1, 0.1), droop=0.9, fold=0.3, segs=4, shape=F.lance)
    p.obj('brush_d', [FM.leaf('j_reed', FM.REED, rough=0.45), FM.cane('j_cane', FM.REED)], r, clip=0.0)
    return (0.2, 0.0, 0.25), 1.4


def _stalks(p, n, reach, r0, h, mat):
    """Burnt stalks: black stubs, bent, their broken tips grey with ash."""
    for _ in range(n):
        a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
        foot = Vector((math.cos(a) * d, math.sin(a) * d, -0.01))
        hh = p.r.uniform(*h)
        top = foot + Vector((p.r.uniform(-0.04, 0.04), p.r.uniform(-0.04, 0.04), hh))
        pts = F.curve(foot, top, (p.r.uniform(-0.03, 0.03), p.r.uniform(-0.03, 0.03), 0.0), n=7)
        rr = r0 * p.r.uniform(0.6, 1.3)
        F.tube(p, pts, F.taper(len(pts), rr, rr * 0.55), mat, 0.3, sides=5, wobble=0.2, tip_rv=1.0)


def _ash(p, n, reach, mat):
    """Low black lumps where clumps burnt down, and grey ash."""
    for i in range(n):
        a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
        s = p.r.uniform(0.04, 0.1)
        F.blob(p, (math.cos(a) * d, math.sin(a) * d, 0.0), (s, s * 0.8, s * 0.25), mat, 0.85 if i % 3 == 0 else 0.4,
               subdiv=2, rough=0.3)


def stumps_a():
    """Burnt fern and shrub: a ring of black stalks, curled black frond skeletons, ash."""
    r, p = _start('stumps_a', 305)
    _stalks(p, 46, 0.44, 0.012, (0.04, 0.2), 0)
    _stalks(p, 20, 0.2, 0.018, (0.08, 0.24), 0)
    for i in range(7):
        a = i * 0.9 + p.r.uniform(-0.2, 0.2)
        F.frond(p, (math.cos(a) * 0.08, math.sin(a) * 0.08, 0.0), a, p.r.uniform(0.18, 0.3), p.r.uniform(0.4, 0.9),
                (0, 0), 0.35, leaflets=8, leaflet=0.05, width=0.008, gravity=1.6, spread=0.8, droop=1.0, rachis=0.005,
                sides=3)
    _ash(p, 9, 0.4, 0)
    p.obj('stumps_a', [FM.char('j_char')], r, clip=0.0)
    return (0.2, 0.0, 0.05), 1.2


def stumps_b():
    """Burnt canes and young palms: thick split stubs, black canes fallen across, ash."""
    r, p = _start('stumps_b', 306)
    _stalks(p, 24, 0.32, 0.022, (0.06, 0.26), 0)
    _stalks(p, 30, 0.46, 0.01, (0.03, 0.12), 0)
    for _ in range(9):
        a, d = p.r.uniform(0, 6.3), p.r.uniform(0.0, 0.3)
        b = p.r.uniform(0, 6.3)
        q = Vector((math.cos(a) * d, math.sin(a) * d, 0.012))
        e = q + Vector((math.cos(b), math.sin(b), 0.0)) * p.r.uniform(0.25, 0.45)
        F.tube(p, F.curve(q, e, (0, 0, 0.02), n=4), [0.012] * 5, 0, 0.3, sides=5, wobble=0.15, tip_rv=1.0)
    _ash(p, 8, 0.4, 0)
    p.obj('stumps_b', [FM.char('j_char')], r, clip=0.0)
    return (0.2, 0.0, 0.06), 1.2


def build():
    return {'root': S.root('props'), 'hull': []}


ITEMS = [('tree_a', T.tree_a), ('tree_b', T.tree_b), ('tree_c', T.tree_c), ('rock_moss', T.rock_moss),
         ('brush_a', brush_a), ('brush_b', brush_b), ('brush_c', brush_c), ('brush_d', brush_d),
         ('stumps_a', stumps_a), ('stumps_b', stumps_b)]
SHEETS = [{'name': 'props', 'items': ITEMS}]
