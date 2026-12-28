"""The trench's shape and what lies around it (doc 181): the channel, a sandbag parapet on its north rim (two courses,
gaps to fire through) and along its sides, spoil and clods on its south rim, a few props on the ground beside it,
and a damaged cell's cave-ins. Sacks on the rim sit on the cell's own lattice (every 0.2 cells), so a neighbour's
parapet goes on without a gap or a doubled sack."""
import math

from kit import sacks as K
from kit import shapes as S

HALF_W = 0.16
DEPTH = 0.38
REACH = 0.9
DIRS = {1: (0, 1), 2: (1, 0), 4: (0, -1), 8: (-1, 0)}
PARAPET = 0.075


def inside(mask, x, y, reach=REACH):
    if abs(x) <= HALF_W and abs(y) <= HALF_W:
        return True
    for bit, (dx, dy) in DIRS.items():
        if mask & bit:
            along, across = x * dx + y * dy, abs(x * dy - y * dx)
            if 0 <= along <= reach and across <= HALF_W:
                return True
    return False


def runs(mask):
    """The channel's walls as straight runs (a, b, normal into the channel): on each of the four wall lines, the part
    beside the centre square (there when that side has no arm) and the parts along the arms (there when they are)."""
    out = []
    lines = ((True, HALF_W, -1, (4, 2, 1)), (True, -HALF_W, 1, (4, 8, 1)),
             (False, HALF_W, -1, (8, 1, 2)), (False, -HALF_W, 1, (8, 4, 2)))
    for along_y, val, sign, (low, side, high) in lines:
        segs = [(-REACH, -HALF_W, bool(mask & low)), (-HALF_W, HALF_W, not mask & side),
                (HALF_W, REACH, bool(mask & high)), (0.0, 0.0, False)]
        cur = None
        for lo, hi, on in segs:
            if on:
                cur = (cur[0], hi) if cur else (lo, hi)
            elif cur:
                pt = (lambda t, v=val: (v, t)) if along_y else (lambda t, v=val: (t, v))
                out.append((pt(cur[0]), pt(cur[1]), (sign, 0) if along_y else (0, sign)))
                cur = None
    return out


def _line(run):
    """A run as (along_y, its fixed coordinate, lo, hi, a point at (t, distance out from the wall))."""
    (ax, ay), (bx, by), n = run
    along_y = ax == bx
    fixed, lo, hi = (ax, min(ay, by), max(ay, by)) if along_y else (ay, min(ax, bx), max(ax, bx))
    if along_y:
        return along_y, lo, hi, lambda t, off: (fixed - n[0] * off, t)
    return along_y, lo, hi, lambda t, off: (t, fixed - n[1] * off)


def _clear(mask, pts):
    return not any(inside(mask, x, y, 1.3) for x, y in pts)


def _parapet_sack(name, mask, at, t, c, along_y, r, mat, rnd):
    x, y = at(t, PARAPET)
    ends = [at(t - 0.08, PARAPET), at(t + 0.08, PARAPET)]
    if not _clear(mask, ends):
        return None
    return K.sack(name, (x, y, K.course_z(c)), math.radians(90) if along_y else 0.0, mat['burlap'], r, rnd,
                  squash=0.05 * (1 - c))


def _slump(obj, n, drnd):
    """A parapet sack knocked into the channel, or gone."""
    roll = drnd.random()
    if roll < 0.15:
        obj.hide_render = True
        for ch in obj.children:
            ch.hide_render = True
    elif roll < 0.45:
        obj.location.x += n[0] * 0.13
        obj.location.y += n[1] * 0.13
        obj.location.z = -drnd.uniform(0.02, 0.12)
        obj.rotation_euler.x += drnd.uniform(-0.8, 0.8)
        obj.rotation_euler.y += drnd.uniform(-0.6, 0.6)


def rim(mask, r, mat, rnd, drnd, damaged):
    """Sacks on the north and side rims (two courses on the north, one on the sides), spoil on the south rim, and an
    inner corner's sack where two arms meet."""
    for i, run in enumerate(runs(mask)):
        along_y, lo, hi, at = _line(run)
        if run[2] == (0, 1):
            _spoil(f'spoil{i}', mask, at, lo, hi, r, mat, rnd)
            continue
        courses = 2 if run[2] == (0, -1) else 1
        for c in range(courses):
            for k in range(-2, 3 if c == 0 else 3):
                t = k * 0.2 + (0.1 if c else 0.0)
                if not (lo - 0.08 <= t <= hi + 0.08) or abs(t) > 0.5 or (c and rnd.random() < 0.18):
                    continue
                s = _parapet_sack(f'par{i}_{c}_{k}', mask, at, t, c, along_y, r, mat, rnd)
                if s is not None and damaged:
                    _slump(s, run[2], drnd)
    for (bx, by) in ((2, 1), (8, 1), (2, 4), (8, 4)):
        if mask & bx and mask & by:
            sx, sy = DIRS[bx][0], DIRS[by][1]
            d = HALF_W + PARAPET
            K.sack(f'corner{bx}{by}', (sx * d, sy * d, K.course_z(0)), math.radians(45 * sx * sy), mat['burlap'], r,
                   rnd, scale=0.85)


def _spoil(name, mask, at, lo, hi, r, mat, rnd):
    """Dug earth on the south rim: clods and small lumps, thick by the edge and thinning out, so the rim reads as dug
    without a heap that would hide the trench from the camera."""
    for j in range(26):
        t = rnd.uniform(max(lo, -0.48), min(hi, 0.48))
        off = 0.02 + rnd.random() ** 2 * 0.2
        x, y = at(t, off)
        if not _clear(mask, [(x, y), at(t, off - 0.02)]):
            continue
        size = rnd.uniform(0.008, 0.024) * (1.4 if off < 0.07 else 1.0)
        S.sphere(f'{name}_{j}', size, (x, y, size * 0.1), mat['spoil'], r, scale=(1.3, 1.0, 0.6),
                 rot=(rnd.uniform(-0.4, 0.4), 0.0, rnd.uniform(0, 3.1)), seg=8)


SPOTS = ((-0.4, -0.4), (0.4, -0.4), (-0.4, 0.4), (0.4, 0.4))


def props(mask, r, mat, rnd, damaged):
    """None, one or two of: a crate or two, a pair of jerrycans, a shovel stuck in the ground, a field telephone on its
    crate — on the ground in the cell's corners, clear of the channel."""
    count = 0 if rnd.random() < 0.35 else (1 if rnd.random() < 0.7 else 2)
    spots = [s for s in SPOTS if _clear(mask, [(s[0] + dx, s[1] + dy) for dx in (-0.08, 0.08) for dy in (-0.08, 0.08)])]
    rnd.shuffle(spots)
    for i, (x, y) in enumerate(spots[:count]):
        kind = rnd.choice([_crates, _cans, _shovel, _phone])
        kind(f'prop{i}', x, y, r, mat, rnd)


def _crates(name, x, y, r, mat, rnd):
    rz = rnd.uniform(-0.5, 0.5)
    S.box(name, (0.11, 0.075, 0.06), (x, y, 0.03), mat['crate'], r, bevel=0.006, rot=(0, 0, rz))
    if rnd.random() < 0.6:
        S.box(name + 'b', (0.1, 0.07, 0.055), (x + 0.01, y, 0.088), mat['crate'], r, bevel=0.006,
              rot=(0, 0, rz + rnd.uniform(-0.3, 0.3)))


def _cans(name, x, y, r, mat, rnd):
    rz = rnd.uniform(-0.6, 0.6)
    for k in (-1, 1):
        dx, dy = math.cos(rz) * k * 0.03, math.sin(rz) * k * 0.03
        S.box(f'{name}{k}', (0.05, 0.075, 0.09), (x + dx, y + dy, 0.045), mat['can'], r, bevel=0.008, rot=(0, 0, rz))
        S.box(f'{name}{k}h', (0.012, 0.03, 0.012), (x + dx, y + dy, 0.096), mat['can'], r, bevel=0.003, rot=(0, 0, rz))


def _shovel(name, x, y, r, mat, rnd):
    tilt, rz = rnd.uniform(0.3, 0.5), rnd.uniform(0, 6.28)
    S.cyl(name, 0.007, 0.2, (x, y, 0.08), mat['handle'], r, rot=(tilt, 0.0, rz), verts=8, bevel=0.0)
    S.box(name + 'blade', (0.045, 0.006, 0.05), (x, y, 0.0), mat['metal'], r, bevel=0.002, rot=(tilt, 0.0, rz))


def _phone(name, x, y, r, mat, rnd):
    rz = rnd.uniform(-0.4, 0.4)
    S.box(name, (0.1, 0.075, 0.05), (x, y, 0.025), mat['crate'], r, bevel=0.005, rot=(0, 0, rz))
    S.box(name + 'set', (0.05, 0.04, 0.03), (x, y, 0.065), mat['can'], r, bevel=0.004, rot=(0, 0, rz))
    S.cyl(name + 'hand', 0.006, 0.045, (x, y, 0.085), mat['metal'], r, rot=(0.0, 1.57, rz), verts=8, bevel=0.0)


def cave_in(mask, r, mat, drnd):
    """One or two sections of wall slid into the channel as a slope of earth."""
    walls = list(runs(mask))
    drnd.shuffle(walls)
    for i, run in enumerate(walls[:drnd.randint(1, 2)]):
        along_y, lo, hi, at = _line(run)
        t = drnd.uniform(max(lo, -0.4), min(hi, 0.4)) if min(hi, 0.4) > max(lo, -0.4) else (lo + hi) / 2
        x, y = at(t, -0.05)
        S.sphere(f'cave{i}', 0.13, (x, y, -DEPTH * 0.7), mat['earth'], r, scale=(1.0 if along_y else 1.6,
                 1.6 if along_y else 1.0, 1.3), seg=14)
        for j in range(4):
            cx, cy = at(t + drnd.uniform(-0.12, 0.12), drnd.uniform(-0.2, -0.08))
            S.sphere(f'cave{i}_{j}', drnd.uniform(0.02, 0.04), (cx, cy, -DEPTH + 0.01), mat['earth'], r,
                     scale=(1.3, 1.0, 0.6), seg=8)
