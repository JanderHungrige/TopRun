"""The trench's shape and what lies around it (doc 181): the channel, a sandbag parapet on its north rim (two courses,
gaps to fire through) and along its sides, spoil and clods on its south rim, a few props on the ground beside it,
and a damaged cell's cave-ins. Sacks on the rim sit on the cell's own lattice (every 0.2 cells), so a neighbour's
parapet goes on without a gap or a doubled sack."""
import math

from kit import sacks as K
from kit import shapes as S
from kit.trench_shape import DIRS, HALF_W

DEPTH = 0.38
PARAPET = 0.075


def _clear(sh, pts):
    return not any(sh.inside(x, y, 1.3) for x, y in pts)


def _parapet_sack(name, sh, line, t, c, r, mat, rnd):
    x, y, heading = line.at(t, PARAPET)
    dx, dy = math.cos(heading) * 0.08, math.sin(heading) * 0.08
    if not _clear(sh, [(x - dx, y - dy), (x + dx, y + dy)]):
        return None
    return K.sack(name, (x, y, K.course_z(c)), heading, mat['burlap'], r, rnd, squash=0.05 * (1 - c))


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


def rim(sh, r, mat, rnd, drnd, damaged):
    """Sacks on the north and side rims (two courses on the north, one on the sides), spoil where the rim faces south, and
    an inner corner's sack where the arms of a crossing meet."""
    for i, line in enumerate(sh.rims()):
        for c in range(2):
            for k, t in enumerate(line.spots(c)):
                ox, oy = line.out(t)
                if oy < -0.3 or (c and (oy < 0.6 or rnd.random() < 0.18)):
                    continue
                s = _parapet_sack(f'par{i}_{c}_{k}', sh, line, t, c, r, mat, rnd)
                if s is not None and damaged:
                    _slump(s, (-ox, -oy), drnd)
        _spoil(f'spoil{i}', sh, line, r, mat, rnd)
    if hasattr(sh, 'bend'):
        return
    for (bx, by) in ((2, 1), (8, 1), (2, 4), (8, 4)):
        if sh.mask & bx and sh.mask & by:
            sx, sy = DIRS[bx][0], DIRS[by][1]
            d = HALF_W + PARAPET
            K.sack(f'corner{bx}{by}', (sx * d, sy * d, K.course_z(0)), math.radians(45 * sx * sy), mat['burlap'], r,
                   rnd, scale=0.85)


def _spoil(name, sh, line, r, mat, rnd):
    """Dug earth where the rim faces south: clods and small lumps, thick by the edge and thinning out, so the rim reads as
    dug without a heap that would hide the trench from the camera."""
    for j in range(26):
        t = rnd.uniform(max(line.lo, -0.48), min(line.hi, line.hi if hasattr(sh, 'bend') else 0.48))
        off = 0.02 + rnd.random() ** 2 * 0.2
        size = rnd.uniform(0.008, 0.024) * (1.4 if off < 0.07 else 1.0)
        turn = (rnd.uniform(-0.4, 0.4), 0.0, rnd.uniform(0, 3.1))
        if line.out(t)[1] > -0.3:
            continue
        x, y, _ = line.at(t, off)
        if max(abs(x), abs(y)) > 0.49 or not _clear(sh, [(x, y), line.at(t, off - 0.02)[:2]]):
            continue
        S.sphere(f'{name}_{j}', size, (x, y, size * 0.1), mat['spoil'], r, scale=(1.3, 1.0, 0.6), rot=turn, seg=8)


SPOTS = ((-0.4, -0.4), (0.4, -0.4), (-0.4, 0.4), (0.4, 0.4))


def props(sh, r, mat, rnd, damaged):
    """None, one or two of: a crate or two, a pair of jerrycans, a shovel stuck in the ground, a field telephone on its
    crate — on the ground in the cell's corners, clear of the channel."""
    count = 0 if rnd.random() < 0.35 else (1 if rnd.random() < 0.7 else 2)
    spots = [s for s in SPOTS if _clear(sh, [(s[0] + dx, s[1] + dy) for dx in (-0.08, 0.08) for dy in (-0.08, 0.08)])]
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


def cave_in(sh, r, mat, drnd):
    """One or two sections of wall slid into the channel as a slope of earth."""
    walls = sh.rims()
    drnd.shuffle(walls)
    for i, line in enumerate(walls[:drnd.randint(1, 2)]):
        lo, hi = (line.lo + 0.1, line.hi - 0.1) if hasattr(sh, 'bend') else (max(line.lo, -0.4), min(line.hi, 0.4))
        t = drnd.uniform(lo, hi) if hi > lo else (line.lo + line.hi) / 2
        x, y, heading = line.at(t, -0.05)
        S.sphere(f'cave{i}', 0.13, (x, y, -DEPTH * 0.7), mat['earth'], r, scale=(1.6, 1.0, 1.3), rot=(0, 0, heading), seg=14)
        for j in range(4):
            cx, cy, _ = line.at(t + drnd.uniform(-0.12, 0.12), drnd.uniform(-0.2, -0.08))
            S.sphere(f'cave{i}_{j}', drnd.uniform(0.02, 0.04), (cx, cy, -DEPTH + 0.01), mat['earth'], r,
                     scale=(1.3, 1.0, 0.6), seg=8)
