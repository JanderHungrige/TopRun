"""The nest (doc 150): a cluster of egg pods round a split dome, veined membranes stretched between them and a glowing
slit down the dome. 2 × 2."""
import math

from kit import creature as C
from kit import growth as G
from kit import shapes as S

SET = 'hive'


def model(r, mat):
    parts = []
    for k, side in enumerate((-1, 1)):
        parts.append(C.shell(f'dome{k}', 0.48, (side * 0.13, 0.05, 0.12), mat['shell'], r, scale=(0.7, 1.0, 1.0),
                             bumps=0.05, seg=24))
    parts.append(S.sphere('slit', 0.42, (0, -0.02, 0.15), mat['glow'], r, scale=(0.12, 0.95, 0.95), seg=16))
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.4
        x, y = math.cos(a) * 0.68, math.sin(a) * 0.62
        parts.append(C.shell(f'pod{i}', 0.17, (x, y, 0.14), mat['membrane'], r, scale=(0.8, 0.8, 1.15), bumps=0.0,
                             seg=14))
        parts.append(S.sphere(f'pod_core{i}', 0.09, (x, y, 0.13), mat['glow'], r, seg=10))
        b = a + math.pi / 7
        parts.append(S.box(f'web{i}', (0.32, 0.01, 0.2), (math.cos(b) * 0.55, math.sin(b) * 0.5, 0.16),
                           mat['membrane'], r, rot=(0, 0, b + math.pi / 2), bevel=0.0))
    parts += G.ribs(r, mat, 6, 0.55, 0.62, prefix='nrib')
    parts += G.roots(r, mat, 8, 0.6, 0.92, seed=5)
    return parts


SHEETS = G.sheet('nest', 2, model, height=1.0)
