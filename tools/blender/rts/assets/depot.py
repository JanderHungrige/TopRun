"""The vehicle depot (doc 148): a tall hangar with sloped walls and a wide roll door in a hazard frame, a gantry crane
over the yard, oil drums, a tyre stack, roof vents and floodlights. 3 × 3."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _hangar(r, mat):
    parts = [S.frustum('hangar', (2.2, 2.0), (1.9, 1.6), 0.08, 1.15, (-0.2, -0.15, 0), mat['paint'], r, shift_y=-0.05),
             S.frustum('hangar_roof', (1.9, 1.6), (1.6, 1.3), 1.15, 1.3, (-0.2, -0.2, 0), mat['metal'], r, bevel=0.01)]
    y, tilt = S.on_slope(0.85, 0.6, 0.08, 1.15, 0.5)
    parts.append(S.box('door_frame', (1.34, 0.05, 0.92), (-0.2, y + 0.02, 0.5), mat['stripes'], r, rot=(-tilt, 0, 0)))
    parts.append(S.box('door', (1.2, 0.05, 0.84), (-0.2, y + 0.04, 0.47), mat['metal'], r, rot=(-tilt, 0, 0)))
    for i in range(8):
        parts.append(S.box(f'slat{i}', (1.2, 0.03, 0.02), (-0.2, y + 0.07 - i * 0.012, 0.1 + i * 0.1), mat['metal'],
                           r, rot=(-tilt, 0, 0), bevel=0.0))
    parts.append(B.sign(r, 'DEPOT-4', (-0.2, y + 0.16, 1.02), 0.12, mat, tilt=tilt))
    for k, x in enumerate((-0.8, -0.2, 0.4)):
        parts.append(S.box(f'roof_vent{k}', (0.24, 0.24, 0.12), (x, -0.35, 1.36), mat['metal'], r, bevel=0.015))
    return parts


def _crane(r, mat):
    parts = []
    for k, y in enumerate((-0.9, 0.9)):
        parts.append(S.box(f'crane_post{k}', (0.08, 0.08, 1.3), (1.25, y, 0.73), mat['stripes'], r, bevel=0.005))
    parts.append(S.box('crane_beam', (0.1, 1.9, 0.12), (1.25, 0, 1.4), mat['sand'], r, bevel=0.01))
    parts.append(S.box('crane_trolley', (0.2, 0.2, 0.1), (1.25, 0.3, 1.3), mat['metal'], r, bevel=0.01))
    parts.append(S.cyl('crane_chain', 0.008, 0.6, (1.25, 0.3, 0.95), mat['metal'], r, verts=6, bevel=0.0))
    parts.append(S.box('crane_hook', (0.08, 0.04, 0.1), (1.25, 0.3, 0.62), mat['metal'], r, bevel=0.01))
    return parts


def _yard(r, mat):
    rubber = M.rubber()
    parts = []
    for k in range(4):
        parts.append(S.cyl(f'drum{k}', 0.1, 0.26, (-1.15 + (k % 2) * 0.21, 1.05 + (k // 2) * 0.21, 0.21),
                           [mat['sand'], mat['green']][k % 2], r, verts=16))
    for k in range(3):
        parts.append(S.cyl(f'tyre{k}', 0.15, 0.08, (0.55, 1.1, 0.12 + k * 0.08), rubber, r, verts=18))
    parts += B.flood(r, 'flood', (-1.3, 0.85, 0.9), mat)
    return parts


def model(r, mat):
    return B.pad(r, 3, mat) + _hangar(r, mat) + _crane(r, mat) + _yard(r, mat)


SHEETS = B.sheet('depot', 3, model, height=1.7)
