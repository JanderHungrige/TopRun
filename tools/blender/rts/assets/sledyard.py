"""The sled yard (doc 276), 3 × 3: an open slip under a gantry of ribs, a great sled half built on it, a windbreak of ice blocks
behind, a lean-to of pelts for the builders, blocks stacked for the next load."""
import math

from kit import hewer_hall as W
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import shapes as S
from kit import camp as C

SET = 'hewer'


def _gantry(r, mat, y, h=1.35):
    parts = []
    for side in (-1, 1):
        parts.append(R.rib(f'gantry{side}{y:.1f}', [(side * 0.82, y, 0), (side * 0.86, y, 0.5), (side * 0.6, y, 1.05), (-side * 0.06, y, h + 0.1)], 0.07, mat['bone'], r))
        parts.append(H.block(f'gantry_foot{side}{y:.1f}', (0.24, 0.24, 0.16), (side * 0.82, y, 0.07), mat['ice'], r, seed=round(y * 10) + side + 20))
    return parts + R.wrap(f'gantry_knot{y:.1f}', (0, y, h + 0.02), (1, 0, 0), 0.085, mat['cord'], r, long=0.13)


def _hull(r, mat):
    """The sled on the slip: runners, ribs still bare in front, planks only at the back."""
    o = C.holder(r, (0, 0.06, 0.1), 0.0, 1.0)
    R.runners(o, mat, 0.42, -0.85, 0.72, lift=0.44, r=0.055)
    R.deck(o, mat, 0.42, -0.8, -0.05, 0.24, n=5)
    for k in range(4):
        R.beam(f'bare{k}', (-0.4, 0.1 + 0.17 * k, 0.25), (0.4, 0.1 + 0.17 * k, 0.25), 0.03, mat['bone'], o)
    parts = list(o.children)
    for k in range(4):
        parts.append(R.beam(f'sleeper{k}', (-0.66, -0.72 + 0.48 * k, 0.05), (0.66, -0.72 + 0.48 * k, 0.05), 0.05, mat['wood'], r))
    return parts


def model(r, mat, v):
    parts = W.wall(r, mat, W.arc(1.2, 1.05, 15, start=math.pi * 0.98, sweep=math.pi * 0.86, centre=(0, -0.14), power=0.7), 4, size=(0.18, 0.19), seed=7)
    parts += _gantry(r, mat, -0.55) + _gantry(r, mat, 0.5) + [R.beam('ridge', (0, -0.72, 1.36), (0, 0.72, 1.36), 0.05, mat['bone'], r)] + _hull(r, mat)
    parts += [S.pipe('hoist', [(0, 0.3, 1.34), (0.01, 0.3, 0.95), (0, 0.3, 0.72)], 0.014, mat['cord'], r), H.block('hoisted', (0.3, 0.24, 0.24), (0, 0.3, 0.6), mat['ice'], r, seed=8, rot=(0.05, 0, 0.3)),
              S.cyl('hoist_band', 0.175, 0.05, (0, 0.3, 0.6), mat['cord'], r, rot=(0, W.R90, 0.3), verts=14)]
    parts += [R.beam(f'shed{k}', (-1.12 + 0.26 * k, -0.5, 0.0), (-1.12 + 0.26 * k, -0.5, 0.55), 0.03, mat['bone'], r) for k in (0, 2)]
    parts += [S.box('shed_roof', (0.68, 0.62, 0.04), (-0.86, -0.72, 0.66), mat['hide'], r, rot=(-0.3, 0, 0), bevel=0.0), H.fur('shed_pelt', (0.38, 0.36, 0.08), (-0.86, -0.72, 0.68), mat['pelt'], r, n=150, length=0.2, r=0.045, seed=9, droop=1.2, keep=lambda x, y, z: z > -0.2, rot=(-0.3, 0, 0))]
    parts += W.p_blocks(C.holder(r, (0.95, -0.35, 0), 1.5, 1.15), mat, W.random.Random(4)) + W.drift(r, mat, 0.75, -1.08, 0.55, 0.24, 0.3, 31) + W.drift(r, mat, -1.24, 0.1, 0.2, 0.4, 0.22, 32)
    return parts + W.pole(r, mat, 1.08, 0.98, 1.25, 7, (-0.04, 0.0))


SHEETS = W.sheet('sledyard', 3, model, height=1.45)
