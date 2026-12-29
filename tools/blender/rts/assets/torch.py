"""The torchers (doc 199, art doc 202): two brutes to a team, a dented oil drum strapped to the back with a hose to a
flame lance whose pilot flame always burns, a mask of scrap glass. They fire braced, the lance at the hip, sweeping.
16 directions × 8 poses (they fall, doc 152)."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = B.build('torch', B.SCALE * 0.97)
    B.pauldron(j, 1, mat, 0.9)
    G.fuel_drum(j, mat)
    G.glass_mask(j, mat)
    flash = G.flame_lance(j, mat)
    model = {'root': j['root'], 'joints': j, 'flash': flash}
    pose(model, 'stand')
    return model


HOLD = {'gun': (16, 0, 0), 'shoulder1': (30, -6, 26), 'elbow1': (70, 0, 0),
        'shoulder-1': (56, 10, -30), 'elbow-1': (50, 0, 0)}
BRACE = {**B.HUNCH, **HOLD, 'gun': (24, 0, 0), 'chest': (-22, 0, -6), 'hip-1': (24, 6, 0), 'knee-1': (-24, 0, 0),
         'hip1': (-16, -6, 0), 'knee1': (-10, 0, 0), 'drop': 0.07}
SWEEP = {**BRACE, 'gun': (26, 0, 8), 'chest': (-24, 0, 8)}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **HOLD})
    else:
        p = {'stand': B.stance(HOLD), 'act0': BRACE, 'act1': SWEEP, 'down': F.down()}[name]
    F.apply(model['joints'], p)
    model['flash'].hide_render = name != 'act1'


SHEETS = [{'name': 'torch', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
