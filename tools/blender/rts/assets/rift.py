"""The rift (doc 166): two curved blades standing face to face round the swirl the game draws between them, a seam
of light on the ground. 2 × 2; it opens and closes in the game, its swirl is code."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    parts.append(L.torus('seam', 0.75, 0.02, (0, 0, 0.02), mat['glow'], r, seg=32, ring_seg=6))
    for side in (-1, 1):
        parts.append(L.crescent(f'blade{side}', 0.8, 0.16, 130, 0.06, (side * 0.5, 0, 0.76), mat['hull'], r,
                                rot=(math.radians(90), side * math.radians(90), 0)))
        parts.append(L.crescent(f'blade_vein{side}', 0.81, 0.02, 130, 0.065, (side * 0.5, 0, 0.76), mat['glow'], r,
                                rot=(math.radians(90), side * math.radians(90), 0)))
        parts.append(S.sphere(f'orb{side}', 0.05, (side * 0.55, 0, 1.5), mat['core'], r, seg=10))
    return parts


SHEETS = L.hall_sheet('rift', 2, model, height=1.6)
