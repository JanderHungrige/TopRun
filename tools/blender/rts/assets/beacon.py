"""The beacon (doc 166): the Stewards' main building. Three tall curved blades rise round a column of light from a
smooth plate, a ring and an orb float over their points, veins of light in the plate. 3 × 3."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    L.pad(r, 3.0, mat)
    parts.append(S.cyl('plinth', 0.8, 0.18, (0, 0, 0.14), mat['trim'], r, verts=6, bevel=0.03))
    parts.append(S.cyl('column', 0.11, 1.5, (0, 0, 0.95), mat['glow'], r, verts=12))
    parts.append(S.cyl('column_sheath', 0.2, 0.5, (0, 0, 0.45), mat['hull'], r, verts=12, r2=0.13))
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        x, y = math.cos(a) * 0.62, math.sin(a) * 0.62
        parts.append(L.blade(f'blade{k}', 2.0, 0.2, 0.07, (x, y, 0.2), mat['hull'], r,
                             rot=(-math.sin(a) * 0.22, math.cos(a) * 0.22, 0), base=0.7))
        parts.append(S.cyl(f'blade_vein{k}', 0.012, 1.1, (x * 0.82, y * 0.82, 0.85), mat['glow'], r,
                           rot=(-math.sin(a) * 0.22, math.cos(a) * 0.22, 0), verts=6))
        parts.append(L.blade(f'fin{k}', 0.5, 0.12, 0.04, (math.cos(a + 1.05) * 0.95, math.sin(a + 1.05) * 0.95, 0.06),
                             mat['trim'], r, rot=(-math.sin(a + 1.05) * 0.5, math.cos(a + 1.05) * 0.5, 0)))
    parts.append(L.torus('ring', 0.42, 0.035, (0, 0, 2.05), mat['trim'], r, rot=(math.radians(10), 0, 0)))
    parts.append(L.torus('ring_vein', 0.42, 0.014, (0, 0, 2.08), mat['glow'], r, rot=(math.radians(10), 0, 0)))
    parts.append(S.sphere('orb', 0.14, (0, 0, 2.3), mat['core'], r, seg=16))
    return parts


SHEETS = L.hall_sheet('beacon', 3, model, height=2.4, sisters=1)
