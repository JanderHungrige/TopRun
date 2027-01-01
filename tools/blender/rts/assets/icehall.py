"""The ice hall (doc 276), 3 × 3: a long hall of hewn ice under pelts laid over a beast's ribs, a gate of two great tusk-like
ribs, cold light inside, a crown of splinters over the far end, snow banked against the walls. Its second look is round."""
import math

from kit import hewer_hall as W
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import shapes as S
from kit import twin

SET = 'hewer'


def _gate(r, mat, y, w=0.36, h=0.86):
    """The way in: a dark opening with cold light standing in it, a frame of blocks, two great ribs meeting over it."""
    parts = [S.box('door_dark', (w * 1.25, 0.06, h * 0.92), (0, y + 0.02, h * 0.46), mat['dark'], r, bevel=0.0), H.shard('door_light', h * 0.5, 0.06, (0.05, y + 0.07, 0), (0.1, 0, 1), mat['glow'], r, seed=6), H.shard('door_light_low', h * 0.3, 0.05, (-0.08, y + 0.07, 0), (-0.2, 0, 1), mat['glow'], r, seed=7)]
    for side in (-1, 1):
        for k in range(4):
            parts.append(H.block(f'jamb{side}{k}', (0.19, 0.24, 0.2), (side * (w * 0.5 + 0.13 - 0.018 * k), y + 0.05, 0.1 + k * 0.19), mat['ice'], r, seed=40 + k + side))
        parts.append(R.rib(f'tusk{side}', [(side * 0.66, y + 0.2, 0), (side * 0.7, y + 0.26, 0.45), (side * 0.52, y + 0.26, 0.95), (side * 0.2, y + 0.18, 1.28), (-side * 0.1, y + 0.12, 1.42)], 0.075, mat['bone'], r, r2=0.03))
        parts += R.wrap(f'tusk_cord{side}', (side * 0.7, y + 0.25, 0.42), (0, 0.05, 1), 0.085, mat['cord'], r, long=0.17)
    return parts + R.wrap('tusk_knot', (0, y + 0.14, 1.36), (1, 0, 0), 0.07, mat['cord'], r, long=0.15) + [H.block('lintel', (0.66, 0.22, 0.18), (0, y + 0.05, 0.88), mat['ice'], r, seed=61)]


def _crown(r, mat, y, z, n=9, spread=0.62, tall=0.75):
    parts = []
    for k in range(n):
        t = (k - (n - 1) / 2) / ((n - 1) / 2)
        parts.append(H.shard(f'crown{k}', tall * (1 - 0.45 * abs(t)) + 0.08 * (k % 2), 0.085, (t * spread, y + 0.05 * (k % 2), z - 0.25 * t * t), (t * 0.55, -0.35, 1), mat['ice'], r, seed=70 + k))
    return parts


def _long(r, mat):
    parts = W.wall(r, mat, [(s * 0.8, y) for s in (1,) for y in (-1.02, -0.77, -0.52, -0.27, -0.02, 0.23, 0.48, 0.66)], 3, seed=3)
    parts += W.wall(r, mat, [(-0.8, y) for y in (-1.02, -0.77, -0.52, -0.27, -0.02, 0.23, 0.48, 0.66)], 3, seed=13)
    parts += W.wall(r, mat, [(x, -1.06) for x in (-0.8, -0.53, -0.27, 0.0, 0.27, 0.53, 0.8)], 4, seed=23) + W.wall(r, mat, [(x, 0.68) for x in (-0.82, -0.56, -0.3)], 4, seed=33) + W.wall(r, mat, [(x, 0.68) for x in (0.3, 0.56, 0.82)], 4, seed=43)
    parts += W.thatch(r, mat, 'roof', 0.8, -1.05, 0.64, seed=5, rise=0.82, z=0.42, rows=8, each=13)
    for k, y in enumerate((-0.84, -0.46, -0.08, 0.3)):
        parts += W.rib(r, mat, f'rib{k}', 0.87, y, rise=0.84, z=0.42, lean=0.03 * (k % 2))
    parts += _gate(r, mat, 0.72) + _crown(r, mat, -1.0, 0.95)
    parts += W.drift(r, mat, 1.0, -0.35, 0.26, 0.62, 0.3, 1) + W.drift(r, mat, -1.02, -0.1, 0.24, 0.72, 0.34, 2) + W.drift(r, mat, 0.2, -1.22, 0.75, 0.2, 0.3, 3) + W.drift(r, mat, -0.86, 0.82, 0.25, 0.2, 0.2, 4)
    return parts + W.pole(r, mat, -1.0, 1.12, 1.35, 1, (0.03, 0.0)) + W.pole(r, mat, 1.04, 1.08, 1.2, 2, (-0.05, 0.02))


def _round(r, mat):
    """The old way of building one: a ring of blocks drawn in as it rises, a cap of pelts, ribs leaned against it all round."""
    ring = W.arc(1.0, 0.92, 22, start=W.R90 + 0.34, sweep=2 * math.pi - 0.68, centre=(0, -0.2))
    parts = W.wall(r, mat, ring, 5, seed=5, lean=0.035)
    parts += [H.fur('cap', (0.86, 0.8, 0.5), (0, -0.2, 0.78), mat['pelt'], r, n=460, length=0.3, r=0.055, seed=8, droop=1.3, keep=lambda x, y, z: z > -0.12)]
    for k in range(9):
        a = W.R90 + 0.75 + k * (2 * math.pi - 1.5) / 8
        c, s = math.cos(a), math.sin(a)
        parts.append(R.rib(f'stay{k}', [(c * 1.16, -0.2 + s * 1.06, 0), (c * 1.1, -0.2 + s * 1.0, 0.5), (c * 0.72, -0.2 + s * 0.66, 1.12), (c * 0.2, -0.2 + s * 0.2, 1.5)], 0.045, mat['bone'], r))
    parts += R.wrap('crown_cord', (0, -0.2, 1.42), (0, 0, 1), 0.23, mat['cord'], r, long=0.1) + _crown(r, mat, -0.2, 1.42, n=7, spread=0.2, tall=0.62)
    parts += _gate(r, mat, 0.72)
    parts += W.drift(r, mat, 1.12, -0.5, 0.26, 0.55, 0.28, 11) + W.drift(r, mat, -1.12, -0.1, 0.24, 0.55, 0.3, 12) + W.drift(r, mat, -0.2, -1.2, 0.8, 0.22, 0.26, 13)
    return parts + W.pole(r, mat, -1.02, 1.08, 1.3, 3, (0.05, 0.0)) + W.pole(r, mat, 1.0, 1.12, 1.25, 4, (-0.04, 0.0))


def model(r, mat, v):
    return (_long, _round)[v](r, mat)


SHEETS = W.sheet('icehall', 3, model, height=1.8, looks=2, sisters=1)
