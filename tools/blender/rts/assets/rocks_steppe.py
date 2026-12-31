"""What stands on a steppe map's blocked areas (doc 266): granite, worn round and split — woolsacks piled on one another, a
whaleback cracked in two, a rocking stone, a spine of slabs — grey with pale lichen and rust, grass and wind-bent thorn
in its lee. As large as its area and named like the desert's formations (rocks_desert.py). Used by props_steppe.py."""
import math
import random

import numpy as np
from mathutils import Vector

from assets import steppe_grass as SG
from assets import steppe_thorns as SH
from assets import steppe_trees as ST
from assets.land_jungle import _faded
from kit import boulder as B
from kit import fields as K
from kit import meadow as G
from kit import rockform as R
from kit import steppe_mats as SM
from kit import timber as TB

SOIL_TONES = [(0.0, SM.SOIL_DARK), (0.55, (0.075, 0.056, 0.037, 1)), (1.0, (0.2, 0.165, 0.1, 1))]


def apron(r, w, h, seed, much=0.8, tones=SOIL_TONES, rag=0.0):
    """Bare black earth and crumbs round the foot of what stands here, thinning out into the turf, the edge
    torn by `rag`."""
    q = R.Patch(w + 1.0, h + 1.0, seed)
    d = 1 - ((np.abs(q.x) / (w / 2 + 0.3)) ** 2.6 + (np.abs(q.y) / (h / 2 + 0.3)) ** 2.6) ** (1 / 2.6)
    q.z = 0.006 * q.fine
    q.tone = 0.45 + 0.45 * q.fine + 0.2 * q.slow
    q.fade = much * K.step(d + (0.2 + 0.25 * rag) * q.slow + (0.16 + 0.4 * rag) * q.fine, -0.08 + 0.14 * rag, 0.34 - 0.06 * rag)
    q.mesh('apron', _faded('s_apron', tones, 0.95), r)


def grass_at(p, spots):
    """Grass at the foot: (x, y, blades, reach, length)."""
    for x, y, n, reach, ln in spots:
        first = len(p.bm.verts)
        G.blades(p, n, reach, ln, spread=0.75, bend=0.8)
        if p.r.random() < 0.5:
            for pts in G.stalks(p, max(3, n // 28), reach * 0.8, ln * 1.35, spread=0.5, bend=0.3):
                G.panicle(p, pts, 0.1, 6, 0.6, size=0.024)
        p.bm.verts.ensure_lookup_table()
        for v in p.bm.verts[first:]:
            v.co = v.co + Vector((x, y, 0))


def ring(rnd, w, h, n, least=90, most=300, tall=0.27):
    """Grass spots round an area's foot, thicker on the lee side."""
    out = []
    for i in range(n):
        a = i * 2 * math.pi / n + rnd.uniform(-0.25, 0.25)
        k = rnd.uniform(0.86, 1.1)
        lee = 1.3 if math.cos(a) > 0.2 else 0.8
        out.append((math.cos(a) * w / 2 * k, math.sin(a) * h / 2 * k, int(rnd.uniform(least, most) * lee), rnd.uniform(0.1, 0.24),
                    tall * rnd.uniform(0.6, 1.2) * lee))
    return out


def bush(p, at, size, stems=9, leaves=3):
    """A thorn bush in a rock's lee, all of it blown east."""
    tips = []
    for k in range(stems):
        a = k * 2.4
        ST.branch(p, Vector(at) + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0)), (math.cos(a) * 0.5 + 0.55, math.sin(a) * 0.6, 1.0),
                  size * p.r.uniform(0.5, 0.72), 0.018, 2,
                  Vector((0.42, 0, 0.05)), kids=(3, 4), wild=0.55, tips=tips, start=0.2)
    SH._leaves(p, tips, leaves, 0.03, 0.03)


def _form(name, w, h, seed, blocks, stones=9, bushes=(), extra=()):
    """blocks: (size, place, turn, options of boulder())."""
    def setup():
        r, p = SG.start(name, seed)
        rnd = random.Random(seed)
        apron(r, w, h, seed)
        rock = SM.granite('s_granite')
        for i, (size, loc, rot, opt) in enumerate(blocks):
            B.boulder(f'{name}{i}', size, loc, seed + i * 3, rock, r, rot=rot, **opt)
        spots = []
        for _ in range(stones):
            a, k = rnd.uniform(0, 6.3), rnd.uniform(0.82, 1.12)
            spots.append((math.cos(a) * w / 2 * k, math.sin(a) * h / 2 * k, min(0.17, 0.05 * math.exp(rnd.gauss(0.1, 0.55)))))
        B.rubble(f'{name}s', spots, seed, rock, r)
        grass_at(p, [*ring(rnd, w, h, round(4 * (w + h) * 0.8)), *extra])
        for at, size in bushes:
            bush(p, at, size)
        TB.sink(r)
        ST.finish(p, r, name, ST.bare_bark(base=(0.22, 0.195, 0.16), lichen=0.6), SH.RUST_LEAF)
        return (0.3, 0.0, 0.35), max(w, h) + 1.7
    return setup


FLAT = {'square': 3.8, 'joints': 1}
EGG = {'square': 2.5, 'joints': 1}
FORMS = [
    # woolsacks: slabs piled up, the topmost askew, a low pair beside them
    ('form_3x2_a', 3, 2, 871, [((0.82, 0.68, 0.3), (-0.55, 0.12, 0.22), (0.02, 0.03, 0.2), FLAT),
                               ((0.7, 0.56, 0.24), (-0.6, 0.16, 0.68), (0.03, -0.06, -0.25), FLAT),
                               ((0.52, 0.46, 0.2), (-0.5, 0.18, 1.04), (-0.05, 0.1, 0.5), FLAT), ((0.55, 0.5, 0.36), (0.78, 0.02, 0.24), (0.0, 0.05, 0.9), EGG),
                               ((0.4, 0.34, 0.2), (0.86, 0.1, 0.7), (0.12, -0.14, 0.3), FLAT), ((0.42, 0.3, 0.2), (0.15, -0.66, 0.1), (0.05, 0.1, -0.4), EGG)], 10,
                               [((1.42, -0.42, 0.0), 0.62)]),
    # a whaleback split from top to bottom, thorn in the crack
    ('form_3x2_b', 3, 2, 872, [((1.0, 0.82, 0.66), (-0.52, 0.08, 0.26), (0.0, -0.06, 0.12),
                                {'square': 2.7, 'joints': 2, 'cuts': [((1, 0.22, 0.12), 0.52)], 'subdiv': 6}),
                               ((0.95, 0.74, 0.56), (0.72, 0.0, 0.2), (0.0, 0.2, 0.22),
                                {'square': 2.7, 'joints': 1, 'cuts': [((-1, -0.1, 0.05), 0.5)], 'subdiv': 6}),
                               ((0.34, 0.26, 0.18), (0.1, -0.74, 0.08), (0.2, 0.1, 0.7), EGG)], 9, [((0.12, 0.14, 0.25), 0.72)], [(0.12, -0.3, 260, 0.13, 0.3)]),
    # a train of boulders, tall in the north, running out to the south
    ('form_2x3_a', 2, 3, 873, [((0.68, 0.6, 0.62), (-0.1, 0.78, 0.42), (0.05, 0.04, 0.3), {'square': 3.0, 'joints': 2, 'subdiv': 6}),
                               ((0.5, 0.5, 0.42), (0.38, 0.02, 0.28), (0.0, 0.15, 1.1), {'square': 2.8, 'joints': 1, 'cuts': [((0.3, -1, 0.6), 0.55)]}),
                               ((0.46, 0.4, 0.3), (-0.4, -0.22, 0.18), (0.1, 0.0, 0.5), EGG), ((0.55, 0.42, 0.27), (0.1, -0.86, 0.15), (0.0, 0.08, -0.3), FLAT),
                               ((0.24, 0.2, 0.15), (-0.55, -1.0, 0.06), (0.2, 0, 1.0), EGG)],
     10, [((0.92, -0.52, 0.0), 0.62)], [(0.0, -0.4, 220, 0.16, 0.28)]),
    # shards: slabs stood on end by the frost, one leaning on the next, one down
    ('form_2x3_b', 2, 3, 874, [((0.36, 0.56, 0.72), (-0.4, 0.6, 0.46), (0.06, -0.2, 0.3),
                                {'square': 5.0, 'joints': 1, 'depth': 0.03, 'rough': 0.09, 'cuts': [((0.25, -0.2, 1), 0.8), ((1, -0.6, 0.2), 0.86)]}), ((0.3, 0.46,
                                                                      0.56), (0.24, 0.42, 0.34), (0.0, -0.36, -0.1),
                                                                      {'square': 4.6, 'joints': 0, 'rough': 0.09, 'cuts': [((-0.4, -0.3, 1), 0.78)]}),
                               ((0.56, 0.36, 0.22), (0.32, -0.32, 0.16), (0.08, 0.16, 0.9), FLAT),
                               ((0.52, 0.68, 0.2), (-0.22, -0.92, 0.13), (0.1, 0.05, 0.3), {'square': 3.6, 'joints': 1, 'cuts': [((1, 0.6, 0.1), 0.6)]})],
     12, [((0.62, 0.2, 0.0), 0.62)], [(-0.3, -0.2, 260, 0.17, 0.34)]),
    # a rocking stone: a great egg balanced on a worn foot
    ('form_2x2_a', 2, 2, 875, [((0.74, 0.66, 0.24), (0.0, 0.05, 0.14), (0.0, 0.03, 0.4), FLAT), ((0.36, 0.34, 0.18), (0.02, 0.1, 0.44), (0.0, 0.0, 0.1), FLAT),
                               ((0.72, 0.6, 0.44), (0.06, 0.1, 0.96), (0.05, -0.13, 0.25), {'square': 2.5, 'joints': 1, 'subdiv': 6}),
                               ((0.3, 0.26, 0.2), (-0.55, -0.58, 0.1), (0.1, 0.1, 0.4), EGG)], 8, [((0.86, -0.25, 0.0), 0.55)]),
    # a boulder the frost has halved, a man could walk through; thorn in its lee
    ('form_2x2_b', 2, 2, 876, [((0.62, 0.78, 0.7), (-0.36, 0.1, 0.36), (0.0, -0.1, 0.2), {'square': 2.8, 'joints': 2, 'cuts': [((1, 0.1, 0.0), 0.42)], 'subdiv': 6}),
                               ((0.6, 0.72, 0.6), (0.5, -0.02, 0.28), (0.06, 0.26, 0.3),
                                {'square': 2.8, 'joints': 1, 'cuts': [((-1, 0.0, 0.1), 0.36)], 'subdiv': 6})], 9, [((1.05, -0.3, 0.0), 0.66)],
                                [(0.07, -0.5, 200, 0.12, 0.3)]),
    # a spine of tilted slabs coming up through the turf
    ('form_3x1_a', 3, 1, 877, [((0.5, 0.36, 0.34), (-1.0, 0.05, 0.18), (0.0, -0.32, 0.1), FLAT),
                               ((0.46, 0.4, 0.42), (-0.3, 0.02, 0.28), (0.05, -0.36, -0.15), {'square': 3.6, 'joints': 2, 'cuts': [((0.7, 0, 1), 0.7)]}),
                               ((0.48, 0.34, 0.28), (0.45, 0.06, 0.16), (0.0, -0.3, 0.2), FLAT), ((0.36, 0.28, 0.2), (1.1, 0.0, 0.1), (0.0, -0.25, 0.0), FLAT)], 9,
                               [((0.12, 0.12, 0.0), 0.45)], [(0.1, -0.2, 130, 0.1, 0.24), (0.8, -0.1, 150, 0.12, 0.26)]),
    ('form_2x1_a', 2, 1, 878, [((0.56, 0.42, 0.28), (-0.38, 0.04, 0.17), (0.0, 0.04, 0.1), FLAT),
                               ((0.42, 0.36, 0.22), (-0.42, 0.06, 0.56), (0.05, -0.09, 0.6), FLAT), ((0.36, 0.34, 0.28), (0.52, 0.0, 0.17), (0.0, 0.1, 0.9), EGG)],
                               7),
    ('form_2x1_b', 2, 1, 879, [((0.3, 0.36, 0.62), (0.36, 0.06, 0.42), (0.03, 0.17, 0.5), {'square': 3.2, 'joints': 2, 'cuts': [((0.6, 0.3, 1), 0.66)]}),
                               ((0.62, 0.4, 0.2), (-0.36, 0.0, 0.1), (0.0, -0.06, 0.2), {'square': 3.4, 'joints': 1, 'cuts': [((0.8, -0.8, 0.1), 0.66)]})], 9,
                               [((0.82, -0.05, 0.0), 0.5)]),
]
ITEMS = [(f[0], _form(*f)) for f in FORMS]
