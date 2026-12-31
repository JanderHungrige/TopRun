"""The medic team (doc 171): an unarmed figure with a big pack and an aid case, the first-aid sign (white cross on
green, ISO 7010 E003) on pack and helmet — never a red cross. 16 directions × 8 poses (it kneels to treat), camo-tinted;
the signs are not tinted."""
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import marks as K

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

CARRY = {'shoulder-1': (6, 0, -6), 'elbow-1': (16, 0, 0), 'shoulder1': (4, 0, 6), 'elbow1': (14, 0, 0),
         'chest': (3, 0, 0)}
TREAT = {  # kneeling over the wounded, both hands down at the work
    'shoulder-1': (64, 0, -10), 'elbow-1': (44, 0, 0), 'shoulder1': (70, 0, 12), 'elbow1': (36, 0, 0),
    'chest': (26, 0, 0), 'head': (-10, 0, 0),
}
PRESS = {**TREAT, 'shoulder1': (58, 0, 8), 'elbow1': (58, 0, 0), 'chest': (32, 0, 0)}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, CARRY, CARRY, CARRY)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), CARRY, swing=True)
        p['shoulder-1'] = (p['shoulder-1'][0] * 0.4 + 6, 0, -6)
    else:
        p = {'stand': {**CARRY, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': F.kneel(TREAT),
             'act1': F.kneel(PRESS), 'down': F.down(CARRY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('medic', accent=(0.0, 0.24, 0.1))
    aid = K.aid_materials()
    G.med_pack(j, mat, aid)
    G.med_kit(j, mat, aid)
    GD.medic(j, mat, aid)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'medic', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
