"""The barracks (doc 148): a sandbagged half-round hut of corrugated steel with a front annex and door, a flag pole
with the army's flag, a target board, crates and lamps. 3 × 3."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _hut(r, mat, x, y, radius, length, name):
    parts = [S.cyl(name, radius, length, (x, y, 0.08), mat['paint'], r, rot=(R90, 0, 0), verts=28, bevel=0.01)]
    for i in range(int(length / 0.18) + 1):
        parts.append(S.cyl(f'{name}_rib{i}', radius + 0.012, 0.025, (x, y - length / 2 + 0.04 + i * 0.18, 0.08),
                           mat['metal'], r, rot=(R90, 0, 0), verts=28, bevel=0.0))
    return parts


def _front(r, mat):
    parts = [S.frustum('annex', (0.7, 0.5), (0.62, 0.42), 0.08, 0.6, (-0.15, 1.0, 0), mat['sand'], r),
             S.box('door', (0.26, 0.03, 0.4), (-0.15, 1.25, 0.28), mat['metal'], r, bevel=0.008),
             S.box('door_lamp', (0.1, 0.04, 0.05), (-0.15, 1.24, 0.53), mat['warm'], r, bevel=0.005)]
    for k, x in enumerate((-0.55, 0.25)):
        parts.append(S.box(f'win{k}', (0.16, 0.03, 0.12), (x, 0.79, 0.42), mat['warm'], r, bevel=0.0))
    parts += S.sandbag_row('bags_l', (-0.95, 1.2, 0), (0.15, 0, 0), 4, 0.1, mat['canvas'], r, size=0.1)
    parts += S.sandbag_row('bags_r', (0.25, 1.2, 0), (0.15, 0, 0), 5, 0.1, mat['canvas'], r, size=0.1)
    parts += S.sandbag_row('bags_r2', (0.32, 1.2, 0), (0.15, 0, 0), 4, 0.2, mat['canvas'], r, size=0.1)
    return parts


def _yard(r, mat):
    flag = M.plain('flag', (0.18, 0.22, 0.12), rough=0.9)
    emblem = M.plain('emblem', (0.75, 0.62, 0.2), rough=0.7)
    parts = [S.cyl('flag_pole', 0.02, 1.6, (1.15, 0.9, 0.88), mat['metal'], r, verts=8),
             S.box('flag_cloth', (0.42, 0.012, 0.26), (0.93, 0.9, 1.5), flag, r, rot=(0, 0, math.radians(-8))),
             S.cyl('flag_star', 0.07, 0.016, (0.93, 0.91, 1.5), emblem, r, rot=(R90, 0, 0), verts=5)]
    parts.append(S.box('target', (0.32, 0.04, 0.42), (1.12, -0.9, 0.4), mat['canvas'], r, bevel=0.01))
    parts.append(S.cyl('bull', 0.08, 0.05, (1.12, -0.87, 0.44), M.plain('red_ring', (0.5, 0.06, 0.04)), r,
                       rot=(R90, 0, 0), verts=16))
    for k in range(3):
        parts.append(S.box(f'crate{k}', (0.24, 0.2, 0.18), (-1.15 + (k % 2) * 0.26, -0.95, 0.17 + (k // 2) * 0.18),
                           mat['green'], r, bevel=0.015))
    parts += B.flood(r, 'flood_l', (-1.25, 1.25, 0.8), mat) + B.flood(r, 'flood_r', (1.3, -0.2, 0.8), mat)
    return parts


def model(r, mat):
    parts = B.pad(r, 3, mat) + _hut(r, mat, -0.15, -0.05, 0.72, 1.75, 'hut') + _hut(r, mat, 0.95, -0.2, 0.36, 1.1, 'shed')
    parts.append(S.cyl('hut_end', 0.72, 0.04, (-0.15, 0.82, 0.08), mat['metal'], r, rot=(R90, 0, 0), verts=28))
    parts.append(S.cyl('vent', 0.06, 0.25, (-0.15, -0.4, 0.88), mat['metal'], r, verts=12))
    parts.append(B.sign(r, 'BKS-2', (-0.15, 0.83, 0.62), 0.11, mat))
    return parts + _front(r, mat) + _yard(r, mat)


SHEETS = B.sheet('barracks', 3, model, height=1.7)
