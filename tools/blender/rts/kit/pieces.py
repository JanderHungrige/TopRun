"""Line pieces (doc 149): fence, wall and sandbags drawn from a post and four arms. An arm is modelled running north
(+Y) from the cell's middle to its edge, then its root turns to face its direction; the profile at the edge is the
same for every arm, so neighbours meet without a seam. Damaged twins: broken parts, scorch and debris."""
import math
import random

from kit import build as B
from kit import materials as M
from kit import paint as P
from kit import sacks as K
from kit import shapes as S

R90 = math.radians(90)
HALF = 0.5
TURN = {'n': 0.0, 'e': -R90, 's': math.pi, 'w': R90}
FENCE_H = 0.62
WALL_H = 0.75


def materials():
    return {
        'metal': M.gun_metal(), 'conc': M.concrete(), 'canvas': M.canvas(), 'mesh': M.mesh_fence(),
        'paint': P.worn_paint('l_olive', B.OLIVE, wear=0.6, rust=0.45, dust=0.75, panels=False),
        'stripes': B.stripes('l_hazard', 9.0), 'warm': M.light('l_warm', (1.0, 0.7, 0.35), 5.0),
        'rebar': M.plain('rebar', (0.25, 0.12, 0.06), rough=0.8, metal=0.6),
        'burlap': K.burlap(), 'sand': K.sand_mat(),
    }


# ---- fence ----

def fence_arm(r, mat):
    out = [S.box('mesh', (HALF, 0.006, FENCE_H - 0.06), (0, HALF / 2, FENCE_H / 2), mat['mesh'], r, bevel=0.0,
                 rot=(0, 0, R90)),
           S.cyl('mid_post', 0.018, FENCE_H, (0, HALF / 2, FENCE_H / 2), mat['metal'], r, verts=8),
           S.box('top_rail', (0.016, HALF, 0.016), (0, HALF / 2, FENCE_H - 0.01), mat['metal'], r, bevel=0.0)]
    for k, (x, z) in enumerate(((-0.03, FENCE_H + 0.02), (-0.06, FENCE_H + 0.05), (-0.09, FENCE_H + 0.08))):
        out.append(S.pipe(f'wire{k}', [(x, 0.0, z), (x, HALF, z)], 0.0035, mat['metal'], r))
    return out


def fence_post(r, mat):
    return [S.cyl('corner_post', 0.032, FENCE_H + 0.06, (0, 0, (FENCE_H + 0.06) / 2), mat['metal'], r, verts=10),
            S.box('post_arm', (0.12, 0.02, 0.02), (-0.05, 0, FENCE_H + 0.06), mat['metal'], r,
                  rot=(0, math.radians(35), 0)),
            S.cyl('foot', 0.06, 0.05, (0, 0, 0.025), mat['conc'], r, verts=12)]


# ---- wall ----

def wall_arm(r, mat):
    out = [S.frustum('block', (0.34, HALF), (0.2, HALF), 0.0, WALL_H, (0, HALF / 2, 0), mat['conc'], r, bevel=0.01),
           S.box('cap', (0.24, HALF, 0.05), (0, HALF / 2, WALL_H + 0.02), mat['conc'], r, bevel=0.01)]
    for side in (-1, 1):
        lean = (0, -side * math.atan(0.07 / WALL_H), 0)
        out.append(S.box(f'stripe{side}', (0.01, HALF, 0.05), (side * 0.114, HALF / 2, WALL_H - 0.12),
                         mat['stripes'], r, rot=lean, bevel=0.0))
        out.append(S.box(f'plate{side}', (0.012, 0.18, 0.22), (side * 0.145, HALF / 2, 0.3), mat['paint'], r,
                         rot=lean, bevel=0.004))
        for k, dz in enumerate((-0.07, 0.07)):
            out.append(S.cyl(f'bolt{side}{k}', 0.012, 0.012, (side * 0.152, HALF / 2 - 0.06, 0.3 + dz), mat['metal'],
                             r, rot=(0, R90, 0), verts=6, bevel=0.0))
    return out


def wall_post(r, mat):
    return [S.frustum('pillar', (0.42, 0.42), (0.3, 0.3), 0.0, WALL_H + 0.1, (0, 0, 0), mat['conc'], r, bevel=0.012),
            S.box('pillar_cap', (0.34, 0.34, 0.05), (0, 0, WALL_H + 0.12), mat['conc'], r, bevel=0.01),
            S.box('lamp_box', (0.1, 0.08, 0.07), (0, -0.04, WALL_H + 0.18), mat['metal'], r, bevel=0.008),
            S.box('lamp', (0.07, 0.02, 0.04), (0, -0.085, WALL_H + 0.18), mat['warm'], r, bevel=0.0)]


# ---- sandbags (doc 180) ----

OWNS = {'n': True, 'w': True, 'e': False, 's': False}  # the arm that owns the sack on its edge and in the middle


HEADERS = (0.0625, 0.1875, 0.3125, 0.4375)


def bag_arm(r, mat, which, rnd):
    """Two courses of stretchers, two sacks thick and offset by half a sack, under a course of headers laid across
    the line. The n and w arms also own the stretchers on the cell edge and the odd course's middle ones, so two
    meeting arms never both lay one."""
    own = OWNS[which]
    out = []
    for c in range(2):
        ys = ([0.1, 0.3] + ([0.5] if own else [])) if c == 0 else (([0.0] if own else []) + [0.2, 0.4])
        for side in (-1, 1):
            out += K.run(f'bag{side}_', ys, c, mat['burlap'], r, rnd, x=side * K.W * 0.52)
    return out + K.run('cap', HEADERS, 2, mat['burlap'], r, rnd, along=False)


def bag_post(r, mat, which, rnd):
    return K.pier('pier', mat['burlap'], r, rnd)


def _bag_damage(r, parts, mat, rnd):
    """Sacks gone, slumped, torn open with sand spilt, a few scorched dark."""
    for obj in list(parts):
        roll = rnd.random()
        if roll < 0.16:
            obj.hide_render = True
            for ch in obj.children:
                ch.hide_render = True
        elif roll < 0.45:
            obj.location.z *= rnd.uniform(0.35, 0.7)
            obj.scale.z = rnd.uniform(0.55, 0.8)
            obj.rotation_euler.x += rnd.uniform(-0.45, 0.45)
            obj.rotation_euler.y += rnd.uniform(-0.45, 0.45)
            if rnd.random() < 0.5:
                parts.append(K.spill(obj.name + '_spill', obj.location, r, rnd, mat['sand']))
        else:
            obj.rotation_euler.x += rnd.uniform(-0.12, 0.12)
        if rnd.random() < 0.2:
            obj['tone'] = 0.95  # scorched: the darkest cloth
    for i in range(2):
        parts.append(K.spill(f'heap{i}', (rnd.uniform(-0.12, 0.12), rnd.uniform(0.05, HALF), 0.0), r, rnd, mat['sand']))
    return parts


KINDS = {'fence': (fence_post, fence_arm), 'wall': (wall_post, wall_arm), 'sandbags': (bag_post, bag_arm)}


# ---- damage ----

def damage(r, parts, mat, kind, seed):
    """Breaks a piece: some parts gone, the rest knocked askew; scorch; a few chunks on the ground."""
    rnd = random.Random(seed)
    for obj in parts:
        roll = rnd.random()
        if kind != 'wall' and roll < 0.22 and 'post' not in obj.name:
            obj.hide_render = True
        elif kind == 'wall' and obj.name.startswith(('cap', 'plate', 'pillar_cap', 'lamp')) and roll < 0.5:
            obj.hide_render = True
        else:
            tilt = 0.5 if kind == 'sandbags' else 0.22
            obj.rotation_euler.x += rnd.uniform(-tilt, tilt)
            obj.rotation_euler.y += rnd.uniform(-tilt, tilt)
            if kind == 'sandbags':
                obj.location.z *= rnd.uniform(0.3, 1.0)
    if kind == 'wall':
        for k in range(3):
            parts.append(S.cyl(f'rebar{k}', 0.008, 0.2, (rnd.uniform(-0.08, 0.08), rnd.uniform(0.0, HALF),
                                                          WALL_H - 0.05), mat['rebar'], r,
                               rot=(rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), 0), verts=6, bevel=0.0))
    B._soot_all([(0.0, HALF * 0.4, 0.2), (0.0, 0.0, WALL_H * 0.6)], 0.42)
    for i in range(5):
        s = rnd.uniform(0.03, 0.07)
        pool = mat['canvas'] if kind == 'sandbags' else mat['conc']
        parts.append(S.box(f'chunk{i}', (s * 1.3, s, s * 0.7), (rnd.uniform(-0.22, 0.22), rnd.uniform(-0.1, HALF),
                                                               s * 0.3), pool, r,
                           rot=(rnd.uniform(0, 1), rnd.uniform(0, 1), rnd.uniform(0, 3)), bevel=0.005))
    return parts


def piece(kind, which, damaged, variant=0):
    """A setup for one frame: 'post' or an arm 'n'/'e'/'s'/'w', whole or damaged; sandbags in four variants (doc 180).
    A variant's damaged twin breaks the same sacks it lays whole."""
    def run():
        r = S.root(f'{kind}_{which}')
        M.set_reference(r)
        mat = materials()
        post, arm = KINDS[kind]
        seed = sum(map(ord, kind + which)) + variant * 1009
        if kind == 'sandbags':
            rnd = random.Random(seed)
            parts = (post if which == 'post' else arm)(r, mat, which, rnd)
        else:
            parts = post(r, mat) if which == 'post' else arm(r, mat)
        if which != 'post':
            r.rotation_euler.z = TURN[which]
        if damaged and kind == 'sandbags':
            _bag_damage(r, parts, mat, random.Random(seed + 7))
        elif damaged:
            damage(r, parts, mat, kind, seed=sum(map(ord, kind + which)))
        return (0.0, 0.0, 0.3), 1.3
    return run


def frame_name(which, variant, damaged):
    return which + (f'_v{variant}' if variant else '') + ('_dmg' if damaged else '')


def line_sheet(kind, variants=1):
    items = []
    for variant in range(variants):
        for damaged in (False, True):
            for which in ('post', 'n', 'e', 's', 'w'):
                items.append((frame_name(which, variant, damaged), piece(kind, which, damaged, variant)))
    return {'name': kind, 'items': items, 'catcher': False, 'dust': True, 'grow': 0.3, 'east': 0.0}
