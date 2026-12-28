"""The look test's prop sheet (doc 121): three desert rocks, a crate stack, fuel drums, a sandbag wall, a burnt-out
tank wreck, a chain-link fence piece and a comms mast. One frame each, anchored on the ground under its centre."""
import math
import random

import bmesh
import bpy

from kit import materials as M
from kit import paint as P
from kit import shapes as S


def _rock(name, size, seed, mat, parent):
    """An angular boulder: the convex hull of random points, flattened, with bevelled facets and grain."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(40):
        v = (rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))
        n = math.sqrt(sum(c * c for c in v)) or 1.0
        k = rnd.uniform(0.75, 1.0)
        bm.verts.new((v[0] / n * k, v[1] / n * k, max(-0.35, v[2] / n * k)))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
    obj = S._mesh_object(name, bm, mat, parent)
    obj.scale = size
    tex = bpy.data.textures.new(name + '_tex', 'CLOUDS')
    tex.noise_scale = 0.3
    mod = obj.modifiers.new('grain', 'DISPLACE')
    mod.texture = tex
    mod.strength = 0.12
    chip = bpy.data.textures.new(name + '_chip', 'VORONOI')
    chip.noise_scale = 0.18
    mod2 = obj.modifiers.new('chips', 'DISPLACE')
    mod2.texture = chip
    mod2.strength = 0.07
    obj.rotation_euler = (0.0, 0.0, rnd.uniform(0, 6.28))
    return S._bevel(obj, 0.03, segments=2, angle=20.0)


def _rocks(variant):
    def setup():
        r = S.root(f'rocks{variant}')
        M.set_reference(r)
        mat = M.rock()
        sizes = [[(0.6, 0.5, 0.4), (0.26, 0.24, 0.2)], [(0.8, 0.55, 0.5), (0.34, 0.3, 0.24), (0.18, 0.16, 0.12)],
                 [(0.4, 0.34, 0.65)]][variant]
        offs = [(0, 0), (0.55, -0.25), (-0.45, 0.3)]
        for i, (size, off) in enumerate(zip(sizes, offs)):
            o = _rock(f'rock{variant}{i}', size, variant * 10 + i, mat, r)
            o.location = (off[0], off[1], size[2] * 0.3)
        return (0.0, 0.0, 0.3), 2.0
    return setup


def _crates():
    r = S.root('crates')
    M.set_reference(r)
    olive = P.worn_paint('crate', (0.24, 0.25, 0.15), wear=0.7, rust=0.2, dust=0.8, panels=False)
    strap = M.plain('strap', (0.12, 0.11, 0.09), rough=0.9)
    spots = [((0.0, 0.0, 0.18), 0.0), ((0.48, 0.05, 0.18), 0.1), ((0.22, 0.02, 0.54), -0.08), ((-0.4, 0.3, 0.14), 0.5)]
    for i, (loc, rz) in enumerate(spots):
        s = 0.36 if i < 3 else 0.28
        S.box(f'crate{i}', (s * 1.2, s, s), loc, olive, r, bevel=0.02, rot=(0, 0, rz))
        S.box(f'strap{i}', (s * 1.22, 0.04, s * 1.02), loc, strap, r, bevel=0.004, rot=(0, 0, rz))
    return (0.05, 0.1, 0.3), 2.0


def _drums():
    r = S.root('drums')
    M.set_reference(r)
    red = P.worn_paint('drum_red', (0.35, 0.1, 0.06), wear=0.8, rust=0.8, dust=0.7, panels=False)
    green = P.worn_paint('drum_green', (0.2, 0.24, 0.14), wear=0.8, rust=0.6, dust=0.7, panels=False)
    for i, (x, y, mat) in enumerate([(-0.2, 0.0, red), (0.12, 0.08, green), (-0.05, 0.32, red), (0.38, -0.12, red)]):
        S.cyl(f'drum{i}', 0.13, 0.4, (x, y, 0.2), mat, r, verts=20)
        for z in (0.08, 0.32):
            S.cyl(f'hoop{i}{z}', 0.135, 0.02, (x, y, z), mat, r, verts=20)
    S.cyl('drum_lying', 0.13, 0.4, (0.0, -0.4, 0.13), green, r, rot=(0, math.radians(90), 0.4), verts=20)
    return (0.05, 0.0, 0.25), 1.6


def _sandbags():
    r = S.root('sandbags')
    M.set_reference(r)
    canvases = [M.canvas((0.44, 0.33, 0.16)), M.canvas((0.34, 0.3, 0.17)), M.canvas((0.5, 0.4, 0.22))]
    n = 13
    for row in range(3):
        for i in range(n - row):
            a = math.radians(-40 + 80 * (i + row * 0.5) / (n - 1))
            x, y = math.sin(a) * 1.6, math.cos(a) * 1.6 - 1.4
            S.sandbag(f'bag{row}_{i}', (x, y, 0.07 + row * 0.11), canvases[(i * 7 + row * 3) % 3], r, rot_z=-a, size=0.13)
    return (0.0, 0.0, 0.2), 2.6


def _wreck():
    from assets import tank_light
    model = tank_light.build()
    soot = M.burnt()
    for obj in model['hull'] + model['turret']:
        if hasattr(obj.data, 'materials'):
            obj.data.materials.clear()
            obj.data.materials.append(soot)
    model['root'].rotation_euler = (0.06, -0.08, math.radians(35))
    model['turret_root'].rotation_euler = (0.25, 0.0, math.radians(70))
    model['turret_root'].location = (0.25, -0.1, -0.06)
    M.set_reference(model['root'])
    for i in range(7):
        random.seed(i)
        S.box(f'debris{i}', (random.uniform(0.05, 0.16), random.uniform(0.05, 0.12), 0.02),
              (random.uniform(-0.8, 0.8), random.uniform(-0.7, 0.7), 0.01), soot, None, rot=(0, 0, random.uniform(0, 3)))
    return (0.0, 0.0, 0.3), 2.4


def _fence():
    r = S.root('fence')
    M.set_reference(r)
    metal = M.gun_metal()
    mesh = M.mesh_fence()
    for i, x in enumerate((-0.95, 0.0, 0.95)):
        S.cyl(f'post{i}', 0.022, 0.75, (x, 0.0, 0.375), metal, r, verts=8)
        S.box(f'arm{i}', (0.02, 0.14, 0.02), (x, -0.05, 0.76), metal, r, rot=(math.radians(-40), 0, 0))
    S.box('mesh', (1.9, 0.006, 0.66), (0.0, 0.0, 0.36), mesh, r, bevel=0.0)
    for k, (y, z) in enumerate(((-0.04, 0.78), (-0.09, 0.82), (-0.13, 0.86))):
        S.pipe(f'wire{k}', [(-0.95, y, z), (0.95, y, z)], 0.004, metal, r)
    return (0.0, 0.0, 0.4), 2.3


def _mast():
    r = S.root('mast')
    M.set_reference(r)
    metal, conc = M.gun_metal(), M.concrete()
    paint = P.worn_paint('mast_paint', (0.27, 0.27, 0.17), wear=0.6)
    S.box('base', (0.6, 0.6, 0.12), (0, 0, 0.06), conc, r, bevel=0.02)
    for i, (x, y) in enumerate(((-0.12, -0.12), (0.12, -0.12), (0.12, 0.12), (-0.12, 0.12))):
        S.pipe(f'leg{i}', [(x * 1.4, y * 1.4, 0.12), (x * 0.3, y * 0.3, 2.4)], 0.012, metal, r)
    for k in range(7):
        z = 0.3 + k * 0.3
        w = 0.32 - k * 0.035
        S.railing(f'brace{k}', [(-w / 2, -w / 2), (w / 2, -w / 2), (w / 2, w / 2), (-w / 2, w / 2)], z, metal, r,
                  step=1.0, height=0.0)
    S.sphere('dish', 0.22, (0.12, 0.05, 1.9), paint, r, scale=(1, 0.3, 1), rot=(math.radians(-80), 0, 0.6))
    S.box('box', (0.18, 0.12, 0.22), (-0.15, 0.0, 1.2), paint, r, bevel=0.01)
    S.cyl('beacon', 0.03, 0.05, (0, 0, 2.45), M.light('mast_red', (1.0, 0.12, 0.08), 12.0), r, verts=10)
    S.pipe('cable', [(-0.15, 0.0, 1.1), (-0.3, 0.1, 0.4), (-0.45, 0.2, 0.12)], 0.01, M.rubber(), r)
    return (0.0, 0.0, 1.1), 3.0


def build():
    return {'root': S.root('props'), 'hull': []}


ITEMS = [('rock_a', _rocks(0)), ('rock_b', _rocks(1)), ('rock_c', _rocks(2)), ('crates', _crates), ('drums', _drums),
         ('sandbags', _sandbags), ('wreck', _wreck), ('fence', _fence), ('mast', _mast)]
SET = 'desert'
SHEETS = [{'name': 'props', 'items': ITEMS}]
