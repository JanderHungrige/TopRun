"""The cannon tower (doc 149): a concrete tower on a square plinth with vision slits, a ladder and a power cable
(base, 2 × 2), and a boxy cannon turret with a long barrel that turns in 16 directions (tower_gun)."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
TOP = 1.15
PIVOT_Z = TOP + 0.05
R90 = math.radians(90)


def base(r, mat):
    parts = [S.frustum('plinth', (1.72, 1.72), (1.6, 1.6), 0.0, 0.22, (0, 0, 0), mat['conc'], r),
             S.frustum('tower', (1.15, 1.15), (0.92, 0.92), 0.22, TOP, (0, 0, 0), mat['conc'], r, bevel=0.012),
             S.cyl('ring', 0.5, 0.06, (0, 0, TOP + 0.02), mat['metal'], r, verts=28)]
    y, tilt = S.on_slope(-0.575, -0.46, 0.22, TOP, 0.85)
    for k, x in enumerate((-0.25, 0.25)):
        parts.append(S.box(f'slit{k}', (0.22, 0.03, 0.05), (x, y - 0.005, 0.85), M.plain('slit', (0.02, 0.02, 0.02)), r,
                           rot=(tilt, 0, 0), bevel=0.0))
    parts.append(S.box('band', (1.0, 0.03, 0.06), (0, y - 0.01, 0.62), mat['stripes'], r, rot=(tilt, 0, 0)))
    for k in range(7):
        z = 0.3 + k * 0.12
        x = 0.58 - (z - 0.22) * 0.12 + 0.03
        parts.append(S.box(f'rung{k}', (0.02, 0.16, 0.015), (x, -0.2, z), mat['metal'], r, bevel=0.0))
    for dy in (-0.28, -0.12):
        parts.append(S.pipe(f'ladder{dy}', [(0.63, dy, 0.22), (0.53, dy, TOP)], 0.008, mat['metal'], r))
    parts.append(S.pipe('cable', [(-0.5, 0.3, 0.6), (-0.7, 0.45, 0.25), (-0.86, 0.6, 0.02)], 0.022, M.rubber(), r))
    parts.append(S.box('junction', (0.14, 0.1, 0.18), (-0.62, 0.0, 0.32), mat['green'], r, bevel=0.01))
    return parts


def gun(r, mat):
    z = PIVOT_Z
    return [S.frustum('turret', (0.62, 0.72), (0.5, 0.56), z, z + 0.26, (0, -0.04, 0), mat['paint'], r, shift_y=0.03),
            S.box('mantlet', (0.26, 0.1, 0.18), (0, 0.33, z + 0.13), mat['paint'], r, bevel=0.02),
            S.cyl('barrel', 0.035, 0.85, (0, 0.78, z + 0.14), mat['metal'], r, rot=(R90, 0, 0), verts=12),
            S.cyl('sleeve', 0.05, 0.22, (0, 0.46, z + 0.14), mat['metal'], r, rot=(R90, 0, 0), verts=12),
            S.box('brake', (0.1, 0.1, 0.06), (0, 1.2, z + 0.14), mat['metal'], r, bevel=0.01),
            S.cyl('hatch', 0.09, 0.03, (-0.1, -0.12, z + 0.27), mat['metal'], r, verts=14),
            S.box('sensor', (0.1, 0.12, 0.08), (0.17, 0.0, z + 0.3), mat['metal'], r, bevel=0.01),
            S.box('lens', (0.06, 0.01, 0.04), (0.17, 0.065, z + 0.3), mat['glass'], r, bevel=0.0),
            S.box('stowage', (0.5, 0.12, 0.1), (0, -0.33, z + 0.1), mat['green'], r, bevel=0.01)]


build, SHEETS = B.turret('tower', 2, base, gun, PIVOT_Z, 1.6, gun_ortho=3.4, gun_catcher=False)
