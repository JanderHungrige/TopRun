"""The scrapyard (doc 159): a crane over piled wrecks, a welder's blue-white glare, a scrap press thumping out
plates, heaps all round. 3 × 3."""
import math

from kit import scrap as W
from kit import shapes as S

SET = 'warpack'
R90 = math.radians(90)


def _crane(r, mat):
    x, y, h = -0.9, -0.75, 2.0
    parts = [S.box('crane', (0.14, 0.14, h), (x, y, h / 2), mat['iron'], r, bevel=0.01),
             S.box('crane_jib', (1.7, 0.1, 0.1), (x + 0.75, y, h - 0.05), mat['iron'], r, bevel=0.01),
             S.box('crane_weight', (0.3, 0.25, 0.25), (x - 0.2, y, h - 0.15), mat['rust'], r, bevel=0.02),
             S.cyl('crane_cable', 0.008, 0.9, (x + 1.4, y, h - 0.5), mat['metal'], r, verts=4),
             S.box('crane_load', (0.4, 0.3, 0.06), (x + 1.4, y, h - 0.98), mat['rust'], r, rot=(0.2, 0, 0.4), bevel=0.01)]
    for k in range(5):
        parts.append(S.box(f'crane_brace{k}', (0.02, 0.02, 0.4), (x, y + 0.075, 0.25 + k * 0.38), mat['metal'], r,
                           rot=(0, 0.8 if k % 2 else -0.8, 0), bevel=0.0))
    return parts


def _wrecks(r, mat):
    return [S.box('hulk', (0.95, 0.6, 0.32), (0.25, -0.35, 0.21), mat['rust'], r, rot=(0.1, -0.12, 0.3), bevel=0.05),
            S.cyl('hulk_turret', 0.26, 0.16, (0.4, -0.3, 0.45), mat['iron'], r, rot=(0.5, 0.2, 0), verts=16),
            S.cyl('hulk_gun', 0.04, 0.7, (0.6, 0.0, 0.42), mat['metal'], r, rot=(1.2, 0.3, 0), verts=8),
            S.sphere('weld', 0.07, (-0.15, -0.05, 0.3), mat['weld'], r, seg=8),
            S.sphere('sparks', 0.12, (-0.15, -0.05, 0.3), mat['fire'], r, scale=(1, 1, 0.3), seg=8)]


def _press(r, mat):
    x, y = 0.85, 0.75
    return [S.box('press_base', (0.55, 0.5, 0.3), (x, y, 0.2), mat['iron'], r, bevel=0.03),
            S.box('press_head', (0.45, 0.4, 0.2), (x, y, 0.75), mat['rust'], r, bevel=0.03),
            S.cyl('press_ram', 0.07, 0.4, (x, y, 0.5), mat['metal'], r, verts=10),
            S.box('press_mark', (0.3, 0.02, 0.06), (x, y + 0.26, 0.25), mat['bone'], r, bevel=0.0),
            S.box('press_out', (0.3, 0.3, 0.12), (x - 0.45, y + 0.05, 0.11), mat['iron'], r, rot=(0, 0, 0.3), bevel=0.01)]


def model(r, mat):
    parts = W.pad(r, 3, mat) + _crane(r, mat) + _wrecks(r, mat) + _press(r, mat)
    parts += W.junk(r, 'heap_a', (-0.7, 0.75), 0.4, 12, mat, seed=7) + W.junk(r, 'heap_b', (0.95, -0.95), 0.3, 8, mat, seed=8)
    parts += W.banner(r, 'flag', (1.15, 0.2), mat, 1.4)
    return parts


SHEETS = W.sheet('yard', 3, model, height=2.2)
