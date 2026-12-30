"""The mortar team (doc 188, art doc 191): the tube carried on the right shoulder and the baseplate on the back; it
kneels, sets the plate on the sand and the tube on it at a steep angle, and drops a shell in. A bag of shells on the
hip and three in a chest rack, yellow fuzes. 16 directions × 8 poses, camo-tinted (the fuzes are not)."""
from kit import figure as F
from kit import gear_fire as G
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

ON_BACK = {'plate@': (0.0, -0.3, 1.2), 'plate': (90, 0, 0)}
CARRY = {  # the tube on the right shoulder, the muzzle ahead and a little up
    **ON_BACK, 'gun@': (0.2, -0.2, 1.47), 'gun': (10, 0, 0),
    'shoulder1': (55, 0, -6), 'elbow1': (70, 0, 0),
    'shoulder-1': (20, 0, -8), 'elbow-1': (30, 0, 0),
    'chest': (4, 0, 0),
}
SET_UP = {'plate@': (0.05, 0.3, 0.02), 'plate': (0, 0, 0), 'gun@': (0.05, 0.3, 0.06), 'gun': (62, 0, 0)}
LOAD = F.kneel({  # kneeling beside the tube, the right hand over the muzzle with a shell, the left on the bipod
    **SET_UP, 'chest': (18, 0, 0), 'head': (-12, 0, 0),
    'shoulder1': (74, 0, 4), 'elbow1': (12, 0, 0),
    'shoulder-1': (58, 0, -12), 'elbow-1': (30, 0, 0),
})
FIRE = {**LOAD, 'gun@': (0.05, 0.28, 0.04), 'gun': (64, 0, 0), 'shoulder1': (40, 0, 30), 'elbow1': (34, 0, 0),
        'chest': (8, 0, 0), 'head': (-22, 0, 10)}
FALLEN = {'plate@': (-0.32, 0.36, 0.02), 'plate': (0, 0, 0)}


def pose(model, name):
    if name in F.DUG:
        p = {'aim': LOAD, 'fire': FIRE}.get(name) or F.dug(name, CARRY, CARRY, CARRY)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), CARRY, swing=False)
    else:
        p = {'stand': {**CARRY, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': LOAD, 'act1': FIRE,
             'down': {**F.down(CARRY), **FALLEN}}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('mortar')
    fuze = M.plain('fuze', (0.8, 0.62, 0.08), rough=0.5)
    G.mortar_tube(j, mat)
    G.baseplate(j, mat)
    G.shell_bag(j, mat, fuze)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'mortar', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
