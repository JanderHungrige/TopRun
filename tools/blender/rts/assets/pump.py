"""The pump (doc 148): a fuel pump jack over the vent, seen side-on. A concrete pad with a steel grating, an A-frame
carrying a walking beam (east–west) with a horse head and a crank with counterweights, two upright fuel tanks with
hazard bands, pipes and a red valve wheel. 2 × 2."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _jack(r, mat):
    """The beam runs along X so the camera sees the jack's profile; the head is at +X (west after the turn)."""
    parts = [S.box('grating', (1.3, 0.5, 0.04), (0.05, 0.1, 0.1), mat['metal'], r, bevel=0.005)]
    for side in (-1, 1):
        parts.append(S.box(f'aframe{side}', (0.06, 0.06, 0.82), (0.0, 0.1 + side * 0.12, 0.5), mat['metal'], r,
                           rot=(side * 0.2, 0, 0), bevel=0.008))
    parts.append(S.box('beam', (1.2, 0.1, 0.12), (0.05, 0.1, 0.92), mat['sand'], r, rot=(0, math.radians(8), 0)))
    horse = S.prism('horse', [(-0.1, -0.22), (0.12, -0.14), (0.16, 0.1), (0.02, 0.16), (-0.1, 0.12)], 0.12,
                    (0, 0, 0), mat['sand'], r, axis='Y')
    horse.location = (0.7, 0.1, 0.96)
    parts.append(horse)
    parts.append(S.cyl('rod', 0.012, 0.62, (0.82, 0.1, 0.48), mat['metal'], r, verts=6))
    parts.append(S.cyl('wellhead', 0.1, 0.22, (0.82, 0.1, 0.19), mat['metal'], r, verts=14))
    for side in (-1, 1):
        parts.append(S.box(f'crank{side}', (0.42, 0.05, 0.12), (-0.42, 0.1 + side * 0.17, 0.48), mat['metal'], r,
                           rot=(0, math.radians(-35), 0)))
        parts.append(S.box(f'weight{side}', (0.26, 0.08, 0.22), (-0.58, 0.1 + side * 0.17, 0.33), mat['stripes'], r,
                           rot=(0, math.radians(-35), 0)))
    parts.append(S.box('motor', (0.3, 0.3, 0.24), (-0.62, 0.1, 0.22), mat['green'], r, bevel=0.02))
    return parts


def _tanks(r, mat):
    parts = []
    for k, x in enumerate((-0.45, 0.35)):
        parts.append(S.cyl(f'tank{k}', 0.22, 0.6, (x, -0.55, 0.4), mat['sand'], r, verts=22))
        parts.append(S.sphere(f'tank_top{k}', 0.22, (x, -0.55, 0.7), mat['sand'], r, scale=(1, 1, 0.35)))
        parts.append(S.cyl(f'band{k}', 0.225, 0.06, (x, -0.55, 0.55), mat['stripes'], r, verts=22))
        parts.append(S.pipe(f'feed{k}', [(0.82, 0.1, 0.22), (0.82, -0.2, 0.15), (x, -0.25, 0.15), (x, -0.4, 0.25)],
                            0.028, mat['metal'], r))
    red = M.plain('valve_red', (0.5, 0.05, 0.03), rough=0.5)
    parts.append(S.cyl('valve', 0.08, 0.02, (0.55, -0.22, 0.3), red, r, rot=(R90, 0, 0), verts=16))
    parts.append(S.cyl('valve_stem', 0.015, 0.15, (0.55, -0.22, 0.22), mat['metal'], r, verts=6))
    return parts


def model(r, mat):
    parts = B.pad(r, 2, mat)
    for k, y in enumerate((-0.84, 0.84)):
        parts.append(S.box(f'edge{k}', (1.6, 0.05, 0.03), (0, y, 0.095), mat['stripes'], r, bevel=0.0))
    return parts + _jack(r, mat) + _tanks(r, mat) + [B.sign(r, 'FUEL', (-0.1, 0.85, 0.22), 0.08, mat)]


SHEETS = B.sheet('pump', 2, model, height=1.3)
