"""The skulkers (doc 199, art doc 202): three brutes to a squad, crouched under bent sheets of corrugated scrap like
shells on their backs, short scatter guns with a bell mouth. Standing they kneel low so the sheet hides most of them
(they lie in wait, camouflaged when still); they fire from the knee. 16 directions × 8 poses (they fall, doc 152)."""
from kit import brute_figure as B
from kit import figure as F
from kit import gear_pack as G

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']


def build():
    j, mat = B.build('skulker', B.SCALE * 0.92)
    G.scrap_sheet(j, mat)
    flash = G.scatter_gun(j, mat)
    model = {'root': j['root'], 'joints': j, 'flash': flash}
    pose(model, 'stand')
    return model


HOLD = {'gun': (20, 0, 0), 'shoulder1': (40, -6, 30), 'elbow1': (64, 0, 0),
        'shoulder-1': (60, 10, -34), 'elbow-1': (46, 0, 0)}
CROUCH = {**HOLD, 'chest': (-40, 0, 0), 'head': (30, 0, 0), 'gun': (40, 0, 0), 'hip-1': (80, 8, 0),
          'knee-1': (-110, 0, 0), 'hip1': (20, -8, 0), 'knee1': (-110, 0, 0), 'drop': 0.3}
AIM = {**CROUCH, 'chest': (-30, 0, 0), 'gun': (32, 0, 0)}
FIRE = {**AIM, 'chest': (-22, 0, 0), 'gun': (26, 0, 0), 'head': (22, 0, 0)}
SNEAK = {'chest': (-34, 0, 0), 'head': (26, 0, 0), **HOLD, 'gun': (36, 0, 0)}


def pose(model, name):
    if name.startswith('walk'):
        p = B.walk(int(name[4]), SNEAK)
        p['drop'] = p.get('drop', 0.0) + 0.06
    else:
        p = {'stand': CROUCH, 'act0': AIM, 'act1': FIRE, 'down': F.down()}[name]
    F.apply(model['joints'], p)
    model['flash'].hide_render = name != 'act1'


SHEETS = [{'name': 'skulker', 'dirs': 16, 'poses': POSES, 'ortho': 1.7, 'target': (0.3, 0.12, 0.3),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
