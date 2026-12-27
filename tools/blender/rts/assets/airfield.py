"""The airfield (doc 148): a landing pad with a painted circle and H, edge lights, a small control tower with a glass
cab, a fuel bowser, a windsock and sandbags. 3 × 3."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _pad(r, mat):
    paint = M.plain('pad_paint', (0.78, 0.74, 0.62), rough=0.8)
    parts = B.pad(r, 3, mat)
    parts.append(S.cyl('circle', 0.95, 0.012, (-0.15, 0.1, 0.085), paint, r, verts=48, bevel=0.0))
    parts.append(S.cyl('circle_in', 0.86, 0.014, (-0.15, 0.1, 0.086), mat['conc'], r, verts=48, bevel=0.0))
    for x in (-0.38, 0.08):
        parts.append(S.box(f'h_leg{x}', (0.1, 0.7, 0.01), (x, 0.1, 0.095), paint, r, bevel=0.0))
    parts.append(S.box('h_bar', (0.46, 0.1, 0.01), (-0.15, 0.1, 0.095), paint, r, bevel=0.0))
    for i in range(12):
        a = i * math.pi / 6
        parts.append(S.cyl(f'edge_lamp{i}', 0.03, 0.04, (-0.15 + math.cos(a) * 1.05, 0.1 + math.sin(a) * 1.05, 0.1),
                           mat['amber'], r, verts=8))
    return parts


def _tower(r, mat):
    x, y = 1.05, -1.0
    parts = []
    for dx in (-0.15, 0.15):
        for dy in (-0.15, 0.15):
            parts.append(S.box(f'leg{dx}{dy}', (0.04, 0.04, 0.8), (x + dx, y + dy, 0.48), mat['metal'], r))
    parts.append(S.box('cab_floor', (0.46, 0.46, 0.06), (x, y, 0.9), mat['paint'], r, bevel=0.01))
    parts.append(S.frustum('cab', (0.42, 0.42), (0.48, 0.48), 0.93, 1.15, (x, y, 0), mat['glass'], r, bevel=0.005))
    parts.append(S.frustum('cab_roof', (0.52, 0.52), (0.4, 0.4), 1.15, 1.22, (x, y, 0), mat['paint'], r))
    parts.append(S.cyl('tower_mast', 0.008, 0.4, (x, y, 1.42), mat['metal'], r, verts=6, bevel=0.0))
    parts.append(S.cyl('tower_lamp', 0.03, 0.04, (x, y, 1.64), mat['red'], r, verts=8))
    return parts


def _yard(r, mat):
    rubber = M.rubber()
    parts = [S.box('bowser_cab', (0.24, 0.26, 0.22), (-1.1, -0.62, 0.22), mat['paint'], r, bevel=0.02),
             S.cyl('bowser_tank', 0.15, 0.5, (-1.1, -0.95, 0.27), mat['sand'], r, rot=(R90, 0, 0), verts=18)]
    for k, y in enumerate((-0.62, -1.05)):
        for side in (-1, 1):
            parts.append(S.cyl(f'wheel{k}{side}', 0.07, 0.05, (-1.1 + side * 0.14, y, 0.11), rubber, r,
                               rot=(0, R90, 0), verts=12))
    orange = M.plain('sock', (0.8, 0.32, 0.06), rough=0.9)
    parts.append(S.cyl('sock_pole', 0.015, 0.9, (1.2, 0.9, 0.53), mat['metal'], r, verts=6))
    parts.append(S.cyl('sock_cloth', 0.06, 0.3, (1.05, 0.9, 0.95), orange, r, rot=(0, R90, 0), verts=12, r2=0.03))
    parts += S.sandbag_row('bags', (0.75, 1.25, 0), (0.15, 0, 0), 4, 0.1, mat['canvas'], r, size=0.1)
    return parts


def model(r, mat):
    return _pad(r, mat) + _tower(r, mat) + _yard(r, mat)


SHEETS = B.sheet('airfield', 3, model, height=1.6)
