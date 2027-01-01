"""The drift stalkers (doc 276): three to a squad, stooped under a white beast's pelt with the head still on, an ice pick in each
fist. Still, they are a drift among drifts. 16 directions × 8 poses."""
from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_gear as G

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = HF.build('driftstalker', HF.SCALE * 0.88, seed=41)
    G.beast_hood(j, mat)
    G.picks(j, mat)
    model = {'root': j['root'], 'joints': j}
    pose(model, 'stand')
    return model


STOOP = {'chest': (-40, 0, 0), 'head': (30, 0, 0), 'shoulder-1': (40, 16, 0), 'elbow-1': (44, 0, 0), 'shoulder1': (40, -16, 0), 'elbow1': (44, 0, 0)}
CROUCH = {**STOOP, 'chest': (-54, 0, 0), 'head': (42, 0, 0), 'hip-1': (58, 10, 0), 'knee-1': (-84, 0, 0), 'hip1': (44, -10, 0), 'knee1': (-96, 0, 0), 'drop': 0.3}
RISE = {'chest': (4, 0, 18), 'head': (-2, 0, -10), 'shoulder1': (150, -12, 0), 'elbow1': (50, 0, 0), 'shoulder-1': (128, 12, 0), 'elbow-1': (56, 0, 0),
        'hip-1': (30, 8, 0), 'knee-1': (-30, 0, 0), 'hip1': (-20, -8, 0), 'knee1': (-14, 0, 0), 'drop': 0.1}
STAB = {'chest': (-46, 0, -12), 'head': (30, 0, 8), 'shoulder1': (70, -6, 0), 'elbow1': (8, 0, 0), 'shoulder-1': (56, 8, 0), 'elbow-1': (16, 0, 0),
        'hip-1': (44, 6, 0), 'knee-1': (-44, 0, 0), 'hip1': (-28, -6, 0), 'knee1': (-10, 0, 0), 'drop': 0.17}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), STOOP)
    else:
        p = {'stand': CROUCH, 'act0': RISE, 'act1': STAB, 'down': F.down()}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'driftstalker', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.28), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
