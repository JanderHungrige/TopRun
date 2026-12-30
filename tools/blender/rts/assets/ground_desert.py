"""The desert ground (docs 121, 151): 32 x 32 cells of wind-rippled sand with redder and paler patches, cracked
hardpan, scattered pebbles and stones that cast real shadows, and dry grass tufts. Rendered opaque at 128 px a cell
(2x, like the sprites: sharp on a retina tablet and when zoomed in).

It tiles without a seam (doc 151): every texture is sampled on a torus (x and y each on a circle of 32 cells, as 4D
coordinates), the ripples have a whole number of crests across the piece, the dunes are sines whose periods divide 32,
and stones and tufts near an edge are repeated across it. Tread marks are the game's own (doc 132).

Blender (x, y) maps to the game's (col = x, row = 32 - y): the image's top-left is cell (0, 0)."""
import math
import random

import bmesh
import bpy
from mathutils import Vector

from kit import materials as M
from kit import scene as SC
from kit import shapes as S

GROUND = True
SET = 'desert'
CELLS = 32


R = CELLS / (2 * math.pi)  # the torus's radius: a circle of 32 cells


def _torus(t):
    """(x, y) of the ground on two circles: a 3D vector and a W that a 4D texture repeats every 32 cells."""
    tc = t.coords()
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(tc, 'Object', sep, 'Vector')
    out = []
    for axis in ('X', 'Y'):
        ang = t.node('ShaderNodeMath', operation='MULTIPLY')
        t.link(sep, axis, ang, 0)
        ang.inputs[1].default_value = 1 / R
        for op in ('COSINE', 'SINE'):
            f = t.node('ShaderNodeMath', operation=op)
            t.link(ang, 'Value', f, 0)
            k = t.node('ShaderNodeMath', operation='MULTIPLY')
            t.link(f, 'Value', k, 0)
            k.inputs[1].default_value = R
            out.append(k)
    vec = t.node('ShaderNodeCombineXYZ')
    for i, name in enumerate(('X', 'Y', 'Z')):
        t.link(out[i], 'Value', vec, name)
    return vec, out[3]


def _pnoise(t, scale, detail=6.0, rough=0.6):
    """A 4D noise on the torus: the same look as Tree.noise, repeating every 32 cells."""
    vec, w = _torus(t)
    nz = t.node('ShaderNodeTexNoise', noise_dimensions='4D', Scale=scale, Detail=detail, Roughness=rough)
    t.link(vec, 'Vector', nz, 'Vector')
    t.link(w, 'Value', nz, 'W')
    return nz


def _bent(t, phase, scale, crests):
    """The ripples' phase pushed by a slow periodic noise: up to `crests` crests to and fro."""
    bend = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(_pnoise(t, scale, 2.0, 0.5), 'Fac', bend, 0)
    bend.inputs[1].default_value = crests
    t.link(phase, 'Value', bend, 2)
    return bend


def _ripples(t, hard):
    """Wind ripples with crests running about north-south, so the westerly sun rakes them: they wind in long bends, fork
    where two bends meet, and lie in fields with smooth sand between (doc 243); flat on the hardpan. A saw wave with
    CRESTS crests across the piece, its phase bent by periodic noises (what Blender's wave texture does, made to tile)."""
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', sep, 'Vector')
    phase = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(sep, 'X', phase, 0)
    phase.inputs[1].default_value = CRESTS / CELLS
    bend = _bent(t, _bent(t, phase, 0.3, 22.0), 1.05, 3.2)
    saw = t.node('ShaderNodeMath', operation='FRACT')
    t.link(bend, 'Value', saw, 0)
    calm = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(saw, 'Value', calm, 0)
    inv = t.ramp(hard, 'Color', [(0.0, (1, 1, 1, 1)), (1.0, (0, 0, 0, 1))])
    field = t.ramp(_pnoise(t, 0.24, 3.0, 0.55), 'Fac', [(0.44, (0.06, 0.06, 0.06, 1)), (0.6, (1, 1, 1, 1))])
    t.link(t.mix(inv, 'Color', field, 'Color', blend='MULTIPLY'), 'Result', calm, 1)
    bump = t.node('ShaderNodeBump', Strength=1.0, Distance=0.15)
    t.link(calm, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return calm


def _sand():
    t = M.Tree('sand')
    big = _pnoise(t, 0.09, 4.0, 0.55)
    col = t.ramp(big, 'Fac', M.SAND_TONES)
    mid = t.ramp(_pnoise(t, 0.7, 3.0, 0.5), 'Fac', [(0.3, (0.88, 0.88, 0.88, 1)), (0.7, (1.06, 1.06, 1.06, 1))])
    col = t.mix(col, 'Color', mid, 'Color', blend='MULTIPLY')
    hard = M._mask(t, _pnoise(t, 0.18, 3.0, 0.5), 'Fac', 0.6, 0.66)
    col = t.mix(col, 'Result', t.rgb((0.6, 0.47, 0.32)), 'Color', hard, 'Color')
    vor = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', voronoi_dimensions='4D')
    vor.inputs['Scale'].default_value = 2.4
    vec, w = _torus(t)
    t.link(vec, 'Vector', vor, 'Vector')
    t.link(w, 'Value', vor, 'W')
    crack = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.03, (0, 0, 0, 1))])
    crack_m = t.mix(crack, 'Color', hard, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.24, 0.15, 0.08)), 'Color', crack_m, 'Result')
    ripple = _ripples(t, hard)
    shade = t.ramp(ripple, 'Value', [(0.0, (0.9, 0.9, 0.9, 1)), (1.0, (1.04, 1.04, 1.04, 1))])
    col = t.mix(col, 'Result', shade, 'Color', blend='MULTIPLY')
    speck = M._mask(t, _pnoise(t, 60.0, 2.0, 0.5), 'Fac', 0.7, 0.72)
    col = t.mix(col, 'Result', t.rgb((0.22, 0.14, 0.08)), 'Color', speck, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    return t.mat


CRESTS = 306  # ripple crests across the piece (about 0.105 cells apart, like the old wave texture's)
DUNES = [(0.16, 1, 0, 0.3), (0.12, 0, 1, 1.7), (0.08, 2, 1, 2.6), (0.06, 1, 3, 4.1), (0.05, 3, -2, 0.9),
         (0.035, 5, 2, 3.3), (0.03, -4, 5, 5.2)]  # (height, waves across x, waves across y, phase)


def dune(x, y):
    """The ground's height at (x, y) in cells: sines whose periods divide 32, so it repeats every 32 cells."""
    return sum(h * math.sin(2 * math.pi * (kx * x + ky * y) / CELLS + ph) for h, kx, ky, ph in DUNES)


def _terrain(r):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=190, y_segments=190, size=(CELLS + 6) / 2)
    for v in bm.verts:
        v.co.z = dune(v.co.x + CELLS / 2, v.co.y + CELLS / 2)
    obj = S._mesh_object('terrain', bm, _sand(), r)
    obj.location = (CELLS / 2, CELLS / 2, 0.0)
    S._smooth(obj)
    return obj


def _wrapped(x, y, margin):
    """(x, y) and its repeats across every edge it is within `margin` of, so the piece tiles."""
    xs = [x] + ([x + CELLS] if x < margin else []) + ([x - CELLS] if x > CELLS - margin else [])
    ys = [y] + ([y + CELLS] if y < margin else []) + ([y - CELLS] if y > CELLS - margin else [])
    return [(a, b) for a in xs for b in ys]


def _pebble_mesh(name, seed):
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(14):
        bm.verts.new((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.5, 0.6)))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def _scatter(r):
    rnd = random.Random(7)
    stone = M.rock('pebble', (0.44, 0.26, 0.13))
    dark = M.rock('pebble_dark', (0.22, 0.14, 0.09))
    meshes = [_pebble_mesh(f'pebble{i}', i) for i in range(6)]
    for m, mat in zip(meshes, [stone, dark] * 3):
        m.materials.append(mat)
    beds = [(rnd.uniform(2, CELLS - 2), rnd.uniform(2, CELLS - 2)) for _ in range(7)]
    for i in range(1400):
        big = i < 70
        s = rnd.uniform(0.09, 0.2) if big else rnd.uniform(0.025, 0.07)
        if i >= 650:
            bx, by = beds[i % len(beds)]
            x, y = (bx + rnd.gauss(0, 0.9)) % CELLS, (by + rnd.gauss(0, 0.6)) % CELLS
        else:
            x, y = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        scale, turn = (s, s * rnd.uniform(0.7, 1.2), s * 0.6), rnd.uniform(0, 6.3)
        for k, (wx, wy) in enumerate(_wrapped(x, y, 1.0)):
            obj = bpy.data.objects.new(f'p{i}_{k}', meshes[i % 6])
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = r
            obj.location = (wx, wy, 0.0)
            obj.scale = scale
            obj.rotation_euler = (0, 0, turn)


def _tufts(r):
    """Dry grass tufts and a few dark thorn bushes."""
    rnd = random.Random(11)
    straw = M.plain('straw', (0.62, 0.48, 0.22), rough=0.9, noise=0.35)
    twig = M.plain('twig', (0.16, 0.11, 0.07), rough=0.9, noise=0.3)
    for k in range(48):
        x0, y0 = rnd.uniform(0, CELLS), rnd.uniform(0, CELLS)
        bush = k % 4 == 0
        blades = []
        for _ in range(26 if bush else 18):
            a, lean = rnd.uniform(0, 6.3), rnd.uniform(0.3, 1.1)
            blades.append((a, lean, rnd.uniform(0.25, 0.45) if bush else rnd.uniform(0.16, 0.34)))
        for w, (cx, cy) in enumerate(_wrapped(x0, y0, 1.0)):
            for j, (a, lean, h) in enumerate(blades):
                S.cyl(f'blade{k}_{w}_{j}', 0.012 if bush else 0.01, h, (cx + math.cos(a) * 0.05,
                      cy + math.sin(a) * 0.05, h * 0.42), twig if bush else straw, r,
                      rot=(lean * math.sin(a), -lean * math.cos(a), 0), verts=4, bevel=0.0, r2=0.002)


def _settle(r):
    """Drops the scattered stones and tufts onto the dune surface."""
    terrain = bpy.data.objects['terrain']
    depsgraph = bpy.context.evaluated_depsgraph_get()
    inv = terrain.matrix_world.inverted()
    for obj in r.children:
        if obj is terrain:
            continue
        x, y = obj.location.x, obj.location.y
        local = inv @ Vector((x, y, 10.0))
        hit, loc, _n, _i = terrain.ray_cast(local, Vector((0, 0, -1)), depsgraph=depsgraph)
        if hit:
            obj.location.z += (terrain.matrix_world @ loc).z


def build():
    r = S.root('ground')
    M.set_reference(r)
    _terrain(r)
    _scatter(r)
    _tufts(r)
    _settle(r)
    assert abs(dune(0.0, 7.3) - dune(CELLS, 7.3)) < 1e-9 and abs(dune(5.1, 0.0) - dune(5.1, CELLS)) < 1e-9
    return {'root': r, 'hull': []}


SHEETS = [{'name': 'ground_desert', 'dirs': 1, 'ortho': CELLS, 'px': 128, 'catcher': False,
           'aspect': math.sin(math.radians(SC.PITCH)), 'target': (CELLS / 2, CELLS / 2, 0.0),
           'meta': {'cells': CELLS, 'anchorCell': [0, CELLS]}}]
