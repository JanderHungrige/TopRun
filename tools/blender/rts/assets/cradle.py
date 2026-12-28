"""The cradle (doc 166): where skimmers and bulwarks form. Four curved arms rise from a wide plate and hold a great
orb of light between their points, a ring turning round it. 3 × 3."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    L.pad(r, 3.0, mat)
    parts.append(S.cyl('bowl', 0.9, 0.24, (0, 0, 0.16), mat['trim'], r, verts=24, r2=0.7, bevel=0.03))
    parts.append(S.cyl('bowl_light', 0.66, 0.02, (0, 0, 0.29), mat['glow'], r, verts=24))
    for k in range(4):
        a = 2 * math.pi * k / 4 + math.pi / 4
        parts.append(L.crescent(f'arm{k}', 0.75, 0.16, 110, 0.07, (math.cos(a) * 0.55, math.sin(a) * 0.55, 0.62),
                                mat['hull'], r, rot=(math.radians(90), 0, a + math.pi / 2)))
    parts.append(S.sphere('orb', 0.3, (0, 0, 0.82), mat['glow'], r, seg=24))
    parts.append(S.sphere('orb_core', 0.16, (0, 0, 0.82), mat['core'], r, seg=16))
    parts.append(L.torus('ring', 0.48, 0.03, (0, 0, 0.82), mat['trim'], r, rot=(math.radians(28), 0, 0)))
    return parts


SHEETS = L.hall_sheet('cradle', 3, model, height=1.3)
