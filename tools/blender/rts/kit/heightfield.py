"""A map's terrain as a heightfield in game cells (docs 186, 241): z(gx, gy) from the per-cell ground the game exports
(tools/blender/rts/maps/<map>.json), sampled S times a cell. Pure numpy, no Blender.

The game draws every point of the ground at its cell whatever its height, so the mesh puts a point of height z at
Blender (gx, -gy - z*cot(pitch), z): it projects back onto its cell. A wall that climbs H over H*cot(pitch) rows is then
exactly vertical in the picture's south; a stretch that climbs faster hangs over, one that climbs slower is a ledge.
Detail is added to z only, which never moves a point on the screen.

The cells' stairs are smoothed into outlines first (kit/fields.py); every wall is measured from those, pushed in and out
block by block, so rock breaks in slabs and notches instead of following the cells."""
import json
import math

import numpy as np

from kit import fields as F

PITCH = 40.0
COT = 1.0 / math.tan(math.radians(PITCH))
H = 1.05  # a level's height, in cells
CANYON = 2.3  # a canyon's depth
RIVER = 0.42  # a river bed's depth
WATER = -0.26  # the water's surface
S = 24  # samples a cell
WALL = (-0.12, 1.12)  # where a plateau's wall runs, in cells inward from its outline
# the wall's climb along its run: steep beds and the ledges between them (run, height), both 0 .. 1
BEDS = ((0.0, 0.0), (0.3, 0.37), (0.41, 0.42), (0.68, 0.76), (0.79, 0.8), (1.0, 1.0))
EARTH = ((0.0, 0.0), (0.2, 0.18), (0.5, 0.49), (0.76, 0.79), (0.85, 0.97), (1.0, 1.0))  # a bank of earth: slumped below, steep under its lip
AWAY = ((0.0, 0.0), (0.35, 0.1), (0.62, 0.3), (0.72, 0.66), (0.86, 0.9), (1.0, 1.0))  # an edge facing north: a scarp


def load(path, rim=False):
    """A map's export with its kind and level grids: its own cells, or with `rim` the cells beyond its edge too."""
    with open(path) as f:
        d = json.load(f)
    grid = d['rim'] if rim else d
    kind = np.array([list(r) for r in grid['kind']])
    level = np.array([[int(c) for c in r] for r in grid['level']])
    return d, kind, level


def sample_grid(n):
    return F.sample_grid(n, S)


def _climb(t, table):
    xs, ys = zip(*table)
    return np.interp(t, xs, ys)


class Land:
    """The fields the walls share: a coarse and a fine block pattern and two noises. `rim`: how many of the grid's cells
    on every side lie beyond the map (doc 254); the patterns are read at the map's own coordinates (mx, my), so a wall
    that runs over the map's edge goes on without a seam. `clay`: earth, not rock (doc 266)."""

    def __init__(self, n, rim=0, clay=False):
        self.gx, self.gy = sample_grid(n)
        self.mx, self.my = self.gx - rim, self.gy - rim
        self.big, self.big2, self.crack, self.lean = F.blocks(self.mx, self.my, 0.85, 31)
        self.small, self.small2, self.crack2, self.lean2 = F.blocks(self.mx, self.my, 0.34, 32)
        self.slow = F.noise(self.mx, self.my, (0.35, 0.8, 1.7), 33)
        self.fine = F.noise(self.mx, self.my, (3.0, 6.5, 13.0), 36)
        self.push = (0.42 * (self.big - 0.5) + 0.45 * self.lean + 0.16 * (self.small - 0.5) + 0.24 * self.lean2
                     + 0.14 * self.slow + 0.03 * self.fine)
        self.beds, self.wild = BEDS, 1.0
        self.rag = 0.42 * self.slow + 0.3 * (self.big - 0.5) + 0.16 * (self.small - 0.5) + 0.06 * self.fine  # a ramp's shoulders
        self.push = F.blur(self.push, 0.055 * S)  # worn edges: a break takes a few samples, not one
        self.lean2 = F.blur(self.lean2, 0.05 * S)
        if clay:
            self._soften()
        self.shape = self.gx.shape

    def _soften(self):
        """Banks of earth: no blocks, no cracks and hardly a slab; their edge wanders slowly and is cut by runnels."""
        runnel = np.clip(1 - np.abs(F.noise(self.mx, self.my, (1.3, 2.6), 71)) * 4.5, 0, 1)
        self.push = F.blur(0.32 * self.slow + 0.09 * self.fine - 0.2 * runnel, 0.05 * S)
        self.beds, self.wild = EARTH, 2.0  # ramps run out in rags
        self.rag = self.rag * self.wild
        self.big, self.small = 0.5 + 0.3 * (self.big - 0.5), 0.5 + 0.4 * (self.small - 0.5)
        self.big2, self.small2 = self.big2 * 0.35, self.small2 * 0.45
        self.lean, self.lean2 = self.lean * 0.15, self.lean2 * 0.2
        self.crack, self.crack2 = np.ones(self.gx.shape), np.ones(self.gx.shape)


def new_masks(shape):
    """What the materials and the mesh read at every sample: fade (how opaque), stone (rock against sand), tone (its
    block's own value; on a ramp its wheel ruts), way (1 a ramp north-south, 2 east-west), edge (a ramp's shoulders),
    gravel (a ford's pebbles)."""
    out = {k: np.zeros(shape) for k in ('fade', 'stone', 'tone', 'gravel', 'edge')}
    out['way'] = np.zeros(shape, dtype=np.int8)
    return out


def _plateau(land, z, masks, cells, lv):
    """One level's plateau: its wall in beds and ledges, slabs along its rim, scree and drifts at its foot."""
    s = F.outline(cells, land.gx, land.gy, S)
    gyy, _ = np.gradient(s, 1 / S)
    away = F.step(F.blur(gyy, 2.0), 0.35, 0.8)  # 1 where the edge faces north
    d = s + land.push * (1 - 0.35 * away)
    t = np.clip((d - WALL[0]) / (WALL[1] - WALL[0]) + 0.05 * land.slow, 0, 1)
    wall = _climb(t, land.beds) * (1 - away) + _climb(t, AWAY) * away
    top = F.step(d, 0.75, 1.0) * (1 - F.step(d, 1.25, 1.75))
    rim = top * (0.04 + 0.22 * np.maximum(0, land.big2 - 0.35) + 0.1 * land.small2 + 0.3 * land.lean2) * F.step(land.crack2, 0.0, 0.05)
    notch = -0.1 * (1 - F.step(land.crack, 0.0, 0.07)) * F.step(t, 0.05, 0.3) * (1 - F.step(d, 1.2, 1.6))
    fan = np.clip(0.55 + 0.9 * land.slow - 0.5 * (land.big - 0.5), 0.08, 1.1) * (1 - 0.45 * away)
    skirt = F.step(d, -0.95 * fan, 0.12)
    scree, sv = F.stones(land.mx, land.my, 0.13, 40 + lv, 0.7)
    low = (1 - F.step(d, 0.1, 0.4)) * skirt
    z += H * wall + rim + notch + low * (0.17 * skirt + 0.6 * scree)
    on = np.clip((d + 0.8 * fan + 0.25 * land.fine) / 0.1, 0, 1) * np.clip((1.5 - d + 0.55 * land.fine + 0.3 * land.slow) / 0.14, 0, 1)
    loose = (scree > 0.01) & (skirt > 0.12) & (d > -1.1 * fan) & (d < 0.3)
    masks['fade'] = np.maximum(masks['fade'], np.maximum(on, loose * np.clip((skirt - 0.1) / 0.1, 0, 1)))
    rock = np.maximum(F.step(d, -0.08, 0.06) * (1 - F.step(d, 1.05, 1.5) * (land.small2 < 0.6)), loose)
    hit = d > -1.2
    masks['stone'] = np.where(hit, np.maximum(masks['stone'], rock), masks['stone'])
    tone = np.where(low > 0.5, sv, 0.55 * land.big + 0.45 * land.small)
    masks['tone'] = np.where(hit & (d < 1.9), tone, masks['tone'])


def _components(mask):
    """Connected groups of True cells (4-neighbours), as lists of (x, y)."""
    seen = np.zeros_like(mask, dtype=bool)
    out = []
    n = mask.shape[0]
    for y in range(n):
        for x in range(n):
            if not mask[y, x] or seen[y, x]:
                continue
            stack, cells = [(x, y)], []
            seen[y, x] = True
            while stack:
                cx, cy = stack.pop()
                cells.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < n and 0 <= ny < n and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((nx, ny))
            out.append(cells)
    return out


def ramps(kind, level):
    """Each ramp: its cell box, which way it falls ('s' falls to the south) and its top level. It falls to open ground a
    level lower and starts from open ground on top: beside it, a wall whose corner is worn round is low as well."""
    out = []
    n = kind.shape[0]

    def share(xs, ys, ok):
        cells = [(x, y) for y in ys for x in xs if 0 <= x < n and 0 <= y < n]
        return sum(kind[y, x] in '.b' and ok(level[y, x]) for x, y in cells) / max(1, len(cells))

    for cells in _components(kind == 'r'):
        xs, ys = [c[0] for c in cells], [c[1] for c in cells]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        lv = int(level[y0, x0])
        across, down = range(x0, x1 + 1), range(y0, y1 + 1)
        ends = {'s': (across, [y1 + 1]), 'n': (across, [y0 - 1]), 'e': ([x1 + 1], down), 'w': ([x0 - 1], down)}
        back = {'s': 'n', 'n': 's', 'e': 'w', 'w': 'e'}
        score = {k: share(*ends[k], lambda v: v < lv) + share(*ends[back[k]], lambda v: v >= lv) for k in ends}
        out.append({'box': (x0, y0, x1, y1), 'way': max(score, key=score.get), 'level': lv})
    return out


OUT = {'s': 0.9, 'n': 0.9, 'e': 1.0, 'w': 1.0}  # how far a ramp runs out onto the low ground
INTO = {'s': 1.7, 'n': 0.9, 'e': 1.1, 'w': 1.1}  # and into the top


def _ramp_axes(r, gx, gy):
    """A ramp's run from its foot (0) to its top (1) and each sample's distance inside its sides, in cells."""
    x0, y0, x1, y1 = r['box']
    out, into = OUT[r['way']], INTO[r['way']]
    if r['way'] in ('s', 'n'):
        a, b = (y1 + 1 + out, y0 - into) if r['way'] == 's' else (y0 - out, y1 + 1 + into)
        return (gy - a) / (b - a), (x1 + 1 - x0) / 2 - np.abs(gx - (x0 + x1 + 1) / 2)
    a, b = (x1 + 1 + out, x0 - into) if r['way'] == 'e' else (x0 - out, x1 + 1 + into)
    return (gx - a) / (b - a), (y1 + 1 - y0) / 2 - np.abs(gy - (y0 + y1 + 1) / 2)


def _ruts(land, r):
    """Wheel ruts up a ramp: a pair a lane, wandering, worn in here and mostly blown over (0 .. 1). Faint: as dark lines that
    stop where the ramp does they looked like strokes of a pen (doc 254)."""
    x0, y0, x1, y1 = r['box']
    u = land.gx - (x0 + x1 + 1) / 2 if r['way'] in ('s', 'n') else land.gy - (y0 + y1 + 1) / 2
    wide = (x1 - x0 if r['way'] in ('s', 'n') else y1 - y0) + 1
    lanes = max(1, round(wide / 2.4))
    out = np.zeros(land.shape)
    for k in range(lanes):
        mid = (k - (lanes - 1) / 2) * wide / lanes * 0.72
        for wheel in (-0.24, 0.24):
            out = np.maximum(out, np.exp(-((u - mid - wheel + 0.45 * land.slow + 0.06 * land.fine) / 0.13) ** 2))
    return out * F.step(land.fine + 0.9 * land.slow, -0.2, 0.9)


def _ramp(land, z, masks, r):
    """A slope of trodden earth between the wall's broken shoulders, wider at its foot, that runs out on the low ground."""
    t, side = _ramp_axes(r, land.gx, land.gy)
    tt = np.clip(t, 0, 1)
    side = side + 0.1 + 0.55 * (1 - tt) ** 2 - 0.3 * (1 - tt) ** 8 + np.maximum(land.rag, -0.3 * land.wild)
    here = (t > -0.02) & (t < 1.02)
    w = np.where(here, F.step(side, -0.35, 0.4), 0)
    lo = H * (r['level'] - 1)
    ruts = _ruts(land, r)
    bank = 0.16 * (1 - F.step(side, 0.1, 0.75)) * tt * (1 - tt) * 4  # earth heaped along its sides
    slope = lo + H * (0.75 * tt + 0.25 * tt * tt * (3 - 2 * tt)) + 0.03 * land.fine + bank - 0.018 * ruts
    z[:] = z * (1 - w) + slope * w
    floor = here & (w > 0.6)
    wave = 0.3 * land.fine + 0.35 * land.slow
    ends = F.step(tt + 0.22 * land.wild * wave, 0.0, 0.26) * F.step(1 - tt + 0.22 * land.wild * wave, 0.0, 0.3)
    masks['way'][floor] = 1 if r['way'] in ('s', 'n') else 2
    into = F.step(w, 0.35, 0.75)  # the wall's own look gives way to the ramp's over a few samples
    for name, own in (('fade', ends), ('stone', 0.0), ('tone', ruts)):
        masks[name] = masks[name] * (1 - into) + own * into
    masks['edge'] = np.maximum(masks['edge'], F.step(side, -0.35, 0.0) * (1 - F.step(side, 0.15, 0.6)) * ends * here)


def _reach(s, d):
    """How far each sample lies into a cut, in cells, from its north, south and nearer east or west lip: measured on the
    smooth outline `s`, then pushed like the lip itself (`d`), so a ragged lip doesn't comb the wall below it."""
    inside = s > 0
    up, down = F.runs(inside, S, 0)
    left, right = F.runs(inside, S, 1)
    return tuple(np.maximum(0, F.blur(np.minimum(v, 6.0), 0.08 * S) + (d - s)) for v in (up, down, np.minimum(left, right)))


def _canyon(land, masks, cells):
    """A canyon: 0 at its lips, -CANYON on its floor; its far wall in beds, its near wall hidden, slabs along the lips."""
    s = F.outline(cells, land.gx, land.gy, S, 0.5)
    d = s + 0.8 * land.push
    inside = d > 0
    up, down, across = _reach(s, d)
    far = np.clip(up / (CANYON * COT) + 0.03 * land.slow, 0, 1)
    side = np.clip(across / 0.95 + 0.08 * land.fine, 0, 1)
    near = np.clip(down / 0.14, 0, 1)
    split = (1 - F.step(land.crack, 0.0, 0.05)) + 0.5 * (1 - F.step(land.crack2, 0.0, 0.03)) * F.step(land.slow, 0.1, 0.4)
    chip = 0.045 * land.lean2 + 0.05 * land.lean + 0.02 * land.fine - 0.03 * split
    beds = 1 - _climb(np.clip(1 - np.minimum(far, side) + chip * near, 0, 1), land.beds)
    h, sv = F.stones(land.mx, land.my, 0.26, 60, 0.5)
    deep = F.step(beds, 0.9, 1.0) * near
    z = np.where(inside, -CANYON * beds * near + deep * h * 0.45, 0.0)
    lip = (1 - F.step(np.abs(d), 0.0, 0.42 + 0.2 * land.slow)) * ~inside
    z += lip * (0.03 + 0.14 * np.maximum(0, land.small2 - 0.3)) * F.step(land.crack2, 0.0, 0.05)
    masks['fade'] = np.maximum(masks['fade'], np.where(inside, 1, np.clip((lip - 0.25 + 0.45 * land.fine) / 0.15, 0, 1)))
    masks['stone'] = np.where(inside | (lip > 0.2), 1, masks['stone'])
    masks['tone'] = np.where(inside | (lip > 0.1), np.where(deep > 0.5, sv, 0.55 * land.big + 0.45 * land.small), masks['tone'])
    return z, deep


def _river(land, kind, masks):
    """A river: soft banks to a bed under the water, bars and stones along it; a ford's gravel bar breaks the water."""
    s = F.outline(np.isin(kind, ['w', 'f']), land.gx, land.gy, S, 0.45)
    d = s + 0.2 * land.slow + 0.07 * land.fine
    inside = d > 0
    up, down, across = _reach(s, d)
    prof = np.clip(up / (RIVER * COT), 0, 1) * np.clip(down / 0.3, 0, 1) * np.clip(across / 0.42, 0, 1)
    z = np.where(inside, -RIVER * prof, 0.0)
    bar = F.step(land.slow + 0.35 * land.fine, 0.3, 0.55) * F.step(d, 0.75, 0.2)
    z = np.where(inside, np.maximum(z, np.minimum(0, (WATER + 0.05) * bar - RIVER * (1 - bar))), z)
    h, sv = F.stones(land.mx, land.my, 0.24, 70, 0.22)
    z += np.where(inside, h * 0.9 * F.step(d, 0.9, 0.3), 0)
    ford = F.outline(kind == 'f', land.gx, land.gy, S, 0.35)
    gravel = F.step(ford + 0.35 * land.slow + 0.25 * land.fine, -0.5, 0.15) * inside
    z = np.where(inside, z * (1 - gravel) + np.maximum(z, WATER - 0.02 + 0.07 * land.fine) * gravel, z)
    bank = np.where(inside, np.clip((d + 0.04 + 0.1 * land.fine) / 0.16, 0, 1), 0)
    masks['fade'] = np.maximum(masks['fade'], bank)
    masks['gravel'] = np.maximum(gravel, np.where(inside, (h > 0.01) * 0.8, 0))
    masks['tone'] = np.where(inside, sv, masks['tone'])
    return z, inside


def heights(kind, level, rim=0, clay=False):
    """z at every sample, and the masks (`new_masks`) with 'canyon', 'deep' (its floor) and 'river'."""
    land = Land(kind.shape[0], rim, clay)
    z = np.zeros(land.shape)
    masks = new_masks(land.shape)
    for lv in (1, 2):
        if (level >= lv).any():
            _plateau(land, z, masks, level >= lv, lv)
    for r in ramps(kind, level):
        _ramp(land, z, masks, r)
    masks['canyon'], masks['deep'], masks['river'] = (np.zeros(land.shape, dtype=bool) for _ in range(3))
    if (kind == 'n').any():
        cz, deep = _canyon(land, masks, kind == 'n')
        z += cz
        masks['canyon'], masks['deep'] = cz < -0.01, deep > 0.5
    if np.isin(kind, ['w', 'f']).any():
        rz, wet = _river(land, kind, masks)
        z = np.where(wet, rz, z)
        masks['river'] = wet
    return land, z, masks


def to_blender(gx, gy, z):
    """Where a sample goes in Blender so it projects onto its cell."""
    return gx, -gy - z * COT, z
