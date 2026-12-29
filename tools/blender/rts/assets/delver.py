"""The delver (doc 212): a flat, wide, many-plated digger with shovel forelimbs and a ring of spines round its back,
low to the ground; it sinks into the sand to hide. act0 half sunk, the spines up; act1 the spines thrust. 16
directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import organic as O

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.78
BODY_Z = 0.18
SPINES = 8


def _crown(j, mat):
    crown = j['crown'] = F.joint('crown', j['body'], (0, -0.04, 0.08))
    for k in range(SPINES):
        a = 2 * math.pi * k / SPINES
        x, y = math.cos(a) * 0.2, math.sin(a) * 0.26
        C.cone(f'spike{k}', (x, y, 0), (x * 1.35, y * 1.35, 0.16), 0.024, 0.003, mat['bone'], crown, verts=6)


def _shovels(j, mat):
    for side in (-1, 1):
        s = j[f'shovel{side}'] = F.joint(f'shovel{side}', j['body'], (side * 0.14, 0.26, -0.02))
        C.cone(f'arm{side}', (0, 0, 0), (side * 0.08, 0.12, -0.08), 0.03, 0.026, mat['limb'], s)
        for k in range(3):
            C.cone(f'blade{side}{k}', (side * 0.08, 0.12, -0.08), (side * (0.06 + k * 0.04), 0.22, -0.14), 0.026, 0.004,
                   mat['bone'], s, verts=6)


def build():
    j, mat = C.start('delver', SCALE, BODY_Z, base=(0.15, 0.025, 0.03))
    mat['shell'] = O.chitin('delver_dark', base=(0.11, 0.018, 0.022), ridge=(0.32, 0.12, 0.09))  # its broad plates
    coat = next(n for n in mat['shell'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    coat.inputs['Specular IOR Level'].default_value = 0.12  # broad flat plates would mirror the sky
    body = j['body']
    for k, (y, r) in enumerate(((0.16, 0.17), (-0.04, 0.22), (-0.24, 0.17))):
        C.shell(f'plate{k}', r, (0, y, 0.0), mat['shell'], body, scale=(1.4, 0.8, 0.6), bumps=0.02)
    for k, y in enumerate((0.06, -0.14)):
        C.cone(f'seam{k}', (-0.24, y, 0.05), (0.24, y, 0.05), 0.012, 0.012, mat['glow'], body, verts=6)
    C.shell('head', 0.08, (0, 0.3, -0.02), mat['shell'], body, scale=(1.4, 0.9, 0.6), bumps=0.01)
    C.eyes(body, mat, [(-0.07, 0.35, 0.0), (0.07, 0.35, 0.0), (-0.03, 0.36, 0.02), (0.03, 0.36, 0.02)], r=0.014)
    _crown(j, mat)
    _shovels(j, mat)
    C.legs6(j, body, 0.24, (0.08, -0.08, -0.24), -BODY_Z, 0.2, 0.024, (mat['limb'], mat['limb']), knee_up=0.08, spread=0.3)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z), 'crown%': 0.85, 'shovel1': (0, 0, 10 * (f % 2)), 'shovel-1': (0, 0, -10 * (f % 2))})
    elif name == 'act0':  # half sunk, the spines up
        p = {'body@': (0, 0, BODY_Z - 0.1), 'crown%': 1.1, 'shovel1': (30, 0, 0), 'shovel-1': (30, 0, 0)}
    elif name == 'act1':  # the spines thrust
        p = {'body@': (0, 0, BODY_Z - 0.08), 'crown@': (0, -0.04, 0.16), 'crown%': 1.3, 'shovel1': (40, 0, 0),
             'shovel-1': (40, 0, 0)}
    else:
        p = {'body@': (0, 0, BODY_Z), 'crown%': 0.85}
    C.apply(model['joints'], p)


SHEETS = [{'name': 'delver', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.5, 'target': (0.3, 0.12, 0.15),
           'samples': 48, 'preview_angle': 35.0}]
