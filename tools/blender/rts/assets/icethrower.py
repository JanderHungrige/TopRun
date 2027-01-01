"""The block throwers (doc 276): three to a squad, a hewn block of ice held in both hands, two more lashed to a bone frame on the
back. They raise it over the head and hurl it; the block in the air is the shot's. 16 directions × 8 poses."""
from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_gear as G
from kit import hewer_mats as H

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = HF.build('icethrower', HF.SCALE * 0.97, seed=21)
    HF.plates(j, 1, mat, 9, 0.75, 2)
    G.block_frame(j['chest'], mat)
    hold = j['load'] = F.joint('load', j['chest'], (0, 0, 0))
    block = H.block('block', (0.42, 0.34, 0.34), (0, 0, 0), mat['ice'], hold, seed=5, rough=0.13)
    model = {'root': j['root'], 'joints': j, 'block': block}
    pose(model, 'stand')
    return model


HUG = {'chest': (-4, 0, 0), 'head': (-2, 0, 0), 'shoulder-1': (58, 4, -24), 'elbow-1': (44, 0, 0), 'shoulder1': (58, -4, 24), 'elbow1': (44, 0, 0), 'load@': (0, 0.52, 0.28)}
LIFT = {'chest': (14, 0, 0), 'head': (4, 0, 0), 'shoulder-1': (164, 6, -12), 'elbow-1': (24, 0, 0), 'shoulder1': (164, -6, 12), 'elbow1': (24, 0, 0), 'load@': (0, 0.02, 1.16),
        'load': (20, 0, 10), 'hip-1': (20, 8, 0), 'knee-1': (-22, 0, 0), 'hip1': (-16, -8, 0), 'knee1': (-16, 0, 0), 'drop': 0.09}
HURL = {'chest': (-38, 0, 0), 'head': (26, 0, 0), 'shoulder-1': (92, 6, -10), 'elbow-1': (6, 0, 0), 'shoulder1': (92, -6, 10), 'elbow1': (6, 0, 0), 'load@': (0, 0.8, 0.9),
        'hip-1': (36, 6, 0), 'knee-1': (-34, 0, 0), 'hip1': (-24, -6, 0), 'knee1': (-8, 0, 0), 'drop': 0.12}


def pose(model, name):
    if name.startswith('walk'):
        p = HF.walk(int(name[4]), HUG)
    else:
        p = {'stand': HF.stance(HUG), 'act0': LIFT, 'act1': HURL, 'down': {**F.down(), 'load@': (0.2, 0.75, 0.3)}}[name]
    F.apply(model['joints'], p)
    model['block'].hide_render = name == 'act1'


SHEETS = [{'name': 'icethrower', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.3), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
