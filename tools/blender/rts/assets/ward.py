"""The ward (doc 218): a hexagonal plinth of hull with a glowing seam, three blades leaning in like a claw that holds a
burning orb between their points, a halo turning under the orb and three small fins at the plinth's corners. The
beam leaves from the orb. 2 × 2."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'
ORB_Z = 1.0


def _plinth(r, mat):
    parts = [S.cyl('plinth', 0.62, 0.26, (0, 0, 0.17), mat['hull'], r, verts=6, bevel=0.03),
             S.cyl('step', 0.46, 0.1, (0, 0, 0.35), mat['trim'], r, verts=6, bevel=0.02),
             L.torus('seam', 0.6, 0.012, (0, 0, 0.3), mat['glow'], r, seg=6, ring_seg=6)]
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi / 6
        parts.append(L.blade(f'fin{k}', 0.32, 0.06, 0.03, (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.3),
                             mat['trim'], r, rot=(0, math.radians(25), a), base=0.7))
    return parts


def _claw(r, mat):
    parts = []
    for k in range(3):
        a = k * 2 * math.pi / 3 - math.pi / 2
        x, y = math.cos(a) * 0.38, math.sin(a) * 0.38
        parts.append(L.blade(f'blade{k}', 0.95, 0.1, 0.05, (x, y, 0.38), mat['hull'], r,
                             rot=(0, math.radians(-17), a), base=0.8))
        parts.append(S.sphere(f'stud{k}', 0.03, (x * 0.8, y * 0.8, 0.62), mat['glow'], r, seg=8))
    parts.append(S.sphere('orb', 0.13, (0, 0, ORB_Z), mat['core'], r, seg=20))
    parts.append(S.sphere('orb_shell', 0.16, (0, 0, ORB_Z), mat['trim'], r, scale=(1, 1, 0.25), seg=16))
    parts.append(L.torus('ring', 0.24, 0.018, (0, 0, ORB_Z - 0.2), mat['trim'], r))
    parts.append(L.torus('ring_vein', 0.24, 0.008, (0, 0, ORB_Z - 0.19), mat['glow'], r, ring_seg=6))
    return parts


def model(r, mat):
    L.pad(r, 2.0, mat)
    return _plinth(r, mat) + _claw(r, mat)


SHEETS = L.hall_sheet('ward', 2, model, height=1.4, sisters=1)
