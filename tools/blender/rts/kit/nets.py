"""Camouflage nets (docs 182, 183): a cloth draped over what stands under it, not a cap. The net's heights come from
casting down through the scene (it rests on the roof, the ground, a pole top), then relaxing like cloth: it bridges
between high points and sags, and where its support ends it slopes down to the ground in a skirt. Folds and an uneven
edge come from noise. On it, hundreds of garnish tufts (strips of cloth in the scheme's colours) in one mesh.

A net is described by its rectangle (x0, y0, x1, y1), pins [(x, y, z)] it is held at (a pole's spreader disc, a rope
along its edge: `spreader`, `rope_line`), and a palette."""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils import noise as mn

from kit import materials as M
from kit import shapes as S

DESERT = ((0.56, 0.44, 0.27), (0.34, 0.23, 0.12), (0.13, 0.1, 0.06), (0.3, 0.3, 0.14))
STEP = 0.03
LIFT = 0.02


def heights(x0, y0, x1, y1):
    """The top of whatever stands under each grid point (the ground is 0), by casting down through the scene."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    scene = bpy.context.scene
    nx, ny = int(round((x1 - x0) / STEP)) + 1, int(round((y1 - y0) / STEP)) + 1
    out = np.zeros((ny, nx))
    for j in range(ny):
        for i in range(nx):
            hit, loc, *_ = scene.ray_cast(dg, Vector((x0 + i * STEP, y0 + j * STEP, 6.0)), Vector((0, 0, -1)))
            out[j, i] = max(0.0, loc.z) if hit else 0.0
    return out


def drape(floor, pins, iters, sag):
    """Relaxes the cloth: each point to its neighbours' mean less a little sag, never below its support, pins held."""
    lo = floor + LIFT
    z = lo.copy()
    for (i, j), h in pins.items():
        z[j, i] = h
    for _ in range(iters):
        p = np.pad(z, 1, mode='edge')
        mean = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4.0
        z = np.maximum(lo, mean - sag)
        for (i, j), h in pins.items():
            z[j, i] = h
    return z


def _wrinkle(x, y, z, seed):
    """Folds and lumps: larger where the cloth hangs (its height above the ground counts less)."""
    v = Vector((x * 7.0, y * 7.0, seed))
    return 0.014 * mn.noise(v) + 0.006 * mn.noise(v * 3.1)


def _side(x, y, line):
    """How far (x, y) lies left of the directed line ((ax, ay), (bx, by)): a slanted edge of the net (doc 182)."""
    (ax, ay), (bx, by) = line
    return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / math.hypot(bx - ax, by - ay)


def _inside(x, y, rect, cuts):
    """How deep (x, y) lies inside a convex piece: a rectangle less what lies right of its cut lines."""
    x0, y0, x1, y1 = rect
    return min([x - x0, x1 - x, y - y0, y1 - y] + [_side(x, y, c) for c in cuts])


def _kept(x, y, rect, seed, ragged=0.12, cuts=(), parts=()):
    """Whether the net is there: inside its rectangle (or, given `parts` [(rect, cuts)], inside any of them — an L
    or another shape made of convex pieces, doc 183), its edge ragged."""
    edge = max(_inside(x, y, pr, pc) for pr, pc in parts) if parts else _inside(x, y, rect, cuts)
    return edge > ragged * (0.5 + 0.5 * mn.noise(Vector((x * 5.0, y * 5.0, seed + 7.0))))


def cloth(name, r, rect, pins, palette, seed, iters=26, holes=(), sag=0.003, cuts=(), parts=()):
    """The net itself: a grid draped over the scene under `rect`, its edge ragged, `holes` [(x, y, radius)] torn out,
    the part right of each `cuts` line left off. Returns (object, grid) where grid = (x0, y0, z, kept) for the garnish."""
    x0, y0, x1, y1 = rect
    held = {}
    for x, y, h in pins:
        k = _cell(rect, (x, y))
        held[k] = max(h, held.get(k, 0.0))
    z = drape(heights(*rect), held, iters, sag)
    ny, nx = z.shape
    keep = np.zeros((ny, nx), dtype=bool)
    bm = bmesh.new()
    verts = {}
    for j in range(ny):
        for i in range(nx):
            x, y = x0 + i * STEP, y0 + j * STEP
            torn = any(math.hypot(x - hx, y - hy) < hr for hx, hy, hr in holes)
            keep[j, i] = _kept(x, y, rect, seed, cuts=cuts, parts=parts) and not torn
            z[j, i] += _wrinkle(x, y, z[j, i], seed)
            if keep[j, i]:
                verts[i, j] = bm.verts.new((x, y, z[j, i]))
    for (i, j), v in verts.items():
        quad = [verts.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
        if all(quad):
            bm.faces.new(quad)
    obj = S._mesh_object(name, bm, cloth_mat(palette), r)
    S._smooth(obj)
    return obj, (x0, y0, z, keep)


def _cell(rect, p):
    return int(round((p[0] - rect[0]) / STEP)), int(round((p[1] - rect[1]) / STEP))


def _blotch(x, y, seed):
    """The camo pattern's tone at a point: large soft blotches, 0 … 1."""
    v = Vector((x * 1.0, y * 1.0, seed + 3.0))
    return min(0.999, max(0.0, 0.5 + 0.9 * mn.noise(v) + 0.2 * mn.noise(v * 2.7)))


def garnish(name, r, grid, palette, rnd, count=900, seed=0.0):
    """Strips of cloth tied on the net: small cards on its surface, their colour (face attribute `tone`) from the
    blotch under them with a little scatter, so the tufts make the camo pattern; turned every way, one end lifted."""
    x0, y0, z, keep = grid
    ny, nx = z.shape
    cells = [(i, j) for j in range(ny - 1) for i in range(nx - 1) if keep[j, i] and keep[j + 1, i + 1]]
    bm = bmesh.new()
    tone = bm.faces.layers.float.new('tone')
    for _ in range(count if cells else 0):
        i, j = rnd.choice(cells)
        u, v = rnd.random(), rnd.random()
        h = (z[j, i] * (1 - u) * (1 - v) + z[j, i + 1] * u * (1 - v) + z[j + 1, i] * (1 - u) * v
             + z[j + 1, i + 1] * u * v)
        c = Vector((x0 + (i + u) * STEP, y0 + (j + v) * STEP, h + rnd.uniform(0.003, 0.008)))
        a, ln, w = rnd.uniform(0, math.tau), rnd.uniform(0.05, 0.085), rnd.uniform(0.02, 0.032)
        d, s = Vector((math.cos(a), math.sin(a), 0)) * ln / 2, Vector((-math.sin(a), math.cos(a), 0)) * w / 2
        up = Vector((0, 0, rnd.uniform(0.0, 0.01)))
        f = bm.faces.new([bm.verts.new(p) for p in (c - d - s, c + d - s + up, c + d + s + up, c - d + s)])
        f[tone] = min(0.999, max(0.0, _blotch(c.x, c.y, seed) + rnd.uniform(-0.06, 0.06)))
    obj = S._mesh_object(name, bm, garnish_mat(palette), r)
    return obj


def _palette_ramp(t, src, out, palette):
    ramp = t.node('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*palette[0], 1)
    el[1].position, el[1].color = 1.0 / len(palette), (*palette[1], 1)
    for k, col in enumerate(palette[2:], start=2):
        e = el.new(k / len(palette))
        e.color = (*col, 1)
    t.link(src, out, ramp, 'Fac')
    return ramp


def cloth_mat(palette):
    """The net under the garnish: the palette's colours gone dark, with leaf-shaped holes."""
    t = M.Tree('net_cloth')
    blot = _palette_ramp(t, t.noise(2.4, 4.0, 0.6), 'Fac', palette)
    dark = t.mix(blot, 'Color', t.rgb((0.45, 0.45, 0.45)), 'Color', blend='MULTIPLY')
    t.link(dark, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    holes = t.ramp(t.noise(34.0, 3.0, 0.6), 'Fac', [(0.42, (0, 0, 0, 1)), (0.5, (1, 1, 1, 1))])
    t.link(holes, 'Color', t.bsdf, 'Alpha')
    return t.mat


def garnish_mat(palette):
    """The garnish: the strip's colour from its `tone`, a little fibre noise and dust on what faces up."""
    t = M.Tree('net_garnish')
    attr = t.node('ShaderNodeAttribute', attribute_type='GEOMETRY', attribute_name='tone')
    col = _palette_ramp(t, attr, 'Fac', palette)
    fibre = t.ramp(t.noise(60.0, 3.0, 0.6), 'Fac', [(0.3, (0.8, 0.8, 0.8, 1)), (0.7, (1.05, 1.05, 1.05, 1))])
    c = t.mix(col, 'Color', fibre, 'Color', blend='MULTIPLY')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    return t.mat


def spreader(x, y, h, radius=0.09):
    """Pins for a pole's spreader disc: the net held flat round the pole top."""
    n = int(radius / STEP) + 1
    return [(x + i * STEP, y + j * STEP, h) for i in range(-n, n + 1) for j in range(-n, n + 1)
            if math.hypot(i, j) * STEP <= radius]


def rope_line(a, b, sag=0.06):
    """Pins along a rope between two pole tops, sagging in the middle."""
    n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / STEP))
    return [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n,
             a[2] + (b[2] - a[2]) * k / n - sag * 4 * (k / n) * (1 - k / n)) for k in range(n + 1)]


def pole(name, x, y, h, r, mat, lean=(0.0, 0.0)):
    """A wooden pole from the ground to `h`, a crossbar cap under the net."""
    S.cyl(name, 0.014, h, (x, y, h / 2), mat, r, rot=(lean[0], lean[1], 0.0), verts=8, bevel=0.0)


def rope(name, top, peg, r, mat):
    """A guy rope from a pole top to a peg in the ground, sagging a little."""
    mid = ((top[0] + peg[0]) / 2, (top[1] + peg[1]) / 2, (top[2] + peg[2]) / 2 - 0.03)
    S.pipe(name, [top, mid, peg], 0.003, mat, r)
    S.cyl(name + '_peg', 0.006, 0.04, (peg[0], peg[1], 0.01), mat, r, verts=6, bevel=0.0)


def net(prefix, r, rect, rnd, pins=(), palette=DESERT, iters=26, holes=(), tufts=900, sag=0.003, cuts=(), parts=()):
    """A whole net: cloth and garnish."""
    seed = rnd.uniform(0, 100)
    obj, grid = cloth(prefix, r, rect, pins, palette, seed, iters, holes, sag, cuts, parts)
    garnish(prefix + '_garnish', r, grid, palette, rnd, tufts, seed)
    return obj
