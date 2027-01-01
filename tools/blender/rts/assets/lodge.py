"""The lodge (doc 276), 2 × 2: a low dome of pelts over crossed ribs, a porch of ice blocks with a hide for a door, snow banked up
to its shoulders."""
import math

from kit import hewer_hall as W
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import shapes as S

SET = 'hewer'


def _porch(r, mat):
    parts = []
    for side in (-1, 1):
        for c in range(3):
            for k in range(2):
                parts.append(H.block(f'porch{side}{c}{k}', (0.17, 0.2, 0.15), (side * (0.24 - 0.02 * c), 0.5 + k * 0.19, 0.075 + c * 0.145), mat['ice'], r, seed=c * 9 + k + side))
    for k in range(3):
        parts.append(H.block(f'porch_top{k}', (0.19, 0.38, 0.13), ((k - 1) * 0.17, 0.6, 0.5 + (0.05 if k == 1 else 0)), mat['ice'], r, seed=30 + k, rot=(0, (k - 1) * 0.35, 0)))
    return parts + [S.box('door_dark', (0.32, 0.04, 0.42), (0, 0.63, 0.21), mat['dark'], r, bevel=0.0), S.box('door_flap', (0.2, 0.02, 0.36), (0.05, 0.69, 0.24), mat['hide'], r, rot=(0.12, 0, 0.12), bevel=0.0),
                    H.fringe('flap_hem', [(-0.05, 0.7, 0.1), (0.15, 0.71, 0.1)], mat['grey'], r, length=0.1, r=0.02, each=7, seed=3)]


def model(r, mat, v):
    parts = [H.fur('dome', (0.68, 0.62, 0.66), (0, -0.14, 0.08), mat['pelt'], r, n=520, length=0.26, r=0.05, seed=4, droop=1.35, keep=lambda x, y, z: z > -0.05),
             H.fringe('dome_hem', H.ring(0.68, 0.24, 20, centre=(0, -0.14), squash=0.92), mat['grey'], r, length=0.24, r=0.045, each=4, seed=6)]
    for k in range(6):
        a = 0.35 + k * math.pi / 3
        c, s = math.cos(a), math.sin(a)
        parts.append(R.rib(f'rib{k}', [(c * 0.78, -0.14 + s * 0.72, 0.0), (c * 0.74, -0.14 + s * 0.68, 0.34), (c * 0.42, -0.14 + s * 0.38, 0.7), (-c * 0.1, -0.14 - s * 0.1, 0.96 + 0.04 * (k % 3))], 0.036, mat['bone'], r))
    parts += R.wrap('rib_cord', (0, -0.14, 0.84), (0, 0.1, 1), 0.1, mat['cord'], r, long=0.1) + [H.shard('smoke_ice', 0.3, 0.05, (0.02, -0.14, 0.84), (0.1, -0.1, 1), mat['ice'], r, seed=2)]
    parts += _porch(r, mat) + W.drift(r, mat, 0.66, -0.3, 0.26, 0.42, 0.26, 21) + W.drift(r, mat, -0.68, -0.2, 0.24, 0.46, 0.3, 22) + W.drift(r, mat, 0.0, -0.78, 0.5, 0.18, 0.24, 23)
    return parts + W.pole(r, mat, -0.5, 0.72, 0.98, 5, (0.03, 0.02))


SHEETS = W.sheet('lodge', 2, model, height=1.1)
