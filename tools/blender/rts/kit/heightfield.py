"""A map's terrain as a heightfield in game cells (doc 186): z(gx, gy) from the per-cell ground the game exports
(tools/blender/rts/maps/<map>.json, doc 184), sampled S times a cell. Pure numpy, no Blender.

The game draws every point of the ground at its cell whatever its height, so the mesh puts a point of height z at
Blender (gx, -gy - z*cot(pitch), z): it projects back onto its cell. A plateau's cliff band falls linearly across its
one row of cells, which makes the south face exactly vertical and one row tall (H = tan(pitch)); a canyon's far wall
falls across D*cot(pitch) rows; detail is added to z only, which never moves a point on the screen.
"""
import json
import math

import numpy as np

PITCH = 40.0
COT = 1.0 / math.tan(math.radians(PITCH))
H = math.tan(math.radians(PITCH))  # a level's height: one row of cells on the screen
CANYON = 2.5  # a canyon's depth
RIVER = 0.5  # a river bed's depth
WATER = -0.35  # the water's surface
S = 8  # samples a cell
WALL = 3  # a ramp's side wall, drawn as cliff
RAMP_INTO = {'s': 2.0, 'n': 1.0, 'e': 1.0, 'w': 1.0}  # how far a ramp's slope runs on into the top


def load(path):
    with open(path) as f:
        d = json.load(f)
    kind = np.array([list(r) for r in d['kind']])
    level = np.array([[int(c) for c in r] for r in d['level']])
    return d, kind, level


def sample_grid(n):
    g = np.arange(n * S + 1) / S
    gx, gy = np.meshgrid(g, g)
    return gx, gy


def _value_noise(gx, gy, scale, seed):
    """Smooth value noise in [-1, 1] at the sample points (a random lattice, bicubic-smoothed)."""
    rnd = np.random.default_rng(seed)
    w = int(math.ceil(gx.max() * scale)) + 3
    lat = rnd.uniform(-1, 1, (w, w))
    x, y = gx * scale, gy * scale
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    sx, sy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = lat[y0, x0], lat[y0, x0 + 1]
    c, d = lat[y0 + 1, x0], lat[y0 + 1, x0 + 1]
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy


def noise(gx, gy, scales, seed):
    out = np.zeros_like(gx)
    amp = 1.0
    for k, sc in enumerate(scales):
        out += amp * _value_noise(gx, gy, sc, seed + k)
        amp *= 0.5
    return out / (2.0 - amp * 2)


def dist_to(mask, gx, gy, reach=2):
    """Each sample's distance in cells to the nearest cell of `mask` within `reach` cells (inf: none)."""
    n = mask.shape[0]
    cx = np.clip(np.floor(gx).astype(int), 0, n - 1)
    cy = np.clip(np.floor(gy).astype(int), 0, n - 1)
    best = np.full(gx.shape, np.inf)
    for oy in range(-reach, reach + 1):
        for ox in range(-reach, reach + 1):
            nx, ny = cx + ox, cy + oy
            ok = (nx >= 0) & (ny >= 0) & (nx < n) & (ny < n)
            hit = np.zeros(gx.shape, dtype=bool)
            hit[ok] = mask[ny[ok], nx[ok]]
            dx = np.maximum(0, np.maximum(nx - gx, gx - (nx + 1)))
            dy = np.maximum(0, np.maximum(ny - gy, gy - (ny + 1)))
            d = np.hypot(dx, dy)
            best = np.where(hit & (d < best), d, best)
    return best


def cell_of(arr, gx, gy):
    n = arr.shape[0]
    return arr[np.clip(np.floor(gy).astype(int), 0, n - 1), np.clip(np.floor(gx).astype(int), 0, n - 1)]


def plateaus(kind, level, gx, gy, jitter):
    """The plateaus' height: full on the tops, falling linearly across their cliff band (ramps too, for now)."""
    z = np.zeros_like(gx)
    band_any = np.zeros_like(gx, dtype=bool)
    for lv in (1, 2):
        band = np.isin(kind, ['c', 'r']) & (level == lv)
        if not (level >= lv).any():
            continue
        full = (level >= lv) & ~band
        zero = level < lv
        d_full = dist_to(full, gx, gy) + jitter
        d_zero = dist_to(zero, gx, gy) - jitter
        d_full = np.maximum(d_full, 0)
        d_zero = np.maximum(d_zero, 0)
        with np.errstate(invalid='ignore', divide='ignore'):
            f = np.where(np.isinf(d_zero), 1.0, np.where(np.isinf(d_full), 0.0, d_zero / (d_full + d_zero + 1e-9)))
        z += H * np.clip(f, 0, 1)
        band_any |= cell_of(band, gx, gy)
    return z, band_any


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
    """Each ramp: its cell box, which way it falls ('s' falls to the south) and its top level."""
    out = []
    n = kind.shape[0]
    for cells in _components(kind == 'r'):
        xs, ys = [c[0] for c in cells], [c[1] for c in cells]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        lv = int(level[y0, x0])
        low = {
            's': y1 + 1 < n and (level[y1 + 1, x0:x1 + 1] < lv).all(),
            'n': y0 - 1 >= 0 and (level[y0 - 1, x0:x1 + 1] < lv).all(),
            'e': x1 + 1 < n and (level[y0:y1 + 1, x1 + 1] < lv).all(),
            'w': x0 - 1 >= 0 and (level[y0:y1 + 1, x0 - 1] < lv).all(),
        }
        way = next((k for k in ('s', 'n', 'e', 'w') if low[k]), 's')
        out.append({'box': (x0, y0, x1, y1), 'way': way, 'level': lv})
    return out


def _ramp_axes(r, gx, gy):
    """A ramp's run from its foot (t 0) to its top (t 1) and how far a sample is inside its sides (0 at 0.12 cells
    outside them, 1 from 0.28 cells inside)."""
    x0, y0, x1, y1 = r['box']
    into = RAMP_INTO[r['way']]
    if r['way'] in ('s', 'n'):
        a, b = (y1 + 1, y0 - into) if r['way'] == 's' else (y0, y1 + 1 + into)
        t, along, edge = (gy - a) / (b - a), gy, np.minimum(gx - x0, x1 + 1 - gx)
    else:
        a, b = (x1 + 1, x0 - into) if r['way'] == 'e' else (x0, x1 + 1 + into)
        t, along, edge = (gx - a) / (b - a), gx, np.minimum(gy - y0, y1 + 1 - gy)
    inside = (along >= min(a, b)) & (along <= max(a, b))
    return np.clip(t, 0, 1), inside, np.clip((edge + 0.12) / 0.4, 0, 1)


def apply_ramps(z, rlist, gx, gy):
    """Each ramp a straight slope from its foot to its top, running on into the top by RAMP_INTO; its sides slope in
    over 0.4 cells as rock walls. Returns which way each sample's ramp runs (1 north-south, 2 east-west, WALL on its
    side walls, 0 none) and its fade: how opaque it is drawn, so it melts into the ground at its foot and top."""
    way = np.zeros(gx.shape, dtype=np.int8)
    fade = np.zeros(gx.shape)
    for r in rlist:
        t, inside, side = _ramp_axes(r, gx, gy)
        lo, hi = H * (r['level'] - 1), H * r['level']
        w = np.where(inside, side, 0.0)
        z[:] = z * (1 - w) + np.minimum(z, lo + (hi - lo) * t) * w
        foot = np.clip(t / 0.18, 0, 1)
        floor = inside & (w >= 0.85)
        wall = inside & (w > 0.02) & ~floor
        way[floor] = 1 if r['way'] in ('s', 'n') else 2
        way[wall] = WALL
        f = np.minimum(foot, np.clip((1 - t) / 0.3, 0, 1))
        fade = np.where(floor, np.maximum(fade, f), np.where(wall, np.maximum(fade, foot), fade))
    return way, fade


def _runs(mask, axis):
    """For each cell of `mask`: how many cells of the run it is in lie before it (along `axis`) and after it."""
    m = mask if axis == 0 else mask.T
    n = m.shape[0]
    before = np.zeros(m.shape)
    after = np.zeros(m.shape)
    before[0] = np.where(m[0], 99, 0)  # a feature at the map's border runs on beyond it
    after[n - 1] = np.where(m[n - 1], 99, 0)
    for i in range(1, n):
        before[i] = np.where(m[i] & m[i - 1], before[i - 1] + 1, 0)
    for i in range(n - 2, -1, -1):
        after[i] = np.where(m[i] & m[i + 1], after[i + 1] + 1, 0)
    return (before, after) if axis == 0 else (before.T, after.T)


def hollow(mask, depth, far, near, side, gx, gy, wobble=0.0, seed=0):
    """A canyon or river bed: 0 at its lips, -depth inside. Its far (north) wall falls across `far` rows, the near
    (south) one across `near`, the sides across `side` cells. Measured along the cell's own column and row; the lips
    move inward by up to `wobble` cells, so they wander instead of following the cell edges."""
    up, down = _runs(mask, 0)
    left, right = _runs(mask, 1)
    inside = cell_of(mask, gx, gy)
    fy, fx = gy - np.floor(gy), gx - np.floor(gx)
    w = wobble * (0.5 + 0.5 * noise(gx, gy, (0.9, 2.1, 4.7), seed))
    a = np.maximum(0, cell_of(up, gx, gy) + fy - w)  # from the north lip
    b = np.maximum(0, cell_of(down, gx, gy) + 1 - fy - w)  # to the south lip
    c = np.maximum(0, np.minimum(cell_of(left, gx, gy) + fx, cell_of(right, gx, gy) + 1 - fx) - w)
    prof = np.minimum(1, a / far) * np.minimum(1, b / near) * np.minimum(1, c / side)
    return np.where(inside, -depth * prof, 0.0)


def ford_bed(kind, gx, gy):
    """A ford's gravel bar: just breaking the water in patches across the ford, sinking into the bed over half a cell
    past its ends (-inf away from fords)."""
    d = dist_to(kind == 'f', gx, gy, reach=1)
    bar = WATER - 0.01 + 0.07 * noise(gx, gy, (3.0, 7.0, 13.0), 9)
    return np.where(np.isinf(d), -np.inf, bar - 0.5 * np.clip(d / 0.6, 0, 1))


def fades(kind, level, z, way, ramp_fade, gx, gy):
    """How opaque each sample is drawn: a canyon's or river's lip melts into the ground until it is 0.12 deep (so the
    wandering lips show), a cliff's foot over its lowest 0.12, a ramp by its own fade; the rest is opaque."""
    k = cell_of(kind, gx, gy)
    lv = cell_of(level, gx, gy)
    hollow_ = np.isin(k, ['n', 'w', 'f'])
    cliff = k == 'c'
    out = np.ones_like(z)
    out = np.where(hollow_, np.clip(-z / 0.12, 0, 1), out)
    out = np.where(cliff, np.clip((z - H * (lv - 1)) / 0.12, 0, 1), out)
    return np.where(way > 0, ramp_fade, out)


def gravel(kind, gx, gy):
    """How much of the bed is a ford's gravel: all of the ford, thinning out in patches over a cell past it."""
    d = dist_to(kind == 'f', gx, gy, reach=2)
    n = noise(gx, gy, (2.0, 5.0), 21)
    return np.clip(1 - d / 0.9 + 0.35 * n, 0, 1)


def smooth(z, passes=2):
    for _ in range(passes):
        p = np.pad(z, 1, mode='edge')
        z = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 4 * p[1:-1, 1:-1]) / 8.0
    return z


def heights(kind, level):
    """z at every sample, and masks: on a ramp's slope, in a cliff band, in a canyon, in a river, on a ford."""
    n = kind.shape[0]
    gx, gy = sample_grid(n)
    jitter = 0.22 * noise(gx, gy, (0.8, 1.9, 4.3), 3) + 0.06 * noise(gx, gy, (9.0, 17.0), 5)
    z, band = plateaus(kind, level, gx, gy, jitter)
    on_ramp, fade = apply_ramps(z, ramps(kind, level), gx, gy)
    canyon = np.isin(kind, ['n'])
    river = np.isin(kind, ['w', 'f'])
    z = z + hollow(canyon, CANYON, CANYON * COT, 0.15, 0.8, gx, gy, 0.3, 11)
    z = z + hollow(river, RIVER, RIVER * COT, 0.15, 0.45, gx, gy, 0.6, 13)
    z = np.where(cell_of(river, gx, gy), np.maximum(z, ford_bed(kind, gx, gy)), z)
    z = smooth(z, 1)
    fade = fades(kind, level, z, on_ramp, fade, gx, gy)
    masks = {'ramp': on_ramp, 'band': band, 'canyon': cell_of(canyon, gx, gy), 'river': cell_of(river, gx, gy),
             'ford': cell_of(kind == 'f', gx, gy), 'fade': fade, 'gravel': gravel(kind, gx, gy)}
    return gx, gy, z, masks


def to_blender(gx, gy, z):
    """Where a sample goes in Blender so it projects onto its cell."""
    return gx, -gy - z * COT, z
