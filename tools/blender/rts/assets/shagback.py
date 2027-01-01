"""The shagback (doc 276): a six-legged beast of burden and war, hair to the ground, a plough of bone before a low brow, ice in its
coat, a saddle with lashings and one rider. It walks through walls. 16 directions × 8 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import materials as M
from kit import shapes as S

SET = 'hewer'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1', 'down']
SCALE = 1.12
BODY_Z = 0.56
R90 = math.radians(90)


def _body(j, mat):
    body = j['body']
    S.sphere('trunk', 0.4, (0, -0.06, 0.02), mat['skin'], body, scale=(0.86, 1.5, 0.82), seg=18)
    H.fur('coat', (0.36, 0.64, 0.33), (0, -0.08, 0.04), mat['pelt'], body, n=420, length=0.27, r=0.045, seed=3, droop=1.7)
    H.fur('hump', (0.3, 0.3, 0.24), (0, 0.26, 0.24), mat['pelt'], body, n=170, length=0.24, r=0.045, seed=4, droop=1.2)
    H.fringe('skirt', H.ring(0.36, -0.1, 16, centre=(0, -0.08), squash=1.75), mat['grey'], body, length=0.34, r=0.05, each=4, seed=5)
    for k, (x, y) in enumerate(((0.16, -0.3), (-0.2, -0.16), (0.2, 0.06), (-0.12, -0.5), (0.05, 0.42))):
        H.shard(f'back_ice{k}', 0.24 + 0.05 * (k % 3), 0.055, (x, y, 0.3), (x * 1.2, -0.5, 1), mat['ice'], body, seed=k)


def _head(j, mat):
    head = j['head'] = F.joint('head', j['body'], (0, 0.56, 0.06))
    S.sphere('skull', 0.2, (0, 0.06, 0.0), mat['skin'], head, scale=(1.0, 1.15, 0.95), seg=14)
    S.box('snout', (0.22, 0.2, 0.18), (0, 0.24, -0.1), mat['skin'], head, bevel=0.06)
    H.fur('fore_lock', (0.23, 0.2, 0.2), (0, -0.02, 0.06), mat['pelt'], head, n=100, length=0.2, r=0.04, seed=8, keep=lambda x, y, z: z > 0.0 and y < 0.6)
    plough = [(-0.34, -0.1), (-0.2, 0.06), (0.0, 0.1), (0.2, 0.06), (0.34, -0.1), (0.3, -0.24), (0.0, -0.3), (-0.3, -0.24)]
    S.prism('plough', plough, 0.09, (0, 0.38, 0.0), mat['bone'], head, bevel=0.03, axis='Y')
    for side in (-1, 1):
        S.cyl(f'plough_tip{side}', 0.06, 0.28, (side * 0.38, 0.42, -0.22), mat['bone'], head, rot=(0.9, side * 2.2, 0), verts=10, r2=0.012)
        S.sphere(f'eye{side}', 0.022, (side * 0.14, 0.2, 0.07), mat['eye'], head, seg=8)
        S.box(f'plough_mark{side}', (0.05, 0.02, 0.22), (side * 0.15, 0.428, -0.08), mat['cord'], head, rot=(0, side * 0.5, 0), bevel=0.0)
    return head


def _saddle(j, mat):
    body = j['body']
    S.box('saddle', (0.34, 0.32, 0.08), (0, -0.12, 0.37), mat['hide'], body, bevel=0.03)
    for k, y in enumerate((-0.24, 0.0)):
        S.cyl(f'girth{k}', 0.37, 0.045, (0, y, 0.02), mat['cord'], body, rot=(R90, 0, 0), verts=20)
    for side in (-1, 1):
        S.box(f'bag{side}', (0.1, 0.24, 0.2), (side * 0.37, -0.34, 0.06), mat['hide'], body, rot=(0, side * 0.2, 0), bevel=0.03)


def build():
    root = S.root('shagback')
    root.scale = (SCALE, SCALE, SCALE)
    j = {'root': root, 'body': F.joint('body', root, (0, 0, BODY_Z))}
    seat, _ = R.rider('shag_rider', j['body'], (0, -0.14, 0.4), 0.34 / SCALE * 0.84, R.ASTRIDE, 101)
    M.set_reference(root)
    mat = H.materials()
    _body(j, mat)
    _head(j, mat)
    _saddle(j, mat)
    C.legs6(j, j['body'], 0.2, (0.34, -0.04, -0.42), -BODY_Z + 0.03, 0.14, 0.1, (mat['skin'], mat['iron']), knee_up=0.0, spread=0.06)
    model = {'root': root, 'joints': j, 'rider': seat}
    pose(model, 'stand')
    return model


def pose(model, name):
    j = model['joints']
    f = int(name[4]) if name.startswith('walk') else 0
    p = {'stand': {}, 'act0': {'head': (26, 0, 0), 'body': (5, 0, 0), 'body@': (0, -0.07, BODY_Z)},
         'act1': {'head': (-24, 0, 0), 'body': (-6, 0, 0), 'body@': (0, 0.13, BODY_Z - 0.03)},
         'down': {'body': (0, 62, 0), 'body@': (0, 0, BODY_Z - 0.24), 'head': (-14, 0, 20)}}.get(name)
    if p is None:
        p = C.walk(f, {'body': (0, (2, 0, -2, 0)[f], 0), 'head': ((3, 0, 3, 0)[f], 0, 0), 'body@': (0, 0, BODY_Z + (0.0, 0.025, 0.0, 0.025)[f])}, swing=17.0, lift=12.0)
    C.apply(j, {'body@': (0, 0, BODY_Z), **p})
    for o in model['rider']['root'].children_recursive:
        o.hide_render = name == 'down'


SHEETS = [{'name': 'shagback', 'dirs': 16, 'poses': POSES, 'ortho': 2.9, 'target': (0.4, 0.14, 0.4), 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
