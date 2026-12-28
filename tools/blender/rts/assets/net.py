"""The camo net (doc 183): a net on poles over open ground that covers half to three quarters of its 3 × 3, in the four
shapes of `NET_SHAPES` (src/game/rts/camo-net.ts) — only the covered part hides units, so art and rule must agree:
  v0 the north two rows, its south edge held up on poles as an awning;
  v1 an L in the west: the north-west four cells and the west column;
  v2 the north-east, cut across from corner to corner, the cut edge on a rope between two poles;
  v3 an L in the east: the north two rows and the east column.
Held at spreader discs on the pole tops and by ropes along the open edges, the outer border hanging toward the
ground, guy ropes to pegs; garnish tufts all over. World y runs north (the game's rows run south): game row r is
world y 1.5 - r - 1 … 1.5 - r. Only whole frames: the net cannot be shot, so it is never damaged."""
import random

from kit import materials as M
from kit import nets as N
from kit import shapes as S

SET = 'army'
E = 1.12  # a corner pole in from the footprint's edge
O = 1.42  # the net's outer edge
RECT = (-O, -O, O, O)
NORTH = (-O, -0.5, O, O)  # the north two rows

# Per shape: the convex pieces [(rect, cuts)], the poles (x, y, height), the ropes between poles (index pairs) and
# which poles get a guy rope (with its outward direction).
SHAPES = [
    ([(NORTH, ())],
     [(-E, E, 0.5), (E, E, 0.5), (E, -0.42, 0.6), (-E, -0.42, 0.6), (0.0, 0.45, 0.8)],
     [(2, 3), (1, 2), (3, 0)], {0: (-1, 1), 1: (1, 1), 2: (1, -1), 3: (-1, -1)}),
    ([((-O, -0.5, 0.5, O), ()), ((-O, -O, -0.5, O), ())],
     [(-E, E, 0.5), (0.4, E, 0.5), (0.4, -0.42, 0.55), (-0.62, -0.42, 0.55), (-0.62, -E, 0.45), (-E, -E, 0.45),
      (-0.5, 0.45, 0.78)],
     [(1, 2), (2, 3), (3, 4), (4, 5)], {0: (-1, 1), 1: (1, 1), 2: (1, -1), 4: (1, -1), 5: (-1, -1)}),
    ([(RECT, [((-1.5, 1.2), (1.2, -1.5))])],
     [(E, E, 0.55), (-0.95, 1.05, 0.5), (1.05, -0.95, 0.5), (0.45, 0.45, 0.8)],
     [(1, 2)], {0: (1, 1), 1: (-1, 1), 2: (1, -1)}),
    ([(NORTH, ()), ((0.5, -O, O, O), ())],
     [(-E, E, 0.5), (E, E, 0.55), (E, -E, 0.45), (0.62, -E, 0.45), (0.62, -0.42, 0.55), (-E, -0.42, 0.55),
      (0.15, 0.45, 0.8)],
     [(3, 4), (4, 5), (2, 3), (5, 0)], {0: (-1, 1), 1: (1, 1), 2: (1, -1), 3: (-1, -1), 5: (-1, -1)}),
]


def model(r, look):
    rnd = random.Random(183 + look * 31)
    parts, poles, ropes, guys = SHAPES[look]
    wood = M.plain('net_pole', (0.3, 0.22, 0.13), rough=0.85, noise=0.3)
    cord = M.plain('net_rope', (0.42, 0.36, 0.25), rough=0.9, noise=0.2)
    pins = []
    for k, (x, y, h) in enumerate(poles):
        N.pole(f'pole{k}', x, y, h, r, wood)
        pins += N.spreader(x, y, h + 0.01)
    for a, b in ropes:
        pins += N.rope_line(poles[a], poles[b])
    for k, (dx, dy) in guys.items():
        x, y, h = poles[k]
        N.rope(f'guy{k}', (x, y, h), (x + dx * 0.3, y + dy * 0.3, 0.0), r, cord)
    holes = [(rnd.uniform(-0.8, 0.2), rnd.uniform(0.0, 0.8), 0.07)] if look in (1, 3) else []
    N.net('net', r, RECT, rnd, pins=pins, iters=1500, sag=0.0006, holes=holes, tufts=5200, parts=parts)
    return []


def _item(look):
    def run():
        r = S.root('net')
        M.set_reference(r)
        model(r, look)
        return (0.0, 0.0, 0.3), 3 + 0.8 * 0.9 + 0.4
    return run


SHEETS = [{'name': 'net', 'alpha_q': 60, 'items': [('done' + (f'_v{v}' if v else ''), _item(v)) for v in range(4)]}]
