"""The hive (doc 150): a tall mound of ribbed chitin and resin with a glowing mouth facing south, three spires, pores
breathing green and roots over the ground. 3 × 3."""
import math

from kit import creature as C
from kit import growth as G
from kit import shapes as S

SET = 'hive'


def model(r, mat):
    parts = [C.shell('mound', 1.05, (0, 0.1, 0.15), mat['resin'], r, scale=(1.0, 0.92, 0.72), bumps=0.08, seg=28),
             C.shell('crown', 0.6, (0, 0.2, 0.75), mat['shell'], r, scale=(1.0, 0.9, 0.8), bumps=0.05, seg=24),
             S.sphere('mouth', 0.32, (0, -0.72, 0.32), mat['mouth'], r, scale=(1.0, 0.5, 0.7), seg=16),
             S.sphere('mouth_glow', 0.22, (0, -0.84, 0.3), mat['glow'], r, scale=(1.0, 0.3, 0.65), seg=12)]
    for k, a in enumerate((-0.5, 0.5)):
        parts.append(C.cone(f'lip{k}', (a * 0.6, -0.82, 0.05), (a * 0.35, -0.78, 0.62), 0.07, 0.03, mat['bone'], r))
    parts += G.ribs(r, mat, 9, 1.05, 1.25, centre=(0, 0.1))
    for k, (x, y, h) in enumerate(((-0.45, 0.35, 1.9), (0.1, 0.55, 2.3), (0.55, 0.25, 1.75))):
        parts.append(C.cone(f'spire{k}a', (x, y, 0.7), (x * 1.1, y * 1.05, h * 0.75), 0.16, 0.08, mat['limb'], r))
        parts.append(C.cone(f'spire{k}b', (x * 1.1, y * 1.05, h * 0.75), (x * 1.15, y * 1.1, h), 0.08, 0.015,
                            mat['bone'], r))
        parts.append(S.sphere(f'spire_eye{k}', 0.05, (x * 1.08, y * 1.02 - 0.08, h * 0.62), mat['glow'], r, seg=10))
    pts = [(math.cos(a) * 0.85, math.sin(a) * 0.8 + 0.1, 0.35 + 0.2 * math.sin(a * 3)) for a in
           (i * 0.7 + 0.3 for i in range(9))]
    parts += G.pores(r, mat, pts, size=0.05)
    parts += G.roots(r, mat, 12, 0.95, 1.35)
    return parts


SHEETS = G.sheet('hive', 3, model, height=2.3, sisters=1)
