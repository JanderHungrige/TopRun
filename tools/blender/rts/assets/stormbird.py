"""The storm bird (doc 276): a great white bird with grey wing tips and a short hooked beak, a Hewer lying flat in its mane with a
bundle of icicles. It flies: no baked shadow, and a shadow sheet lifted to the height the game draws fliers at. 16 × 7 poses."""
import math

import bmesh
from mathutils import Vector

from kit import figure as F
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import materials as M
from kit import shapes as S

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.44
BODY_Z = 1.0
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
LYING = {'chest': (-64, 0, 0), 'head': (52, 0, 0), 'hip-1': (-4, 14, 0), 'hip1': (-4, -14, 0), 'knee-1': (-20, 0, 0), 'knee1': (-20, 0, 0), 'pelvis': (-14, 0, 0),
         'shoulder-1': (118, 20, 0), 'shoulder1': (118, -20, 0), 'elbow-1': (30, 0, 0), 'elbow1': (30, 0, 0), 'drop': F.HIP_Z}


def _feathers(name, parent, mat, roots, tips, width, z=0.0):
    """A row of flat, pointed feathers from `roots` to `tips`, each overlapping the next."""
    bm = bmesh.new()
    for k, (a, b) in enumerate(zip(roots, tips)):
        a, b = Vector((*a, z + 0.006 * k)), Vector((*b, z + 0.006 * k - 0.03))
        side = (b - a).cross(Vector((0, 0, 1))).normalized() * width / 2
        pts = [a - side * 0.6, a + side * 0.6, a.lerp(b, 0.7) + side, b, a.lerp(b, 0.7) - side]
        low = [bm.verts.new(p) for p in pts]
        high = [bm.verts.new(p + Vector((0, 0, 0.014))) for p in pts]
        bm.faces.new(high)
        bm.faces.new(list(reversed(low)))
        for i in range(5):
            n = (i + 1) % 5
            bm.faces.new((low[i], low[n], high[n], high[i]))
    return S._mesh_object(name, bm, mat, parent)


def _wing(j, side, mat):
    """Two joints: the arm with its cover feathers, the hand with the long grey quills."""
    arm = j[f'wing{side}'] = F.joint(f'wing{side}', j['body'], (side * 0.16, 0.14, 0.08))
    R.beam(f'arm_bone{side}', (0, 0.02, 0), (side * 0.56, 0.12, 0), 0.055, mat['pelt'], arm, r2=0.035)
    xs = [0.04 + k * 0.088 for k in range(7)]
    _feathers(f'cover{side}', arm, mat['pelt'], [(side * x, 0.12) for x in xs], [(side * (x + 0.02), -0.4 - 0.02 * k) for k, x in enumerate(xs)], 0.12)
    _feathers(f'cover_low{side}', arm, mat['grey'], [(side * x, 0.0) for x in xs], [(side * (x + 0.03), -0.52) for x in xs], 0.11, z=-0.03)
    hand = j[f'tip{side}'] = F.joint(f'tip{side}', arm, (side * 0.56, 0.12, 0))
    R.beam(f'hand_bone{side}', (0, 0, 0), (side * 0.42, -0.02, 0), 0.036, mat['pelt'], hand, r2=0.015)
    _feathers(f'quills{side}', hand, mat['grey'], [(side * k * 0.06, 0.03) for k in range(8)], [(side * (0.02 + k * 0.1), -0.55 + k * 0.05) for k in range(8)], 0.1)
    _feathers(f'quill_cover{side}', hand, mat['pelt'], [(side * k * 0.06, 0.03) for k in range(7)], [(side * (0.02 + k * 0.075), -0.26 + k * 0.02) for k in range(7)], 0.1, z=0.025)


def _body(j, mat):
    body = j['body']
    H.fur('trunk', (0.19, 0.44, 0.17), (0, 0, 0), mat['pelt'], body, n=180, length=0.13, r=0.045, seed=2, droop=0.5)
    H.fur('ruff', (0.2, 0.2, 0.18), (0, 0.36, 0.08), mat['pelt'], body, n=120, length=0.17, r=0.04, seed=3, droop=0.5)
    _feathers('tail', body, mat['pelt'], [((k - 3) * 0.04, -0.32) for k in range(7)], [((k - 3) * 0.1, -0.84 + abs(k - 3) * 0.03) for k in range(7)], 0.12)
    _feathers('tail_bars', body, mat['grey'], [((k - 2.5) * 0.06, -0.44) for k in range(6)], [((k - 2.5) * 0.12, -0.9) for k in range(6)], 0.08, z=-0.025)
    S.sphere('bird_head', 0.13, (0, 0.58, 0.14), mat['pelt'], body, scale=(0.95, 1.2, 0.95), seg=14)
    S.cyl('beak', 0.055, 0.17, (0, 0.76, 0.12), mat['bone'], body, rot=(math.radians(-104), 0, 0), verts=10, r2=0.012)
    for side in (-1, 1):
        S.sphere(f'bird_eye{side}', 0.022, (side * 0.09, 0.67, 0.18), mat['dark'], body, seg=8)
    for k in range(3):
        H.shard(f'quiver{k}', 0.42, 0.03, (0.13 + k * 0.03, -0.3, 0.16 + 0.02 * k), (0.08 * k, 1, 0.1), mat['ice'], body, seed=k)


def build():
    root = S.root('stormbird')
    root.scale = (SCALE, SCALE, SCALE)
    j = {'root': root, 'body': F.joint('body', root, (0, 0, BODY_Z))}
    R.rider('bird_rider', j['body'], (0, -0.3, 0.27), 0.5, LYING, 111)
    M.set_reference(root)
    mat = H.materials()
    _body(j, mat)
    for side in (-1, 1):
        _wing(j, side, mat)
    model = {'root': root, 'joints': j}
    pose(model, 'stand')
    return model


BEAT = [(26, 14), (4, -18), (-20, -26), (2, 24)]  # the wing's and the tip's lift over the four beats


def pose(model, name):
    j = model['joints']
    f = int(name[4]) if name.startswith('walk') else -1
    arm, tip = BEAT[f] if f >= 0 else {'stand': (10, -6), 'act0': (30, 20), 'act1': (-10, -20)}[name]
    for side in (-1, 1):
        j[f'wing{side}'].rotation_euler = (0, math.radians(-side * arm), 0)
        j[f'tip{side}'].rotation_euler = (0, math.radians(-side * tip), 0)
    nose = {'act0': 8, 'act1': -14}.get(name, 0)
    j['body'].rotation_euler = (math.radians(nose), 0, 0)
    j['body'].location.z = BODY_Z + ((-0.03, 0.0, 0.04, 0.01)[f] if f >= 0 else 0)


SHEETS = [
    {'name': 'stormbird', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.0, 0.1, 0.34), 'catcher': False, 'samples': 48, 'preview_angle': 35.0, 'px': 96},
    {'name': 'stormbird_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.6, 'target': (1.0, 0.5, 0.0), 'shadow_only': True, 'lift': FLY, 'samples': 32, 'px': 96},
]
