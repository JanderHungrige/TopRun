"""The tap (doc 150): a swollen bulb rooted into the fuel vent, its proboscis down into the crack and sacs pumping
along its sides. It stands on the vent, so the vent is not drawn under it. 2 × 2."""
import math

from kit import creature as C
from kit import growth as G
from kit import shapes as S

SET = 'hive'


def model(r, mat):
    parts = [C.shell('bulb', 0.52, (0.05, 0.1, 0.45), mat['resin'], r, scale=(1.0, 0.9, 1.05), bumps=0.06, seg=24),
             C.shell('cap', 0.32, (0.05, 0.12, 0.92), mat['shell'], r, scale=(1.0, 0.9, 0.6), bumps=0.04, seg=20),
             C.cone('proboscis_a', (0.05, -0.3, 0.35), (0.0, -0.55, 0.12), 0.1, 0.06, mat['limb'], r),
             C.cone('proboscis_b', (0.0, -0.55, 0.12), (-0.05, -0.62, -0.05), 0.06, 0.03, mat['limb'], r),
             S.sphere('drip', 0.08, (-0.04, -0.6, 0.02), mat['glow'], r, scale=(1.4, 1.2, 0.4), seg=10)]
    for k, (x, y) in enumerate(((-0.45, -0.05), (0.52, 0.0), (-0.2, 0.5), (0.35, 0.48))):
        parts.append(C.shell(f'sac{k}', 0.16, (x, y, 0.2), mat['flesh'], r, scale=(1, 1, 0.9), bumps=0.0, seg=14))
        parts.append(S.sphere(f'sac_glow{k}', 0.07, (x, y - 0.1, 0.24), mat['glow'], r, seg=10))
    parts += G.ribs(r, mat, 7, 0.55, 0.95, centre=(0.05, 0.1), prefix='trib')
    parts += G.roots(r, mat, 10, 0.5, 0.9, seed=9)
    parts += G.pores(r, mat, [(math.cos(a) * 0.4, math.sin(a) * 0.36 + 0.1, 0.7) for a in (0.4, 1.6, 2.8, 4.0)])
    return parts


SHEETS = G.sheet('tap', 2, model, height=1.2)
