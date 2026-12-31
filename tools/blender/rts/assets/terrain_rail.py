"""The dead railway of the steppe (doc 266): a bed of broken stone along the crown of a bank, sleepers rotted, askew and
missing, two rusted rails that end bent where the bank breaks off, one of them torn away for a stretch; weeds between
them. `line()` takes the map's `rail` rectangle (north to south) in the map's own cells and runs on over the rim as far
as the bank does. Built in the terrain's sheared space (doc 186)."""
import math

import bpy
import numpy as np

from kit import heightfield as HF
from kit import steppe_mats as SM
from kit import timber as T

RIM = 8
GAUGE = 0.62  # from rail to rail, in cells
STEP = 0.36  # from sleeper to sleeper
BED = 0.085  # how high the bed stands


def _reach(level, x0, x1, y0, y1):
    """The rectangle's rows on the rim's grid, run on over the map's edge while the bank does."""
    top, end = y0 + RIM, y1 + RIM
    if y0 == 0:
        while top > 0 and (level[top - 1, x0 + RIM:x1 + RIM] > 0).all():
            top -= 1
    if y1 + 2 * RIM + 1 >= level.shape[0]:
        while end < level.shape[0] - 1 and (level[end + 1, x0 + RIM:x1 + RIM] > 0).all():
            end += 1
    return top + 0.15, end + 0.85


def _bed(name, mid, y0, y1, mat):
    """The ballast: a low flat-topped mound with ragged shoulders, melting into the turf at its edges ('fade')."""
    nu, nv = 26, max(2, int((y1 - y0) * 12))
    u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv))
    gy = y0 + v * (y1 - y0)
    wave = 0.1 * np.sin(gy * 2.3) + 0.07 * np.sin(gy * 5.1 + 1) + 0.05 * np.sin(gy * 11.7 + 2)
    ends = np.clip(np.minimum(gy - y0, y1 - gy) / 0.5, 0, 1)
    body = np.clip((1 - np.abs(u) * (1.0 + wave)) / 0.38, 0, 1) * ends
    z = HF.H + BED * body * body * (3 - 2 * body) + 0.004
    gx = mid + u * 0.78
    verts = np.stack(HF.to_blender(gx, gy, z), axis=-1).reshape(-1, 3)
    a = (np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1)[None, :]).ravel()
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], np.stack([a + nu, a + nu + 1, a + 1, a], axis=-1).tolist())
    for key, kind, arr in (('gpos', 'FLOAT_VECTOR', np.stack([gx - RIM, RIM - gy, z], axis=-1).reshape(-1, 3)), ('fade', 'FLOAT', np.clip(body * 2.2 + 0.6 * wave, 0, 1))):
        me.attributes.new(key, kind, 'POINT').data.foreach_set('vector' if kind == 'FLOAT_VECTOR' else 'value', arr.astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.materials.append(mat)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))


def _sleepers(t, mid, y0, y1, rnd):
    """Sleepers: grey, split, a few askew, a few gone."""
    y = y0 + 0.2
    while y < y1 - 0.1:
        if rnd.random() > 0.13:
            turn = rnd.gauss(0, 0.035) if rnd.random() < 0.85 else rnd.uniform(-0.4, 0.4)
            half, off, z = rnd.uniform(0.43, 0.5), rnd.gauss(0, 0.02), HF.H + BED + rnd.uniform(-0.012, 0.012)
            ends = [HF.to_blender(mid + off + s * half * math.cos(turn), y + s * half * math.sin(turn), z) for s in (-1, 1)]
            t.plank(*ends, 0.15, 0.05, warp=0.004, broken=(0.03, 0.12 if rnd.random() < 0.2 else 0.03))
        y += STEP * rnd.uniform(0.94, 1.06)


def _rail(t, x, y0, y1, bent, rnd):
    """One rail from y0 to y1, its foot, web and head; an end in `bent` (north, south) sags over the break and twists off."""
    steps = max(3, int((y1 - y0) / 0.4))
    prev = None
    for i in range(steps + 1):
        gy = y0 + (y1 - y0) * i / steps
        over = max(0.0, 1 - (gy - y0) / 0.9) * bent[0] + max(0.0, 1 - (y1 - gy) / 0.9) * bent[1]
        at = HF.to_blender(x + 0.012 * math.sin(gy * 1.1 + x) + 0.2 * over * over, gy, HF.H + BED + 0.075 - 0.13 * over * over)
        if prev is not None:
            t.plank(prev, at, 0.05, 0.028, mat=1, warp=0.0, segs=1, rv=rnd.uniform(0.35, 0.65))
            low = [(q[0], q[1], q[2] - 0.034) for q in (prev, at)]
            t.plank(*low, 0.075, 0.016, mat=1, warp=0.0, segs=1, rv=0.2)
        prev = at


def _rails(t, mid, y0, y1, ends, rnd):
    """The two rails; from the eastern one a stretch is gone where the line is long enough."""
    _rail(t, mid - GAUGE / 2, y0 - 0.35 * ends[0], y1 + 0.45 * ends[1], ends, rnd)
    x = mid + GAUGE / 2
    if y1 - y0 < 12:
        _rail(t, x, y0, y1 + 0.2 * ends[1], ends, rnd)
        return
    cut = y0 + (y1 - y0) * rnd.uniform(0.4, 0.6)
    _rail(t, x, y0, cut, (ends[0], 0.5), rnd)
    _rail(t, x, cut + rnd.uniform(2.0, 3.0), y1, (0.4, ends[1]), rnd)


def line(p, rect, level, z, mats, rnd, near, tuft):
    """One stretch of railway: bed, sleepers, rails, and weeds (into the plant `p`)."""
    x0, ya, x1, yb = rect
    y0, y1 = _reach(level, x0, x1, ya, yb)
    if near is not None:  # only as far as something is rendered (the rim's ring or the map's own rows)
        rows = [y for y in np.arange(y0, y1, 0.25) if near(np.array([x0 + RIM]), np.array([y])).any()]
        if not rows:
            return
    mid = (x0 + x1) / 2 + RIM
    _bed(f'bed{ya}', mid, y0, y1, mats['ballast'])
    t = T.Timber(100 + ya)
    _sleepers(t, mid, y0, y1, rnd)
    _rails(t, mid, y0, y1, (1.0 if ya > 0 else 0.0, 1.0 if y1 < level.shape[0] - 1.2 else 0.0), rnd)
    t.obj(f'rails{ya}', [SM.boards(f'sleeper{ya}', base=(0.115, 0.092, 0.07), foot=0.0), SM.iron(f'rail{ya}', foot=0.0)])
    for _ in range(int((y1 - y0) * 3)):
        gx, gy = mid + rnd.gauss(0, 0.42), rnd.uniform(y0, y1)
        tuft(p, HF.to_blender(gx, gy, HF.H + BED * 0.7), rnd, rnd.uniform(0.07, 0.19))
