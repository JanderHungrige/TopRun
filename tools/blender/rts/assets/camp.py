"""The war camp (doc 159): a long hide hall on iron ribs inside a palisade of scrap plates, the gap in front flanked
by banner poles, a fire pit before the door, scrap piled at the back. 3 × 3."""
import math

from kit import dress as D
from kit import scrap as W
from kit import scrap_camp as T
from kit import shapes as S
from kit import twin

SET = 'warpack'
R90 = math.radians(90)


def _hall(r, mat):
    parts = [D._arch('hall', 0.74, 1.7, (0, -0.15, 0.0), mat['hide'], r)]
    for i in range(7):
        parts.append(D._arch(f'rib{i}', 0.76, 0.05, (0, -0.95 + i * 0.27, 0.0), mat['iron'], r))
    parts += [S.box('door', (0.42, 0.04, 0.5), (0, 0.71, 0.3), mat['dark'], r, bevel=0.01),
              S.box('lintel', (0.6, 0.08, 0.08), (0, 0.72, 0.58), mat['iron'], r, bevel=0.01),
              S.box('hall_mark', (0.5, 0.02, 0.1), (0, 0.715, 0.66), mat['bone'], r, bevel=0.0),
              S.cyl('smoke_hole', 0.12, 0.2, (0.2, -0.3, 0.8), mat['iron'], r, verts=10)]
    for k, x in enumerate((-0.4, 0.4)):
        parts.append(S.box(f'patch{k}', (0.3, 0.3, 0.02), (x, -0.4 + k * 0.5, 0.74), mat['rag'], r,
                           rot=(0, x * 0.9, 0), bevel=0.0))
    return parts


def _hall_camp(r, m, rnd):
    at = W.SUNK
    parts = _hall(r, m) + W.palisade(r, m, 1.34, 0.95) + W.banner(r, 'left', (-0.55, 1.28), m, 1.7) + W.banner(r, 'right', (0.62, 1.26), m, 1.5)
    parts += T.put(r, m, T.pot, 0.02, 1.06, s=0.85, z=at) + T.put(r, m, T.totem, -0.92, 0.62, 0.2, 0.9, z=at) + T.put(r, m, T.totem, 0.98, 0.5, -0.2, 0.75, z=at, faces=2) + T.put(r, m, T.fire_barrel, 0.62, 0.95, z=at)
    parts += T.put(r, m, T.loot, -0.98, -0.1, 1.3, 0.75, z=at) + T.put(r, m, T.rack, 0.95, -0.15, R90, 0.85, z=at) + T.put(r, m, T.bones, -0.62, 0.95, 0.4, 0.9, z=at) + T.put(r, m, T.big_drum, -0.98, -0.72, 0.6, 0.85, z=at)
    return parts + W.junk(r, 'heap', (0.95, -0.85), 0.25, 9, m, seed=4) + T.ragline(r, m, (-0.55, 1.28, 1.05), (0.62, 1.26, 0.98), rnd)


def _tent_camp(r, m, rnd):
    """The pack before it had iron for a hall: hide tents round a pot, the ringleader's throne under the banners."""
    at = W.SUNK
    parts = W.palisade(r, m, 1.36, 1.1, seed=12) + T.put(r, m, T.yurt, -0.55, -0.55, 0.3, 1.15, z=at) + T.put(r, m, T.yurt, 0.62, -0.62, -0.35, 1.0, z=at, mat='rag') + T.put(r, m, T.yurt, -0.86, 0.48, 0.5, 0.82, z=at)
    parts += T.put(r, m, T.pot, 0.02, 0.42, s=1.0, z=at) + T.put(r, m, T.throne, 0.12, -0.35, 0.05, 1.0, z=at) + T.put(r, m, T.totem, 0.9, 0.42, -0.3, 1.0, z=at) + T.put(r, m, T.cage, 0.88, 0.0, 0.35, 0.8, z=at) + T.put(r, m, T.big_drum, -0.3, 1.02, 0.4, 0.85, z=at)
    parts += T.put(r, m, T.fire_barrel, 0.55, 1.12, z=at) + T.put(r, m, T.fire_barrel, -0.62, 1.2, z=at) + T.put(r, m, T.bones, 0.42, 0.78, 1.0, z=at) + T.put(r, m, T.loot, 0.62, 0.72, -0.2, 0.62, z=at, n=3) + T.put(r, m, T.rack, -0.02, -1.02, 0.1, 0.9, z=at)
    return parts + W.banner(r, 'left', (-0.12, -0.55), m, 1.75) + W.banner(r, 'right', (0.42, -0.52), m, 1.55) + T.ragline(r, m, (-0.55, -0.55, 0.95), (0.62, -0.62, 0.85), rnd, 0.12)


def model(r, mat, v):
    return (_hall_camp, _tent_camp)[v](r, mat, twin.rng(311 + v))


SHEETS = W.sheet('camp', 3, model, height=1.8, sisters=1)
