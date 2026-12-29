"""The bomb blimp (doc 200, art doc 202): a patched gasbag of hide and rag panels sewn together, tied down with ropes
to a gondola of scrap, two pusher propellers on outriggers at its back, tail fins, a rack of barrels under the gondola
and a brute crewman in it. It flies: no baked shadow, and a shadow sheet lifted to the height the game draws fliers at
(as the glider, doc 150). The propellers turn over the walk frames (it never stands); act0 opens the rack, act1 a barrel
falls. 16 directions × 7 poses."""
import math

from mathutils import Vector

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import scrap_ride as R
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.62
BODY_Z = 1.2
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
R90 = math.radians(90)
BOB = [0.0, 0.025, 0.0, -0.025]


BAG = (0.52, 0.88, 0.47, 0.55)  # the gasbag's semi-axes and the height of its centre


def _on_bag(x, y, lift=0.004):
    """A point on the bag's upper surface over (x, y), and the turn that lays a flat piece on it there."""
    a, b, c, z0 = BAG
    z = c * math.sqrt(max(0.0, 1 - (x / a) ** 2 - (y / b) ** 2))
    n = Vector((x / a ** 2, y / b ** 2, z / c ** 2)).normalized()
    return (x + n.x * lift, y + n.y * lift, z0 + z + n.z * lift), tuple(n.to_track_quat('Z', 'Y').to_euler())


def _bag(frame, mat):
    a, b, c, z0 = BAG
    S.sphere('bag', 1.0, (0, 0, z0), mat['canvas'], frame, scale=(a, b, c), seg=24)
    patches = [(0.3, 0.45, 'hide'), (-0.32, -0.3, 'rag'), (0.08, -0.62, 'hide'), (-0.18, 0.6, 'rag'), (0.36, -0.28, 'rag')]
    for k, (x, y, m) in enumerate(patches):
        loc, rot = _on_bag(x, y)
        S.box(f'patch{k}', (0.22, 0.28, 0.012), loc, mat[m], frame, rot=rot, bevel=0.0)
    for k, y in enumerate((-0.6, 0.0, 0.6)):
        ring = S.cyl(f'seam{k}', a * math.sqrt(1 - (y / b) ** 2) + 0.008, 0.025, (0, y, z0), mat['hide'], frame,
                     rot=(R90, 0, 0), verts=24)
        ring.scale = (1.0, c / a, 1.0)
    for k in range(3):  # the family's three slash marks, on the bag's flank
        loc, rot = _on_bag(0.3, 0.1 + k * 0.12, 0.008)
        S.box(f'slash{k}', (0.03, 0.2, 0.01), loc, mat['bone'], frame, rot=rot, bevel=0.0)
    for side in (-1, 1):
        S.box(f'fin{side}', (0.03, 0.34, 0.3), (side * 0.26, -0.84, 0.66), mat['iron'], frame, rot=(0, side * 0.6, 0),
              bevel=0.01)
    S.box('fin_top', (0.03, 0.36, 0.32), (0, -0.86, 0.98), mat['iron'], frame, bevel=0.01)


def _gondola(frame, mat):
    S.box('gondola', (0.34, 0.7, 0.18), (0, 0.05, -0.12), mat['iron'], frame, bevel=0.03)
    S.box('gondola_rim', (0.36, 0.72, 0.03), (0, 0.05, -0.02), mat['rust'], frame, bevel=0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            S.pipe(f'rope{sx}{sy}', [(sx * 0.16, sy * 0.3 + 0.05, -0.03), (sx * 0.38, sy * 0.5, 0.3)], 0.008,
                   mat['hide'], frame)
    for side in (-1, 1):
        R.girder(f'outrigger{side}', (side * 0.16, -0.25, -0.08), (side * 0.5, -0.42, -0.02), mat['iron'], frame, 0.05)
        S.cyl(f'motor{side}', 0.06, 0.16, (side * 0.5, -0.46, -0.02), mat['iron'], frame, rot=(R90, 0, 0), verts=12)


def _props(frame, mat):
    props = []
    for side in (-1, 1):
        p = F.joint(f'prop{side}', frame, (side * 0.5, -0.56, -0.02))
        for k in range(2):
            S.box(f'blade{side}{k}', (0.05, 0.02, 0.36), (0, 0, 0), mat['rag' if k else 'iron'], p,
                  rot=(0, k * R90 + 0.3, 0), bevel=0.004)
        S.sphere(f'hub{side}', 0.035, (0, 0, 0), mat['metal'], p, seg=8)
        props.append(p)
    return props


def _rack(frame, mat):
    rack = F.joint('rack', frame, (0, 0.05, -0.24))
    barrels = [S.cyl(f'keg{k}', 0.07, 0.16, (0, -0.2 + k * 0.2, -0.02), mat['rust'], rack, rot=(0, R90, 0), verts=12)
               for k in range(3)]
    S.box('rack_bar', (0.2, 0.62, 0.03), (0, 0, 0.06), mat['metal'], rack, bevel=0.004)
    drop = S.cyl('falling', 0.07, 0.16, (0, 0.0, -0.32), mat['rust'], frame, rot=(0.6, R90, 0), verts=12)
    S.sphere('wick', 0.025, (0.09, 0, 0), M.light('w_red', (1.0, 0.25, 0.05), 10.0), drop, seg=6)
    return barrels, drop


def build():
    root = S.root('blimp')
    root.scale = (SCALE, SCALE, SCALE)
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    R.crew('blimp_crew', frame, (0, 0.14, 0.02), 0.29 / SCALE, {'shoulder-1': (40, 20, 0), 'shoulder1': (40, -20, 0)})
    M.set_reference(root)
    mat = {**B.materials(), 'canvas': M.plain('w_bag', (0.33, 0.28, 0.22), rough=0.9, noise=0.35)}
    _bag(frame, mat)
    _gondola(frame, mat)
    props = _props(frame, mat)
    barrels, drop = _rack(frame, mat)
    model = {'root': root, 'frame': frame, 'props': props, 'barrels': barrels, 'drop': drop}
    pose(model, 'walk0')
    return model


def pose(model, name):
    f = int(name[4]) if name.startswith('walk') else 0
    model['frame'].location.z = BODY_Z + BOB[f]
    for k, p in enumerate(model['props']):
        p.rotation_euler = (0, math.radians(f * 45 + k * 20), 0)
    model['barrels'][1].hide_render = name == 'act1'
    model['drop'].hide_render = name != 'act1'
    for c in model['drop'].children:
        c.hide_render = name != 'act1'
    model['frame'].rotation_euler = (math.radians(-3 if name.startswith('act') else 0), 0, 0)


SHEETS = [
    {'name': 'blimp', 'dirs': 16, 'poses': POSES, 'ortho': 2.6, 'target': (0.0, 0.1, 0.75), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0, 'px': 96},
    {'name': 'blimp_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 3.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32, 'px': 96},
]
