"""A jointed soldier for the RTS infantry (doc 146). Modelled in metres (1.8 m tall), scaled by SCALE into cells.

Joints are empties; the body's parts hang on them, and a pose is a table of joint angles set before a frame renders
(no armature, no deformed mesh: segments overlap at the joints like armour plates). +Y is forward, +X right, +Z up.
A positive X angle swings a limb forward: a knee bends with a negative angle, an elbow with a positive one.
"""
import math

import bpy

from kit import gear_wear as W
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SCALE = 0.3
HIP_Z = 0.93
THIGH = 0.43
SHIN = 0.43
UPPER = 0.28
FORE = 0.26


def joint(name, parent, loc):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    return obj


def materials(accent=(0.9, 0.75, 0.1)):
    """The figure's paints: armour and cloth take the camo, webbing and boots keep their own colour."""
    return {
        'armour': P.unit_paint('armour', 1, panels=False),
        'cloth': P.unit_paint('cloth', 1, panels=False, base=(0.4, 0.4, 0.4)),
        'web': M.plain('webbing', (0.09, 0.1, 0.065), rough=0.9, noise=0.25),
        'boot': M.plain('boots', (0.05, 0.045, 0.04), rough=0.75, noise=0.2),
        'metal': M.gun_metal(),
        'visor': M.glass(),
        'accent': M.plain('accent', accent, rough=0.6),
    }


def _leg(j, side, mat):
    x = side * 0.1
    hip = j[f'hip{side}'] = joint(f'hip{side}', j['pelvis'], (x, 0.0, -0.03))
    S.cyl(f'thigh{side}', 0.1, THIGH, (0, 0, -THIGH / 2), mat['cloth'], hip, r2=0.085, verts=12)
    S.box(f'pocket{side}', (0.05, 0.1, 0.12), (side * 0.08, 0.0, -0.2), mat['web'], hip, bevel=0.015)
    knee = j[f'knee{side}'] = joint(f'knee{side}', hip, (0, 0, -THIGH))
    S.cyl(f'shin{side}', 0.082, SHIN, (0, 0, -SHIN / 2), mat['cloth'], knee, r2=0.072, verts=12)
    S.box(f'kneepad{side}', (0.13, 0.07, 0.15), (0, 0.07, -0.02), mat['armour'], knee, bevel=0.03)
    ankle = j[f'ankle{side}'] = joint(f'ankle{side}', knee, (0, 0, -SHIN))
    S.box(f'boot{side}', (0.14, 0.29, 0.13), (0, 0.05, -0.03), mat['boot'], ankle, bevel=0.035)


def _arm(j, side, mat):
    sh = j[f'shoulder{side}'] = joint(f'shoulder{side}', j['chest'], (side * 0.225, 0.0, 0.4))
    S.cyl(f'upper{side}', 0.072, UPPER, (0, 0, -UPPER / 2), mat['cloth'], sh, r2=0.064, verts=12)
    S.sphere(f'pauldron{side}', 0.115, (side * 0.025, 0.0, -0.02), mat['armour'], sh, scale=(1.0, 1.05, 0.8), seg=14)
    el = j[f'elbow{side}'] = joint(f'elbow{side}', sh, (0, 0, -UPPER))
    S.cyl(f'fore{side}', 0.064, FORE, (0, 0, -FORE / 2), mat['cloth'], el, r2=0.056, verts=12)
    S.cyl(f'cuff{side}', 0.072, 0.09, (0, 0, -0.06), mat['armour'], el, verts=12)
    hand = j[f'hand{side}'] = joint(f'hand{side}', el, (0, 0, -FORE))
    S.box(f'glove{side}', (0.085, 0.1, 0.11), (0, 0.01, -0.04), mat['boot'], hand, bevel=0.03)


def _head(j, mat):
    head = j['head'] = joint('head', j['chest'], (0.0, 0.0, 0.55))
    S.cyl('neck', 0.06, 0.12, (0, 0, -0.04), mat['web'], head, verts=10)
    S.sphere('helmet', 0.17, (0, -0.01, 0.12), mat['armour'], head, scale=(1.0, 1.08, 0.86), seg=18)
    S.cyl('brim', 0.178, 0.03, (0, -0.01, 0.07), mat['armour'], head, verts=20)
    S.box('visor', (0.22, 0.05, 0.065), (0, 0.15, 0.1), mat['visor'], head, bevel=0.02)
    S.box('mask', (0.12, 0.08, 0.09), (0, 0.14, 0.0), mat['web'], head, bevel=0.025)
    S.cyl('filter', 0.034, 0.045, (0, 0.19, -0.01), mat['metal'], head, rot=(math.radians(90), 0, 0), verts=10)
    S.box('nape', (0.22, 0.06, 0.08), (0, -0.12, 0.02), mat['armour'], head, bevel=0.02)


def _torso(j, mat):
    pelvis, chest = j['pelvis'], j['chest']
    S.box('hips', (0.32, 0.2, 0.18), (0, 0, 0.02), mat['cloth'], pelvis, bevel=0.05)
    S.cyl('belt', 0.18, 0.06, (0, 0, 0.07), mat['web'], pelvis, verts=16)
    for i, x in enumerate((-0.14, 0.14, -0.08, 0.08)):
        S.box(f'pouch{i}', (0.07, 0.06, 0.08), (x, 0.1 if i > 1 else 0.0, 0.05), mat['web'], pelvis, bevel=0.012)
    S.cyl('waist', 0.15, 0.3, (0, 0, 0.17), mat['cloth'], chest, verts=14)
    S.frustum('carrier', (0.4, 0.29), (0.46, 0.26), 0.14, 0.5, (0, 0, 0), mat['armour'], chest, bevel=0.03)
    S.box('collar', (0.3, 0.2, 0.06), (0, -0.01, 0.48), mat['armour'], chest, bevel=0.025)
    for i in range(3):
        S.box(f'mag{i}', (0.075, 0.05, 0.1), (-0.09 + i * 0.09, 0.14, 0.24), mat['web'], chest, bevel=0.012)


def build(name, accent=(0.9, 0.75, 0.1)):
    """The figure's root (scaled into cells), its joints by name and its materials (made after the root, so their
    texture space is the figure's)."""
    root = S.root(name)
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    mat = materials(accent)
    j = {'root': root}
    j['pelvis'] = joint('pelvis', root, (0.0, 0.0, HIP_Z))
    j['chest'] = joint('chest', j['pelvis'], (0.0, 0.0, 0.1))
    _torso(j, mat)
    _head(j, mat)
    for side in (-1, 1):
        _leg(j, side, mat)
        _arm(j, side, mat)
    mat.update(W.materials())
    W.add(j, mat)  # the gear-and-wear kit (doc 217)
    return j, mat


# Poses: joint -> (x, y, z) degrees; 'drop' lowers the pelvis (m); ankles keep the boots flat unless told.

def _deg(v):
    return tuple(math.radians(a) for a in v)


def apply(j, pose):
    """Sets every joint to the pose (unnamed joints straight); 'name@' keys move a joint (a carried gun)."""
    for name, obj in j.items():
        if name == 'root' or obj.type != 'EMPTY':
            continue
        obj.rotation_euler = _deg(pose.get(name, (0, 0, 0)))
        if name + '@' in pose:
            obj.location = pose[name + '@']
    j['pelvis'].location.z = HIP_Z - pose.get('drop', 0.0)
    for side in (-1, 1):
        if f'ankle{side}' in pose:
            continue
        hip = pose.get(f'hip{side}', (0, 0, 0))[0]
        knee = pose.get(f'knee{side}', (0, 0, 0))[0]
        lean = pose.get('pelvis', (0, 0, 0))[0]
        j[f'ankle{side}'].rotation_euler = _deg((-(hip + knee + lean), 0, 0))


STRIDE = [  # (left hip, left knee, right hip, right knee, drop)
    (24, -6, -18, -22, 0.025),
    (-2, -6, 14, -50, 0.0),
    (-18, -22, 24, -6, 0.025),
    (14, -50, -2, -6, 0.0),
]


def walk(frame, base=None, swing=True):
    """A stride frame (0 contact left, 1 passing, 2 contact right, 3 passing) over a base pose for the upper body."""
    lh, lk, rh, rk, drop = STRIDE[frame]
    pose = dict(base or {})
    pose.update({'hip-1': (lh, 0, 0), 'knee-1': (lk, 0, 0), 'hip1': (rh, 0, 0), 'knee1': (rk, 0, 0), 'drop': drop})
    pose.setdefault('chest', (4, 0, 0))
    if swing:
        pose['shoulder-1'] = (-lh * 0.8, -4, 0)
        pose['shoulder1'] = (-rh * 0.8, 4, 0)
        pose['elbow-1'] = (20, 0, 0)
        pose['elbow1'] = (20, 0, 0)
    return pose


def kneel(base=None):
    """Down on the left knee, the right foot planted forward."""
    pose = dict(base or {})
    pose.update({'hip-1': (8, 0, 0), 'knee-1': (-98, 0, 0), 'ankle-1': (30, 0, 0),
                 'hip1': (78, 0, 0), 'knee1': (-80, 0, 0), 'drop': 0.4})
    return pose


def down(base=None):
    """Fallen (doc 152): face down in the sand, one arm flung out, the gun dropped flat beside the body."""
    pose = dict(base or {})
    pose.update({'pelvis': (-84, 0, 8), 'drop': HIP_Z - 0.16, 'chest': (-4, 0, 0), 'head': (26, 0, 12),
                 'gun@': (0.34, 0.12, 0.05), 'gun': (88, 0, 20),
                 'hip1': (16, 0, 4), 'knee1': (-34, 0, 0), 'ankle1': (40, 0, 0),
                 'hip-1': (4, 0, -6), 'knee-1': (-10, 0, 0), 'ankle-1': (30, 0, 0),
                 'shoulder1': (120, 0, 34), 'elbow1': (24, 0, 0), 'shoulder-1': (50, 0, -44), 'elbow-1': (36, 0, 0)})
    return pose


# In a trench (doc 256): the sheet <kind>_dug. The figure stands on the trench's floor or its step; the game sinks it.
DUG = ['aim', 'fire', 'load', 'rest']


def _against(base):
    """Leaning on the front wall over the gun, the left foot up on the step."""
    gun = base.get('gun', (0, 0, 0))
    return {**base, 'pelvis': (-15, 0, 0), 'drop': 0.06, 'gun': (gun[0] + 15, gun[1], gun[2]),
            'hip-1': (52, 0, -4), 'knee-1': (-46, 0, 0), 'hip1': (6, 0, 4), 'knee1': (-10, 0, 0),
            'head': (base.get('head', (0, 0, 0))[0] + 6, 0, 4)}


def dug(which, ready, aim, fire):
    """A pose in the trench from a kind's own arms: `aim` and `fire` over the edge, `load` ducked with the head down,
    `rest` sitting on the step with the back to the front wall and the gun in the arms."""
    if which in ('aim', 'fire'):
        return _against(aim if which == 'aim' else fire)
    if which == 'load':
        return {**ready, 'pelvis': (-20, 0, 14), 'drop': 0.36, 'chest': (-8, 0, 0), 'head': (-24, 0, -8),
                'hip-1': (84, 0, -6), 'knee-1': (-86, 0, 0), 'hip1': (52, 0, 8), 'knee1': (-104, 0, 0), 'ankle1': (34, 0, 0)}
    return {**ready, 'pelvis': (12, 0, 166), 'drop': 0.4, 'chest': (4, 0, 0), 'head': (-10, 0, 14),
            'hip-1': (74, 0, -8), 'knee-1': (-70, 0, 0), 'hip1': (58, 0, 10), 'knee1': (-34, 0, 0)}


def dug_sheet(sheet):
    """The trench sheet of a figure whose own sheet is `sheet`: it lies in the trench's shade, so no shadow pass."""
    return {**sheet, 'name': sheet['name'] + '_dug', 'poses': DUG, 'shadow': False}
