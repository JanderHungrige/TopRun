"""The ice cutter (doc 276): the worker of the Ice Hewers, smaller than the rest, a saw as long as he is and a hook pole on the
back. 16 directions × 7 poses."""
from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_gear as G

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']


def build():
    j, mat = HF.build('cutter', HF.SCALE * 0.8, seed=11)
    G.saw(j, mat)
    G.hook_pole(j['chest'], mat)
    model = {'root': j['root'], 'joints': j}
    pose(model, 'stand')
    return model


CARRY = {'chest': (-9, 0, 0), 'head': (6, 0, 0), 'shoulder1': (26, -10, 14), 'elbow1': (64, 0, 0), 'gun': (28, 0, 0), 'shoulder-1': (20, 14, 0), 'elbow-1': (36, 0, 0)}
PUSH = {'chest': (-34, 0, 0), 'head': (22, 0, 0), 'shoulder1': (62, -4, 24), 'elbow1': (26, 0, 0), 'gun': (-22, 0, 0), 'shoulder-1': (64, 6, -26),
        'elbow-1': (24, 0, 0), 'hip-1': (30, 8, 0), 'knee-1': (-42, 0, 0), 'hip1': (-14, -8, 0), 'knee1': (-24, 0, 0), 'drop': 0.15}
DRAW = {**PUSH, 'chest': (-20, 0, 0), 'shoulder1': (34, -4, 24), 'elbow1': (64, 0, 0), 'gun': (-32, 0, 0), 'shoulder-1': (36, 6, -26), 'elbow-1': (66, 0, 0), 'drop': 0.11}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), CARRY)
    else:
        p = {'stand': HF.stance(CARRY), 'act0': DRAW, 'act1': PUSH}[name]
    F.apply(model['joints'], p)


SHEETS = [{'name': 'cutter', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.28), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
