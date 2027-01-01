"""The spear mast (doc 276), 2 × 2: a mast of two beasts' long bones stayed by red cords on a foot of ice blocks, high on it a
crow's nest of ice with a sheaf of spears pointing at the sky. Its second look is a lattice of ribs."""
import math

from kit import hewer_hall as W
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import shapes as S

SET = 'hewer'
NEST = 1.25


def _nest(r, mat, z, v):
    parts = [S.cyl('nest_floor', 0.34, 0.05, (0, 0, z), mat['wood'], r, verts=18)] + [H.block(f'nest{k}', (0.19, 0.11, 0.2), (math.cos(k * 0.785) * 0.31, math.sin(k * 0.785) * 0.31, z + 0.1), mat['ice'], r, seed=50 + k, rot=(0, 0, k * 0.785 + W.R90)) for k in range(8)]
    parts.append(H.fringe('nest_hem', H.ring(0.36, z - 0.01, 14), mat['pelt'], r, length=0.2, r=0.035, each=3, seed=7 + v))
    for k in range(9):
        a = k * 0.698
        foot, tip = (math.cos(a) * 0.08, math.sin(a) * 0.08, z + 0.05), (math.cos(a) * 0.34, math.sin(a) * 0.34 + 0.05, z + 0.66 + 0.05 * (k % 2))
        way = tuple(t - f for t, f in zip(tip, foot))
        parts += [R.beam(f'spear{k}', foot, tip, 0.016, mat['wood'], r, verts=6), H.shard(f'spear_ice{k}', 0.26, 0.032, tip, way, mat['ice'], r, seed=k)]
    return parts + [*R.wrap('sheaf', (0, 0.01, z + 0.2), (0, 0, 1), 0.13, mat['cord'], r, long=0.06)]


def _foot(r, mat, seed):
    parts = W.wall(r, mat, W.arc(0.4, 0.4, 9, start=0.2), 2, size=(0.17, 0.17), seed=seed) + [H.fur('foot_pelt', (0.34, 0.34, 0.16), (0, 0, 0.32), mat['pelt'], r, n=110, length=0.18, r=0.04, seed=seed, droop=1.3, keep=lambda x, y, z: z > -0.1)]
    return parts + W.drift(r, mat, 0.5, -0.34, 0.28, 0.22, 0.2, seed + 1) + W.drift(r, mat, -0.52, 0.16, 0.22, 0.3, 0.2, seed + 2)


def _stays(r, mat, n=5, z=NEST - 0.05):
    parts = []
    for k in range(n):
        a = 0.5 + k * 2 * math.pi / n
        c, s = math.cos(a), math.sin(a)
        parts += [R.beam(f'stay{k}', (c * 0.86, s * 0.84, 0.05), (c * 0.1, s * 0.1, z), 0.011, mat['cord'], r, verts=6), H.shard(f'peg{k}', 0.24, 0.05, (c * 0.86, s * 0.84, -0.02), (c * 0.5, s * 0.5, 1), mat['ice'], r, seed=90 + k)]
    return parts


def model(r, mat, v):
    if v:
        parts = [R.beam(f'leg{k}', (math.cos(k * 2.094 + 0.5) * 0.42, math.sin(k * 2.094 + 0.5) * 0.42, 0), (math.cos(k * 2.094 + 0.5) * 0.14, math.sin(k * 2.094 + 0.5) * 0.14, NEST), 0.055, mat['bone'], r, r2=0.04) for k in range(3)]
        for i, z in enumerate((0.45, 0.8)):
            k0 = 0.42 - 0.28 * z / NEST
            pts = [(math.cos(k * 2.094 + 0.5) * k0, math.sin(k * 2.094 + 0.5) * k0, z) for k in range(4)]
            parts += [R.beam(f'tie{i}{k}', a, b, 0.024, mat['bone'], r) for k, (a, b) in enumerate(zip(pts, pts[1:]))] + [S.cyl(f'tie_cord{i}{k}', 0.068, 0.07, p, mat['cord'], r, verts=10) for k, p in enumerate(pts[:3])]
        return parts + _foot(r, mat, 61) + _nest(r, mat, NEST, v)
    parts = [R.beam('mast_low', (0, 0, 0), (0.01, 0, 0.78), 0.085, mat['bone'], r, r2=0.07), R.beam('mast_high', (0.03, 0.02, 0.56), (0, 0, NEST + 0.02), 0.07, mat['bone'], r, r2=0.05), S.sphere('mast_knuckle', 0.11, (0.01, 0, 0.8), mat['bone'], r, scale=(1, 1, 0.8), seg=10)]
    parts += [S.cyl(f'mast_cord{k}', 0.11, 0.07, (0.015, 0.01, 0.58 + 0.11 * k), mat['cord'], r, verts=12) for k in range(2)]
    return parts + _foot(r, mat, 51) + _stays(r, mat) + _nest(r, mat, NEST, v)


SHEETS = W.sheet('spearmast', 2, model, height=1.8, looks=2, sisters=1)
