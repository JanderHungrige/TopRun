"""The flame team (doc 188, art doc 191): twin fuel tanks with hazard bands on a back frame, a hose round the right hip
to a lance with a pilot light at its nozzle. It fires standing, braced, the lance at the hip. 16 directions × 8 poses,
camo-tinted (the bands and the pilot light are not)."""
from kit import figure as F
from kit import gear_fire as G
from kit import materials as M

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']

READY = {  # the lance at the hip, pointing ahead and a little down
    'gun': (-8, 0, 0),
    'shoulder1': (30, 0, 6), 'elbow1': (60, 0, 0),
    'shoulder-1': (46, 0, -20), 'elbow-1': (48, 0, 0),
    'chest': (6, 0, 0),
}
BRACE = {  # feet apart, leaning into the jet, the lance level
    **READY, 'gun': (2, 0, 0), 'chest': (14, 0, -4), 'head': (-6, 0, 4),
    'shoulder1': (40, 0, 6), 'shoulder-1': (58, 0, -22), 'elbow-1': (40, 0, 0),
    'hip-1': (22, 0, -6), 'knee-1': (-24, 0, 0), 'hip1': (-14, 0, 6), 'knee1': (-6, 0, 0), 'drop': 0.05,
}
SWEEP = {**BRACE, 'gun': (6, 0, 6), 'chest': (16, 0, 4)}


def pose(model, name):
    if name in F.DUG:
        p = F.dug(name, READY, BRACE, SWEEP)
    elif name.startswith('walk'):
        p = F.walk(int(name[4]), READY, swing=False)
    else:
        p = {'stand': {**READY, 'hip-1': (3, 0, 0), 'hip1': (-3, 0, 0)}, 'act0': BRACE, 'act1': SWEEP,
             'down': F.down(READY)}[name]
    F.apply(model['joints'], p)


def build():
    j, mat = F.build('flamer', accent=(0.85, 0.62, 0.05))
    band = M.plain('hazard_band', (0.85, 0.62, 0.05), rough=0.6)
    pilot = M.light('pilot_light', (1.0, 0.55, 0.15), 6.0)
    G.fuel_tanks(j, mat, band)
    G.lance(j, mat, pilot)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'flamer', 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.28), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
