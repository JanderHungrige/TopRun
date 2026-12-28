"""The camo net (doc 183): a 3 × 3 net on poles over open ground, held at spreader discs on the pole tops and by ropes
along its edges, its border hanging down toward the ground, guy ropes to pegs; garnish tufts all over. Four shapes —
v0 a square tent on a centre pole, v1 a ridge on two poles, v2 a lean-to high at the north, v3 a slumped one with a
corner on the ground — picked by the cell (doc 180). Only whole frames: the net cannot be shot, so it is never
damaged; a site draws the whole frame as a blueprint."""
import random

from kit import build as B
from kit import materials as M
from kit import nets as N
from kit import shapes as S

SET = 'army'
EDGE = 1.12
RECT = (-1.42, -1.42, 1.42, 1.42)

# Per shape: the poles (x, y, height); the ropes along the edges between them (pole index pairs).
SHAPES = [
    ([(-EDGE, -EDGE, 0.45), (EDGE, -EDGE, 0.45), (EDGE, EDGE, 0.5), (-EDGE, EDGE, 0.5), (0.0, 0.05, 0.78)],
     [(0, 1), (1, 2), (2, 3), (3, 0)]),
    ([(-EDGE, -EDGE, 0.42), (EDGE, -EDGE, 0.42), (EDGE, EDGE, 0.45), (-EDGE, EDGE, 0.45), (-0.55, 0.0, 0.75),
      (0.55, 0.0, 0.75)], [(0, 1), (2, 3), (4, 5)]),
    ([(-EDGE, -EDGE, 0.38), (EDGE, -EDGE, 0.38), (EDGE, EDGE, 0.72), (-EDGE, EDGE, 0.72), (0.0, 0.2, 0.66)],
     [(0, 1), (1, 2), (2, 3), (3, 0)]),
    ([(-EDGE, -EDGE, 0.46), (EDGE, EDGE, 0.55), (-EDGE, EDGE, 0.5), (0.2, -0.1, 0.72)],
     [(0, 2), (2, 1)]),
]


def model(r, look):
    rnd = random.Random(183 + look * 31)
    poles, ropes = SHAPES[look]
    wood = M.plain('net_pole', (0.3, 0.22, 0.13), rough=0.85, noise=0.3)
    cord = M.plain('net_rope', (0.42, 0.36, 0.25), rough=0.9, noise=0.2)
    pins = []
    for k, (x, y, h) in enumerate(poles):
        N.pole(f'pole{k}', x, y, h, r, wood)
        pins += N.spreader(x, y, h + 0.01)
    for a, b in ropes:
        pins += N.rope_line(poles[a], poles[b])
    for k, (x, y, h) in enumerate(poles[:4]):
        out = (1.0 if x > 0 else -1.0, 1.0 if y > 0 else -1.0)
        N.rope(f'guy{k}', (x, y, h), (x + out[0] * 0.3, y + out[1] * 0.3, 0.0), r, cord)
    holes = [(rnd.uniform(-0.8, 0.8), rnd.uniform(-0.8, 0.8), 0.07)] if look in (1, 3) else []
    N.net('net', r, RECT, rnd, pins=pins, iters=1500, sag=0.0006, holes=holes, tufts=7000)
    return []


def _item(look):
    def run():
        r = S.root('net')
        M.set_reference(r)
        model(r, look)
        return (0.0, 0.0, 0.3), 3 + 0.8 * 0.9 + 0.4
    return run


SHEETS = [{'name': 'net', 'alpha_q': 60, 'items': [('done' + (f'_v{v}' if v else ''), _item(v)) for v in range(4)]}]
