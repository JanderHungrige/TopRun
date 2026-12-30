"""What the camp is sewn from (doc 220): wall tents with sagging roofs and tied-back doors, and camouflage nets hung over
poles - scrim strips on a sagging net, ragged at the edge, so light falls through them in spots. Metres."""
import math

import bmesh
import numpy as np
from mathutils import Vector

import noise2 as N
from kit import shapes as S


def sheet(name, xyz, mat, parent, thick=0.0):
    """A cloth through a grid of points (rows × columns × 3)."""
    rows, cols, _ = xyz.shape
    bm = bmesh.new()
    v = [[bm.verts.new(xyz[j, i]) for i in range(cols)] for j in range(rows)]
    for j in range(rows - 1):
        for i in range(cols - 1):
            bm.faces.new((v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]))
    obj = S._mesh_object(name, bm, mat, parent)
    S._smooth(obj)
    if thick:
        obj.modifiers.new('thick', 'SOLIDIFY').thickness = thick
    return obj


def _roof(o, w, l, wall, ridge, mat, seed, bays):
    """The roof sheet: high along the ridge pole, hollow between the poles, hanging a little over the walls."""
    s, v = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(0, 1, 49))
    a = np.abs(s)
    reach = w / 2 + 0.28
    hollow = 0.16 * a * (1 - a) * 4 * (0.6 + 0.4 * np.sin(v * bays * math.pi) ** 2)
    pull = 0.035 * np.abs(np.sin(v * bays * 2 * math.pi)) * a ** 3
    dip = 0.05 * np.sin(v * bays * math.pi) ** 2 * (1 - a)
    x = s * reach
    y = (v - 0.5) * (l + 0.5)
    z = ridge - (ridge - wall + 0.12) * a - hollow * 0.55 - dip - pull
    z += 0.035 * N.fbm(s * 3.0 + seed, v * l * 0.9, 3, seed) * (0.3 + a)
    return sheet('roof', np.stack([x, y, z], -1), mat, o)


def _wall(o, side, w, l, wall, mat, seed):
    v, u = np.meshgrid(np.linspace(0, 1, 49), np.linspace(0, 1, 13), indexing='ij')
    folds = 0.045 * np.sin(v * l * 5.2 + 2.0 * N.fbm(v * 6, u * 2, 2, seed)) * (1 - u * 0.5)
    x = side * (w / 2 + folds + 0.06 * np.sin(u * math.pi))
    return sheet('wall', np.stack([x, (v - 0.5) * l, u * wall], -1), mat, o)


def _front(o, w, l, wall, ridge, mat, seed, gap):
    """The front, its door flaps drawn aside and tied: each half hangs in folds from the slope to the ground."""
    for side in (-1, 1):
        u, t = np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 25))
        tied = gap * np.interp(t, [0.0, 0.4, 0.78, 1.0], [0.8, 1.0, 0.5, 0.0])  # drawn aside at the ties, closed at the peak
        inner = tied * (w / 2)
        x = inner + (w / 2 - inner) * u
        top = wall + (ridge - 0.1 - wall) * (1 - np.clip(x / (w / 2), 0, 1))
        folds = 0.07 * np.sin(u * 16 + seed) * (1 - u) * (0.4 + t)
        y = -l / 2 + 0.04 + folds
        sheet('front', np.stack([side * x, y, t * top], -1), mat, o)
    x, t = np.meshgrid(np.linspace(-1, 1, 21), np.linspace(0, 1, 9))
    top = wall + (ridge - 0.08 - wall) * (1 - np.abs(x))
    sheet('back', np.stack([x * w / 2, np.full(x.shape, l / 2 - 0.03), t * top], -1), mat, o)


def _guys(o, w, l, wall, m, bays):
    for side in (-1, 1):
        for k in range(bays * 2 + 1):
            y = (k / (bays * 2) - 0.5) * (l + 0.3)
            a = (side * (w / 2 + 0.24), y, wall - 0.13)
            b = (side * (w / 2 + 1.25), y * 1.1, 0.0)
            S.pipe('guy', [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.03), b], 0.012, m['rope'], o)
            S.cyl('peg', 0.025, 0.24, (b[0], b[1], 0.08), m['wood'], o, rot=(0, side * -0.4, 0), verts=6, bevel=0.0)


def tent(o, m, mat, w=4.4, l=6.0, wall=1.45, ridge=3.0, seed=1, gap=0.42, bays=2):
    """A wall tent, its door at -y, on the holder `o`."""
    _roof(o, w, l, wall, ridge, mat, seed, bays)
    for side in (-1, 1):
        _wall(o, side, w, l, wall, mat, seed + side)
    _front(o, w, l, wall, ridge, mat, seed, gap)
    _guys(o, w, l, wall, m, bays)
    S.cyl('ridge_pole', 0.045, ridge + 0.12, (0, -l / 2 - 0.1, ridge / 2 + 0.04), m['wood'], o, verts=8, bevel=0.0)
    S.cyl('ridge_beam', 0.04, l + 0.7, (0, 0, ridge - 0.03), m['wood'], o, rot=(math.radians(90), 0, 0), verts=8, bevel=0.0)
    S.box('floor', (w - 0.1, l - 0.1, 0.03), (0, 0, 0.03), m['plank'], o, bevel=0.0)


def _hang(shape, pins, sag, rounds):
    """A net at rest: every free point sinks to a little below its neighbours, the pinned ones stay."""
    held = np.full(shape, np.nan)
    for (j, i), h in pins.items():
        held[j, i] = h
    fixed = ~np.isnan(held)
    z = np.where(fixed, held, np.nanmean(held))
    for _ in range(rounds):
        p = np.pad(z, 1, mode='edge')
        z = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4 - sag
        z[fixed] = held[fixed]
    return z


def _leaf(bm, tone, c, d, n, length, width, t, droop):
    """A leaf of cloth cut from the net: lies along it, its tip bent off."""
    s = n.cross(d).normalized() * width / 2
    a, b = c - d * length / 2, c + d * length * 0.1 + n * 0.02
    tip = c + d * length / 2 + n * 0.03 - Vector((0, 0, droop))
    v = [bm.verts.new(p) for p in (a - s * 0.5, a + s * 0.5, b + s, b - s, tip)]
    for f in ((v[0], v[1], v[2], v[3]), (v[3], v[2], v[4])):
        bm.faces.new(f)[tone] = t


def _lie(rect, pins, step, sag, rounds):
    """The net's grid and how it hangs."""
    x0, y0, x1, y1 = rect
    xs, ys = np.meshgrid(np.linspace(x0, x1, int((x1 - x0) / step) + 1), np.linspace(y0, y1, int((y1 - y0) / step) + 1))
    held = {}
    for px, py, h, r in pins:
        d = np.hypot(xs - px, ys - py)
        for j, i in zip(*np.where(d <= max(r, d.min() + 1e-6))):
            held[j, i] = h
    return xs, ys, _hang(xs.shape, held, sag, rounds)


def _bitten(xs, ys, pins, bite):
    """How deep the edge is drawn in at each point: taut at the pins, in long bights between them."""
    away = np.min([np.hypot(xs - p[0], ys - p[1]) for p in pins], axis=0)
    return bite * np.clip(away / 2.0, 0, 1) * (0.7 + 0.5 * N.fbm(xs * 1.1, ys * 1.1, 3, 61))


def net(name, parent, rect, pins, mats2, rnd, leaves, step=0.14, sag=0.0011, rounds=3000, bite=0.7):
    """A camouflage net over `rect` (x0, y0, x1, y1), held at `pins` [(x, y, height, radius)]: cut cloth with `leaves`
    standing off it, its edge drawn in between the pins. `mats2` = (net cloth, leaves)."""
    xs, ys, z = _lie(rect, pins, step, sag, rounds)
    x0, y0, x1, y1 = rect
    edge = np.minimum.reduce([xs - x0, x1 - xs, ys - y0, y1 - ys])
    inside = edge >= _bitten(xs, ys, pins, bite)
    z = z + 0.05 * N.fbm(xs * 1.6, ys * 1.6, 3, 19)
    bm = bmesh.new()
    v = {(j, i): bm.verts.new((xs[j, i], ys[j, i], z[j, i])) for j, i in np.argwhere(inside)}
    for j, i in v:
        ring = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
        if all(k in v for k in ring):
            bm.faces.new([v[k] for k in ring])
    blotch = np.clip(0.5 + 0.62 * N.fbm(xs * 0.52, ys * 0.52, 2, 77), 0, 0.999)
    sheet_obj = S._mesh_object(name, bm, mats2[0], parent)
    sheet_obj.data.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', np.array([blotch[k] for k in v], dtype=np.float32))
    S._smooth(sheet_obj)
    keep = np.argwhere(inside)
    gz, gx = np.gradient(z, step)
    bm = bmesh.new()
    tone = bm.faces.layers.float.new('tone')
    for _ in range(leaves):
        j, i = keep[rnd.randrange(len(keep))]
        n = Vector((-gx[j, i], -gz[j, i], 1.0)).normalized() * rnd.choice((1, 1, -1))
        a = rnd.uniform(0, math.tau)
        d = Vector((math.cos(a), math.sin(a), 0))
        d = (d - n * d.dot(n)).normalized()
        c = Vector((xs[j, i] + rnd.uniform(-step, step) / 2, ys[j, i] + rnd.uniform(-step, step) / 2, z[j, i]))
        t = min(0.999, max(0.0, blotch[j, i] + rnd.uniform(-0.03, 0.03)))
        _leaf(bm, tone, c, d, n, rnd.uniform(0.13, 0.26), rnd.uniform(0.06, 0.11), t, rnd.uniform(0.0, 0.07))
    return S._mesh_object(name + '_leaves', bm, mats2[1], parent)
