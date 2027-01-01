"""What lies on the winter's three grounds (doc 273, ground_winter.py): stalks and stones through the snow; the dead grass the
snow pressed flat, and puddles, where it has thawed; short green grass and its flowers on the mild ground. All of it repeated
across the edges of the 32-cell piece, so it tiles (doc 151)."""
import math
import random

import bpy
import numpy as np

from assets.jungle_floor import _stone_mesh, field, shifts
from assets.steppe_floor import CELLS, _at, _slivers, _wrapped
from kit import flora_mats as FM
from kit import shapes as S
from kit import winter_mats as WM


def _lying(r, relief, rnd, name, n, tones, thin, lean, length, half, comb=0.5, lift=0.01):
    """Blades pressed flat (`lean`: how much they still rise), combed one way in fields."""
    x, y = rnd.uniform(0, CELLS, (2, n))
    keep = rnd.random(n) > np.clip(0.3 + 0.34 * _at(thin, x, y), 0, 0.97)
    x, y = x[keep], y[keep]
    way = 1.3 * _at(field(21, 8.0), x, y) + rnd.normal(0, comb, len(x))
    tone = 0.5 + 0.12 * _at(field(22, 12.0), x, y) + rnd.normal(0, 0.16, len(x))
    ln = rnd.uniform(*length, len(x))
    x, y, way, tone, ln = _wrapped(x, y, way, tone, ln)
    k = len(x)
    along = np.stack([np.cos(way) * ln, np.sin(way) * ln, rnd.uniform(0.02, lean, k) * ln], axis=1)
    wide = np.stack([-np.sin(way), np.cos(way), np.zeros(k)], axis=1) * rnd.uniform(0.7, 1.2, k)[:, None] * half
    foot = np.stack([x, y, relief.at(x, y) + lift * rnd.random(k)], axis=1)
    return _slivers(name, foot, along, wide, tone, FM.leaf(f'w_{name}', tones, rough=0.7, trans=0.1, mottle=0.05), r)


def _stones(r, relief, seed, n, mats, size=(0.014, 0.045), sunk=0.1):
    rnd = random.Random(seed)
    meshes = [_stone_mesh(seed + i, mats[i % len(mats)]) for i in range(7)]
    for i in range(n):
        s = rnd.uniform(*size)
        x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        turn = rnd.uniform(0, 6.3)
        for k, (dx, dy) in enumerate(shifts(x - s, y - s, x + s, y + s)):
            obj = bpy.data.objects.new(f'ws{i}_{k}', meshes[i % 7])
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = r
            obj.location = (x + dx, y + dy, float(relief.at(x, y)) - s * sunk)
            obj.scale = (s, s * rnd.uniform(0.7, 1.15), s * 0.55)
            obj.rotation_euler = (0, 0, turn)


def _standing(r, relief, rnd, name, n, clumps, tones, length, half, spread, thin=None, least=0.0):
    """Blades standing in clumps."""
    cx, cy = rnd.uniform(0, CELLS, (2, clumps))
    if thin is not None:
        keep = rnd.random(clumps) > np.clip(least + 0.3 * _at(thin, cx, cy), 0, 0.97)
        cx, cy = cx[keep], cy[keep]
    k = rnd.integers(0, len(cx), n)
    x, y = (cx[k] + rnd.normal(0, spread, n)) % CELLS, (cy[k] + rnd.normal(0, spread, n)) % CELLS
    tone = np.clip(0.52 + 0.13 * _at(field(23, 9.0), x, y) + rnd.normal(0, 0.14, n), 0, 1)
    x, y, tone = _wrapped(x, y, tone)
    k = len(x)
    a, b, ln = rnd.uniform(0, 6.3, k), rnd.uniform(0, 6.3, k), rnd.uniform(*length, k)
    along = np.stack([np.cos(a) * 0.45 + 0.25, np.sin(a) * 0.45, rnd.uniform(0.5, 1.0, k)], axis=1) * ln[:, None]
    wide = np.stack([np.cos(b), np.sin(b), np.zeros(k)], axis=1) * half
    return _slivers(name, np.stack([x, y, relief.at(x, y) - 0.004], axis=1), along, wide, tone, FM.leaf(f'w_{name}', tones, rough=0.7, trans=0.2, mottle=0.05), r)


def snow_bits(r, relief):
    """A few stalks in thin clumps and small dark stones with snow on them: enough to give the white a size."""
    rnd = np.random.default_rng(273)
    _standing(r, relief, rnd, 'stalks', 2600, 300, WM.STRAW, (0.05, 0.13), 0.0042, 0.045)
    _stones(r, relief, 274, 150, [WM.stone('w_pebble', joints=False), WM.stone('w_pebble_b', (0.1, 0.1, 0.11), joints=False)], sunk=0.25)


def _puddles(r, relief, rnd, n):
    """Flat water in the hollows: thin discs of it, torn round, their place by a fixed chance."""
    water = WM.M.Tree('w_puddle')
    water.bsdf.inputs['Base Color'].default_value = (0.03, 0.036, 0.042, 1)
    water.bsdf.inputs['Roughness'].default_value = 0.06
    water.mat['nodust'] = True
    for i in range(n):
        x, y, s = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS), rnd.uniform(0.07, 0.19)
        for k, (dx, dy) in enumerate(shifts(x - s, y - s, x + s, y + s)):
            o = S.cyl(f'puddle{i}_{k}', s, 0.004, (x + dx, y + dy, float(relief.at(x, y)) + 0.005), water.mat, r, verts=22, bevel=0.0)
            o.scale = (1.0, 0.62, 1.0)
            o.rotation_euler = (0, 0, (i * 2.4) % 6.28)


def thaw_cover(r, relief, thin):
    rnd = np.random.default_rng(275)
    _lying(r, relief, rnd, 'pressed', 330000, WM.STRAW, thin, 0.18, (0.05, 0.13), 0.0052)
    _standing(r, relief, rnd, 'sprouts', 9000, 900, WM.GRASS, (0.02, 0.05), 0.004, 0.05)
    _puddles(r, relief, random.Random(276), 130)
    _stones(r, relief, 277, 260, [WM.SM.granite('w_wetstone', WM.STONE, lichen=0.1, joints=False)])


def _flowers(r, relief, rnd, n):
    """Small stars of five petals, most white, some violet, in drifts."""
    f = field(25, 9.0)
    x, y = rnd.uniform(0, CELLS, (2, n * 4))
    keep = rnd.random(n * 4) < np.clip(0.22 + 0.3 * _at(f, x, y), 0, 1)
    x, y = x[keep], y[keep]
    white = _at(field(26, 7.0), x, y) > -0.5
    for name, on, tones in (('white', white, [(0.0, (0.5, 0.52, 0.5, 1)), (1.0, (0.85, 0.87, 0.82, 1))]), ('violet', ~white, [(0.0, (0.16, 0.07, 0.3, 1)), (1.0, (0.36, 0.2, 0.55, 1))])):
        px, py, t0, tone = _wrapped(x[on], y[on], rnd.uniform(0, 6.3, int(on.sum())), rnd.random(int(on.sum())))
        k = len(px)
        a = np.repeat(t0, 5) + np.tile(np.arange(5) * 2 * math.pi / 5, k)
        foot = np.stack([np.repeat(px, 5) + np.cos(a) * 0.021, np.repeat(py, 5) + np.sin(a) * 0.021, np.repeat(relief.at(px, py), 5) + 0.06], axis=1)
        along = np.stack([-np.cos(a), -np.sin(a), np.zeros(5 * k)], axis=1) * 0.021
        wide = np.stack([-np.sin(a), np.cos(a), np.zeros(5 * k)], axis=1) * 0.0105
        _slivers(f'petals_{name}', foot, along, wide, np.repeat(tone, 5), FM.leaf(f'w_petal_{name}', tones, rough=0.6, trans=0.2, mottle=0.03), r)


def mild_cover(r, relief, thin):
    rnd = np.random.default_rng(278)
    _standing(r, relief, rnd, 'lawn', 900000, 90000, WM.GRASS, (0.035, 0.08), 0.0058, 0.04, thin, 0.0)
    _lying(r, relief, rnd, 'old', 60000, WM.STRAW, thin, 0.3, (0.05, 0.1), 0.0045)
    _flowers(r, relief, rnd, 5200)
    _stones(r, relief, 279, 160, [WM.SM.granite('w_wetstone', WM.STONE, lichen=0.4, joints=False)])
