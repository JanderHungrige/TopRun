"""What lies and grows on the jungle ground (doc 224, ground_jungle.py): fallen leaves, twigs, roots crossing, stones
with moss, small ferns, grass and seedlings — modelled, so they cast real shadows under the one sun. Everything near
an edge of the 32-cell piece is repeated across it, so the piece tiles (doc 151); nothing grows in the puddles."""
import math
import random

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from kit import flora as F
from kit import flora_mats as FM

CELLS = 32


def field(seed, k0, n=256):
    """A smooth periodic noise on an n x n grid over the piece (std 1): white noise low-passed at k0 waves a piece."""
    rnd = np.random.default_rng(seed)
    f = np.fft.fft2(rnd.standard_normal((n, n)))
    k = np.fft.fftfreq(n) * n
    kk = np.hypot(*np.meshgrid(k, k))
    out = np.real(np.fft.ifft2(f * np.exp(-(kk / k0) ** 2)))
    return out / out.std()


def shifts(x0, y0, x1, y1, margin=1.0):
    """The repeats (dx, dy) of a thing spanning the box that show on the piece or within `margin` of it."""
    return [(dx, dy) for dx in (-CELLS, 0, CELLS) for dy in (-CELLS, 0, CELLS)
            if x1 + dx > -margin and x0 + dx < CELLS + margin and y1 + dy > -margin and y0 + dy < CELLS + margin]


def _litter(relief, rnd, dense):
    """Tens of thousands of fallen leaves, thick where `dense` says, floating where they lie on a puddle; a few big
    ones, and dead palm fronds lying flat."""
    p = F.Plant(41)
    for i in range(110000):
        x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        if rnd.random() > dense(x, y):
            continue
        big = i % 40 == 0
        a = rnd.uniform(0, 6.3)
        size = rnd.uniform(0.12, 0.22) if big else rnd.uniform(0.035, 0.085) * (1.0 + 0.8 * rnd.random() ** 6)
        d = Vector((math.cos(a), math.sin(a), rnd.uniform(-0.12, 0.12)))
        tone = 0.2 + 0.6 * rnd.random() ** 0.9  # no leaf at the ramp's ends: less contrast, fewer bytes
        for dx, dy in shifts(x - 0.15, y - 0.15, x + 0.15, y + 0.15, 0.3):
            z = max(float(relief.at(x, y)), relief.water) + 0.006
            F.leaf(p, (x + dx, y + dy, z), d, F.UP, size, size * (0.28 if big else 0.2), 0, tone, droop=0.0,
                   fold=0.08, curl=0.14, segs=3)
    for _ in range(70):
        _frond_down(p, relief, rnd)
    return p.obj('litter', [FM.leaf('j_litter', FM.LITTER, rough=0.62, trans=0.05, mottle=0.1)])


def _frond_down(p, relief, rnd):
    """A dead palm frond lying on the floor, brown, its leaflets spread flat."""
    x, y, a = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS), rnd.uniform(0, 6.3)
    ln, rv, state = rnd.uniform(0.5, 0.9), rnd.uniform(0.45, 0.85), p.r.getstate()
    for dx, dy in shifts(x - ln, y - ln, x + ln, y + ln):
        p.r.setstate(state)
        base = (x + dx, y + dy, float(relief.at(x, y)) + 0.012)
        F.frond(p, base, a, ln, 0.02, (0, 0), rv, leaflets=16, leaflet=0.2, width=0.012, gravity=0.0, spread=1.1,
                droop=0.03, rachis=0.007, sides=4)


def _wander(rnd, x, y, steps, step, turn):
    a = rnd.uniform(0, 6.3)
    pts = [(x, y)]
    for _ in range(steps):
        a += rnd.gauss(0, turn)
        x, y = x + math.cos(a) * step, y + math.sin(a) * step
        pts.append((x, y))
    return pts


def _lay(p, relief, path, radii, mat, rv, sink, sides):
    """A tube along a ground path, its centre `sink` x its radius under the surface (roots dive and come up)."""
    xs, ys = [q[0] for q in path], [q[1] for q in path]
    state = p.r.getstate()
    for dx, dy in shifts(min(xs), min(ys), max(xs), max(ys)):
        p.r.setstate(state)
        pts = [(x + dx, y + dy, float(relief.at(x, y)) + r * s) for (x, y), r, s in zip(path, radii, sink)]
        F.tube(p, pts, radii, mat, rv, sides=sides, wobble=0.1)


def _roots_twigs(relief, rnd):
    """Roots crossing the floor, diving under it and coming up again, and fallen twigs."""
    p = F.Plant(42)
    for _ in range(24):
        n = rnd.randint(10, 26)
        path = _wander(rnd, rnd.uniform(0, CELLS), rnd.uniform(0, CELLS), n, 0.22, 0.25)
        radii = F.taper(n + 1, rnd.uniform(0.05, 0.09), 0.015, power=0.8)
        phase = rnd.uniform(0, 6.3)
        sink = [1.15 * math.sin(phase + k * 0.38) - 0.15 for k in range(n + 1)]  # diving under and coming up
        _lay(p, relief, path, radii, 0, rnd.uniform(0.3, 0.7), sink, 7)
        for _ in range(rnd.randint(0, 2)):
            k = rnd.randrange(1, n)
            twig = _wander(rnd, *path[k], rnd.randint(4, 9), 0.16, 0.35)
            _lay(p, relief, twig, F.taper(len(twig), radii[k] * 0.6, 0.008), 0, 0.5, [0.1] * len(twig), 6)
    for _ in range(320):
        x, y, a = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS), rnd.uniform(0, 6.3)
        ln, rr = rnd.uniform(0.12, 0.5), rnd.uniform(0.005, 0.013)
        path = [(x + math.cos(a) * ln * t + rnd.uniform(-0.02, 0.02), y + math.sin(a) * ln * t)
                for t in (0, 0.35, 0.7, 1)]
        _lay(p, relief, path, [rr] * 4, 1, rnd.random(), [0.6] * 4, 4)
    root = FM.bark('j_root', base=(0.07, 0.05, 0.034), lichen=0.04, moss=0.3)
    return p.obj('roots', [root, FM.bark('j_twig', base=(0.13, 0.09, 0.055), lichen=0.3, moss=0.2)])


def _stone_mesh(seed, mat):
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(18):
        bm.verts.new((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.7)))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True)
    me = bpy.data.meshes.new(f'jstone{seed}')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return me


def _stones(r, relief, rnd):
    mats = [FM.wet_rock('j_stone', moss=0.9, low=0.0), FM.wet_rock('j_stone_red', base=(0.11, 0.07, 0.045), moss=0.6,
                                                                   low=0.0)]
    meshes = [_stone_mesh(i, mats[i % 2]) for i in range(8)]
    beds = [(rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)) for _ in range(9)]
    for i in range(300):
        big = i < 40
        s = rnd.uniform(0.07, 0.16) if big else rnd.uniform(0.02, 0.06)
        if i >= 140:
            bx, by = beds[i % len(beds)]
            x, y = (bx + rnd.gauss(0, 0.7)) % CELLS, (by + rnd.gauss(0, 0.5)) % CELLS
        else:
            x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        scale, turn = (s, s * rnd.uniform(0.7, 1.2), s * 0.6), rnd.uniform(0, 6.3)
        for k, (dx, dy) in enumerate(shifts(x - s, y - s, x + s, y + s)):
            obj = bpy.data.objects.new(f'js{i}_{k}', meshes[i % 8])
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = r
            obj.location = (x + dx, y + dy, float(relief.at(x, y)) - s * 0.15)
            obj.scale = scale
            obj.rotation_euler = (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), turn)


def _fern(p, base, rnd):
    for _ in range(rnd.randint(5, 8)):
        F.frond(p, base, rnd.uniform(0, 6.3), rnd.uniform(0.12, 0.24), rnd.uniform(0.7, 1.2), (0, 2),
                rnd.uniform(0.2, 0.8), leaflets=8, leaflet=0.05, width=0.012, gravity=1.1, rachis=0.003, sides=3)


def _grass(p, base, rnd):
    for _ in range(rnd.randint(7, 13)):
        a = rnd.uniform(0, 6.3)
        F.leaf(p, base, (math.cos(a) * 0.35, math.sin(a) * 0.35, 1.0), (math.cos(a), math.sin(a), 0.0),
               rnd.uniform(0.07, 0.15), 0.007, 1, rnd.random(), droop=0.5, fold=0.2, segs=3, shape=F.lance)


def _seedling(p, base, rnd):
    h = rnd.uniform(0.03, 0.09)
    top = Vector(base) + Vector((rnd.uniform(-0.01, 0.01), rnd.uniform(-0.01, 0.01), h))
    F.tube(p, [base, top], [0.004, 0.003], 2, 0.5, sides=3)
    for k in range(rnd.randint(2, 4)):
        a = rnd.uniform(0, 6.3)
        F.leaf(p, top, (math.cos(a), math.sin(a), 0.3), F.UP, rnd.uniform(0.035, 0.06), 0.02, 0, rnd.uniform(0.3, 1.0),
               droop=0.3, segs=2)


def _plants(relief, rnd, where):
    """Small ferns, grass tufts and seedlings, none in a puddle."""
    p = F.Plant(43)
    for kind, n in ((_fern, 900), (_grass, 900), (_seedling, 1100)):
        for _ in range(n):
            x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
            if relief.at(x, y) < relief.water + 0.012 or rnd.random() > where(x, y):
                continue
            seed, state = rnd.random(), p.r.getstate()
            for dx, dy in shifts(x - 0.3, y - 0.3, x + 0.3, y + 0.3):
                p.r.setstate(state)  # every repeat the same plant
                kind(p, Vector((x + dx, y + dy, float(relief.at(x, y)) - 0.005)), random.Random(seed))
    return p.obj('plants', [FM.leaf('j_fern', FM.FERN, rough=0.5), FM.leaf('j_grass', FM.REED, rough=0.5),
                            FM.leaf('j_seed_stalk', FM.FERN, trans=0.1)])


def _density(seed, k0, lo, hi):
    f = field(seed, k0)

    def at(x, y):
        v = f[int(y * 8) % 256, int(x * 8) % 256]
        return min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return at


def scatter(r, relief):
    rnd = random.Random(224)
    for obj in (_litter(relief, rnd, _density(4, 6.0, -1.2, 0.8)), _roots_twigs(relief, rnd),
                _plants(relief, rnd, _density(5, 7.0, 0.3, 1.6))):
        obj.parent = r
    _stones(r, relief, rnd)
