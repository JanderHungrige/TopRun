"""The look test's desert ground (doc 121): 32 x 32 cells of wind-rippled sand with redder and paler patches, cracked
hardpan, scattered pebbles and stones that cast real shadows, and dry grass tufts. Rendered opaque at 128 px a cell
(2x, like the sprites: sharp on a retina tablet and when zoomed in).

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


def _ripples(t, hard):
    """Wind ripples with crests running north-south, so the westerly sun rakes them; flat on the hardpan."""
    wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', wave_profile='SAW')
    wave.inputs['Scale'].default_value = 3.0
    wave.inputs['Distortion'].default_value = 5.0
    wave.inputs['Detail Scale'].default_value = 0.35
    t.link(t.coords(), 'Object', wave, 'Vector')
    calm = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(wave, 'Fac', calm, 0)
    inv = t.ramp(hard, 'Color', [(0.0, (1, 1, 1, 1)), (1.0, (0, 0, 0, 1))])
    t.link(inv, 'Color', calm, 1)
    bump = t.node('ShaderNodeBump', Strength=1.0, Distance=0.15)
    t.link(calm, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return calm


def _sand():
    t = M.Tree('sand')
    big = t.noise(0.09, 4.0, 0.55)
    col = t.ramp(big, 'Fac', [(0.3, (0.46, 0.25, 0.11, 1)), (0.55, (0.6, 0.37, 0.18, 1)), (0.78, (0.68, 0.48, 0.28, 1))])
    mid = t.ramp(t.noise(0.7, 3.0, 0.5), 'Fac', [(0.3, (0.88, 0.88, 0.88, 1)), (0.7, (1.06, 1.06, 1.06, 1))])
    col = t.mix(col, 'Color', mid, 'Color', blend='MULTIPLY')
    hard = M._mask(t, t.noise(0.18, 3.0, 0.5), 'Fac', 0.6, 0.66)
    col = t.mix(col, 'Result', t.rgb((0.6, 0.47, 0.32)), 'Color', hard, 'Color')
    vor = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 2.4
    t.link(t.coords(), 'Object', vor, 'Vector')
    crack = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.03, (0, 0, 0, 1))])
    crack_m = t.mix(crack, 'Color', hard, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.24, 0.15, 0.08)), 'Color', crack_m, 'Result')
    ripple = _ripples(t, hard)
    shade = t.ramp(ripple, 'Value', [(0.0, (0.9, 0.9, 0.9, 1)), (1.0, (1.04, 1.04, 1.04, 1))])
    col = t.mix(col, 'Result', shade, 'Color', blend='MULTIPLY')
    speck = M._mask(t, t.noise(60.0, 2.0, 0.5), 'Fac', 0.7, 0.72)
    col = t.mix(col, 'Result', t.rgb((0.22, 0.14, 0.08)), 'Color', speck, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    return t.mat


def _terrain(r):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=160, y_segments=160, size=(CELLS + 6) / 2)
    obj = S._mesh_object('terrain', bm, _sand(), r)
    obj.location = (CELLS / 2, CELLS / 2, 0.0)
    tex = bpy.data.textures.new('dunes', 'CLOUDS')
    tex.noise_scale = 5.0
    mod = obj.modifiers.new('dunes', 'DISPLACE')
    mod.texture = tex
    mod.strength = 0.7
    mod.mid_level = 0.5
    S._smooth(obj)
    return obj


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
    for i in range(1500):
        big = i < 70
        s = rnd.uniform(0.09, 0.2) if big else rnd.uniform(0.025, 0.07)
        obj = bpy.data.objects.new(f'p{i}', meshes[i % 6])
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = r
        if i >= 700:
            bx, by = beds[i % len(beds)]
            obj.location = (bx + rnd.gauss(0, 0.9), by + rnd.gauss(0, 0.6), 0.0)
        else:
            obj.location = (rnd.uniform(-1, CELLS + 1), rnd.uniform(-1, CELLS + 1), 0.0)
        obj.scale = (s, s * rnd.uniform(0.7, 1.2), s * 0.6)
        obj.rotation_euler = (0, 0, rnd.uniform(0, 6.3))


def _tufts(r):
    """Dry grass tufts and a few dark thorn bushes."""
    rnd = random.Random(11)
    straw = M.plain('straw', (0.62, 0.48, 0.22), rough=0.9, noise=0.35)
    twig = M.plain('twig', (0.16, 0.11, 0.07), rough=0.9, noise=0.3)
    for k in range(48):
        cx, cy = rnd.uniform(1, CELLS - 1), rnd.uniform(1, CELLS - 1)
        bush = k % 4 == 0
        for j in range(26 if bush else 18):
            a, lean = rnd.uniform(0, 6.3), rnd.uniform(0.3, 1.1)
            h = rnd.uniform(0.25, 0.45) if bush else rnd.uniform(0.16, 0.34)
            S.cyl(f'blade{k}_{j}', 0.012 if bush else 0.01, h, (cx + math.cos(a) * 0.05, cy + math.sin(a) * 0.05,
                  h * 0.42), twig if bush else straw, r, rot=(lean * math.sin(a), -lean * math.cos(a), 0), verts=4,
                  bevel=0.0, r2=0.002)


def _tracks(r):
    """Two tread marks curving across the sand, laid onto the dunes."""
    mat = M.Tree('track')
    br = mat.node('ShaderNodeTexBrick', offset=0.0, squash=1.0)
    br.inputs['Scale'].default_value = 14.0
    br.inputs['Mortar Size'].default_value = 0.2
    br.inputs['Color1'].default_value = (0.3, 0.19, 0.1, 1)
    br.inputs['Color2'].default_value = (0.3, 0.19, 0.1, 1)
    br.inputs['Mortar'].default_value = (0.42, 0.28, 0.15, 1)
    mat.link(mat.coords(), 'Object', br, 'Vector')
    mat.link(br, 'Color', mat.bsdf, 'Base Color')
    mat.bsdf.inputs['Alpha'].default_value = 0.55
    mat.bsdf.inputs['Roughness'].default_value = 1.0
    terrain = bpy.data.objects['terrain']
    path = _smooth_path([(-2, 9), (6, 10.5), (13, 14), (18, 19), (24, 21), (34, 21.5)], 24)
    for side in (-0.32, 0.32):
        pts = [(x + side * nx, y + side * ny, 1.0) for (x, y), (nx, ny) in path]
        obj = S.pipe(f'track{side}', pts, 0.0, mat.mat, r)
        obj.data.splines[0].type = 'POLY'
        obj.data.bevel_depth = 0.0
        obj.data.extrude = 0.0
        obj.data.offset = 0.0
        obj.data.dimensions = '3D'
        _ribbon(obj, 0.11)
        sw = obj.modifiers.new('lay', 'SHRINKWRAP')
        sw.target = terrain
        sw.wrap_method = 'PROJECT'
        sw.use_project_z = True
        sw.use_negative_direction = True
        sw.offset = 0.01


def _smooth_path(points, steps):
    """Catmull-Rom points between the given ones, each with its unit normal (nx, ny) pointing left."""
    ends = [points[0]] + points + [points[-1]]
    out = []
    for i in range(1, len(ends) - 2):
        a, b, c, d = ends[i - 1], ends[i], ends[i + 1], ends[i + 2]
        for k in range(steps):
            t = k / steps
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                                    + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(2)))
    out.append(points[-1])
    result = []
    for i, (x, y) in enumerate(out):
        prev, nxt = out[max(0, i - 1)], out[min(len(out) - 1, i + 1)]
        dx, dy = nxt[0] - prev[0], nxt[1] - prev[1]
        n = math.hypot(dx, dy) or 1.0
        result.append(((x, y), (-dy / n, dx / n)))
    return result


def _ribbon(obj, width):
    """A flat strip along a curve, via a bevel profile object."""
    prof = bpy.data.curves.new(obj.name + '_prof', 'CURVE')
    sp = prof.splines.new('POLY')
    sp.points.add(1)
    sp.points[0].co = (-width / 2, 0, 0, 1)
    sp.points[1].co = (width / 2, 0, 0, 1)
    po = bpy.data.objects.new(obj.name + '_prof', prof)
    bpy.context.scene.collection.objects.link(po)
    po.hide_render = True
    obj.data.bevel_mode = 'OBJECT'
    obj.data.bevel_object = po
    obj.data.use_fill_caps = False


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
    _tracks(r)
    return {'root': r, 'hull': []}


SHEETS = [{'name': 'ground_desert', 'dirs': 1, 'ortho': CELLS, 'px': 128,
           'aspect': math.sin(math.radians(SC.PITCH)), 'target': (CELLS / 2, CELLS / 2, 0.0),
           'meta': {'cells': CELLS, 'anchorCell': [0, CELLS]}}]
