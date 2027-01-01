"""The ice sling (doc 276), 2 × 2: a ring of hewn blocks with a floor of planks, shot stacked inside it; on the floor turns a great
bow of two ribs on a trough, a block of ice in its cord (icesling_gun). Seen from the front, as it faces the commander."""
import math

from kit import hewer_hall as W
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import shapes as S

SET = 'hewer'
TOP = 0.22
PIVOT_Z = TOP + 0.03


def base(r, mat, v):
    sides = 15 if v else 17
    parts = [S.cyl('floor', 0.64, TOP, (0, 0, TOP / 2), mat['dark'], r, verts=24)] + [S.box(f'plank{k}', (2 * math.sqrt(max(0.02, 0.4 - (-0.55 + k * 0.122) ** 2)), 0.112, 0.03), (0.01 * (k % 3), -0.55 + k * 0.122, TOP + 0.005), mat['wood'], r, rot=(0, 0, 0.02 * (k % 2)), bevel=0.008) for k in range(10)]
    parts += W.wall(r, mat, W.arc(0.8, 0.76, sides, start=W.R90 + 0.3), 2, size=(0.17, 0.17), seed=14 + v * 20)
    parts += W.course(r, mat, W.arc(0.8, 0.76, sides, start=W.R90 + 0.3), 0.33, (0.16, 0.15), 9 + v, 'merlon', gaps=(0, 1, 2, 4, 6, 9, 12, sides - 1, sides - 2, sides - 3) if v else (0, 1, 2, 5, 8, 11, sides - 1, sides - 2, sides - 3))
    for k in range(5):
        a = (3.6, 0.5)[v] + k * 0.24
        parts.append(H.shard(f'thorn{k}', 0.34 + 0.06 * (k % 2), 0.05, (math.cos(a) * 0.86, math.sin(a) * 0.82, 0.04), (math.cos(a) * 0.9, math.sin(a) * 0.9, 0.8), mat['ice'], r, seed=80 + k))
    side = -1 if v else 1
    parts += W.drift(r, mat, side * 0.72, -0.62, 0.3, 0.24, 0.22, 41 + v) + W.drift(r, mat, -side * 0.84, 0.3, 0.16, 0.34, 0.2, 43 + v)
    return parts + W.pole(r, mat, -side * 0.72, -0.72, 0.95, 9 + v, (side * 0.04, 0.0))


def gun(r, mat):
    z = PIVOT_Z
    parts = [S.cyl('turntable', 0.3, 0.06, (0, 0, z + 0.03), mat['wood'], r, verts=22), R.beam('mount', (0, 0, z), (0, 0.02, z + 0.26), 0.09, mat['bone'], r, r2=0.07)]
    for side in (-1, 1):
        parts += [S.box(f'trough{side}', (0.05, 0.96, 0.09), (side * 0.1, 0.12, z + 0.33), mat['wood'], r, rot=(0.14, 0, 0), bevel=0.01),
                  R.rib(f'arm{side}', [(0, 0.56, z + 0.41), (side * 0.26, 0.62, z + 0.44), (side * 0.5, 0.5, z + 0.43), (side * 0.66, 0.26, z + 0.41)], 0.05, mat['bone'], r, r2=0.03),
                  R.beam(f'cord{side}', (side * 0.66, 0.26, z + 0.41), (side * 0.1, -0.08, z + 0.35), 0.014, mat['cord'], r, verts=6), S.cyl(f'arm_tip{side}', 0.055, 0.07, (side * 0.65, 0.28, z + 0.41), mat['cord'], r, rot=(W.R90, 0, 0), verts=10)]
    parts += [S.box('trough_floor', (0.2, 0.94, 0.03), (0, 0.12, z + 0.3), mat['wood'], r, rot=(0.14, 0, 0), bevel=0.0)] + R.wrap('bow_knot', (0, 0.57, z + 0.4), (1, 0, 0), 0.07, mat['cord'], r, long=0.15)
    return parts + [H.block('shot', (0.2, 0.2, 0.19), (0, -0.02, z + 0.43), mat['ice'], r, seed=3, rough=0.14), R.beam('winch', (-0.17, -0.3, z + 0.27), (0.17, -0.3, z + 0.27), 0.04, mat['iron'], r)]


build, SHEETS = W.turret('icesling', 2, base, gun, PIVOT_Z, 0.9, gun_ortho=2.3, stand=0.6)
