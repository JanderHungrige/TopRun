"""The flak gun (doc 149): an octagonal concrete platform with a railing, steps and ammo racks (base, 2 × 2), and an
open mount with twin rapid-fire barrels, two seats and sights that turns in 16 directions (flak_gun)."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
TOP = 0.26
PIVOT_Z = TOP + 0.02
R90 = math.radians(90)


def base(r, mat):
    oct_ = [(math.cos(a) * 0.82, math.sin(a) * 0.82) for a in (i * math.pi / 4 + math.pi / 8 for i in range(8))]
    parts = [S.cyl('platform', 0.88, TOP, (0, 0, TOP / 2), mat['conc'], r, verts=8, bevel=0.015,
                   rot=(0, 0, math.pi / 8)),
             S.cyl('deck', 0.5, 0.02, (0, 0, TOP + 0.01), mat['metal'], r, verts=24, bevel=0.0)]
    parts += S.railing('rail', oct_[2:] + oct_[:1], TOP, mat['metal'], r, step=0.35, height=0.16)
    for k in range(3):
        parts.append(S.box(f'step{k}', (0.36, 0.1, 0.08), (0.0, -0.92 - k * 0.0, 0.05 + k * 0.08 - 0.0), mat['conc'],
                           r, bevel=0.005))
    tip = M.plain('shell_tip', (0.55, 0.45, 0.1), metal=0.6)
    for side in (-1, 1):
        parts.append(S.box(f'rack{side}', (0.12, 0.34, 0.16), (side * 0.6, 0.12, TOP + 0.08), mat['green'], r,
                           bevel=0.01))
        for i in range(4):
            parts.append(S.cyl(f'shell{side}{i}', 0.018, 0.06, (side * 0.6, 0.0 + i * 0.08, TOP + 0.19), tip, r,
                               verts=8, bevel=0.0))
    return parts


def gun(r, mat):
    z = PIVOT_Z
    elev = math.radians(25)
    parts = [S.cyl('ring', 0.3, 0.06, (0, 0, z + 0.03), mat['metal'], r, verts=24),
             S.box('cradle', (0.24, 0.3, 0.2), (0, 0.04, z + 0.22), mat['paint'], r, bevel=0.02, rot=(elev, 0, 0))]
    for side in (-1, 1):
        x = side * 0.09
        parts.append(S.cyl(f'barrel{side}', 0.022, 0.7, (x, 0.42, z + 0.4), mat['metal'], r, rot=(R90 + elev, 0, 0),
                           verts=10))
        parts.append(S.cyl(f'flash{side}', 0.032, 0.08, (x, 0.74, z + 0.55), mat['metal'], r, rot=(R90 + elev, 0, 0),
                           verts=10))
        parts.append(S.box(f'seat{side}', (0.12, 0.12, 0.04), (side * 0.24, -0.16, z + 0.18), mat['canvas'], r,
                           bevel=0.01))
        parts.append(S.cyl(f'seat_post{side}', 0.015, 0.14, (side * 0.24, -0.16, z + 0.09), mat['metal'], r, verts=6))
        parts.append(S.cyl(f'drum{side}', 0.07, 0.06, (side * 0.18, 0.06, z + 0.3), mat['green'], r,
                           rot=(0, R90, 0), verts=14))
    parts.append(S.cyl('sight_ring', 0.06, 0.008, (0, 0.05, z + 0.48), mat['metal'], r, rot=(R90 + elev, 0, 0),
                       verts=16, bevel=0.0))
    parts.append(S.pipe('sight_post', [(0, -0.02, z + 0.3), (0, 0.04, z + 0.46)], 0.008, mat['metal'], r))
    return parts


build, SHEETS = B.turret('flak', 2, base, gun, PIVOT_Z, 0.9, gun_ortho=3.0)
