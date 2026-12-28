"""The shield spire (doc 166): a thin needle on three feet, a ring with studs floating round its upper third and
an orb of light at its eye; it spreads the glow and holds a shield field. 1 × 1."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    L.pad(r, 0.9, mat, z=0.03)
    for k in range(3):
        a = 2 * math.pi * k / 3
        parts.append(L.blade(f'foot{k}', 0.45, 0.06, 0.025, (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.02), mat['trim'], r,
                             rot=(-math.sin(a) * 0.7, math.cos(a) * 0.7, 0)))
    parts.append(L.blade('needle', 1.75, 0.09, 0.09, (0, 0, 0.05), mat['hull'], r, base=0.8))
    parts.append(S.cyl('needle_vein', 0.012, 1.1, (0, -0.05, 0.7), mat['glow'], r, verts=6))
    parts.append(S.sphere('orb', 0.08, (0, 0, 1.25), mat['core'], r, seg=14))
    parts.append(L.torus('ring', 0.26, 0.022, (0, 0, 1.25), mat['trim'], r, rot=(math.radians(14), 0, 0)))
    for k in range(3):
        a = 2 * math.pi * k / 3
        parts.append(S.sphere(f'ring_stud{k}', 0.03, (math.cos(a) * 0.26, math.sin(a) * 0.26, 1.25 + math.sin(a) * 0.06),
                              mat['glow'], r, seg=8))
    return parts


SHEETS = L.hall_sheet('spire', 1, model, height=1.9)
