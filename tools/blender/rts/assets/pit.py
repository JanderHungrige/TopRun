"""The brawl pit (doc 159): a ring of scrap plates round a dark trodden floor, a cage gate of iron bars in front,
banners at the back and a torch. 2 × 2."""
import math
import random

from kit import scrap as W
from kit import shapes as S

SET = 'warpack'


def _ring(r, mat):
    rnd = random.Random(9)
    parts = [S.cyl('floor', 0.62, 0.02, (0, 0, 0.06), mat['dark'], r, verts=24)]
    for i in range(14):
        a = i * 2 * math.pi / 14
        if abs(a - math.pi / 2) < 0.3:
            continue  # the gate
        parts.append(W.plate(r, f'ring{i}', (math.cos(a) * 0.68, math.sin(a) * 0.68, 0.04, a + math.pi / 2),
                             (0.3, 0.06, rnd.uniform(0.35, 0.55)), mat, rnd))
    return parts


def _gate(r, mat):
    parts = [S.box('gate_top', (0.48, 0.06, 0.06), (0, 0.7, 0.64), mat['iron'], r, bevel=0.01)]
    for k in range(5):
        parts.append(S.cyl(f'bar{k}', 0.02, 0.6, (-0.2 + k * 0.1, 0.7, 0.34), mat['metal'], r, verts=6))
    for k, x in enumerate((-0.26, 0.26)):
        parts.append(S.box(f'gate_post{k}', (0.08, 0.08, 0.7), (x, 0.7, 0.35), mat['iron'], r, bevel=0.01))
    return parts


def model(r, mat):
    parts = W.pad(r, 2, mat) + _ring(r, mat) + _gate(r, mat)
    parts += W.banner(r, 'left', (-0.6, -0.55), mat, 1.3) + W.banner(r, 'right', (0.55, -0.6), mat, 1.1)
    parts += W.fire(r, 'torch', (0.62, 0.55), mat, radius=0.1)
    return parts


SHEETS = W.sheet('pit', 2, model, height=1.3)
