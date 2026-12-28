"""The generator (doc 148): a squat reactor housing on a pad, its amber core glowing through a round front window,
cooling fins and vent stacks on the roof, a lying coolant tank, cables to junction boxes, a striped hatch. 2 × 2."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _housing(r, mat):
    parts = [S.frustum('housing', (1.25, 1.05), (0.95, 0.72), 0.08, 0.78, (0, -0.05, 0), mat['paint'], r),
             S.frustum('roof', (0.95, 0.72), (0.9, 0.66), 0.78, 0.83, (0, -0.05, 0), mat['metal'], r, bevel=0.01)]
    y, tilt = S.on_slope(0.475, 0.31, 0.08, 0.78, 0.45)
    core = M.light('core', (1.0, 0.38, 0.02), 2.2)
    parts.append(S.cyl('core_rim', 0.22, 0.05, (0, y + 0.01, 0.45), mat['metal'], r, rot=(R90 - tilt, 0, 0), verts=24))
    parts.append(S.cyl('core', 0.17, 0.05, (0, y + 0.025, 0.45), core, r, rot=(R90 - tilt, 0, 0), verts=24))
    for i in range(4):
        a = i * math.pi / 4
        parts.append(S.box(f'grate{i}', (0.36, 0.015, 0.02), (0, y + 0.05, 0.45), mat['metal'], r,
                           rot=(R90 - tilt + R90, a, 0), bevel=0.0))
    parts.append(S.box('hatch', (0.36, 0.03, 0.2), (0.38, 0.56, 0.2), mat['stripes'], r, rot=(-tilt, 0, 0)))
    return parts


def _roof(r, mat):
    parts = []
    for i in range(7):
        parts.append(S.box(f'fin{i}', (0.025, 0.4, 0.2), (-0.3 + i * 0.1, -0.15, 0.93), mat['metal'], r, bevel=0.003))
    for k, x in enumerate((-0.3, 0.3)):
        parts.append(S.cyl(f'stack{k}', 0.07, 0.3, (x, 0.18, 0.98), mat['metal'], r, verts=14))
        parts.append(S.cyl(f'stack_cap{k}', 0.09, 0.03, (x, 0.18, 1.14), mat['metal'], r, verts=14))
    parts.append(S.cyl('beacon_lamp', 0.04, 0.06, (0.38, -0.25, 0.88), mat['amber'], r, verts=10))
    return parts


def _yard(r, mat):
    parts = [S.cyl('coolant', 0.18, 0.8, (-0.72, -0.25, 0.27), mat['sand'], r, rot=(R90, 0, 0), verts=20)]
    for y in (-0.55, 0.05):
        parts.append(S.box(f'cradle{y}', (0.3, 0.05, 0.14), (-0.72, y, 0.12), mat['metal'], r))
    for k, x in enumerate((-0.68, 0.68)):
        parts.append(S.box(f'junction{k}', (0.22, 0.16, 0.28), (x, 0.62, 0.22), mat['green'], r, bevel=0.015))
        parts.append(S.pipe(f'cable{k}', [(x * 0.5, 0.3, 0.2), (x * 0.8, 0.5, 0.1), (x, 0.62, 0.1)], 0.025,
                            M.rubber(), r))
    parts.append(S.pipe('coolant_pipe', [(-0.72, 0.15, 0.27), (-0.6, 0.25, 0.27), (-0.5, 0.25, 0.4)], 0.03,
                        mat['metal'], r))
    parts.append(B.sign(r, 'PWR-3', (-0.2, 0.43, 0.28), 0.09, mat, tilt=0.4))
    return parts


def model(r, mat):
    return B.pad(r, 2, mat) + _housing(r, mat) + _roof(r, mat) + _yard(r, mat)


SHEETS = B.sheet('generator', 2, model, height=1.2)
