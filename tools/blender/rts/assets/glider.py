"""The glider (doc 150): a flying beetle with two pairs of veined, see-through wings, a slim segmented body and claws
hanging below. Its walk frames are the wing beat; it dives to strike. 16 directions × 7 poses, rendered without a
baked shadow, and a shadow sheet lifted to the height the game draws fliers at (AIR_RISE × tan 40°)."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.95
BODY_Z = 0.3
FLY = 1.175  # cells: the game draws fliers 1.4 rows up
BEAT = [38, 8, -28, 8]


def _wings(j, mat):
    for side in (-1, 1):
        for k, (y, length) in enumerate(((0.1, 0.55), (-0.08, 0.42))):
            w = j[f'wing{k}{side}'] = F.joint(f'wing{k}{side}', j['body'], (side * 0.08, y, 0.08))
            S.sphere(f'wing{k}{side}', 0.5, (side * length * 0.5, -0.04 - k * 0.04, 0), mat['wing'], w,
                     scale=(length, 0.17 - k * 0.03, 0.012), rot=(0, 0, side * (0.18 + k * 0.25)), seg=16)


def _claws(j, mat):
    for side in (-1, 1):
        for k, y in enumerate((0.12, -0.04)):
            h = j[f'claw{k}{side}'] = F.joint(f'claw{k}{side}', j['body'], (side * 0.06, y, -0.04))
            C.cone(f'leg{k}{side}', (0, 0, 0), (side * 0.06, 0.06, -0.16), 0.022, 0.016, mat['limb'], h)
            C.cone(f'hook{k}{side}', (side * 0.06, 0.06, -0.16), (side * 0.04, 0.12, -0.24), 0.016, 0.003,
                   mat['bone'], h)


def build():
    j, mat = C.start('glider', SCALE, BODY_Z, base=(0.2, 0.05, 0.03))
    mat['wing'] = O.membrane('glider_wing')
    body = j['body']
    C.shell('thorax', 0.11, (0, 0.06, 0), mat['shell'], body, scale=(1.0, 1.4, 0.85), bumps=0.015)
    C.shell('abdomen', 0.1, (0, -0.24, -0.02), mat['shell'], body, scale=(0.9, 2.0, 0.75), rot=(0.15, 0, 0))
    S.sphere('tail_glow', 0.045, (0, -0.42, -0.05), mat['glow'], body, seg=10)
    C.shell('head', 0.075, (0, 0.24, 0.01), mat['shell'], body, scale=(1.2, 1.0, 0.85), bumps=0.01)
    C.eyes(body, mat, [(-0.05, 0.29, 0.04), (0.05, 0.29, 0.04)], r=0.022)
    _wings(j, mat)
    _claws(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _beat(angle, extra=None):
    p = {f'wing{k}{s}': (0, -s * (angle - k * 10), 0) for k in (0, 1) for s in (-1, 1)}
    p.update(extra or {})
    return p


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = _beat(BEAT[f], {'body@': (0, 0, BODY_Z + (0.03 if f == 2 else 0.0))})
    elif name == 'act0':  # claws thrown forward
        p = _beat(30, {f'claw{k}{s}': (-50, 0, 0) for k in (0, 1) for s in (-1, 1)})
    elif name == 'act1':  # the dive
        p = _beat(-10, {'body': (24, 0, 0), **{f'claw{k}{s}': (-70, 0, 0) for k in (0, 1) for s in (-1, 1)}})
    else:
        p = _beat(4)
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'glider', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'glider_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
