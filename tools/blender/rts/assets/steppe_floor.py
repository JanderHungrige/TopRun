"""What grows and lies on the steppe ground (doc 266, ground_steppe.py): short turf in tussocks — hundreds of thousands of
single blades leaning with the west wind, thin where the earth shows — trodden stalks lying flat and fine granite stones,
modelled, so they cast real shadows under the one sun. Everything near an edge of the 32-cell piece is repeated across
it, so the piece tiles (doc 151)."""
import math
import random

import bpy
import numpy as np

from assets.jungle_floor import _stone_mesh, field, shifts
from kit import flora_mats as FM
from kit import steppe_mats as SM

CELLS = 32
TUSSOCKS, BLADES, LOOSE, STALKS, STONES = 74000, 28, 200000, 26000, 420


def _at(f, x, y):
    """A periodic field's value at points in cells."""
    n = f.shape[0]
    return f[(y * n / CELLS).astype(int) % n, (x * n / CELLS).astype(int) % n]


def thin():
    """Where the turf is thin and the black earth shows (std about 1): ragged holes a hand or two across, more of them in
    some fields than in others. The shader and the blades read the same one."""
    f = 0.3 * field(6, 30.0, 1024) + 0.6 * field(7, 85.0, 1024) + 0.62 * field(12, 190.0, 1024) + 0.26 * field(9, 7.0, 1024)
    return f / f.std()


def _wrapped(x, y, *rest, reach=0.2):
    """The points and their repeats across every edge they are within `reach` of."""
    out = []
    for dx in (-CELLS, 0, CELLS):
        for dy in (-CELLS, 0, CELLS):
            on = (x + dx > -reach) & (x + dx < CELLS + reach) & (y + dy > -reach) & (y + dy < CELLS + reach)
            out.append([x[on] + dx, y[on] + dy, *(a[on] for a in rest)])
    return [np.concatenate(part) for part in zip(*out)]


def _slivers(name, foot, along, wide, tone, mat, r):
    """One triangle a blade: from its foot (n x 3) `along` to its tip, `wide` (n x 3) to each side; 'rnd' its tone."""
    n = len(foot)
    verts = np.stack([foot - wide, foot + wide, foot + along], axis=1).reshape(-1, 3).astype(np.float32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(n * 3)
    me.vertices.foreach_set('co', verts.ravel())
    me.loops.add(n * 3)
    me.loops.foreach_set('vertex_index', np.arange(n * 3, dtype=np.int32))
    me.polygons.add(n)
    me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.attributes.new('rnd', 'FLOAT', 'FACE').data.foreach_set('value', np.clip(tone, 0, 1).astype(np.float32))
    me.materials.append(mat)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = r
    return obj


def _feet(rnd, thin):
    """Where the blades stand: in tussocks, fewer where `thin` is high, and a few alone; (x, y, tone, length, how green, the way
    the wind has combed them there)."""
    tx, ty = rnd.uniform(0, CELLS, (2, TUSSOCKS))
    keep = rnd.random(TUSSOCKS) > np.clip(0.6 * _at(thin, tx, ty) - 0.12, 0, 0.98)
    tx, ty = tx[keep], ty[keep]
    n = len(tx)
    size = 0.03 + 0.055 * rnd.random(n) ** 1.4
    slow = _at(field(8, 7.0), tx, ty)
    tone = 0.62 + 0.09 * slow + rnd.normal(0, 0.13, n) - 0.05 * _at(thin, tx, ty)
    comb = 0.9 * _at(field(14, 9.0), tx, ty) + rnd.normal(0, 0.5, n)
    k = np.repeat(np.arange(n), BLADES)
    a, d = rnd.uniform(0, 2 * math.pi, len(k)), size[k] * np.sqrt(rnd.random(len(k)))
    x, y = tx[k] + np.cos(a) * d, ty[k] + np.sin(a) * d
    lx, ly = rnd.uniform(0, CELLS, (2, LOOSE))
    x, y = np.concatenate([x, lx]) % CELLS, np.concatenate([y, ly]) % CELLS
    tone = np.concatenate([tone[k] + rnd.normal(0, 0.09, len(k)), rnd.uniform(0.3, 0.85, LOOSE)])
    ln = np.concatenate([(0.05 + 0.85 * size[k]) * rnd.uniform(0.6, 1.25, len(k)), rnd.uniform(0.04, 0.09, LOOSE)])
    green = 0.8 * _at(field(10, 5.0), tx, ty) + rnd.normal(0, 0.8, n)
    return x, y, tone, ln, np.concatenate([green[k], rnd.normal(0, 1, LOOSE)]), np.concatenate([comb[k], rnd.uniform(0, 6.3, LOOSE)])


def _turf(r, relief, rnd, thin):
    """The standing blades."""
    x, y, tone, ln, green, comb = _wrapped(*_feet(rnd, thin))
    n = len(x)
    a, out = rnd.uniform(0, 2 * math.pi, n), rnd.uniform(0.1, 0.6, n)
    along = np.stack([np.cos(a) * out + 0.75 * np.cos(comb), np.sin(a) * out + 0.75 * np.sin(comb), rnd.uniform(0.3, 0.8, n)], axis=1) * ln[:, None]
    b = rnd.uniform(0, 2 * math.pi, n)
    wide = np.stack([np.cos(b), np.sin(b), np.zeros(n)], axis=1) * rnd.uniform(0.0034, 0.0056, n)[:, None]
    foot = np.stack([x, y, relief.at(x, y) - 0.003], axis=1)
    for name, tones, on in (('straw', SM.TURF_STRAW, green < 0.75), ('olive', SM.TURF_OLIVE, green >= 0.75)):
        _slivers(name, foot[on], along[on], wide[on], tone[on], FM.leaf(f's_turf_{name}', tones, rough=0.85, trans=0.15, mottle=0.04), r)


def _stalks(r, relief, rnd, thin):
    """Trodden stalks, flat on the ground every which way."""
    x, y = rnd.uniform(0, CELLS, (2, STALKS))
    keep = rnd.random(STALKS) < np.clip(0.55 + 0.3 * _at(thin, x, y), 0.1, 1.0)
    x, y, tone = _wrapped(x[keep], y[keep], rnd.uniform(0.45, 0.9, int(keep.sum())))
    n = len(x)
    a, ln = rnd.uniform(0, 2 * math.pi, n), rnd.uniform(0.05, 0.13, n)
    along = np.stack([np.cos(a) * ln, np.sin(a) * ln, np.full(n, 0.006)], axis=1)
    wide = np.stack([-np.sin(a), np.cos(a), np.zeros(n)], axis=1) * 0.005
    return _slivers('stalks', np.stack([x, y, relief.at(x, y) + 0.012], axis=1), along, wide, tone,
                    FM.leaf('s_stalk', SM.TURF_STRAW, rough=0.8, trans=0.05, mottle=0.04), r)


def _stones(r, relief):
    """Fine stones, one here and there, none big enough to be known again."""
    rnd = random.Random(267)
    mats = [SM.granite('s_pebble', lichen=0.5, joints=False), SM.granite('s_pebble_warm', base=(0.2, 0.17, 0.13), lichen=0.3, joints=False)]
    meshes = [_stone_mesh(70 + i, mats[i % 2]) for i in range(8)]
    for i in range(STONES):
        s = rnd.uniform(0.04, 0.058) if i < 30 else rnd.uniform(0.012, 0.036)
        x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        scale, turn = (s, s * rnd.uniform(0.7, 1.2), s * 0.55), rnd.uniform(0, 6.3)
        for k, (dx, dy) in enumerate(shifts(x - s, y - s, x + s, y + s)):
            obj = bpy.data.objects.new(f'ss{i}_{k}', meshes[i % 8])
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = r
            obj.location = (x + dx, y + dy, float(relief.at(x, y)) - s * 0.1)
            obj.scale = scale
            obj.rotation_euler = (0, 0, turn)


def mark(obj, bare):
    """The thin places as the ground mesh's point attribute 'thin', for the shader."""
    me = obj.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    at = _at(bare, co[0::3] % CELLS, co[1::3] % CELLS)
    me.attributes.new('thin', 'FLOAT', 'POINT').data.foreach_set('value', np.clip(0.5 + at / 6, 0, 1).astype(np.float32))


def scatter(r, relief, bare):
    rnd = np.random.default_rng(266)
    _turf(r, relief, rnd, bare)
    _stalks(r, relief, rnd, bare)
    _stones(r, relief)
