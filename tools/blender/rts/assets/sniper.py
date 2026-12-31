"""The sniper team (doc 171): a figure under a frayed camo cape and hood with a long rifle; it kneels to shoot.
16 directions × 8 poses, camo-tinted (the cape takes the camo too)."""
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

READY = {  # the rifle held low across the body
    'gun@': (0.06, 0.2, 0.14), 'gun': (-34, 0, 16),
    'shoulder1': (22, 0, 8), 'elbow1': (70, 0, 0), 'hand1': (0, 0, 0),
    'shoulder-1': (38, 0, -22), 'elbow-1': (62, 0, 0),
    'chest': (8, 0, 0), 'head': (-4, 0, 0),
}
AIM = {  # kneeling, the rifle shouldered, looking down the scope
    'gun@': (0.11, 0.16, 0.4), 'gun': (0, 0, 0),
    'shoulder1': (52, 0, -10), 'elbow1': (85, 0, 0),
    'shoulder-1': (82, 0, -30), 'elbow-1': (22, 0, 0),
    'chest': (14, 0, -8), 'head': (10, 0, 6),
}
RECOIL = {**AIM, 'gun@': (0.11, 0.11, 0.43), 'gun': (10, 0, 0), 'chest': (4, 0, -8), 'shoulder1': (44, 0, -10)}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, READY, AIM, RECOIL)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), READY, swing=False)
    else:
        p = {'stand': {**READY, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': F.kneel(AIM),
             'act1': F.kneel(RECOIL), 'down': F.down(READY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('sniper')
    glint = M.light('sniper_glint', (0.3, 1.0, 0.4), 4.0)
    G.long_rifle(j, mat, glint)
    G.small_pack(j, mat)
    G.ghillie(j, mat)
    GD.sniper(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'sniper', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
