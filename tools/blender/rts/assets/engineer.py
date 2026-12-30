"""The engineer (doc 146): the commander's worker. A frame pack with two yellow gas bottles and a hose, a heavy
combination tool in the right hand, a yellow-striped helmet with a headlamp. 16 directions × 8 poses (a pioneer team
falls figure by figure, doc 167), camo-tinted."""
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

CARRY = {'shoulder1': (18, 0, 6), 'elbow1': (40, 0, 0), 'hand1': (-30, 0, 0), 'shoulder-1': (4, 0, -6),
         'elbow-1': (14, 0, 0), 'chest': (3, 0, 0)}
RAISE = {  # the tool up over the shoulder, the other hand braced
    'shoulder1': (150, 0, 10), 'elbow1': (60, 0, 0), 'hand1': (-40, 0, 0),
    'shoulder-1': (40, 0, -20), 'elbow-1': (50, 0, 0),
    'chest': (-6, 0, 10), 'head': (10, 0, 0), 'pelvis': (0, 0, 0),
    'hip-1': (14, 0, 0), 'knee-1': (-10, 0, 0), 'hip1': (-12, 0, 0), 'knee1': (-6, 0, 0),
}
STRIKE = {  # bent over the work, the tool down on it
    'shoulder1': (70, 0, 4), 'elbow1': (20, 0, 0), 'hand1': (-10, 0, 0),
    'shoulder-1': (55, 0, -16), 'elbow-1': (40, 0, 0),
    'chest': (28, 0, -4), 'head': (-8, 0, 0), 'drop': 0.06,
    'hip-1': (30, 0, 0), 'knee-1': (-34, 0, 0), 'hip1': (-4, 0, 0), 'knee1': (-30, 0, 0),
}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, CARRY, CARRY, STRIKE)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), CARRY, swing=True)
        p['shoulder1'] = (p['shoulder1'][0] * 0.5 + 10, 0, 6)
        p['elbow1'] = (40, 0, 0)
        p['hand1'] = (-30, 0, 0)
    else:
        p = {'stand': {**CARRY, 'hip-1': (4, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': RAISE, 'act1': STRIKE,
             'down': F.down(CARRY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('engineer', accent=(0.85, 0.62, 0.06))
    lamp = M.light('headlamp', (1.0, 0.92, 0.7), 6.0)
    G.stripe(j, mat)
    G.headlamp(j, lamp)
    G.frame_pack(j, mat)
    G.tool(j, mat)
    GD.tool_belt(j, mat)
    GD.welding_visor(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'engineer', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
