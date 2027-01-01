"""The storm caller (doc 276): a third taller than the others, a mantle of pelts to the ground, a collar of splinters, ice grown in
the beard and a curled horn as long as an arm. `blow` is the horn at the mouth. 16 directions × 9 poses."""
from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_gear as G

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down', 'blow']


def build():
    j, mat = HF.build('stormcaller', HF.SCALE * 1.3, seed=51)
    HF.plates(j, -1, mat, 1, 1.05)
    HF.plates(j, 1, mat, 5, 1.05)
    G.long_mantle(j, mat)
    G.horn(j, mat)
    model = {'root': j['root'], 'joints': j}
    pose(model, 'stand')
    return model


HELD = {'shoulder1': (28, -14, 0), 'elbow1': (40, 0, 0), 'gun': (-16, 0, 0), 'shoulder-1': (16, 16, 0), 'elbow-1': (34, 0, 0)}
WIND = {'chest': (6, 0, 22), 'head': (-4, 0, -14), 'shoulder1': (138, -10, 0), 'elbow1': (56, 0, 0), 'gun': (-10, 0, 0), 'shoulder-1': (44, 18, 0), 'elbow-1': (40, 0, 0),
        'hip-1': (18, 8, 0), 'knee-1': (-18, 0, 0), 'hip1': (-14, -8, 0), 'knee1': (-14, 0, 0), 'drop': 0.08}
CLUB = {'chest': (-30, 0, -16), 'head': (18, 0, 8), 'shoulder1': (64, -4, 0), 'elbow1': (12, 0, 0), 'gun': (-30, 0, 0), 'shoulder-1': (-6, 22, 0), 'elbow-1': (46, 0, 0),
        'hip-1': (32, 6, 0), 'knee-1': (-32, 0, 0), 'hip1': (-22, -6, 0), 'knee1': (-8, 0, 0), 'drop': 0.11}
BLOW = {'chest': (16, 0, 0), 'head': (22, 0, 0), 'shoulder1': (92, -4, 34), 'elbow1': (74, 0, 0), 'gun': (-58, 0, -24), 'shoulder-1': (96, 6, -30), 'elbow-1': (40, 0, 0),
        'hip-1': (12, 12, 0), 'knee-1': (-14, 0, 0), 'hip1': (-10, -12, 0), 'knee1': (-12, 0, 0), 'drop': 0.06}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), {**HF.PLANTED, **HELD})
    else:
        p = {'stand': HF.stance(HELD), 'act0': WIND, 'act1': CLUB, 'down': F.down(), 'blow': BLOW}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'stormcaller', 'dirs': 16, 'poses': POSES, 'ortho': 2.3, 'target': (0.4, 0.14, 0.38), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
