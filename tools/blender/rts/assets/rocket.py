"""The rocket team (doc 146): a long launcher tube with a red tip over the right shoulder and a rack of spare rockets on
the back; it kneels to fire. 16 directions × 8 poses, camo-tinted."""
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

SHOULDER = {  # the tube on the shoulder, pointing ahead and a little up
    'gun@': (0.2, 0.0, 0.5), 'gun': (8, 0, 0),
    'shoulder1': (55, 0, -6), 'elbow1': (70, 0, 0),
    'shoulder-1': (62, 0, -24), 'elbow-1': (48, 0, 0),
    'chest': (4, 0, 0),
}
AIM = F.kneel({**SHOULDER, 'gun': (2, 0, 0), 'chest': (10, 0, -6), 'head': (6, 0, 8),
               'shoulder1': (62, 0, -8), 'shoulder-1': (78, 0, -26), 'elbow-1': (30, 0, 0)})
FIRE = {**AIM, 'gun@': (0.2, -0.05, 0.52), 'gun': (8, 0, 0), 'chest': (2, 0, -6)}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, SHOULDER, AIM, FIRE)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), SHOULDER, swing=False)
    else:
        p = {'stand': {**SHOULDER, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': AIM, 'act1': FIRE, 'down': F.down(SHOULDER)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('rocket', accent=(0.5, 0.08, 0.05))
    tip = M.plain('rocket_tip', (0.55, 0.08, 0.05), rough=0.5)
    G.launcher(j, mat, tip)
    G.rocket_pack(j, mat, tip)
    GD.launcher(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'rocket', 'dirs': 16, 'poses': POSES, 'ortho': 1.6, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
