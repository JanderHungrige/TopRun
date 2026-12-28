"""The renewal gate (doc 166): an arch of two leaning blades joined by a crescent, a back wall with four pod niches
(the game lights them as the pods fill) and a floor of light under the arch where the renewed step out. 2 × 2."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    L.pad(r, 2.0, mat)
    parts.append(S.box('wall', (1.4, 0.22, 0.9), (0, -0.45, 0.5), mat['hull'], r, bevel=0.05))
    for k in range(4):
        x = -0.48 + k * 0.32
        parts.append(S.sphere(f'niche{k}', 0.11, (x, -0.33, 0.62), mat['trim'], r, scale=(1, 0.5, 1.5), seg=14))
        parts.append(S.sphere(f'pod{k}', 0.07, (x, -0.3, 0.62), mat['hull'], r, scale=(1, 0.8, 1.5), seg=12))
    for side in (-1, 1):
        parts.append(L.blade(f'blade{side}', 1.3, 0.12, 0.06, (side * 0.7, 0.1, 0.05), mat['hull'], r,
                             rot=(0, side * math.radians(-22), 0), base=0.8))
    parts.append(L.crescent('crest', 0.45, 0.1, 150, 0.06, (0, 0.1, 1.15), mat['trim'], r,
                            rot=(math.radians(90), 0, 0)))
    parts.append(S.cyl('floor_light', 0.4, 0.02, (0, 0.2, 0.09), mat['glow'], r, verts=24))
    return parts


SHEETS = L.hall_sheet('renewal', 2, model, height=1.4)
