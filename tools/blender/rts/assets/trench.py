"""The trench (doc 149): a channel cut into the ground with planked sides, a duckboard floor and sandbag lips. A hole
cannot be layered from pieces, so a trench cell is rendered whole for each of the 16 ways it joins its neighbours:
frame m<mask> with n=1, e=2, s=4, w=8, and a damaged twin m<mask>_dmg with collapsed sides.

The ground is a holdout plane with the hole cut out: it hides the trench's outside, casts the shadow into the pit and
leaves the frame transparent around it. The channel runs on past the cell's edge under that plane, so a neighbour's
frame continues it."""
import math
import random

import bmesh
import bpy

from kit import materials as M
from kit import shapes as S

SET = 'army'
STEP = 0.05
HALF_W = 0.15
DEPTH = 0.3
DIRS = {1: (0, 1), 2: (1, 0), 4: (0, -1), 8: (-1, 0)}


def _inside(mask, x, y, reach=0.9):
    if abs(x) <= HALF_W and abs(y) <= HALF_W:
        return True
    for bit, (dx, dy) in DIRS.items():
        if mask & bit:
            along, across = x * dx + y * dy, abs(x * dy - y * dx)
            if 0 <= along <= reach and across <= HALF_W:
                return True
    return False


def _holdout():
    mat = bpy.data.materials.new('holdout')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], out.inputs['Surface'])
    return mat


def _grid(n=0.95):
    k = round(n / STEP)
    return [((i + 0.5) * STEP, (j + 0.5) * STEP) for i in range(-k, k) for j in range(-k, k)]


def _ground(mask, r, cut, name):
    """The ground with the trench's hole: `cut` says which grid squares are open."""
    bm = bmesh.new()
    for cx, cy in _grid(1.3):
        if cut(cx, cy):
            continue
        h = STEP / 2
        vs = [bm.verts.new((cx + a, cy + b, 0.0)) for a, b in ((-h, -h), (h, -h), (h, h), (-h, h))]
        bm.faces.new(vs)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return S._mesh_object(name, bm, _holdout(), r)


def _grounds(mask, r):
    """What the camera sees is cut to the cell; what casts the shadow is cut along the whole channel, so no shadow
    falls where the neighbour's trench goes on."""
    seen = _ground(mask, r, lambda x, y: abs(x) < 0.5 and abs(y) < 0.5 and _inside(mask, x, y), 'ground')
    seen.visible_shadow = False
    caster = _ground(mask, r, lambda x, y: _inside(mask, x, y, 1.3), 'ground_shadow')
    caster.visible_camera = False
    caster.visible_glossy = False


def _walls(mask, r, wood, rnd, damaged):
    """A planked wall on every grid edge between the channel and solid earth; damaged walls lean in."""
    bm = bmesh.new()
    h = STEP / 2
    for cx, cy in _grid():
        if not _inside(mask, cx, cy):
            continue
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if _inside(mask, cx + dx * STEP, cy + dy * STEP):
                continue
            ex, ey = cx + dx * h, cy + dy * h
            tx, ty = -dy * h, dx * h
            lean = rnd.uniform(0.0, 0.08) if damaged else 0.0
            top = (ex - dx * lean, ey - dy * lean)
            vs = [bm.verts.new((ex - tx, ey - ty, -DEPTH)), bm.verts.new((ex + tx, ey + ty, -DEPTH)),
                  bm.verts.new((top[0] + tx, top[1] + ty, 0.0)), bm.verts.new((top[0] - tx, top[1] - ty, 0.0))]
            bm.faces.new(vs)
    return S._mesh_object('walls', bm, wood, r)


def _floor(mask, r, mat, rnd, damaged):
    bm = bmesh.new()
    h = STEP / 2
    for cx, cy in _grid():
        if _inside(mask, cx, cy):
            vs = [bm.verts.new((cx + a, cy + b, -DEPTH)) for a, b in ((-h, -h), (h, -h), (h, h), (-h, h))]
            bm.faces.new(vs)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    parts = [S._mesh_object('floor', bm, mat['dirt'], r)]
    for bit, (dx, dy) in DIRS.items():
        if not mask & bit:
            continue
        for i in range(5):
            t = 0.1 + i * 0.16
            parts.append(S.box(f'slat{bit}_{i}', (0.22 if dy else 0.06, 0.06 if dy else 0.22, 0.02),
                               (dx * t, dy * t, -DEPTH + 0.015), mat['wood'], r, bevel=0.0))
    if damaged:
        for i in range(6):
            a, d = rnd.uniform(0, 6.3), rnd.uniform(0.0, 0.4)
            parts.append(S.sphere(f'spill{i}', rnd.uniform(0.06, 0.12), (math.cos(a) * d, math.sin(a) * d, -DEPTH),
                                  mat['dirt'], r, scale=(1.2, 1.0, 0.6)))
    return parts


def _lips(mask, r, mat, rnd, damaged):
    """Sandbags along the channel's edges, inside the cell."""
    parts = []
    for bit, (dx, dy) in DIRS.items():
        for side in (-1, 1):
            tx, ty = -dy * side, dx * side
            if mask & bit:
                spots = [(dx * t + tx * (HALF_W + 0.07), dy * t + ty * (HALF_W + 0.07)) for t in (0.24, 0.42)]
            elif side == 1:
                spots = [(dx * (HALF_W + 0.07) + dy * o, dy * (HALF_W + 0.07) + dx * o) for o in (-0.12, 0.0, 0.12)]
            else:
                continue
            for k, (x, y) in enumerate(spots):
                if damaged and rnd.random() < 0.35:
                    continue
                rz = math.atan2(dy, dx) + (math.pi / 2 if mask & bit else 0.0)
                parts.append(S.sandbag(f'lip{bit}{side}{k}', (x, y, 0.035), mat['canvas'], r, rot_z=rz, size=0.085))
    return parts


def _materials():
    t = M.Tree('planks')
    wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z')
    wave.inputs['Scale'].default_value = 18.0
    t.link(t.coords(), 'Object', wave, 'Vector')
    c = t.ramp(wave, 'Fac', [(0.0, (0.12, 0.08, 0.05, 1)), (0.2, (0.3, 0.21, 0.12, 1)), (1.0, (0.36, 0.26, 0.15, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.9
    return {'wood': t.mat, 'canvas': M.canvas((0.5, 0.42, 0.26)), 'dirt': M.plain('trench_dirt', (0.32, 0.22, 0.13), rough=0.95,
                                                                  noise=0.3)}


def _cell(mask, damaged):
    def run():
        r = S.root(f'trench{mask}')
        M.set_reference(r)
        mat = _materials()
        rnd = random.Random(mask * 7 + damaged)
        _grounds(mask, r)
        _walls(mask, r, mat['wood'], rnd, damaged)
        _floor(mask, r, mat, rnd, damaged)
        _lips(mask, r, mat, rnd, damaged)
        return (0.0, 0.0, 0.0), 1.2
    return run


SHEETS = [{'name': 'trench', 'catcher': False, 'grow': 0.2, 'east': 0.0,
           'items': [(f'm{m}' + ('_dmg' if d else ''), _cell(m, d)) for d in (False, True) for m in range(16)]}]
