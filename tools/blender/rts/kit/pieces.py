"""Line pieces (doc 149): fence, wall and sandbags drawn from a post and four arms. An arm is modelled running north
(+Y) from the cell's middle to its edge, then its root turns to face its direction; the profile at the edge is the
same for every arm, so neighbours meet without a seam. Damaged twins: broken parts, scorch and debris."""
import math
import random

from kit import build as B
from kit import materials as M
from kit import paint as P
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


# ---- sandbags ----

def bag_arm(r, mat):
    out = []
    for c in range(3):
        off = 0.0 if c % 2 == 0 else 0.085
        for i in range(3):
            y = 0.02 + off + i * 0.17
            if y > HALF + 0.02:
                continue
            out.append(S.sandbag(f'bag{c}{i}', (0, y, 0.05 + c * 0.085), mat['canvas'], r, rot_z=R90, size=0.1))
    return out


def bag_post(r, mat):
    out = []
    for c in range(3):
        n = 6
        for i in range(n):
            a = i * 2 * math.pi / n + (c % 2) * math.pi / n
            out.append(S.sandbag(f'ring{c}{i}', (math.cos(a) * 0.13, math.sin(a) * 0.13, 0.05 + c * 0.085),
                                 mat['canvas'], r, rot_z=a + R90, size=0.09))
    return out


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


def piece(kind, which, damaged):
    """A setup for one frame: 'post' or an arm 'n'/'e'/'s'/'w', whole or damaged."""
    def run():
        r = S.root(f'{kind}_{which}')
        M.set_reference(r)
        mat = materials()
        post, arm = KINDS[kind]
        if which == 'post':
            parts = post(r, mat)
        else:
            parts = arm(r, mat)
            r.rotation_euler.z = TURN[which]
        if damaged:
            damage(r, parts, mat, kind, seed=sum(map(ord, kind + which)))
        return (0.0, 0.0, 0.3), 1.3
    return run


def line_sheet(kind):
    items = []
    for damaged in (False, True):
        for which in ('post', 'n', 'e', 's', 'w'):
            items.append((which + ('_dmg' if damaged else ''), piece(kind, which, damaged)))
    return {'name': kind, 'items': items, 'catcher': False, 'dust': True, 'grow': 0.3, 'east': 0.0}
