"""The steppe's ruins in wood, clay and stone (doc 266): a barn with its roof fallen in, a farmhouse down to two walls and
the chimney, a draw well. Somebody lived here and left; nothing was fought over. No signs, no letters, nobody. Used by
props_steppe.py; what they left in iron is in ruins_steppe_iron.py."""
import math
import random

from mathutils import Vector

from assets import rocks_steppe as RS
from assets import steppe_grass as SG
from assets import steppe_trees as ST
from kit import boulder as B
from kit import flora as F
from kit import meadow as G
from kit import shapes as S
from kit import steppe_mats as SM
from kit import timber as TB

PLAIN, PAINT, STRAW = 0, 1, 2


def start(name, seed, w, h, much=0.75):
    """The model's root, its plants, its timber and a random source, on worn black earth."""
    r, p = SG.start(name, seed)
    RS.apron(r, w, h, seed, much)
    return r, p, TB.Timber(seed), random.Random(seed)


def weeds(p, rnd, w, h, n, inside=(), tall=0.3):
    """Grass round the walls and, at `inside`'s spots, up through the floor; a dock or thistle now and then."""
    RS.grass_at(p, [*RS.ring(rnd, w, h, n, 80, 280, tall), *inside])
    for k in range(3):
        a = rnd.uniform(-0.6, 0.7) + (math.pi if k == 1 else 0)  # by the ends, not before the door
        SG.thistle(p, Vector((math.cos(a) * w * 0.53, math.sin(a) * h * 0.52, 0)), rnd.uniform(0.25, 0.42), heads=3)


def finish(p, t, r, name, paint, left=0.35):
    TB.sink(r)
    ST.finish(p, r, name + '_weeds', ST.bare_bark())
    t.obj(name, [SM.boards('s_wood'), SM.boards('s_wood_paint', paint, left), SM.grass('s_thatch', SM.WORN, trans=0.1)], r, clip=0.0)


def bucket(r, loc, rot, mat, size=0.075):
    """A dented pail, its bail fallen over."""
    o = TB.sheet('bucket', lambda u, v: (math.cos(u * 6.2832) * size * (0.72 + 0.3 * v), math.sin(u * 6.2832) * size * (0.72 + 0.3 * v) * (1 - 0.12 * v),
                                         (v - 0.5) * size * 1.7), mat, r, 20, 4, thick=0.004)
    o.location, o.rotation_euler = loc, rot
    b = S.cyl('bucket_foot', size * 0.72, 0.006, (0, 0, -size * 0.8), mat, o, verts=18, bevel=0.0)
    pts = [(math.cos(a) * size, 0.02 * math.sin(a), size * 0.85 + math.sin(a) * size * 0.75) for a in (k * math.pi / 8 for k in range(9))]
    S.pipe('bail', pts, 0.004, mat, o)
    return b


class Roof:
    """A gable roof that has sunk in: `at`(x, s, side) is the point s (0 at the eave, 1 at the ridge) up one slope."""
    def __init__(self, x0, x1, half, eave, ridge, middle, wide, sag):
        self.x0, self.x1, self.half, self.eave, self.ridge = x0, x1, half, eave, ridge
        self.middle, self.wide, self.sag = middle, wide, sag

    def hollow(self, x):
        return math.exp(-((x - self.middle) / self.wide) ** 2)

    def at(self, x, s, side, lift=0.0):
        sunk = self.sag * self.hollow(x) * (0.25 + 0.75 * s) + 0.03 * math.sin(x * 4.1) * s
        return Vector((x, side * self.half * (1 - s) * (1 - 0.2 * self.hollow(x) * s), self.eave + (self.ridge - self.eave) * s - sunk + lift))

    def rafters(self, t, side, n, gone=()):
        for i in range(n):
            if i not in gone:
                x = self.x0 + 0.06 + (self.x1 - self.x0 - 0.12) * i / (n - 1)
                t.pole(self.at(x, -0.06, side, -0.03), self.at(x + 0.02, 1.0, side, -0.03), 0.022, 0.018, sides=6, segs=3)
        for s in (0.2, 0.5, 0.8):
            for i in range(5):
                x = self.x0 + (self.x1 - self.x0) * i / 5
                t.plank(self.at(x, s, side, -0.012), self.at(x + (self.x1 - self.x0) / 5, s, side, -0.012), 0.04, 0.014, up=(0, side, 1), segs=1)

    def shingles(self, t, rnd, side, courses, hole, bald=0.05, paint=0.0):
        """Split shingles in overlapping courses; where `hole`(x, s) is above 0 they have gone through."""
        n = round((self.x1 - self.x0) / 0.066)
        for c in range(courses):
            for i in range(n):
                x = self.x0 + (i + 0.5 * (c % 2) + rnd.uniform(-0.1, 0.1)) * (self.x1 - self.x0) / n
                s = (c + 0.5) / courses
                if hole(x, s) > rnd.uniform(-0.12, 0.12) or rnd.random() < bald:
                    continue
                low, high = self.at(x, (c - 0.22) / courses, side, 0.022), self.at(x + rnd.gauss(0, 0.005), (c + 1.05) / courses, side, 0.004)
                if rnd.random() < 0.07:  # slipped
                    low += Vector((rnd.uniform(-0.03, 0.03), side * 0.05, -0.03))
                t.plank(low, high, 0.071, 0.012, up=(0, side, 1.2), mat=PAINT if rnd.random() < paint else PLAIN, warp=0.006, broken=(0.03, 0), segs=2)


def _barn_walls(t, x0, x1, y0, y1, eave, ridge):
    """Upright boards on four sides, ox-blood where the paint held, gaps where somebody needed firewood."""
    n = 40
    t.boarding((x0, y0, 0), (1, 0, 0), (0.02, 0, 1), n, (x1 - x0) / n, lambda f: eave - 0.05 * math.sin(3 * f), mat=PAINT,
               gone=set(range(15, 24)) | {4, 29, 36}, short={5, 11, 31}, out=(0, -1, 0), gap=0.002)
    t.boarding((x0, y1, 0), (1, 0, 0), (0.02, 0, 1), n, (x1 - x0) / n, eave, mat=PLAIN, gone={7, 18, 19, 30}, short={16, 20}, out=(0, 1, 0), gap=0.002)
    for x, gone, short in ((x0, {2, 13}, {7}), (x1, {5, 6, 14}, {4, 9, 15})):
        t.boarding((x, y0, 0), (0, 1, 0), (0.02, 0, 1), 22, (y1 - y0) / 22, lambda f: eave + (ridge - eave) * (1 - abs(2 * f - 1)), mat=PAINT,
                   gone=gone, short=short, out=(-1 if x < 0 else 1, 0, 0), gap=0.002)
    for x in (x0, -0.33, 0.27, x1):
        for y in (y0 + 0.03, y1 - 0.03):
            t.plank((x, y, -0.02), (x + 0.02, y, eave), 0.06, 0.06, up=(0, 1, 0), segs=2)
    t.plank((-0.36, y0 - 0.02, eave * 0.86), (0.3, y0 - 0.02, eave * 0.8), 0.07, 0.05, up=(0, -1, 0), mat=PAINT)


def _door_leaf(t, y0):
    """The one leaf left, hanging by its lower hinge."""
    for k in range(6):
        a = Vector((0.27 + 0.062 * k, y0 - 0.05 - 0.018 * k, 0.03 - 0.004 * k))
        t.plank(a, a + Vector((0.13, -0.03, 0.55)), 0.062, 0.014, up=(0, -1, 0.05), mat=PAINT)
    for z in (0.1, 0.44):
        t.plank((0.28 + 0.24 * z, y0 - 0.075, z), (0.62 + 0.24 * z, y0 - 0.16, z - 0.03), 0.05, 0.016, up=(0, -1, 0), mat=PAINT)
    t.plank((0.33, y0 - 0.085, 0.12), (0.7, y0 - 0.17, 0.4), 0.045, 0.014, up=(0, -1, 0), mat=PAINT)


def _hay(p, at, reach, n):
    for _ in range(n):
        a, d = p.r.uniform(0, 6.3), p.r.gauss(0, reach)
        q = Vector((at[0] + math.cos(a) * d, at[1] + math.sin(a) * d * 0.7, 0.01 + 0.2 * math.exp(-(d / (0.8 * reach)) ** 2)))
        G.ribbon(p, [q, q + Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-0.2, 0.3))) * 0.08], 0.0042, G.BLADE, 0.4, 0.8)


def ruin_barn():
    """A board barn, ox-blood once: the roof has sunk in the middle and gone through onto the old hay, one leaf of the door
    hangs by its lower hinge, the other is gone."""
    r, p, t, rnd = start('ruin_barn', 881, 3, 2)
    x0, x1, y0, y1, eave, ridge = -1.3, 1.28, -0.7, 0.7, 0.8, 1.36
    _barn_walls(t, x0, x1, y0, y1, eave, ridge)
    roof = Roof(x0 - 0.1, x1 + 0.12, 0.775, eave - 0.03, ridge, 0.12, 0.62, 0.42)

    def through(x, s):
        return 1 - math.hypot((x - 0.16 - 0.2 * (s - 0.6)) / 0.52, (s - 0.72) / 0.44) + 0.22 * TB.ragged(x, s, 3.0, 2.0)
    for side in (1, -1):
        roof.rafters(t, side, 11, {5} if side > 0 else {4, 6})
        roof.shingles(t, rnd, side, 8, through if side < 0 else lambda x, s: through(x, s) - 0.25, 0.03)
    for i in range(6):  # the ridge board, in the two pieces still up
        x = roof.x0 + i * 0.13
        t.plank(roof.at(x, 1, 1, 0.03), roof.at(x + 0.13, 1, 1, 0.03), 0.09, 0.02, segs=1)
        x = roof.x1 - i * 0.12
        t.plank(roof.at(x, 1, 1, 0.03), roof.at(x - 0.12, 1, 1, 0.03), 0.09, 0.02, segs=1)
    _door_leaf(t, y0)
    for a, b in (((-0.1, 0.3, 0.75), (0.2, -0.45, 0.08)), ((0.45, 0.25, 0.7), (0.1, -0.3, 0.12)), ((0.05, -0.62, 0.05), (0.02, -0.1, 0.4))):
        t.pole(a, b, 0.024, 0.02, sides=6)
    for _ in range(20):  # shingles and boards lying about
        x, y, a = rnd.uniform(-1.2, 1.4), rnd.choice((rnd.uniform(-1.02, -0.85), rnd.uniform(-0.5, 0.3))), rnd.uniform(0, 3.1)
        ln = rnd.uniform(0.1, 0.3)
        t.plank((x, y, 0.02 + 0.02 * rnd.random()), (x + ln * math.cos(a), y + ln * math.sin(a), 0.03 + 0.05 * rnd.random()), 0.062, 0.012,
                mat=rnd.choice((PLAIN, PLAIN, PAINT)), broken=(0.03, 0.06))
    _hay(p, (-0.02, -0.5), 0.3, 1100)
    bucket(r, (-0.52, y0 - 0.3, 0.06), (1.45, 0.2, 0.6), SM.iron('s_pail', (0.3, 0.31, 0.3), 0.5))
    weeds(p, rnd, 2.95, 1.85, 13, [(-0.05, 0.0, 180, 0.18, 0.42), (0.25, -0.35, 120, 0.12, 0.36), (-0.75, -0.9, 200, 0.12, 0.36)])
    finish(p, t, r, 'ruin_barn', SM.OXBLOOD, 0.42)
    return (0.3, 0.0, 0.5), 4.4


def _logwall(t, rnd, a, b, courses, top, gap=None, r0=0.052):
    """A wall of hewn logs from a to b, its upper courses rotted back toward the standing corner at a."""
    a, b = Vector(a), Vector(b)
    d = b - a
    for k in range(courses):
        z = 0.05 + k * r0 * 1.86
        end = top(k / courses) * rnd.uniform(0.93, 1.05)
        parts = [(-0.05, end)]
        if gap and gap[2] <= z <= gap[3]:
            parts = [(-0.05, min(end, gap[0])), (gap[1], end)]
        for f0, f1 in parts:
            if f1 - f0 > 0.08:
                t.pole(a + d * f0 + Vector((0, 0, z)), a + d * f1 + Vector((0, 0, z + rnd.gauss(0, 0.006))), r0, r0 * 0.96,
                       mat=PAINT if rnd.random() < 0.55 else PLAIN, sides=9, wobble=0.05, segs=4)


def _chimney(r, rnd):
    """The hearth and its chimney, brick, the plaster off it, the crown fallen."""
    brick = SM.brick()
    F_ = F.Plant(5)
    def course(x, y, z, w, d):
        for k in range(max(2, round(w / 0.085))):
            n = max(2, round(w / 0.085))
            for s in (-1, 1):
                _brick(F_, rnd, (x - w / 2 + (k + 0.5) * w / n, y + s * (d / 2 - 0.022), z), (w / n - 0.007, 0.044, 0.036))
        for k in range(max(1, round(d / 0.085)) - 1):
            for s in (-1, 1):
                _brick(F_, rnd, (x + s * (w / 2 - 0.022), y - d / 2 + 0.085 * (k + 1), z), (0.044, 0.078, 0.036))
    for i in range(36):
        z = 0.02 + i * 0.04
        if i < 13:
            course(0.0, 0.0, z, 0.52, 0.36)
        else:
            course(0.08 + 0.002 * i, 0.03, z, max(0.24, 0.5 - 0.05 * (i - 12)), 0.24) if i < 34 or rnd.random() < 0.6 else None
    for _ in range(46):
        a, d = rnd.uniform(0, 6.3), abs(rnd.gauss(0.36, 0.14))
        _brick(F_, rnd, (math.cos(a) * d, math.sin(a) * d - 0.12, 0.02), (0.08, 0.044, 0.036), loose=True)
    o = F_.obj('chimney', [brick], r, smooth=False)
    S.box('hearth', (0.2, 0.02, 0.2), (-0.06, -0.186, 0.17), SM.dark(), o, bevel=0.0)
    return o


def _brick(p, rnd, at, size, loose=False):
    """One brick, a little out of line; `loose` ones lie as they fell."""
    a = rnd.uniform(0, 3.1) if loose else rnd.gauss(0, 0.025)
    tip = rnd.gauss(0, 0.25) if loose else 0.0
    c, s = math.cos(a), math.sin(a)
    at = Vector(at) + (Vector((0, 0, 0)) if loose else Vector((rnd.gauss(0, 0.003), rnd.gauss(0, 0.003), 0)))
    vs = [p.vert(at + Vector((x * size[0] * c - y * size[1] * s, x * size[0] * s + y * size[1] * c, z * size[2] + tip * x * size[0])) * 1.0)
          for z in (-0.5, 0.5) for x, y in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5))]
    rv = rnd.random()
    for f in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        p.face([vs[k] for k in f], 0, rv)


def ruin_farmhouse():
    """A log house: two walls and the corner between them, a window with one blue shutter, the hearth and chimney standing
    free, a bed frame rusting in what was the room."""
    r, p, t, rnd = start('ruin_farmhouse', 882, 3, 2)
    corner = (-1.2, 0.72, 0)
    _logwall(t, rnd, corner, (1.15, 0.78, 0), 10, lambda f: 1.02 - 0.75 * f ** 2.2, gap=(0.42, 0.62, 0.36, 0.76))
    _logwall(t, rnd, (-1.2, 0.8, 0.045), (-1.25, -0.75, 0.045), 9, lambda f: 1.0 - 0.62 * f ** 1.6)
    _logwall(t, rnd, (-1.25, -0.75, 0), (0.1, -0.8, 0), 2, lambda f: 0.75 - 0.4 * f)
    for x in (-0.23, 0.24):  # the window: its frame and the one shutter
        t.plank((x, 0.69, 0.34), (x, 0.69, 0.8), 0.04, 0.03, up=(0, -1, 0), mat=PAINT, segs=2)
    for z in (0.35, 0.79):
        t.plank((-0.26, 0.685, z), (0.27, 0.685, z), 0.04, 0.03, up=(0, -1, 0), mat=PAINT, segs=2)
    for k in range(4):
        t.plank((0.28 + 0.058 * k, 0.66 - 0.03 * k, 0.33 - 0.02 * k), (0.31 + 0.058 * k, 0.66 - 0.03 * k, 0.77 - 0.02 * k), 0.054, 0.012, up=(0.4, -1, 0),
                mat=PAINT, segs=2)
    _chimney(r, rnd).location = (0.55, 0.16, 0)
    for a, b in (((-1.1, 0.55, 0.85), (-0.55, -0.55, 0.05)), ((-0.65, 0.7, 0.95), (0.05, -0.35, 0.06)), ((1.2, 0.5, 0.05), (0.95, -0.75, 0.07)),
                 ((-0.9, -0.3, 0.06), (0.1, -0.6, 0.05))):
        t.pole(a, b, 0.035, 0.03, sag=0.02)
    for _ in range(40):  # the floor, what is left of it, and roof boards
        x, y, a = rnd.uniform(-1.1, 1.3), rnd.uniform(-0.75, 0.5), rnd.choice((0.02, 0.05, rnd.uniform(0, 3.1)))
        t.plank((x, y, 0.02), (x + 0.42 * math.cos(a), y + 0.42 * math.sin(a), 0.03), 0.07, 0.012, mat=PLAIN, broken=(0.08, 0.14))
    rust = SM.iron('s_bed')
    for x in (-0.86, -0.3):  # the bed
        S.pipe('bed_end', [(x, -0.32, 0), (x, -0.32, 0.24), (x, -0.2, 0.29), (x, -0.06, 0.24), (x, -0.06, 0)], 0.01, rust, r)
    for y in (-0.32, -0.06):
        S.pipe('bed_side', [(-0.86, y, 0.12), (-0.58, y, 0.085), (-0.3, y, 0.12)], 0.009, rust, r)
    for k in range(9):
        S.pipe('bed_slat', [(-0.81 + 0.057 * k, -0.32, 0.105), (-0.8 + 0.057 * k, -0.19, 0.08), (-0.81 + 0.057 * k, -0.06, 0.105)], 0.004, rust, r)
    bucket(r, (0.98, -0.42, 0.055), (1.5, 0.0, 2.2), SM.iron('s_pail', (0.3, 0.31, 0.3), 0.5))
    weeds(p, rnd, 2.9, 1.9, 13, [(-0.55, -0.2, 130, 0.16, 0.38), (0.15, -0.1, 160, 0.17, 0.33), (-0.95, 0.4, 150, 0.12, 0.4), (0.9, -0.1, 120, 0.13, 0.3)])
    finish(p, t, r, 'ruin_farmhouse', SM.PALE_BLUE, 0.3)
    return (0.1, 0.0, 0.45), 4.4


def ruin_well():
    """A draw well: a ring of field stones, a forked post, and the long sweep that lifted the pail, its weight still on it."""
    r, p, t, rnd = start('ruin_well', 883, 2, 2)
    stone = SM.granite('s_field_stone', lichen=0.7)
    cx, cy = -0.28, -0.22
    for row in range(4):
        for k in range(13):
            if row == 3 and k in (2, 3, 4, 5, 9) or row == 2 and k in (3, 4):
                continue
            a = (k + 0.5 * (row % 2)) * 2 * math.pi / 13
            B.boulder(f'w{row}_{k}', (0.105, 0.075, 0.06), (cx + math.cos(a) * 0.4, cy + math.sin(a) * 0.4, 0.045 + row * 0.1), row * 13 + k, stone, r,
                      rot=(0, 0, a + math.pi / 2), square=3.2, joints=0, rough=0.2, subdiv=3)
    B.rubble('wf', [(cx + 0.35, cy - 0.5, 0.09), (cx + 0.12, cy - 0.58, 0.075), (cx - 0.1, cy - 0.55, 0.06), (0.32, -0.45, 0.085), (0.75, -0.6, 0.06)], 31, stone, r)
    S.cyl('shaft', 0.34, 0.02, (cx, cy, 0.05), SM.dark(), r, verts=24, bevel=0.0)
    t.pole((0.5, 0.38, -0.03), (0.47, 0.36, 0.95), 0.06, 0.05, sides=9)
    t.pole((0.47, 0.36, 0.9), (0.4, 0.27, 1.24), 0.036, 0.024)
    t.pole((0.47, 0.36, 0.9), (0.56, 0.46, 1.22), 0.036, 0.024)
    sweep = t.pole((0.98, 0.78, 0.34), (-0.72, -0.62, 1.86), 0.045, 0.02, sag=0.03, segs=9)
    t.plank((0.36, 0.42, 1.03), (0.6, 0.31, 1.03), 0.03, 0.03, segs=1)
    for k in range(3):
        B.boulder(f'weight{k}', (0.085, 0.07, 0.07), sweep[0] + Vector((-0.03 * k, 0.02 - 0.05 * (k % 2), -0.06 - 0.02 * k)), 50 + k, stone, r, square=2.6,
                  joints=0, subdiv=3)
        t.wire([sweep[0] + Vector((-0.05 * k, -0.05, -0.12)), sweep[0] + Vector((-0.05 * k, 0, 0.05)), sweep[0] + Vector((-0.05 * k, 0.06, -0.12))], 0.006)
    tip = sweep[-1]
    t.wire(F.curve(tip, (cx - 0.12, cy - 0.12, 0.5), (0.05, 0, -0.05), n=8), 0.006)
    for k in range(3):
        t.plank((-0.95 + 0.02 * k, -0.86 + 0.055 * k, 0.05), (-0.3, -0.84 + 0.055 * k, 0.05), 0.05, 0.014, mat=PAINT, broken=(0.03, 0.1))
    t.plank((-0.95, -0.89, 0.08), (-0.32, -0.87, 0.08), 0.07, 0.014, up=(0, -1, 0), mat=PAINT, broken=(0.02, 0.06))
    bucket(r, (0.18, -0.68, 0.06), (1.35, 0.3, 0.9), SM.iron('s_pail', (0.3, 0.31, 0.3), 0.55), 0.085)
    weeds(p, rnd, 1.9, 1.8, 12, [(cx - 0.42, cy + 0.3, 170, 0.1, 0.36), (0.55, 0.3, 160, 0.12, 0.34)])
    finish(p, t, r, 'ruin_well', SM.PALE_BLUE, 0.3)
    return (0.1, 0.0, 0.6), 3.35


ITEMS = [('ruin_barn', ruin_barn), ('ruin_farmhouse', ruin_farmhouse), ('ruin_well', ruin_well)]
