"""The jungle's ruins (doc 243): round-cornered blocks of dark stone, cut by nobody the Fleet knows, under moss, roots and
ferns — a stair to nowhere, a fallen ring, a wall with a fig on it, a toppled column. Each fills a 2 x 2 area. No signs,
no letters. Used by props_jungle.py."""
import math
import random

from mathutils import Vector

from assets import jungle_giants as G
from assets import jungle_trees as T
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

LEAF, BARK, MOSS, VINE = 0, 1, 2, 3


def _start(name, seed):
    r = S.root(name)
    M.set_reference(r)
    FM.jungle_floor()
    return r, F.Plant(seed), random.Random(seed), FM.wet_rock('j_block', base=(0.105, 0.1, 0.088), moss=0.95, low=0.35)


def _block(r, mat, size, loc, rot=(0, 0, 0), soft=0.05):
    o = S.box('block', size, loc, mat, r, bevel=min(soft, min(size) * 0.42), rot=rot)
    return S._smooth(o) or o


def _jit(rnd, k=0.05):
    return (rnd.uniform(-k, k), rnd.uniform(-k, k), rnd.uniform(-k, k))


def _grow(p, r, name, rnd, spots, ferns=8, reach=0.95):
    """Moss cushions on the blocks, creepers down their sides, ferns round the foot."""
    for x, y, z in spots:
        F.blob(p, (x, y, z), (rnd.uniform(0.1, 0.2), rnd.uniform(0.08, 0.16), 0.03), MOSS, 0.5, subdiv=3, rough=0.12)
        for _ in range(3):
            a = rnd.uniform(3.4, 6.0)
            pts = [Vector((x, y, z + 0.02)), Vector((x + math.cos(a) * 0.12, y + math.sin(a) * 0.14, z - 0.02)),
                   Vector((x + math.cos(a) * 0.15, y + math.sin(a) * 0.2, z * 0.55)), Vector((x + math.cos(a) * 0.17, y + math.sin(a) * 0.23, z * 0.15))]
            F.tube(p, pts, [0.007] * 4, BARK, 0.4, sides=4)
            for q in pts:
                F.cluster(p, q, (0.05, 0.04, 0.05), 8, 0.05, VINE, 0.5, aspect=0.6)
    T._ferns_at_foot(p, ferns, reach, VINE, LEAF, size=1.25)
    G.done(p, r, name, FM.FERN)


def ruin_stair():
    """A stair of slabs that climbs to a landing and ends in the air."""
    r, p, rnd, stone = _start('ruin_stair', 631)
    for k in range(6):
        _block(r, stone, (0.95 - 0.03 * k, 0.3, 0.17 * (k + 1)), (-0.05 + rnd.uniform(-0.03, 0.03), -0.72 + 0.25 * k, 0.085 * (k + 1)), _jit(rnd, 0.025))
    _block(r, stone, (0.85, 0.5, 1.12), (-0.1, 0.8, 0.56), (0.02, -0.03, 0.03))
    _block(r, stone, (0.42, 0.4, 0.62), (0.68, 0.72, 0.28), (0.05, 0.09, 0.2))
    for loc, size in (((0.72, -0.1, 0.12), (0.4, 0.32, 0.27)), ((0.66, -0.68, 0.08), (0.3, 0.26, 0.2)), ((-0.8, -0.3, 0.1), (0.3, 0.42, 0.24)), ((-0.76, 0.42, 0.18), (0.32, 0.36, 0.4))):
        _block(r, stone, size, loc, (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), rnd.uniform(0, 3)))
    _grow(p, r, 'ruin_stair', rnd, [(-0.3, 0.72, 1.12), (0.1, 0.9, 1.12), (0.3, -0.25, 0.51), (-0.4, 0.2, 0.85), (0.7, 0.7, 0.6)])
    return (0.4, 0.0, 0.5), 3.1


def ruin_ring():
    """A ring of wedge blocks, half of it still standing, the rest lying where it fell."""
    r, p, rnd, stone = _start('ruin_ring', 632)
    n, rad = 14, 0.72
    for k in range(n):
        a = 2 * math.pi * (k + 0.5) / n
        x, z = math.cos(a) * rad, math.sin(a) * rad + 0.62
        if z < 0.02 or k in (3, 4):
            continue
        _block(r, stone, (0.3, 0.34, 0.27), (x, 0.25 + 0.03 * math.sin(3 * a), z), (0, -a, rnd.uniform(-0.04, 0.04)), soft=0.06)
    for loc, yaw, tip in (((0.35, -0.45, 0.12), 0.7, 0.25), ((-0.3, -0.6, 0.11), 2.1, -0.15), ((0.8, -0.2, 0.1), 1.4, 0.3), ((0.02, -0.15, 0.1), 0.2, 0.1)):
        _block(r, stone, (0.3, 0.34, 0.27), loc, (tip, 0.1, yaw), soft=0.06)
    _block(r, stone, (1.5, 0.6, 0.12), (0.0, 0.25, 0.04), (0, 0.01, 0.02))
    _grow(p, r, 'ruin_ring', rnd, [(-0.55, 0.22, 1.1), (-0.7, 0.2, 0.55), (0.72, 0.22, 0.75), (0.35, -0.45, 0.25), (-0.3, -0.6, 0.24)])
    return (0.4, 0.0, 0.5), 3.1


def ruin_wall():
    """A wall of great blocks with a fig sitting on it, its roots poured down over the stone."""
    r, p, rnd, stone = _start('ruin_wall', 633)
    for row in range(3):
        x = -0.95 + 0.2 * (row % 2)
        while x < 0.85 - 0.35 * row * (rnd.random() < 0.7):
            w = rnd.uniform(0.34, 0.52)
            _block(r, stone, (w, 0.4, 0.33), (x + w / 2, 0.3 + rnd.uniform(-0.03, 0.03), 0.165 + 0.33 * row), _jit(rnd, 0.03))
            x += w + 0.012
    for loc in ((0.75, -0.25, 0.13), (0.4, -0.6, 0.12), (-0.55, -0.45, 0.12)):
        _block(r, stone, (0.42, 0.32, 0.28), loc, (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.2, 0.2), rnd.uniform(0, 3)))
    top = Vector((-0.3, 0.3, 1.0))
    for i in range(17):
        x = -0.3 + (i - 8) * 0.07 + rnd.uniform(-0.03, 0.03)
        pts = [top + Vector((0, 0, 0.15)), Vector((x * 0.5 - 0.15, 0.12, 1.02)), Vector((x * 0.8, 0.07, 0.7)), Vector((x + rnd.uniform(-0.05, 0.05), 0.065, 0.36)),
               Vector((x * 1.2, 0.0, 0.03)), Vector((x * 1.4, -0.2 - 0.2 * rnd.random(), -0.01))]
        F.tube(p, pts, [0.045, 0.036, 0.028, 0.025, 0.026, 0.012], BARK, rnd.uniform(0.35, 0.7), sides=6, wobble=0.12)
    F.tube(p, [top, top + Vector((0.03, 0, 0.3)), top + Vector((0.05, 0, 0.55))], [0.13, 0.09, 0.07], BARK, 0.5, sides=11, wobble=0.1)
    main, subs = T._lobes(p, 8, 0.62, 1.75, 0.3, flat=0.6, dome=0.25)
    lob = [((c[0] - 0.25, c[1] + 0.3, c[2]), q) for c, q in main], [((c[0] - 0.25, c[1] + 0.3, c[2]), q) for c, q in subs]
    for c, _q in lob[0]:
        G.limb_to(p, top + Vector((0.05, 0, 0.5)), Vector(c), 0.04, 0.015)
    T._crown(p, lob, 760, 0.055, 0.2, 0.65)
    T._ferns_at_foot(p, 7, 0.95, VINE, LEAF, size=1.2)
    G.done(p, r, 'ruin_wall', FM.FIG, bark=(0.17, 0.155, 0.125), rough=0.45)
    return (0.5, 0.0, 0.85), 3.6


def ruin_column():
    """A thick column broken across: its stump, its drums rolled apart, its cap face down."""
    r, p, rnd, stone = _start('ruin_column', 634)

    def drum(loc, rot, rad=0.3, deep=0.34):
        o = S.cyl('drum', rad, deep, loc, stone, r, rot=rot, verts=18, bevel=0.06)
        S._smooth(o)
    _block(r, stone, (0.95, 0.9, 0.16), (-0.45, 0.45, 0.07), (0.01, 0.02, 0.1))
    drum((-0.45, 0.45, 0.31), (0, 0, 0))
    drum((-0.44, 0.46, 0.64), (0.03, 0.04, 0.3))
    drum((-0.42, 0.45, 0.93), (0.1, 0.16, 0.3), deep=0.26)
    drum((0.2, 0.1, 0.27), (1.52, 0, 0.9))
    drum((0.58, -0.25, 0.26), (1.5, 0.0, 1.15))
    _block(r, stone, (0.72, 0.68, 0.2), (0.25, -0.75, 0.13), (0.3, 0.1, 0.5))
    _grow(p, r, 'ruin_column', rnd, [(-0.42, 0.42, 1.06), (0.2, 0.1, 0.56), (0.55, -0.25, 0.54), (0.25, -0.7, 0.28), (-0.75, 0.3, 0.17)], ferns=9)
    return (0.4, 0.0, 0.4), 3.0


def rock_moss_b():
    """Two tall mossy boulders leaning together."""
    r = S.root('rock_moss_b')
    M.set_reference(r)
    FM.jungle_floor()
    stone = FM.wet_rock('j_rock', moss=1.0, low=0.25)
    for i, (size, off, z) in enumerate((((0.42, 0.4, 0.62), (-0.25, 0.1), 0.3), ((0.4, 0.36, 0.42), (0.38, -0.05), 0.2), ((0.22, 0.2, 0.16), (0.05, -0.5), 0.05))):
        o = T.boulder(f'jrockb{i}', size, 190 + i, stone, r)
        o.location = (off[0], off[1], z)
    p = F.Plant(228)
    T._ferns_at_foot(p, 9, 0.6, 0, 1, size=1.4)
    p.obj('rock_moss_b_plants', [FM.leaf('j_fern', FM.FERN), FM.leaf('j_stalk', FM.FERN, trans=0.1)], r, clip=0.0)
    return (0.3, 0.0, 0.3), 2.7


ITEMS = [('rock_moss_b', rock_moss_b), ('ruin_stair', ruin_stair), ('ruin_ring', ruin_ring), ('ruin_wall', ruin_wall), ('ruin_column', ruin_column)]
