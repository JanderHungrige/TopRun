"""The bearer (doc 212): a broad, heavy flier — a wide chitin back on four big veined wings, and slung beneath it a
swollen brood pouch of wine flesh held by curved bone ribs and six hooked claws, glowing through the skin. It carries
six small creatures over cliffs. Its walk frames are the slow wing beat, act0 the pouch opening, act1 set down. 16
directions × 7 poses, without a baked shadow, and a shadow sheet."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 1.05
BODY_Z = 0.42
FLY = 1.175
BEAT = [30, 6, -22, 6]


def _wings(j, mat):
    for side in (-1, 1):
        for k, (y, length) in enumerate(((0.12, 0.6), (-0.12, 0.5))):
            w = j[f'wing{k}{side}'] = F.joint(f'wing{k}{side}', j['body'], (side * 0.14, y, 0.1))
            S.sphere(f'wing{k}{side}', 0.5, (side * length * 0.48, -0.04 - k * 0.06, 0), mat['wing'], w,
                     scale=(length, 0.2 - k * 0.03, 0.012), rot=(0, 0, side * (0.1 + k * 0.3)), seg=16)


def _pouch(j, mat):
    p = j['pouch'] = F.joint('pouch', j['body'], (0, -0.02, -0.12))
    C.shell('pouch', 0.2, (0, 0, -0.06), mat['flesh'], p, scale=(1.05, 1.25, 0.85), bumps=0.015)
    for k, (x, y) in enumerate(((-0.08, 0.06), (0.08, 0.06), (-0.1, -0.08), (0.1, -0.08), (0.0, -0.18), (0.0, 0.16))):
        S.sphere(f'glow{k}', 0.035, (x, y, -0.18), mat['glow'], p, seg=10)
    for k, y in enumerate((0.16, 0.0, -0.16)):
        for side in (-1, 1):
            C.cone(f'rib{k}{side}', (side * 0.18, y, 0.04), (side * 0.12, y, -0.22), 0.02, 0.008, mat['bone'], p, verts=6)
            C.cone(f'hook{k}{side}', (side * 0.12, y, -0.22), (side * 0.04, y, -0.27), 0.008, 0.002, mat['bone'], p, verts=6)


def build():
    j, mat = C.start('bearer', SCALE, BODY_Z, base=(0.16, 0.03, 0.035))
    mat['wing'] = O.membrane('bearer_wing')
    body = j['body']
    C.shell('back', 0.26, (0, 0, 0.04), mat['shell'], body, scale=(1.15, 1.3, 0.45), bumps=0.02)
    C.shell('head', 0.08, (0, 0.34, 0.0), mat['shell'], body, scale=(1.3, 1.0, 0.8), bumps=0.01)
    C.eyes(body, mat, [(-0.06, 0.4, 0.03), (0.06, 0.4, 0.03), (0.0, 0.41, 0.06)], r=0.018)
    C.spines('ridge', body, mat, [(-0.1, 0.12, 0.14), (0.1, 0.12, 0.14), (-0.14, -0.1, 0.14), (0.14, -0.1, 0.14)], 0.08)
    _wings(j, mat)
    _pouch(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _beat(angle, extra=None):
    p = {f'wing{k}{s}': (0, -s * (angle - k * 8), 0) for k in (0, 1) for s in (-1, 1)}
    p.update(extra or {})
    return p


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = _beat(BEAT[f], {'body@': (0, 0, BODY_Z + (0.02 if f == 2 else 0.0))})
    elif name == 'act0':  # the pouch opening
        p = _beat(16, {'pouch%': 1.08, 'pouch': (10, 0, 0)})
    elif name == 'act1':  # set down, low
        p = _beat(-10, {'body@': (0, 0, BODY_Z - 0.06), 'pouch%': 0.92})
    else:
        p = _beat(4)
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'bearer', 'dirs': 16, 'poses': POSES, 'ortho': 2.0, 'target': (0.0, 0.1, 0.4), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'bearer_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 3.0, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
