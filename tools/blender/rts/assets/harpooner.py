"""The harpooners (doc 199, art doc 202): three brutes to a squad with stubby harpoon guns, a barb in the muzzle on a
chain, a coil of chain and spare barbs at the hip. The barb leaves the gun in the recoil pose (the shot draws its flight
and chain, doc 202). 16 directions × 8 poses (they fall, doc 152)."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = B.build('harpooner', B.SCALE * 0.98)
    B.pauldron(j, -1, mat)
    B.pauldron(j, 1, mat, 0.7)
    flash, barb = G.harpoon_gun(j, mat)
    G.chain_coil(j, mat)
    model = {'root': j['root'], 'joints': j, 'flash': flash, 'barb': barb}
    pose(model, 'stand')
    return model


HOLD = {'gun': (18, 0, 0), 'shoulder1': (40, -6, 30), 'elbow1': (64, 0, 0),
        'shoulder-1': (60, 10, -34), 'elbow-1': (46, 0, 0)}
AIM = {**B.HUNCH, **HOLD, 'gun': (22, 0, 0), 'chest': (-18, 0, 0), 'hip-1': (22, 6, 0), 'knee-1': (-22, 0, 0),
       'hip1': (-14, -6, 0), 'knee1': (-12, 0, 0), 'drop': 0.06}
FIRE = {**AIM, 'gun': (14, 0, 0), 'chest': (-8, 0, 0), 'head': (14, 0, 0), 'drop': 0.07}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), {**B.HUNCH, **HOLD})
    else:
        p = {'stand': B.stance(HOLD), 'act0': AIM, 'act1': FIRE, 'down': F.down()}[name]
    F.apply(model['joints'], p)
    model['flash'].hide_render = name != 'act1'
    for c in model['barb'].children:
        c.hide_render = name == 'act1'


SHEETS = [{'name': 'harpooner', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
