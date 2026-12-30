"""What lies and stands around a sister building (doc 250). The building's own loose things are left out (`twin.clears`)
and others are dealt from one deck: the two sisters share no piece, so their surroundings tell them apart at a glance
while walls, roof and outline stay the same. Nothing is put where something stands already."""
import math
import random

import bpy
from mathutils import Vector

from kit import camp as C
from kit import camp_life as L
from kit import twin

CELL = 0.05  # of the ground plan that remembers what is taken
AIR = 0.32  # what hangs higher than this leaves the ground free
FLAT = 0.06  # and what lies flatter may have something standing on it, but for a duckboard and a landing pad
BARE = ('duck', 'plank', 'paint', 'edge')
DOORSTEP = 0.34  # kept free before every door
OVER = 0.14  # how far things may stand beyond the plot

# Piece, the radius it needs, its size, its options.
LARGE = [(C.crates, 0.27, 0.9, {'n': 4}), (C.crates, 0.27, 0.85, {'n': 5}), (C.drums, 0.27, 0.85, {'n': 5}), (C.sacks, 0.24, 0.95, {}), (C.tarp_load, 0.26, 0.9, {}),
         (C.tyres, 0.22, 0.95, {'n': 3}), (C.cable_drum, 0.21, 0.95, {}), (C.cable_drum, 0.21, 0.9, {'lying': False}), (C.water_butt, 0.23, 0.85, {}),
         (L.timber, 0.27, 0.75, {}), (L.pipes, 0.29, 0.7, {}), (L.bench, 0.26, 0.9, {}), (L.table, 0.3, 0.8, {}), (L.fire, 0.29, 0.8, {}),
         (L.barrow, 0.25, 0.95, {}), (L.scrap, 0.24, 1.0, {'n': 12}), (L.washing, 0.28, 0.75, {'length': 0.7}), (L.tools, 0.21, 1.0, {})]
SMALL = [(C.crate_open, 0.18, 0.85, {}), (C.parcels, 0.18, 0.95, {}), (C.jerrycans, 0.17, 0.95, {'n': 4}), (C.bottles, 0.18, 0.85, {'n': 3}), (C.drum, 0.12, 0.95, {'mat': 'crimson'}),
         (C.drum, 0.17, 0.95, {'mat': 'rust', 'lying': True}), (C.pallet, 0.2, 0.85, {}), (L.signpost, 0.14, 0.95, {}), (L.plant, 0.08, 1.3, {}), (L.football, 0.07, 1.1, {}),
         (C.bucket, 0.08, 1.1, {}), (L.plant, 0.08, 1.1, {})]


def _box(r, obj):
    """An object's ground plan and height range in the model's space: (x0, x1, y0, y1, z0, z1)."""
    to = r.matrix_world.inverted() @ obj.matrix_world
    pts = [to @ Vector(c) for c in obj.bound_box]
    return [f(p[k] for p in pts) for k in range(3) for f in (min, max)]


class Ground:
    """Which cells of the building's plot are taken."""

    def __init__(self, r, parts, size):
        self.half, self.taken = size * 0.5, set()
        bpy.context.view_layer.update()
        for obj in parts:
            x0, x1, y0, y1, z0, z1 = _box(r, obj)
            if obj.name.startswith('door') and z0 < 0.2:
                self.take(x0, x1, y0, y1 + DOORSTEP)
            elif z0 < AIR and (z1 > FLAT or obj.name.startswith(BARE)) and (obj.type == 'MESH' or max(x1 - x0, y1 - y0) < 0.4):
                self.take(x0, x1, y0, y1)

    def take(self, x0, x1, y0, y1):
        for i in range(math.floor(x0 / CELL), math.floor(x1 / CELL) + 1):
            for j in range(math.floor(y0 / CELL), math.floor(y1 / CELL) + 1):
                self.taken.add((i, j))

    def free(self, x, y, rad):
        if max(abs(x), abs(y)) + rad > self.half + OVER:
            return False
        n = math.ceil(rad / CELL)
        i, j = math.floor(x / CELL), math.floor(y / CELL)
        return not any((i + a, j + b) in self.taken for a in range(-n, n + 1) for b in range(-n, n + 1) if a * a + b * b <= n * n)

    def spot(self, rnd, rad, near):
        """A free place: by preference where something of the first picture stood, else before or beside the building."""
        tries = [(x + rnd.uniform(-0.12, 0.12), y + rnd.uniform(-0.12, 0.12)) for x, y in rnd.sample(near, len(near)) for _ in range(6)]
        tries += [(rnd.uniform(-1.1, 1.1) * self.half, rnd.uniform(-0.5, 1.1) * self.half) for _ in range(900)]
        return next(((x, y) for x, y in tries if self.free(x, y, rad)), None)


def hand(seed):
    """This sister's half of the deck, large and small, in its order."""
    rnd = random.Random(seed)
    k = (twin.DETAIL - 1) % 2
    return [rnd.sample(deck, len(deck))[k::2] for deck in (LARGE, SMALL)]


def fill(r, mat, size, seed, parts):
    """The pieces round a sister of a building `size` wide whose model `parts` stands."""
    if not twin.DETAIL:
        return []
    rnd = twin.rng(seed)
    ground = Ground(r, parts, size)
    large, small = hand(seed)
    room = max(3, round(size * 2.2))
    out = []
    for deck, most in ((large, room), (small, room)):
        put = 0
        for fn, rad, s, kw in deck:
            at = ground.spot(rnd, rad * 0.86, twin.GAPS) if put < most else None
            if at is None:
                continue
            put += 1
            ground.take(at[0] - rad * 0.8, at[0] + rad * 0.8, at[1] - rad * 0.8, at[1] + rad * 0.8)
            turn = rnd.uniform(-0.5, 0.5) if fn in (L.washing, L.bench) else rnd.uniform(0, 6.2)
            out += fn(C.holder(r, (at[0], at[1], 0.0), turn, s * rnd.uniform(0.94, 1.06)), mat, rnd, **kw)
    return out
