"""The scrap redoubt (doc 218): a mound of trodden earth walled with leaning scrap plates and hide sacks, a heap of
slug shells, a brazier and a banner at the back (base, 2 × 2), and a squat slug cannon behind a riveted shield with
the family's three slash marks that turns in 16 directions (redoubt_gun)."""
import math
import random

from kit import scrap as W
from kit import shapes as S

SET = 'warpack'
TOP = 0.34
PIVOT_Z = TOP + 0.03
R90 = math.radians(90)


def _mound(r, mat):
    rnd = random.Random(21)
    parts = [S.frustum('mound', (1.5, 1.5), (1.08, 1.08), 0.04, TOP, (0, 0, 0), mat['earth'], r, bevel=0.04),
             S.cyl('floor', 0.46, 0.02, (0, 0, TOP + 0.01), mat['dark'], r, verts=24, bevel=0.0)]
    for i in range(12):
        a = i * 2 * math.pi / 12
        if abs(a - math.pi / 2) < 0.35:
            continue  # the gun's front is left open
        parts.append(W.plate(r, f'wall{i}', (math.cos(a) * 0.62, math.sin(a) * 0.62, TOP - 0.06, a + math.pi / 2),
                             (0.32, 0.05, rnd.uniform(0.18, 0.3)), mat, rnd, tilt=0.18))
    for k in range(7):
        x = -0.42 + k * 0.14
        parts.append(S.sandbag(f'sack{k}', (x, 0.76, 0.12 + (k % 2) * 0.02), mat['hide'], r, rot_z=0.1 * (k % 3),
                               size=0.09))
    return parts


def _stores(r, mat):
    parts = []
    for k in range(5):
        x, y = 0.52 + (k % 2) * 0.1, -0.5 + k * 0.07
        parts.append(S.cyl(f'slug{k}', 0.045, 0.2, (x, y, 0.14), mat['rust'], r, rot=(0, R90, 0.4), verts=10))
    parts.append(S.box('crate', (0.24, 0.18, 0.14), (-0.55, -0.45, 0.11), mat['iron'], r, bevel=0.01))
    parts += W.fire(r, 'brazier', (-0.6, 0.45), mat, radius=0.08)
    parts += W.banner(r, 'flag', (-0.15, -0.7), mat, 1.1)
    parts += W.junk(r, 'junk', (0.55, 0.35), 0.18, 5, mat, seed=4)
    return parts


def base(r, mat):
    return W.pad(r, 2, mat) + _mound(r, mat) + _stores(r, mat)


def _shield(r, mat, z):
    parts = [S.box('shield', (0.56, 0.05, 0.3), (0, 0.24, z + 0.2), mat['iron'], r, rot=(-0.25, 0, 0), bevel=0.01)]
    for side in (-1, 1):
        parts.append(S.box(f'wing{side}', (0.2, 0.04, 0.24), (side * 0.34, 0.16, z + 0.17), mat['rust'], r,
                           rot=(-0.2, 0, side * 0.5), bevel=0.01))
    for k in range(3):
        parts.append(S.box(f'mark{k}', (0.03, 0.01, 0.16), (-0.12 + k * 0.06, 0.275, z + 0.22), mat['bone'], r,
                           rot=(-0.25, 0.4, 0), bevel=0.0))
    for k, x in enumerate((-0.24, -0.08, 0.08, 0.24)):
        parts.append(S.sphere(f'rivet{k}', 0.014, (x, 0.272, z + 0.32), mat['metal'], r, seg=6))
    return parts


def gun(r, mat):
    z = PIVOT_Z
    elev = math.radians(6)
    parts = [S.cyl('ring', 0.32, 0.06, (0, 0, z + 0.03), mat['iron'], r, verts=20),
             S.box('breech', (0.26, 0.34, 0.2), (0, -0.08, z + 0.17), mat['rust'], r, bevel=0.03),
             S.cyl('barrel', 0.075, 0.78, (0, 0.6, z + 0.2), mat['iron'], r, rot=(R90 + elev, 0, 0), verts=14)]
    for k in range(3):
        parts.append(S.cyl(f'band{k}', 0.088, 0.04, (0, 0.38 + k * 0.17, z + 0.18 + k * 0.017), mat['rust'], r,
                           rot=(R90 + elev, 0, 0), verts=14))
    parts.append(S.box('brake', (0.2, 0.14, 0.14), (0, 1.0, z + 0.24), mat['metal'], r, bevel=0.02))
    parts.append(S.box('slot', (0.21, 0.04, 0.05), (0, 1.0, z + 0.24), mat['dark'], r, bevel=0.0))
    parts.append(S.box('weight', (0.3, 0.16, 0.16), (0, -0.32, z + 0.14), mat['iron'], r, bevel=0.02))
    parts.append(S.box('seat', (0.14, 0.12, 0.05), (0.22, -0.2, z + 0.2), mat['hide'], r, bevel=0.01))
    parts.append(S.sphere('lamp', 0.03, (-0.17, 0.12, z + 0.38), mat['eye'], r, seg=8))
    parts.append(S.pipe('lamp_post', [(-0.17, 0.12, z + 0.2), (-0.17, 0.12, z + 0.36)], 0.008, mat['metal'], r))
    parts.append(S.sphere('trophy', 0.05, (0.2, 0.22, z + 0.38), mat['bone'], r, scale=(1, 0.8, 0.8), seg=10))
    return parts + _shield(r, mat, z)


build, SHEETS = W.turret('redoubt', 2, base, gun, PIVOT_Z, 0.8, gun_ortho=2.8)
