"""The brawl pit (doc 159): a ring of scrap plates round a dark trodden floor, a cage gate of iron bars in front,
banners at the back and a torch. 2 × 2."""
import math
import random

from kit import scrap as W
from kit import scrap_camp as T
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


def _tyre_ring(r, mat):
    """The other pit: a wall of tyres and stakes, bones over the way in."""
    rnd = random.Random(10)
    parts = [S.cyl('floor', 0.6, 0.02, (0, 0, 0.06), mat['dark'], r, verts=24)]
    for i in range(16):
        a = i * 2 * math.pi / 16
        if abs(a - math.pi / 2) < 0.4:
            continue
        x, y = math.cos(a) * 0.7, math.sin(a) * 0.7
        for k in range(rnd.choice((2, 3, 3, 4))):
            parts.append(S.cyl('tyre', 0.135, 0.09, (x + rnd.uniform(-0.02, 0.02), y + rnd.uniform(-0.02, 0.02), 0.1 + k * 0.09), mat['dark' if (i + k) % 5 else 'rust'], r, verts=18, bevel=0.02))
        if i % 2:
            parts.append(S.cyl('stake', 0.022, 0.62, (x * 1.18, y * 1.18, 0.34), mat['bone'], r, verts=8, r2=0.004, bevel=0.0, rot=(math.sin(a) * 0.35, -math.cos(a) * 0.35, 0)))
    return parts + [S.pipe('gate_rib', [(s * 0.3, 0.72, 0.05), (s * 0.34, 0.72, 0.45), (s * 0.06, 0.72, 0.78)], 0.032, mat['bone'], r) for s in (-1, 1)]


def model(r, mat, v):
    at = W.SUNK
    parts = _tyre_ring(r, mat) if v else _ring(r, mat) + _gate(r, mat)
    parts += W.banner(r, 'left', (-0.62, -0.58), mat, 1.3) + W.banner(r, 'right', (0.6, -0.62), mat, 1.1)
    if v:
        return parts + T.put(r, mat, T.fire_barrel, 0.72, 0.82, z=at) + T.put(r, mat, T.fire_barrel, -0.72, 0.8, z=at) + T.put(r, mat, T.rack, 0.02, -0.92, 0.1, 0.85, z=at) + T.put(r, mat, T.big_drum, -0.9, 0.1, 1.2, 0.7, z=at) + T.put(r, mat, T.totem, 0.0, 0.0, 0.1, 0.62, z=at, faces=2)
    return parts + T.put(r, mat, T.fire_barrel, 0.66, 0.72, z=at) + T.put(r, mat, T.totem, -0.7, 0.72, 0.3, 0.72, z=at, faces=2) + T.put(r, mat, T.bones, 0.12, 0.9, 0.5, z=at) + T.put(r, mat, T.cage, 0.92, 0.05, 1.4, 0.7, z=at) + T.put(r, mat, T.bones, 0.0, 0.1, 2.0, 0.8, z=at)


SHEETS = W.sheet('pit', 2, model, height=1.3)
