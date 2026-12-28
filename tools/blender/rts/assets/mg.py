"""The MG nest (doc 149): a ring of sandbags round a dug-in floor with ammo boxes (base, 2 × 2), and a heavy machine
gun on a tripod with a shield and an ammo belt that turns in 16 directions (mg_gun)."""
import math

from kit import build as B
from kit import shapes as S

SET = 'army'
PIVOT_Z = 0.3
R90 = math.radians(90)


def base(r, mat):
    parts = [S.cyl('floor', 0.62, 0.02, (0, 0, 0.01), mat['canvas'], r, verts=32, bevel=0.0)]
    for c in range(3):
        n = 13
        for i in range(n):
            a = (i + (c % 2) * 0.5) * 2 * math.pi / n
            if abs(math.sin(a) - 1.0) < 0.12:
                continue
            parts.append(S.sandbag(f'ring{c}_{i}', (math.cos(a) * 0.66, math.sin(a) * 0.66, 0.055 + c * 0.09),
                                   mat['canvas'], r, rot_z=a + R90, size=0.13))
    for k, (x, y) in enumerate(((-0.32, 0.36), (-0.12, 0.42), (0.3, 0.38))):
        parts.append(S.box(f'ammo{k}', (0.16, 0.1, 0.1), (x, y, 0.07), mat['green'], r, bevel=0.01,
                           rot=(0, 0, 0.3 * k)))
    parts.append(S.box('spent', (0.12, 0.08, 0.02), (0.15, -0.2, 0.03), mat['stencil'], r, bevel=0.0))
    return parts


def gun(r, mat):
    z = PIVOT_Z
    parts = []
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi / 2
        parts.append(S.pipe(f'leg{k}', [(0, 0, z - 0.04), (math.cos(a) * 0.26, math.sin(a) * 0.26 - 0.05, 0.02)],
                            0.014, mat['metal'], r))
    parts += [S.cyl('mount', 0.035, 0.08, (0, 0, z - 0.02), mat['metal'], r, verts=10),
              S.box('receiver', (0.09, 0.3, 0.1), (0, 0.02, z + 0.06), mat['metal'], r, bevel=0.01),
              S.cyl('barrel', 0.022, 0.42, (0, 0.38, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=10),
              S.cyl('jacket', 0.034, 0.2, (0, 0.26, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=12),
              S.cyl('muzzle', 0.032, 0.06, (0, 0.6, z + 0.07), mat['metal'], r, rot=(R90, 0, 0), verts=10),
              S.box('shield', (0.34, 0.025, 0.26), (0, 0.15, z + 0.08), mat['sand'], r, bevel=0.01,
                    rot=(math.radians(-8), 0, 0)),
              S.box('grips', (0.12, 0.05, 0.05), (0, -0.16, z + 0.05), mat['metal'], r, bevel=0.01),
              S.box('ammo_can', (0.1, 0.14, 0.09), (-0.11, 0.0, z + 0.03), mat['green'], r, bevel=0.01)]
    parts.append(S.pipe('belt', [(-0.11, 0.03, z + 0.08), (-0.07, 0.05, z + 0.11), (-0.04, 0.05, z + 0.08)], 0.012,
                        mat['stripes'], r))
    return parts


build, SHEETS = B.turret('mg', 2, base, gun, PIVOT_Z, 0.5, gun_ortho=2.2)
