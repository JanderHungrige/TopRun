"""The spinner (doc 212): a small body high on six long, thin, jointed legs, a pale silk sac swelling behind it and
spinnerets that shoot sticky strands. act0 it rears, the sac swollen; act1 the strand shot. 16 directions × 7
poses."""
from kit import creature as C
from kit import figure as F
from kit import organic as O
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.75
BODY_Z = 0.36


def _sac(j, mat):
    sac = j['sac'] = F.joint('sac', j['body'], (0, -0.2, 0.04))
    S.sphere('silk_sac', 0.2, (0, -0.06, 0.02), mat['silk'], sac, scale=(1.0, 1.3, 0.95), seg=20)
    for k in range(4):
        S.cyl(f'band{k}', 0.19 - abs(k - 1.5) * 0.03, 0.02, (0, -0.16 + k * 0.07, 0.02), mat['shell'], sac,
              rot=(1.5708, 0, 0), verts=16)
    for side in (-1, 1):
        C.cone(f'spinneret{side}', (side * 0.03, -0.3, -0.04), (side * 0.04, -0.38, -0.08), 0.018, 0.005, mat['glow'], sac)


def build():
    j, mat = C.start('spinner', SCALE, BODY_Z, base=(0.18, 0.035, 0.05))
    mat['silk'] = O.flesh('spinner_silk', col=(0.62, 0.5, 0.42))
    body = j['body']
    C.shell('thorax', 0.12, (0, 0.06, 0.0), mat['shell'], body, scale=(1.1, 1.1, 0.8))
    C.shell('head', 0.07, (0, 0.2, 0.0), mat['shell'], body, scale=(1.1, 1.0, 0.85), bumps=0.01)
    C.eyes(body, mat, [(-0.04, 0.25, 0.04), (0.04, 0.25, 0.04), (-0.02, 0.26, 0.07), (0.02, 0.26, 0.07)], r=0.013)
    for side in (-1, 1):
        C.cone(f'fang{side}', (side * 0.03, 0.25, -0.02), (side * 0.02, 0.3, -0.08), 0.014, 0.003, mat['bone'], body)
    _sac(j, mat)
    C.legs6(j, body, 0.1, (0.1, 0.02, -0.08), -BODY_Z, 0.36, 0.018, (mat['limb'], mat['shell']), knee_up=0.26, spread=0.4)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.015 * (f % 2))}, swing=18, lift=14)
    elif name == 'act0':  # rearing, the sac swollen
        p = {'body@': (0, 0, BODY_Z + 0.05), 'body': (-14, 0, 0), 'sac': (-20, 0, 0), 'sac%': 1.12}
    elif name == 'act1':  # the strand shot
        p = {'body@': (0, 0, BODY_Z + 0.04), 'body': (-8, 0, 0), 'sac': (-36, 0, 0), 'sac%': 0.92}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'spinner', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.6, 'target': (0.3, 0.12, 0.25),
           'samples': 48, 'preview_angle': 35.0}]
