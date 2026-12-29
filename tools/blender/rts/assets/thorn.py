"""The thorn (doc 212): a fast, narrow winged beetle — long pointed shell, two pairs of swept-back veined wings, a
bone lance of a nose and a row of thorns along its back that it shoots at fliers. Its walk frames are the wing beat,
act0 the thorns raised, act1 the shot. 16 directions × 7 poses, without a baked shadow, and a shadow sheet."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.82
BODY_Z = 0.3
FLY = 1.175
BEAT = [36, 6, -30, 6]


def _wings(j, mat):
    for side in (-1, 1):
        for k, (y, length) in enumerate(((0.04, 0.46), (-0.12, 0.34))):
            w = j[f'wing{k}{side}'] = F.joint(f'wing{k}{side}', j['body'], (side * 0.06, y, 0.06))
            S.sphere(f'wing{k}{side}', 0.5, (side * length * 0.45, -0.1 - k * 0.04, 0), mat['wing'], w,
                     scale=(length, 0.12 - k * 0.02, 0.01), rot=(0, 0, side * (0.55 + k * 0.25)), seg=14)


def _thorns(j, mat):
    t = j['thorns'] = F.joint('thorns', j['body'], (0, -0.06, 0.08))
    for k, y in enumerate((0.12, 0.02, -0.08, -0.18)):
        C.cone(f'thorn{k}', (0, y, 0), (0, y - 0.06, 0.12), 0.022, 0.003, mat['bone'], t, verts=6)


def build():
    j, mat = C.start('thorn', SCALE, BODY_Z, base=(0.17, 0.03, 0.035))
    mat['wing'] = O.membrane('thorn_wing')
    body = j['body']
    C.shell('thorax', 0.09, (0, 0.08, 0), mat['shell'], body, scale=(1.0, 1.4, 0.8), bumps=0.012)
    C.shell('abdomen', 0.08, (0, -0.2, -0.01), mat['shell'], body, scale=(0.85, 2.4, 0.7), bumps=0.01)
    C.shell('head', 0.06, (0, 0.24, 0.0), mat['shell'], body, scale=(1.1, 1.2, 0.8), bumps=0.008)
    C.cone('lance', (0, 0.28, 0.0), (0, 0.46, -0.02), 0.03, 0.003, mat['bone'], body, verts=8)
    C.eyes(body, mat, [(-0.045, 0.27, 0.03), (0.045, 0.27, 0.03)], r=0.018)
    S.sphere('tail_glow', 0.035, (0, -0.4, -0.02), mat['glow'], body, seg=10)
    _wings(j, mat)
    _thorns(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def _beat(angle, extra=None):
    p = {f'wing{k}{s}': (0, -s * (angle - k * 8), 0) for k in (0, 1) for s in (-1, 1)}
    p.update(extra or {})
    return p


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = _beat(BEAT[f], {'body@': (0, 0, BODY_Z + (0.025 if f == 2 else 0.0))})
    elif name == 'act0':  # thorns raised, nose up at the target
        p = _beat(26, {'body': (-12, 0, 0), 'thorns': (-25, 0, 0), 'thorns%': 1.1})
    elif name == 'act1':  # the volley
        p = _beat(-12, {'body': (-6, 0, 0), 'thorns': (-50, 0, 0), 'thorns%': 1.15})
    else:
        p = _beat(4)
    C.apply(model['joints'], p)


SHEETS = [
    {'name': 'thorn', 'dirs': 16, 'poses': POSES, 'ortho': 1.4, 'target': (0.0, 0.1, 0.3), 'catcher': False,
     'samples': 48, 'preview_angle': 35.0},
    {'name': 'thorn_shadow', 'dirs': 16, 'poses': POSES, 'ortho': 2.4, 'target': (1.0, 0.5, 0.0), 'shadow_only': True,
     'lift': FLY, 'samples': 32},
]
