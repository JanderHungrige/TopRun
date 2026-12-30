"""The acid stalk (doc 218): the Swarm's anti-air. A tall ribbed flesh stalk rising from a rooted bulb, bent a little
under the weight of the acid sac at its top, whose puckered mouth points at the sky; smaller sacs swell down its sides.
It spits acid at fliers up to eight cells off. 2 × 2."""
import math

from kit import creature as C
from kit import growth as G
from kit import shapes as S

SET = 'hive'
STALK = [(0.0, 0.0, 0.3), (0.02, -0.02, 0.62), (0.05, -0.02, 0.95), (0.09, 0.02, 1.22), (0.12, 0.06, 1.42)]


def _stalk(r, mat):
    parts = []
    for i in range(len(STALK) - 1):
        r0, r1 = 0.17 - i * 0.03, 0.15 - i * 0.03
        parts.append(C.cone(f'stalk{i}', STALK[i], STALK[i + 1], r0, r1, mat['flesh'] if i % 2 else mat['limb'], r,
                            verts=14))
        for k in range(4):
            a = k * math.pi / 2 + i * 0.4
            x, y, z = STALK[i]
            rad = r0 + 0.01
            parts.append(C.cone(f'stalk_rib{i}{k}', (x + math.cos(a) * rad, y + math.sin(a) * rad, z),
                                (x + math.cos(a) * (rad - 0.03), y + math.sin(a) * (rad - 0.03), z + 0.3), 0.025, 0.015,
                                mat['shell'], r, verts=6))
    for k, (i, a) in enumerate(((1, 0.6), (2, 2.9), (2, 4.6), (3, 1.4))):
        x, y, z = STALK[i]
        parts.append(C.shell(f'side_sac{k}', 0.08, (x + math.cos(a) * 0.12, y + math.sin(a) * 0.12, z + 0.1),
                             mat['membrane'], r, scale=(1, 1, 1.2), bumps=0.0, seg=12))
        parts.append(S.sphere(f'side_glow{k}', 0.045, (x + math.cos(a) * 0.13, y + math.sin(a) * 0.13, z + 0.1),
                              mat['glow'], r, seg=8))
    return parts


def _sac(r, mat):
    x, y, z = STALK[-1]
    top = z + 0.16
    parts = [C.shell('head', 0.22, (x, y, top), mat['membrane'], r, scale=(1.0, 1.0, 1.15), bumps=0.02, seg=20),
             S.sphere('head_glow', 0.17, (x, y, top), mat['glow'], r, scale=(1, 1, 1.1), seg=14),
             C.shell('head_cap', 0.12, (x, y, top + 0.2), mat['shell'], r, scale=(1.0, 1.0, 0.6), bumps=0.02, seg=14),
             S.sphere('mouth', 0.05, (x, y, top + 0.27), mat['mouth'], r, scale=(1, 1, 0.5), seg=10)]
    for k in range(6):
        a = k * math.pi / 3
        parts.append(C.cone(f'pucker{k}', (x + math.cos(a) * 0.08, y + math.sin(a) * 0.08, top + 0.24),
                            (x + math.cos(a) * 0.04, y + math.sin(a) * 0.04, top + 0.32), 0.02, 0.006, mat['bone'], r,
                            verts=6))
    return parts


def model(r, mat):
    parts = [C.shell('bulb', 0.42, (0, 0, 0.1), mat['resin'], r, scale=(1.0, 0.95, 0.6), bumps=0.06, seg=22),
             C.shell('collar', 0.24, (0, 0, 0.3), mat['shell'], r, scale=(1.0, 1.0, 0.5), bumps=0.03, seg=18)]
    parts += _stalk(r, mat) + _sac(r, mat)
    parts += G.ribs(r, mat, 6, 0.45, 0.4, prefix='srib')
    parts += G.roots(r, mat, 8, 0.4, 0.88, seed=13)
    parts += G.pores(r, mat, [(math.cos(a) * 0.3, math.sin(a) * 0.28, 0.24) for a in (0.5, 2.0, 3.6, 5.1)])
    return parts


SHEETS = G.sheet('stalk', 2, model, height=1.9, sisters=1)
