"""The quarters (doc 148): two stacked habitat containers with lit windows, a stair up the side, air units and a
water tank on top, a laundry line and an antenna. 2 × 2."""
import math

from kit import build as B
from kit import shapes as S

SET = 'army'


def _container(r, mat, name, size, loc, paint):
    w, d, h = size
    x, y, z = loc
    parts = [S.box(name, size, (x, y, z + h / 2), paint, r, bevel=0.015)]
    for i in range(int(w / 0.1)):
        parts.append(S.box(f'{name}_rib{i}', (0.02, 0.012, h * 0.9), (x - w / 2 + 0.06 + i * 0.1, y + d / 2 + 0.004,
                                                                        z + h / 2), paint, r, bevel=0.0))
    for k in range(2):
        wx = x - w * 0.25 + k * w * 0.4
        parts.append(S.box(f'{name}_win{k}', (0.22, 0.02, 0.14), (wx, y + d / 2 + 0.012, z + h * 0.6), mat['warm'], r,
                           bevel=0.0))
        parts.append(S.box(f'{name}_frame{k}', (0.26, 0.015, 0.18), (wx, y + d / 2 + 0.006, z + h * 0.6),
                           mat['metal'], r, bevel=0.0))
    return parts


def model(r, mat):
    parts = B.pad(r, 2, mat)
    parts += _container(r, mat, 'lower', (1.6, 0.72, 0.55), (0, 0.32, 0.08), mat['green'])
    parts += _container(r, mat, 'upper', (1.4, 0.68, 0.5), (-0.1, -0.22, 0.08), mat['sand'])
    parts += _container(r, mat, 'top', (1.1, 0.62, 0.46), (0.05, -0.25, 0.58), mat['paint'])
    parts.append(S.box('door', (0.22, 0.02, 0.38), (0.55, 0.69, 0.28), mat['metal'], r, bevel=0.005))
    for i in range(6):
        parts.append(S.box(f'step{i}', (0.22, 0.12, 0.025), (0.78, 0.3 - i * 0.09, 0.12 + i * 0.09), mat['metal'], r,
                           bevel=0.0))
    parts.append(S.pipe('stair_rail', [(0.88, 0.36, 0.4), (0.88, -0.2, 0.95)], 0.01, mat['metal'], r))
    parts.append(S.cyl('water', 0.17, 0.34, (-0.32, -0.25, 1.21), mat['white'], r, verts=18))
    parts.append(S.box('ac', (0.28, 0.22, 0.16), (0.3, -0.3, 1.12), mat['metal'], r, bevel=0.015))
    parts.append(S.cyl('antenna', 0.008, 0.6, (0.45, -0.45, 1.34), mat['metal'], r, verts=6, bevel=0.0))
    for k, x in enumerate((-0.85, -0.35)):
        parts.append(S.cyl(f'line_pole{k}', 0.012, 0.5, (x, 0.8, 0.33), mat['metal'], r, verts=6))
    parts.append(S.pipe('line_rope', [(-0.85, 0.8, 0.55), (-0.35, 0.8, 0.55)], 0.004, mat['metal'], r))
    for k in range(3):
        parts.append(S.box(f'cloth{k}', (0.1, 0.01, 0.14), (-0.75 + k * 0.15, 0.8, 0.47), mat['canvas'], r, bevel=0.0,
                           rot=(0, 0, math.radians(k * 7))))
    return parts


SHEETS = B.sheet('quarters', 2, model, height=1.4)
