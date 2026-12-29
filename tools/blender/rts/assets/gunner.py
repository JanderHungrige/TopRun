"""The pipe gunners (doc 199, art doc 202): four brutes to a squad, each with a long pipe gun welded to a box breech,
a plank stock and a pan of slugs, held low at the hip. They shoot at the ground and the air. 16 directions × 8 poses
(they fall, doc 152)."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def pouch(j, mat):
    pelvis = j['pelvis']
    S.box('pouch', (0.16, 0.12, 0.16), (-0.26, 0.06, 0.0), mat['hide'], pelvis, bevel=0.03)
    for k in range(3):
        S.cyl(f'slug{k}', 0.025, 0.06, (-0.3 + k * 0.04, 0.06, 0.1), mat['rust'], pelvis, verts=8)


def build():
    j, mat = B.build('gunner', B.SCALE * 0.95)
    B.pauldron(j, -1, mat, 0.85)
    flash = G.pipe_gun(j, mat)
    pouch(j, mat)
    model = {'root': j['root'], 'joints': j, 'flash': flash}
    pose(model, 'stand')
    return model


HOLD = {'gun': (10, 0, 0), 'shoulder1': (40, -6, 30), 'elbow1': (64, 0, 0),
        'shoulder-1': (62, 10, -34), 'elbow-1': (46, 0, 0)}
AIM = {**B.HUNCH, **HOLD, 'gun': (14, 0, 0), 'chest': (-20, 0, 0), 'hip-1': (20, 6, 0), 'knee-1': (-20, 0, 0),
       'hip1': (-14, -6, 0), 'knee1': (-12, 0, 0), 'drop': 0.06}
KICK = {**AIM, 'gun': (6, 0, 0), 'chest': (-10, 0, 0), 'head': (16, 0, 0), 'drop': 0.07}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **HOLD})
    else:
        p = {'stand': B.stance(HOLD), 'act0': AIM, 'act1': KICK, 'down': F.down()}[name]
    F.apply(model['joints'], p)
    model['flash'].hide_render = name != 'act1'


SHEETS = [{'name': 'gunner', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
