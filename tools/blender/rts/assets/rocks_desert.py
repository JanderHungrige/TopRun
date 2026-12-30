"""What stands on a desert map's blocked areas (doc 243), `desert/rocks`: rock formations as large as their area, two or
more a size (form_<w>x<h>_<a|b>), and the first settlers' ruins in rammed earth. Anchored on the ground at the area's
middle, 96 px a cell."""
import math
import random

import bpy
from mathutils import Vector

from assets import terrain_desert as TD
from assets import terrain_mats as TM
from kit import materials as M
from kit import rockform as R
from kit import shapes as S

SET = 'desert'


def _stones(r, patch, mat, seed, w, h, n):
    """Loose blocks round the foot."""
    rnd = random.Random(seed)
    meshes = [TD.block_mesh(f'form{seed}_{i}', seed * 10 + i, mat, flat=rnd.uniform(0.6, 0.9)) for i in range(5)]
    for i in range(n):
        a = rnd.uniform(0, 6.28)
        k = rnd.uniform(0.8, 1.15)
        x, y = math.cos(a) * w / 2 * k, math.sin(a) * h / 2 * k
        size = min(0.2, 0.05 * math.exp(rnd.gauss(0, 0.6)))
        o = bpy.data.objects.new('stone', rnd.choice(meshes))
        bpy.context.scene.collection.objects.link(o)
        o.parent = r
        o.location = (x, y, patch.at(x, y) + size * 0.3)
        o.scale = (size * rnd.uniform(0.9, 1.3), size, size * rnd.uniform(0.7, 1.0))
        o.rotation_euler = (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0, 6.28))


def _form(name, w, h, seed, stacks, stones=26):
    def setup():
        r = S.root(name)
        M.set_reference(r)
        p = R.Patch(w + 1.6, h + 1.6, seed)
        for cx, cy, rx, ry, top, run, turn in stacks:
            p.stack(cx, cy, rx * 1.04, ry * 1.04, top, run * 0.5, turn)
        rock = TM.sandstone()
        rock['nodust'] = True  # it has blown sand of its own
        p.mesh(name, rock, r)
        _stones(r, p, M.rock('stone', (0.5, 0.31, 0.17)), seed, w + 0.3, h + 0.3, stones)
        return (0.25, 0.0, 0.4), max(w, h) + 1.9
    return setup


# (x, y, half width, half depth, height, wall run, turn)
FORMS = [
    ('form_3x2_a', 3, 2, 601, [(-0.55, 0.15, 0.95, 0.75, 1.05, 0.45, 0.2), (0.75, -0.2, 0.7, 0.6, 0.55, 0.35, -0.3), (0.2, 0.6, 0.5, 0.35, 0.7, 0.3, 0.1)]),
    ('form_3x2_b', 3, 2, 602, [(0.7, 0.1, 0.55, 0.5, 1.5, 0.4, 0.0), (-0.1, 0.25, 0.5, 0.42, 1.0, 0.35, 0.4), (-0.85, -0.05, 0.55, 0.55, 0.5, 0.35, 0.0),
                               (0.25, -0.55, 0.5, 0.33, 0.3, 0.25, 0.2)]),
    ('form_2x3_a', 2, 3, 603, [(0.1, 0.55, 0.8, 0.85, 1.15, 0.45, 0.3), (-0.1, -0.7, 0.75, 0.65, 0.5, 0.35, 0.1)]),
    ('form_2x3_b', 2, 3, 604, [(-0.35, 0.8, 0.5, 0.5, 0.75, 0.35, 0.0), (0.3, 0.1, 0.5, 0.55, 1.35, 0.4, 0.3), (-0.2, -0.6, 0.55, 0.45, 0.8, 0.35, 0.2),
                               (0.35, -1.0, 0.45, 0.35, 0.35, 0.28, 0.0)]),
    ('form_2x2_a', 2, 2, 605, [(0.05, 0.1, 0.85, 0.75, 0.95, 0.42, 0.4), (-0.45, -0.55, 0.45, 0.35, 0.4, 0.28, 0.0)]),
    ('form_2x2_b', 2, 2, 606, [(-0.3, 0.3, 0.45, 0.45, 1.45, 0.36, 0.0), (0.45, 0.2, 0.42, 0.42, 0.85, 0.32, 0.0), (0.0, -0.5, 0.7, 0.4, 0.4, 0.3, 0.1)]),
    ('form_3x1_a', 3, 1, 607, [(-0.75, 0.0, 0.7, 0.42, 0.75, 0.32, 0.1), (0.35, 0.05, 0.62, 0.4, 0.5, 0.3, -0.1), (1.1, 0.0, 0.4, 0.35, 0.3, 0.25, 0.0)]),
    ('form_2x1_a', 2, 1, 608, [(-0.35, 0.05, 0.6, 0.42, 0.8, 0.33, 0.15), (0.55, 0.0, 0.45, 0.35, 0.4, 0.28, 0.0)]),
    ('form_2x1_b', 2, 1, 609, [(0.4, 0.05, 0.4, 0.38, 1.1, 0.33, 0.0), (-0.4, 0.0, 0.55, 0.38, 0.38, 0.28, 0.1)]),
]


def rammed():
    """Rammed earth: the pale beds it was tamped in, straw, rain runnels, the foot eaten away."""
    t = M.Tree('rammed')
    z = TM._height(t)
    beds = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(z, 'Z', beds, 0)
    beds.inputs[1].default_value = 9.0
    t.link(t.noise(2.0, 3.0, 0.5), 'Fac', beds, 2)
    fr = t.node('ShaderNodeMath', operation='FRACT')
    t.link(beds, 'Value', fr, 0)
    col = t.ramp(fr, 'Value', [(0.0, (0.36, 0.25, 0.155, 1)), (0.12, (0.56, 0.42, 0.28, 1)), (0.8, (0.63, 0.48, 0.32, 1)), (1.0, (0.45, 0.32, 0.2, 1))])
    tone = t.ramp(TM.attr(t, 'tone'), 'Fac', [(0.0, (0.75, 0.73, 0.7, 1)), (1.0, (1.12, 1.1, 1.06, 1))])
    col = t.mix(col, 'Color', tone, 'Color', blend='MULTIPLY')
    rain = M._mask(t, t.noise(4.0, 5.0, 0.6, stretch=(3.0, 3.0, 0.3)), 'Fac', 0.58, 0.7)
    col = t.mix(col, 'Result', t.rgb((0.33, 0.22, 0.135)), 'Color', rain, 'Color')
    bare = t.ramp(TM.attr(t, 'stone'), 'Fac', [(0.35, (1, 1, 1, 1)), (0.65, (0, 0, 0, 1))])
    col = t.mix(col, 'Result', t.rgb((0.57, 0.39, 0.225)), 'Color', bare, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.96
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.025)
    t.link(t.noise(16.0, 8.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def _ruin(name, w, h, seed, build, target=(0.25, 0.0, 0.25)):
    def setup():
        r = S.root(name)
        M.set_reference(r)
        p = R.Patch(w + 1.4, h + 1.4, seed)
        build(p, r)
        p.mesh(name, rammed(), r)
        _stones(r, p, M.rock('clod', (0.6, 0.45, 0.3)), seed, w + 0.1, h + 0.1, 34)
        return target, max(w, h) + 1.8
    return setup


def _beam(r, a, b, rad=0.028):
    wood = bpy.data.materials.get('old_beam') or M.plain('old_beam', (0.2, 0.135, 0.085), rough=0.95, noise=0.4)
    S.pipe('beam', [a, tuple(Vector(a).lerp(Vector(b), 0.5) + Vector((0, 0, -0.01))), b], rad, wood, r)


def _house(p, r):
    """Two rooms: broken walls, a doorway, roof beams fallen in."""
    p.wall((-1.35, 0.75), (1.2, 0.85), 0.2, 0.85, 1, 0.55)
    p.wall((-1.3, 0.75), (-1.35, -0.75), 0.2, 0.7, 2, 0.5)
    p.wall((-1.35, -0.75), (0.95, -0.8), 0.2, 0.42, 3, 0.7, gap=(0.75, 1.2))
    p.wall((0.1, 0.8), (0.05, -0.75), 0.17, 0.6, 4, 0.6, gap=(0.5, 0.85))
    p.wall((1.2, 0.85), (1.25, -0.1), 0.2, 0.75, 5, 0.6)
    for a, b in (((-1.0, 0.7, 0.62), (-0.8, -0.35, 0.05)), ((-0.6, 0.7, 0.6), (-0.55, -0.7, 0.3)), ((0.5, 0.78, 0.66), (0.75, -0.2, 0.06)), ((0.25, -0.3, 0.05), (1.0, -0.45, 0.07))):
        _beam(r, a, b)


def _well(p, r):
    """A dry cistern in its ring wall, a spill channel broken off."""
    p.round(0.0, 0.35, 0.5, 0.72, 0.5, None, 0.35, 7)
    p.wall((0.1, -0.35), (-0.05, -1.4), 0.13, 0.22, 8, 0.6)
    p.wall((0.42, -0.3), (0.3, -1.35), 0.13, 0.2, 9, 0.7)
    S.cyl('dark', 0.52, 0.02, (0.0, 0.35, 0.09), M.plain('pit', (0.05, 0.034, 0.024), rough=1.0, noise=0.2), r, bevel=0.0)
    _beam(r, (-0.65, 0.2, 0.5), (0.6, 0.62, 0.52), 0.035)


def _dome(p, r):
    """A half-buried dome of old hull plates over earth, one side fallen in, sand to its shoulder."""
    p.round(0.0, 0.1, 0.72, 0.9, 0.34, (-1.2, 0.35), 0.3, 11)
    shell = M.concrete()
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=14, radius=0.78)
    rnd = random.Random(12)
    out = [f for f in bm.faces if f.calc_center_median().z < 0.0 or (Vector((0.35, -0.55, 0.45)) - f.calc_center_median()).length < 0.42 + rnd.uniform(-0.1, 0.1)]
    bmesh.ops.delete(bm, geom=out, context='FACES')
    o = S._mesh_object('dome', bm, shell, r)
    o.location = (0.0, 0.1, 0.12)
    o.scale = (1, 1, 0.86)
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness = 0.05
    S._smooth(o)
    S.cyl('inside', 0.74, 0.02, (0.0, 0.1, 0.1), M.plain('pit', (0.06, 0.042, 0.03), rough=1.0, noise=0.2), r, bevel=0.0)
    for k in range(7):  # its ribs
        a = k * math.pi / 7
        if k in (4, 5):
            continue
        S.pipe(f'rib{k}', [(math.cos(a) * 0.8 * math.cos(b), 0.1 + math.sin(a) * 0.8 * math.cos(b), 0.12 + 0.69 * math.sin(b)) for b in (0.05, 0.5, 1.0, 1.57)], 0.016, shell, r)
    p.wall((-0.4, -1.4), (0.55, -1.25), 0.16, 0.3, 13, 0.7)


def _arch(p, r):
    """A gate that has lost its road: one pier, half its arch, the rest lying in blocks."""
    p.wall((-1.05, 0.0), (-0.72, 0.0), 0.4, 1.05, 21, 0.1)
    p.wall((0.72, 0.0), (1.15, 0.0), 0.4, 0.62, 22, 0.35)
    p.wall((-1.4, 0.1), (-1.05, 0.05), 0.24, 0.45, 23, 0.6)
    mat = M.rock('earth_block', (0.6, 0.45, 0.3))
    for k in range(6):
        a = math.pi - k * 0.24
        S.box(f'v{k}', (0.24, 0.36, 0.2), (math.cos(a) * 0.86, 0.0, 0.98 + math.sin(a) * 0.62), mat, r, bevel=0.03, rot=(0.02 * k, -a + math.pi / 2, 0.03 * k))
    rnd = random.Random(24)
    for k in range(7):
        S.box(f'fallen{k}', (0.24, 0.34, 0.2), (rnd.uniform(-0.35, 0.65), rnd.uniform(-0.65, 0.35), 0.07), mat, r, bevel=0.035,
              rot=(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0, 3.1)))


def _tower(p, r):
    """A round watchtower broken off at head height, its stair of beams bare."""
    p.round(0.0, 0.1, 0.44, 0.66, 1.25, (-1.45, 0.3), 0.55, 15)
    p.wall((0.45, -0.75), (1.0, -0.35), 0.18, 0.28, 16, 0.6)
    S.cyl('inside', 0.46, 0.02, (0.0, 0.1, 0.08), M.plain('pit', (0.06, 0.042, 0.03), rough=1.0, noise=0.2), r, bevel=0.0)
    for k in range(5):
        a = 2.4 - k * 0.55
        _beam(r, (math.cos(a) * 0.6, 0.1 + math.sin(a) * 0.6, 0.3 + 0.16 * k), (math.cos(a) * 0.15, 0.1 + math.sin(a) * 0.15, 0.3 + 0.16 * k), 0.026)
    _beam(r, (-0.5, -0.6, 0.05), (0.25, -0.9, 0.06), 0.03)


RUINS = [('ruin_house', _ruin('ruin_house', 3, 2, 621, _house)), ('ruin_arch', _ruin('ruin_arch', 3, 2, 622, _arch, (0.25, 0.0, 0.45))),
         ('ruin_well', _ruin('ruin_well', 2, 3, 623, _well)), ('ruin_dome', _ruin('ruin_dome', 2, 3, 624, _dome)),
         ('ruin_tower', _ruin('ruin_tower', 2, 2, 625, _tower, (0.25, 0.0, 0.45)))]


def build():
    return {'root': S.root('rocks'), 'hull': []}


ITEMS = [*[(f[0], _form(*f)) for f in FORMS], *RUINS]
SHEETS = [{'name': 'rocks', 'items': ITEMS, 'px': 96, 'q': 84, 'alpha_q': 80}]
