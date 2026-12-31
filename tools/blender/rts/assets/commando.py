"""The commando team (doc 196, art doc 197): two figures in dark webbing under knitted caps with night goggles pushed
up, face scarves, long suppressed carbines and a satchel charge each. They move crouched and kneel to fire or to set a
charge. 16 directions × 8 poses, camo-tinted."""
from kit import figure as F
from kit import gear as G
from kit import gear_raid as R
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

READY = {  # the carbine held close, muzzle low, crouched
    'gun@': (0.07, 0.24, 0.2), 'gun': (-22, 0, 12),
    'shoulder1': (26, 0, 8), 'elbow1': (72, 0, 0), 'hand1': (0, 0, 0),
    'shoulder-1': (44, 0, -22), 'elbow-1': (60, 0, 0),
    'chest': (18, 0, 0), 'head': (-12, 0, 0),
}
CROUCH = {**READY, 'drop': 0.1, 'hip-1': (30, 0, 0), 'knee-1': (-44, 0, 0), 'hip1': (20, 0, 0), 'knee1': (-30, 0, 0)}
AIM = {  # kneeling, the carbine shouldered
    'gun@': (0.11, 0.16, 0.4), 'gun': (0, 0, 0),
    'shoulder1': (52, 0, -10), 'elbow1': (85, 0, 0),
    'shoulder-1': (80, 0, -30), 'elbow-1': (24, 0, 0),
    'chest': (12, 0, -8), 'head': (8, 0, 6),
}
RECOIL = {**AIM, 'gun@': (0.11, 0.13, 0.42), 'gun': (6, 0, 0), 'chest': (6, 0, -8), 'shoulder1': (46, 0, -10)}


def _crouch_walk(frame):
    p = F.walk(frame, READY, swing=False)
    for k in ('hip-1', 'hip1'):
        p[k] = (p[k][0] + 16, 0, 0)
    for k in ('knee-1', 'knee1'):
        p[k] = (p[k][0] - 22, 0, 0)
    p['drop'] = p.get('drop', 0.0) + 0.08
    return p


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, READY, AIM, RECOIL)
    elif name.startswith('walk'):
        p = _crouch_walk(int(name[4]))
    else:
        p = {'stand': CROUCH, 'act0': F.kneel(AIM), 'act1': F.kneel(RECOIL), 'down': F.down(READY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('commando')
    glint = M.light('commando_glint', (0.3, 1.0, 0.4), 3.0)
    canvas = M.canvas((0.24, 0.23, 0.16))
    cap = M.plain('watch_cap', (0.07, 0.075, 0.065), rough=0.95, noise=0.3)
    cord = M.plain('det_cord', (0.55, 0.42, 0.12), rough=0.7)
    R.watch_cap(j, mat, cap)
    R.suppressed_carbine(j, mat, glint)
    R.satchel(j, mat, canvas, cord)
    R.knife(j, mat)
    G.small_pack(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'commando', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
