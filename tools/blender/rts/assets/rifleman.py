"""The rifleman (doc 146): carbine, small pack with a radio whip, a green glint in the scope. 16 directions × 8
poses, camo-tinted armour and cloth."""
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

READY = {  # the carbine across the body at the low ready
    'gun@': (0.06, 0.24, 0.16), 'gun': (-28, 0, 18),
    'shoulder1': (22, 0, 8), 'elbow1': (70, 0, 0), 'hand1': (0, 0, 0),
    'shoulder-1': (38, 0, -22), 'elbow-1': (62, 0, 0),
    'chest': (4, 0, 0), 'head': (-2, 0, 0),
}
AIM = {  # shouldered, looking down the scope
    'gun@': (0.11, 0.16, 0.4), 'gun': (0, 0, 0),
    'shoulder1': (52, 0, -10), 'elbow1': (85, 0, 0),
    'shoulder-1': (78, 0, -30), 'elbow-1': (28, 0, 0),
    'chest': (6, 0, -8), 'head': (8, 0, 6),
    'hip-1': (8, 0, 0), 'knee-1': (-8, 0, 0), 'hip1': (-10, 0, 0), 'knee1': (-4, 0, 0),
}
RECOIL = {**AIM, 'gun@': (0.11, 0.12, 0.42), 'gun': (9, 0, 0), 'chest': (-2, 0, -8), 'shoulder1': (46, 0, -10)}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, READY, AIM, RECOIL)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), READY, swing=False)
    else:
        p = {'stand': {**READY, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': AIM, 'act1': RECOIL, 'down': F.down(READY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('rifleman')
    glint = M.light('scope_glint', (0.3, 1.0, 0.4), 4.0)
    G.carbine(j, mat, glint)
    G.small_pack(j, mat)
    GD.carbine(j, mat)
    GD.bedroll(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'rifleman', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
