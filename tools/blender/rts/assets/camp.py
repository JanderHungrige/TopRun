"""The war camp (doc 159): a long hide hall on iron ribs inside a palisade of scrap plates, the gap in front flanked
by banner poles, a fire pit before the door, scrap piled at the back. 3 × 3."""
import math

from kit import scrap as W
from kit import shapes as S

SET = 'warpack'
R90 = math.radians(90)


def _hall(r, mat):
    parts = [S.cyl('hall', 0.72, 1.7, (0, -0.15, 0.05), mat['hide'], r, rot=(R90, 0, 0), verts=24)]
    for i in range(7):
        parts.append(S.cyl(f'rib{i}', 0.74, 0.05, (0, -0.95 + i * 0.27, 0.05), mat['iron'], r, rot=(R90, 0, 0),
                           verts=24, bevel=0.0))
    parts += [S.box('door', (0.42, 0.04, 0.5), (0, 0.71, 0.3), mat['dark'], r, bevel=0.01),
              S.box('lintel', (0.6, 0.08, 0.08), (0, 0.72, 0.58), mat['iron'], r, bevel=0.01),
              S.box('hall_mark', (0.5, 0.02, 0.1), (0, 0.715, 0.66), mat['bone'], r, bevel=0.0),
              S.cyl('smoke_hole', 0.12, 0.2, (0.2, -0.3, 0.8), mat['iron'], r, verts=10)]
    for k, x in enumerate((-0.4, 0.4)):
        parts.append(S.box(f'patch{k}', (0.3, 0.3, 0.02), (x, -0.4 + k * 0.5, 0.74), mat['rag'], r,
                           rot=(0, x * 0.9, 0), bevel=0.0))
    return parts


def model(r, mat):
    parts = W.pad(r, 3, mat) + _hall(r, mat) + W.palisade(r, mat, 1.3, 0.8)
    parts += W.banner(r, 'left', (-0.5, 1.3), mat, 1.7) + W.banner(r, 'right', (0.55, 1.3), mat, 1.5)
    parts += W.fire(r, 'fire', (0.0, 1.0), mat)
    parts += W.junk(r, 'pile', (-0.85, -0.95), 0.3, 9, mat, seed=2) + W.junk(r, 'heap', (0.9, -0.8), 0.25, 7, mat, seed=4)
    return parts


SHEETS = W.sheet('camp', 3, model, height=1.8)
