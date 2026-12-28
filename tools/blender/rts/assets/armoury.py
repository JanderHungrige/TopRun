"""The armoury (doc 148): a reinforced workshop with two armoured shutters, ammunition crates stacked outside, a rack
of test barrels, a jib crane on the roof and red warning lights. 2 × 2."""
import math

from kit import build as B
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def model(r, mat):
    parts = B.pad(r, 2, mat)
    parts.append(S.frustum('shop', (1.5, 1.2), (1.3, 0.95), 0.08, 0.85, (0, -0.15, 0), mat['paint'], r))
    parts.append(S.frustum('shop_roof', (1.3, 0.95), (1.25, 0.9), 0.85, 0.9, (0, -0.15, 0), mat['metal'], r,
                           bevel=0.01))
    y, tilt = S.on_slope(0.45, 0.325, 0.08, 0.85, 0.38)
    for k, x in enumerate((-0.35, 0.35)):
        parts.append(S.box(f'shutter{k}', (0.5, 0.04, 0.56), (x, y + 0.02, 0.38), mat['metal'], r, rot=(-tilt, 0, 0)))
        for i in range(6):
            parts.append(S.box(f'shutter{k}_slat{i}', (0.5, 0.02, 0.015), (x, y + 0.05 - i * 0.009, 0.14 + i * 0.09),
                               mat['metal'], r, rot=(-tilt, 0, 0), bevel=0.0))
        parts.append(S.cyl(f'warn{k}', 0.035, 0.05, (x, y - 0.1, 0.8), mat['red'], r, verts=10))
    parts.append(B.sign(r, 'ARM-1', (0, y + 0.1, 0.74), 0.09, mat, tilt=tilt))
    for k in range(5):
        parts.append(S.box(f'ammo{k}', (0.22, 0.14, 0.12), (-0.72 + (k % 3) * 0.0, 0.5 + (k % 3) * 0.16,
                                                            0.14 + (k // 3) * 0.12), mat['green'], r, bevel=0.012))
    for k in range(3):
        parts.append(S.cyl(f'barrel{k}', 0.035, 0.9, (0.62, 0.45 + k * 0.08, 0.2 + k * 0.01), mat['metal'], r,
                           rot=(0, R90, 0), verts=10))
    for k, x in enumerate((0.3, 0.9)):
        parts.append(S.box(f'rack{k}', (0.05, 0.3, 0.22), (x, 0.53, 0.15), mat['sand'], r))
    parts.append(S.cyl('jib_post', 0.05, 0.5, (0.45, -0.4, 1.15), mat['stripes'], r, verts=10))
    parts.append(S.box('jib_arm', (0.06, 0.8, 0.06), (0.45, 0.0, 1.38), mat['sand'], r, rot=(math.radians(10), 0, 0)))
    parts.append(S.cyl('jib_line', 0.006, 0.4, (0.45, 0.35, 1.25), mat['metal'], r, verts=6, bevel=0.0))
    return parts


SHEETS = B.sheet('armoury', 2, model, height=1.5)
