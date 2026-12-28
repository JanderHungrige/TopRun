"""The lab (doc 148): a pale research dome on a ring base with a lit band of windows, a satellite dish and antennas,
coolant tanks with pipes, a small entry annex and cable runs. 2 × 2."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def model(r, mat):
    cool = M.light('lab_glow', (0.55, 0.95, 1.0), 5.0)
    parts = B.pad(r, 2, mat)
    parts.append(S.cyl('ring', 0.66, 0.3, (0, -0.05, 0.23), mat['conc'], r, verts=32))
    parts.append(S.cyl('band', 0.665, 0.08, (0, -0.05, 0.3), cool, r, verts=32))
    for i in range(12):
        a = i * math.pi / 6
        parts.append(S.box(f'mullion{i}', (0.03, 0.03, 0.1), (math.sin(a) * 0.67, -0.05 + math.cos(a) * 0.67, 0.3),
                           mat['metal'], r, rot=(0, 0, -a), bevel=0.0))
    parts.append(S.sphere('dome', 0.64, (0, -0.05, 0.38), mat['white'], r, scale=(1, 1, 0.78), seg=32))
    parts.append(S.cyl('dome_cap', 0.12, 0.06, (0, -0.05, 0.88), mat['metal'], r, verts=16))
    parts.append(S.frustum('annex', (0.38, 0.3), (0.32, 0.24), 0.08, 0.42, (0.0, 0.66, 0), mat['paint'], r))
    parts.append(S.box('annex_door', (0.16, 0.02, 0.26), (0.0, 0.81, 0.21), mat['metal'], r, bevel=0.004))
    parts.append(S.cyl('dish_mast', 0.03, 0.4, (0.55, -0.55, 0.3), mat['metal'], r, verts=8))
    parts.append(S.sphere('dish', 0.28, (0.55, -0.48, 0.58), mat['white'], r, scale=(1, 0.3, 1),
                          rot=(math.radians(-50), 0, 0.6)))
    parts.append(S.cyl('antenna1', 0.008, 0.7, (-0.25, -0.35, 1.15), mat['metal'], r, verts=6, bevel=0.0))
    parts.append(S.cyl('antenna2', 0.008, 0.5, (0.2, -0.45, 1.05), mat['metal'], r, verts=6, bevel=0.0))
    for k, y in enumerate((-0.5, -0.15)):
        parts.append(S.cyl(f'coolant{k}', 0.12, 0.5, (-0.78, y, 0.33), mat['sand'], r, verts=16))
        parts.append(S.pipe(f'cpipe{k}', [(-0.78, y, 0.55), (-0.6, y, 0.6), (-0.5, y + 0.1, 0.45)], 0.025,
                            mat['metal'], r))
    parts.append(B.sign(r, 'LAB', (0.0, 0.82, 0.5), 0.09, mat))
    return parts


SHEETS = B.sheet('lab', 2, model, height=1.5)
