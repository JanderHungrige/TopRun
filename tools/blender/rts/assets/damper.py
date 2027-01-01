"""The snuffers (doc 276): two to a squad, a great sack of snow on the back and a broad shovel. They put fires out.
16 directions × 8 poses."""
from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_gear as G

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = HF.build('damper', HF.SCALE * 0.9, seed=31)
    G.snow_sack(j['chest'], mat)
    load = G.shovel(j, mat)
    model = {'root': j['root'], 'joints': j, 'load': load}
    pose(model, 'stand')
    return model


HOLD = {'chest': (-12, 0, 0), 'head': (8, 0, 0), 'shoulder1': (30, -6, 18), 'elbow1': (48, 0, 0), 'gun': (6, 0, 14), 'shoulder-1': (52, 6, -30), 'elbow-1': (34, 0, 0)}
SCOOP = {**HOLD, 'chest': (-4, 0, -34), 'head': (4, 0, 24), 'shoulder1': (10, -12, 18), 'elbow1': (70, 0, 0), 'gun': (-4, 0, 10), 'hip-1': (18, 8, 0), 'knee-1': (-22, 0, 0),
         'hip1': (-14, -8, 0), 'knee1': (-16, 0, 0), 'drop': 0.1}
FLING = {**HOLD, 'chest': (-26, 0, 22), 'head': (16, 0, -14), 'shoulder1': (86, -4, 12), 'elbow1': (14, 0, 0), 'gun': (28, 0, 0), 'shoulder-1': (80, 6, -26), 'elbow-1': (14, 0, 0),
         'hip-1': (32, 6, 0), 'knee-1': (-32, 0, 0), 'hip1': (-20, -6, 0), 'knee1': (-8, 0, 0), 'drop': 0.11}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), HOLD)
    else:
        p = {'stand': HF.stance(HOLD), 'act0': SCOOP, 'act1': FLING, 'down': F.down()}[name]
    F.apply(model['joints'], p)
    model['load'].hide_render = name in ('act1', 'down')


SHEETS = [{'name': 'damper', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.3), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
