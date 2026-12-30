"""The corona (doc 218): a round foot of hull, a slender stem of stacked collars and three halos of falling size that
turn round it, and at the top a crown of five blades round a burning core that throws its chain of light at fliers.
2 × 2."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'
CROWN_Z = 1.3


def _stem(r, mat):
    parts = [S.cyl('foot', 0.5, 0.18, (0, 0, 0.13), mat['hull'], r, verts=10, bevel=0.03),
             S.cyl('foot_trim', 0.36, 0.06, (0, 0, 0.25), mat['trim'], r, verts=10, bevel=0.01),
             S.cyl('stem', 0.07, CROWN_Z - 0.2, (0, 0, 0.2 + (CROWN_Z - 0.2) / 2), mat['hull'], r, verts=12,
                   r2=0.04)]
    for k in range(4):
        z = 0.42 + k * 0.22
        parts.append(S.cyl(f'collar{k}', 0.1 - k * 0.012, 0.04, (0, 0, z), mat['trim'], r, verts=12, bevel=0.01))
    for k, (radius, z, tilt) in enumerate(((0.42, 0.5, 8), (0.32, 0.8, -10), (0.22, 1.06, 6))):
        rot = (math.radians(tilt), 0, k * 0.7)
        parts.append(L.torus(f'ring{k}', radius, 0.016, (0, 0, z), mat['trim'], r, rot=rot))
        parts.append(L.torus(f'ring_vein{k}', radius, 0.007, (0, 0, z + 0.012), mat['glow'], r, rot=rot, ring_seg=6))
        a = k * 2.1
        parts.append(S.sphere(f'stud{k}', 0.024, (math.cos(a) * radius, math.sin(a) * radius, z), mat['glow'], r,
                              seg=8))
    return parts


def _crown(r, mat):
    parts = [S.sphere('core', 0.1, (0, 0, CROWN_Z), mat['core'], r, seg=18),
             S.cyl('cup', 0.14, 0.06, (0, 0, CROWN_Z - 0.1), mat['trim'], r, verts=10, bevel=0.01, r2=0.08)]
    for k in range(5):
        a = k * 2 * math.pi / 5
        parts.append(L.blade(f'blade{k}', 0.34, 0.05, 0.025, (math.cos(a) * 0.1, math.sin(a) * 0.1, CROWN_Z - 0.08),
                             mat['hull'], r, rot=(0, math.radians(32), a), base=0.7))
    return parts


def model(r, mat):
    L.pad(r, 2.0, mat)
    return _stem(r, mat) + _crown(r, mat)


SHEETS = L.hall_sheet('corona', 2, model, height=1.6, sisters=1)
