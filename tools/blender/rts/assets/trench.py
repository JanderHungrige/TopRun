"""The trench (docs 149, 181): a channel dug into the ground, its walls held by planks, corrugated iron or stacked
sacks, duckboards and puddles on its floor, a sandbag parapet on its north rim and spoil on its south rim. A hole
cannot be layered from pieces, so a trench cell is rendered whole for each of the 16 ways it joins its neighbours:
frame m<mask> with n=1, e=2, s=4, w=8, in three looks (m<mask>, m<mask>_v1, m<mask>_v2), each with a damaged twin
(_dmg) whose walls lean and cave in.

The ground is a holdout plane with the hole cut out: it hides the trench's outside, casts the shadow into the pit and
leaves the frame transparent around it. The channel runs on past the cell's edge under that plane, so a neighbour's
frame continues it. A cell crossed from edge to edge is dug along a bend (doc 238), its bow its own in every look; at the
edge every channel has the same middle and width, so any look joins any other."""
import random

import bmesh
import bpy

from kit import build as B
from kit import materials as M
from kit import shapes as S
from kit import trench_parts as T
from kit import trench_rim as RIM
from kit.trench_rim import DEPTH
from kit.trench_shape import shape_of

SET = 'army'
STEP = 0.02
LOOKS = 3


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


def _ground(r, cut, name):
    """The ground with the trench's hole: `cut` says which grid squares are open."""
    bm = bmesh.new()
    h = STEP / 2
    for cx, cy in _grid(1.3):
        if not cut(cx, cy):
            bm.faces.new([bm.verts.new((cx + a, cy + b, 0.0)) for a, b in ((-h, -h), (h, -h), (h, h), (-h, h))])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return S._mesh_object(name, bm, _holdout(), r)


def _grounds(sh, r):
    """What the camera sees is cut to the cell; what casts the shadow is cut along the whole channel, so no shadow
    falls where the neighbour's trench goes on."""
    seen = _ground(r, lambda x, y: abs(x) < 0.5 and abs(y) < 0.5 and sh.inside(x, y), 'ground')
    seen.visible_shadow = False
    caster = _ground(r, lambda x, y: sh.inside(x, y, 1.3), 'ground_shadow')
    caster.visible_camera = False
    caster.visible_glossy = False


def _earth(sh, r, mat):
    """The dug earth behind the revetments, and the muddy floor, on the grid."""
    walls, floor = bmesh.new(), bmesh.new()
    h = STEP / 2
    dug = {(round(x / STEP - 0.5), round(y / STEP - 0.5)) for x, y in _grid() if sh.inside(x, y)}
    for cx, cy in _grid():
        if (round(cx / STEP - 0.5), round(cy / STEP - 0.5)) not in dug:
            continue
        floor.faces.new([floor.verts.new((cx + a, cy + b, -DEPTH)) for a, b in ((-h, -h), (h, -h), (h, h), (-h, h))])
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (round(cx / STEP - 0.5) + dx, round(cy / STEP - 0.5) + dy) in dug:
                continue
            ex, ey, tx, ty = cx + dx * h, cy + dy * h, -dy * h, dx * h
            walls.faces.new([walls.verts.new(p) for p in ((ex - tx, ey - ty, -DEPTH), (ex + tx, ey + ty, -DEPTH),
                                                          (ex + tx, ey + ty, 0.0), (ex - tx, ey - ty, 0.0))])
    for bm in (walls, floor):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    S._mesh_object('earth', walls, mat['earth'], r)
    S._mesh_object('floor', floor, mat['mud'], r)


def _walls(sh, r, mat, rnd, damaged):
    """A revetment per piece of wall: the north walls (which the camera sees) any of the three, the others planks or
    iron; a piece often keeps its neighbour's kind. The kinds come from `rnd` alone, so a damaged twin keeps them."""
    kind = None
    for i, piece in enumerate(sh.runs()):
        pool = ['planks', 'iron', 'bags'] if piece[2][1] < -0.6 else ['planks', 'planks', 'iron']
        kind = kind if kind in pool and rnd.random() < 0.55 else rnd.choice(pool)
        T.REVETMENTS[kind](f'rev{i}', piece, DEPTH, r, mat, random.Random(rnd.random()), damaged)


def _floor(sh, r, mat, rnd, damaged):
    """Duckboards along the channel, puddles beside them."""
    for i, (a, b) in enumerate(sh.boards()):
        T.duckboard(f'duck{i}', a, b, DEPTH, r, mat, rnd, damaged)
    for i in range(rnd.randint(1, 3)):
        T.puddle(f'puddle{i}', rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), DEPTH, r, mat, rnd)


def _cell(mask, look, damaged):
    def run():
        r = S.root(f'trench{mask}')
        M.set_reference(r)
        mat = T.materials()
        sh = shape_of(mask, look)
        seed = mask * 7 + look * 101
        drnd = random.Random(seed + 5003)
        _grounds(sh, r)
        _earth(sh, r, mat)
        _walls(sh, r, mat, random.Random(seed), damaged)
        _floor(sh, r, mat, random.Random(seed + 11), damaged)
        RIM.rim(sh, r, mat, random.Random(seed + 23), drnd, damaged)
        RIM.props(sh, r, mat, random.Random(seed + 37), damaged)
        if damaged:
            RIM.cave_in(sh, r, mat, drnd)
            B._soot_all([(0.0, 0.0, 0.0), (0.2, -0.25, 0.0)], 0.4)
        return (0.0, 0.0, 0.0), 1.2
    return run


def frame_name(mask, look, damaged):
    return f'm{mask}' + (f'_v{look}' if look else '') + ('_dmg' if damaged else '')


SHEETS = [{'name': 'trench', 'alpha_q': 60, 'catcher': False, 'grow': 0.2, 'east': 0.0,
           'items': [(frame_name(m, v, d), _cell(m, v, d)) for v in range(LOOKS) for d in (False, True)
                     for m in range(16)]}]
