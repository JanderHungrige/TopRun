"""The scrapyard (doc 159): a crane over piled wrecks, a welder's blue-white glare, a scrap press thumping out
plates, heaps all round. 3 × 3."""
import math

from kit import scrap as W
from kit import scrap_camp as T
from kit import shapes as S
from kit import twin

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


def _wing_hulk(r, mat):
    """The other yard's catch: a glider on trestles, skinned down to its ribs."""
    parts = [S.cyl('fuse', 0.13, 1.25, (0.1, -0.3, 0.42), mat['rust'], r, rot=(0, R90, 0.25), verts=16), S.sphere('fuse_nose', 0.13, (0.7, -0.14, 0.42), mat['iron'], r, scale=(1.5, 1, 1), seg=14)]
    for i in range(7):
        parts.append(S.box('wing_rib', (0.03, 0.5, 0.03), (-0.35 + i * 0.13, 0.05 + i * 0.03, 0.5), mat['metal'], r, bevel=0.0, rot=(0.06, 0, 0.25)))
    parts += [S.box('wing', (0.85, 0.4, 0.03), (0.0, -0.68, 0.5), mat['rag'], r, bevel=0.0, rot=(-0.08, 0, 0.25)), S.pipe('wing_edge', [(-0.42, 0.26, 0.53), (0.5, 0.5, 0.53)], 0.018, mat['iron'], r), S.sphere('weld', 0.06, (0.32, 0.1, 0.52), mat['weld'], r, seg=8)]
    for x in (-0.25, 0.42):
        parts += [S.pipe('trestle', [(x, -0.5, 0.05), (x, -0.3, 0.32), (x, -0.08, 0.05)], 0.03, mat['iron'], r)]
    return parts


def model(r, mat, v):
    at, rnd = W.SUNK, twin.rng(331 + v)
    parts = _crane(r, mat) + (_wing_hulk(r, mat) if v else _wrecks(r, mat)) + _press(r, mat)
    parts += W.junk(r, 'heap_a', (-0.75, 0.8), 0.38, 16, mat, seed=7 + v) + W.junk(r, 'heap_b', (1.0, -0.95), 0.3, 10, mat, seed=8 + v) + W.banner(r, 'flag', (1.22, 0.2), mat, 1.4)
    parts += T.put(r, mat, T.fire_barrel, 0.22, 1.12, z=at) + T.put(r, mat, T.loot, -0.25, 1.18, 0.2, 0.9, z=at, piece=T.C.tyres) + T.put(r, mat, T.loot, 0.2, -1.12, 0.2, 0.9, z=at, piece=T.C.drums) + T.put(r, mat, T.totem, -1.2, 0.15, 0.4, 0.85, z=at)
    parts += T.ragline(r, mat, (-0.9, -0.75, 1.35), (1.22, 0.2, 1.05), rnd, 0.2) + T.put(r, mat, T.rack, -1.12, -0.35, R90, 0.8, z=at)
    if v:
        return parts + T.put(r, mat, T.yurt, -0.42, -1.05, 0.2, 0.72, z=at) + T.put(r, mat, T.throne, 0.72, 0.28, -0.4, 0.8, z=at)
    return parts + T.put(r, mat, T.loot, -0.3, 0.52, 0.9, 0.9, z=at, piece=T.C.jerrycans) + T.put(r, mat, T.cage, 0.62, -1.15, 0.2, 0.8, z=at)


SHEETS = W.sheet('yard', 3, model, height=2.2)
