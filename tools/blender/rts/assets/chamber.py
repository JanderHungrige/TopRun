"""The light chamber (doc 166): where lancers, seers and callers form. A tall shell split by a slit of light in
front, two curved horns at its sides, a small ring over its crown. 2 × 2."""
import math

from kit import lumen as L
from kit import shapes as S

SET = 'steward'


def model(r, mat):
    parts = []
    L.pad(r, 2.0, mat)
    for side in (-1, 1):
        parts.append(S.sphere(f'shell{side}', 0.62, (side * 0.17, 0, 0.4), mat['hull'], r, scale=(0.62, 1.0, 1.15), seg=24))
        parts.append(L.crescent(f'horn{side}', 0.6, 0.12, 120, 0.05, (side * 0.5, 0, 0.62), mat['trim'], r,
                                rot=(math.radians(90), side * math.radians(90), 0)))
    parts.append(S.box('slit', (0.08, 0.1, 0.95), (0, 0.42, 0.55), mat['glow'], r, bevel=0.02))
    parts.append(S.box('door', (0.3, 0.06, 0.6), (0, 0.5, 0.32), mat['trim'], r, bevel=0.02))
    parts.append(S.box('door_light', (0.2, 0.065, 0.45), (0, 0.505, 0.32), mat['glow'], r, bevel=0.01))
    ring = L.torus('ring', 0.2, 0.025, (0, 0, 1.2), mat['trim'], r)
    parts.append(ring)
    parts.append(S.sphere('orb', 0.07, (0, 0, 1.33), mat['core'], r, seg=12))
    return parts


SHEETS = L.hall_sheet('chamber', 2, model, height=1.4)
