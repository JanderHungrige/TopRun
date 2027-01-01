"""What stands on a winter map's blocked areas (doc 273): blue-grey slate the frost has split into slabs and blades, snow on
every ledge, icicles under the overhangs, drifts at the foot, a young spruce in the lee. As large as its area and named like
the desert's formations (rocks_desert.py). Used by props_winter.py."""
import math
import random

from mathutils import Vector

from assets import winter_snow as WN
from assets import winter_spruce as WS
from kit import boulder as B
from kit import flora as F
from kit import timber as TB
from kit import winter_mats as WM

NEEDLE, SNOW, BARK, ICE = 0, 1, 2, 3


def little_spruce(p, at, height, reach, storeys=5):
    """A young spruce standing among the stones."""
    first = len(p.bm.verts)
    trunk = WS._spire(p, height, (p.r.uniform(-0.05, 0.05), 0.0), 0.02)
    WS.crown(p, trunk, 0.12, reach, storeys, 0.8, tone=0.42, thick=0.036)
    WS._tip(p, trunk[-1])
    p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[first:]:
        v.co += Vector(at)


def finish(p, r, name):
    from kit import flora_mats as FM
    p.obj(name, [FM.leaf('w_needle', WM.NEEDLES, rough=0.7, trans=0.08, mottle=0.06), WM.snow('w_load'), WM.bark(), WM.ice('w_icicle', 0.2)], r, clip=0.0)


def _form(name, w, h, seed, blocks, trees=(), teeth=(), stones=9):
    """blocks: (size, place, turn, options of boulder()); teeth: (from, to, how many) icicles."""
    def setup():
        r, p = WS.start(name, seed)
        rnd = random.Random(seed)
        WN.drift(r, w, h, seed, 0.13)
        rock = WM.stone('w_stone')
        for i, (size, loc, rot, opt) in enumerate(blocks):
            B.boulder(f'{name}{i}', size, loc, seed + i * 3, rock, r, rot=rot, **opt)
        spots = []
        for _ in range(stones):
            a, k = rnd.uniform(0, 6.3), rnd.uniform(0.8, 1.08)
            spots.append((math.cos(a) * w / 2 * k, math.sin(a) * h / 2 * k, min(0.16, 0.05 * math.exp(rnd.gauss(0.1, 0.5)))))
        B.rubble(f'{name}s', spots, seed, rock, r)
        for a, b, n in teeth:
            WN.icicles(p, a, b, n, mat=ICE)
        for at, tall, reach in trees:
            little_spruce(p, at, tall, reach)
        TB.sink(r)
        finish(p, r, name)
        return (0.3, 0.0, 0.35), max(w, h) + 1.7
    return setup


SLAB = {'square': 5.0, 'joints': 3, 'depth': 0.045, 'rough': 0.1, 'subdiv': 6}
BLADE = {'square': 5.5, 'joints': 2, 'depth': 0.04, 'rough': 0.1, 'subdiv': 6}
LUMP = {'square': 3.4, 'joints': 1, 'rough': 0.16}


def cut(base, *planes):
    return {**base, 'cuts': list(planes)}


FORMS = [
    # a stack of plates, each shifted, the top one jutting out over its icicles
    ('form_3x2_a', 3, 2, 1071, [((1.15, 0.75, 0.24), (-0.1, 0.08, 0.2), (0.02, 0.05, 0.06), SLAB), ((0.9, 0.62, 0.22), (-0.32, 0.14, 0.58), (0.0, 0.08, -0.14), SLAB),
                                ((0.72, 0.5, 0.19), (-0.18, 0.12, 0.94), (0.03, 0.13, 0.22), SLAB), ((0.34, 0.3, 0.26), (1.08, -0.34, 0.16), (0.1, 0.1, 0.8), LUMP)],
     [((1.16, 0.3, 0.0), 0.95, 0.36)], [((-0.75, -0.33, 0.83), (0.45, -0.38, 0.79), 15), ((-1.1, -0.45, 0.45), (0.3, -0.52, 0.45), 12)]),
    # a comb of blades leaning east, the wind's way
    ('form_3x2_b', 3, 2, 1072, [((0.24, 0.78, 0.78), (-0.95, 0.06, 0.44), (0.05, 0.42, 0.1), cut(BLADE, ((0.3, -0.5, 1), 0.8))),
                                ((0.27, 0.8, 1.05), (-0.34, 0.1, 0.6), (0.0, 0.36, -0.06), cut(BLADE, ((0.2, 0.6, 1), 0.82))),
                                ((0.22, 0.68, 0.8), (0.26, 0.02, 0.44), (-0.04, 0.45, 0.08), cut(BLADE, ((0, -0.8, 1), 0.78))),
                                ((0.24, 0.55, 0.5), (0.85, -0.05, 0.24), (0.06, 0.55, -0.1), BLADE)], [((1.3, 0.34, 0.0), 0.8, 0.32)], [], 12),
    # a tor: a tall split tower in the north, its fallen pieces southward
    ('form_2x3_a', 2, 3, 1073, [((0.62, 0.58, 0.8), (-0.12, 0.74, 0.58), (0.03, 0.06, 0.24), cut(SLAB, ((1, -0.4, 0.3), 0.8))),
                                ((0.4, 0.44, 0.36), (-0.1, 0.72, 1.42), (-0.05, 0.1, 0.5), SLAB), ((0.5, 0.44, 0.34), (0.34, -0.1, 0.22), (0.3, 0.1, 0.9), SLAB),
                                ((0.56, 0.38, 0.2), (-0.22, -0.72, 0.14), (0.06, 0.16, -0.3), SLAB), ((0.24, 0.26, 0.2), (0.5, -1.08, 0.1), (0.1, 0.2, 0.7), LUMP)],
     [((0.74, 0.5, 0.0), 1.05, 0.38), ((-0.66, -0.2, 0.0), 0.6, 0.27)], [((-0.45, 0.3, 1.12), (0.25, 0.26, 1.1), 9)]),
    # blades stood on end, one leaning on the next
    ('form_2x3_b', 2, 3, 1074, [((0.34, 0.5, 0.85), (-0.42, 0.66, 0.52), (0.1, -0.26, 0.3), cut(BLADE, ((0.25, -0.2, 1), 0.8))),
                                ((0.24, 0.56, 0.72), (0.2, 0.44, 0.42), (0.0, -0.5, -0.05), cut(BLADE, ((-0.4, 0.4, 1), 0.78))),
                                ((0.7, 0.42, 0.17), (0.1, -0.4, 0.13), (0.06, 0.12, 0.7), SLAB), ((0.5, 0.56, 0.18), (-0.24, -0.98, 0.12), (0.1, 0.06, 0.2), SLAB)],
     [((0.72, -0.02, 0.0), 0.75, 0.31)], [], 12),
    # a slab bridged over two others, a dark hollow beneath, hung with ice
    ('form_2x2_a', 2, 2, 1075, [((0.3, 0.6, 0.42), (-0.56, 0.06, 0.32), (0.0, 0.06, 0.1), SLAB), ((0.28, 0.56, 0.36), (0.52, 0.02, 0.26), (0.0, -0.08, -0.12), SLAB),
                                ((0.95, 0.66, 0.18), (-0.02, 0.06, 0.84), (0.02, 0.08, 0.06), SLAB), ((0.26, 0.22, 0.16), (0.06, -0.72, 0.08), (0.1, 0, 0.5), LUMP)],
     [], [((-0.7, -0.52, 0.74), (0.72, -0.5, 0.62), 22)]),
    # a boulder burst by the frost, snow in the crack
    ('form_2x2_b', 2, 2, 1076, [((0.66, 0.78, 0.74), (-0.38, 0.08, 0.36), (0.0, -0.14, 0.2), cut(SLAB, ((1, 0.1, 0.0), 0.4))),
                                ((0.58, 0.7, 0.6), (0.52, -0.02, 0.27), (0.06, 0.3, 0.3), cut(SLAB, ((-1, 0, 0.1), 0.34)))],
     [((0.95, 0.5, 0.0), 0.72, 0.3)], [((-0.8, -0.56, 0.72), (-0.2, -0.62, 0.72), 9)], 11),
    ('form_3x1_a', 3, 1, 1077, [((0.48, 0.34, 0.42), (-1.0, 0.05, 0.22), (0.0, 0.34, 0.1), BLADE), ((0.4, 0.4, 0.6), (-0.3, 0.04, 0.34), (0.03, 0.3, -0.12), cut(BLADE, ((0.7, 0, 1), 0.74))),
                                ((0.5, 0.34, 0.3), (0.46, 0.04, 0.16), (0.0, 0.26, 0.16), SLAB), ((0.36, 0.3, 0.2), (1.12, 0.0, 0.1), (0.0, 0.2, 0.0), SLAB)],
     [((0.1, 0.24, 0.0), 0.6, 0.27)], []),
    ('form_2x1_a', 2, 1, 1078, [((0.66, 0.42, 0.24), (-0.28, 0.04, 0.18), (0.0, 0.05, 0.1), SLAB), ((0.46, 0.34, 0.2), (-0.34, 0.06, 0.55), (0.04, 0.1, 0.5), SLAB),
                                ((0.3, 0.32, 0.26), (0.62, 0.0, 0.15), (0.0, 0.12, 0.9), LUMP)], [], [((-0.66, -0.26, 0.4), (0.02, -0.3, 0.4), 9)], 7),
    ('form_2x1_b', 2, 1, 1079, [((0.24, 0.38, 0.72), (0.34, 0.06, 0.42), (0.03, 0.26, 0.4), cut(BLADE, ((0.6, 0.3, 1), 0.7))), ((0.6, 0.38, 0.2), (-0.38, 0.0, 0.12), (0.0, -0.1, 0.2), SLAB)],
     [((0.82, 0.16, 0.0), 0.62, 0.27)], [], 8),
]
ITEMS = [(f[0], _form(*f)) for f in FORMS]
