"""The piercer (doc 207): the Stewards' anti-armour. A heavy shoulder of stacked plates on its right, a long
lance-emitter held low along its body, which it kneels to fire: act0 sinks and aims, act1 the recoil with the flash.
16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.27
R90 = math.radians(90)


def _body(frame, mat):
    L.blade('tail', 0.2, 0.065, 0.05, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('waist', 0.07, 0.12, (0, 0, 0.08), mat['trim'], frame, verts=12, r2=0.09)
    S.cyl('torso', 0.095, 0.24, (0, 0, 0.25), mat['hull'], frame, verts=14, r2=0.13)
    S.box('breast', (0.13, 0.03, 0.14), (0, 0.105, 0.26), mat['trim'], frame, rot=(math.radians(-10), 0, 0), bevel=0.01)
    for k in range(3):
        S.box(f'plate{k}', (0.12 - k * 0.02, 0.14, 0.03), (0.16, 0, 0.38 - k * 0.04), mat['hull' if k % 2 else 'trim'], frame,
              rot=(0, math.radians(-22 - k * 6), 0), bevel=0.008)
    S.cyl('plate_vein', 0.006, 0.12, (0.16, 0.075, 0.36), mat['glow'], frame, rot=(0, math.radians(-30), 0), verts=6)
    L.blade('spur', 0.16, 0.03, 0.02, (0.2, -0.02, 0.4), mat['trim'], frame, rot=(math.radians(20), math.radians(55), 0))
    L.blade('fin', 0.2, 0.045, 0.02, (-0.13, -0.01, 0.34), mat['hull'], frame, rot=(0, math.radians(38), 0))
    head = F.joint('head', frame, (0, 0.01, 0.44))
    S.sphere('helm', 0.06, (0, 0, 0.02), mat['hull'], head, scale=(0.95, 1.1, 1.3), seg=16)
    S.box('visor', (0.08, 0.012, 0.018), (0, 0.06, 0.03), mat['glow'], head, bevel=0.004)


def _lance(frame, mat):
    arm = F.joint('lance_arm', frame, (0.05, 0.06, 0.2))
    S.cyl('emitter', 0.045, 0.62, (0, 0.2, 0), mat['hull'], arm, rot=(-R90, 0, 0), verts=12, r2=0.03)
    for k in range(3):
        L.torus(f'coil{k}', 0.048 - k * 0.004, 0.009, (0, 0.06 + k * 0.12, 0), mat['glow'], arm, rot=(R90, 0, 0), seg=20)
    S.cyl('rail', 0.008, 0.5, (0, 0.24, 0.04), mat['trim'], arm, rot=(-R90, 0, 0), verts=6)
    S.sphere('muzzle', 0.03, (0, 0.52, 0), mat['core'], arm, seg=12)
    flash = L.beam_flash('flash', (0, 0.57, 0), arm, mat, 0.07)
    return arm, flash


def build():
    root = S.root('piercer')
    M.set_reference(root)
    mat = L.materials('piercer')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _body(frame, mat)
    arm, flash = _lance(frame, mat)
    halo = L.halo('halo', frame, 0.09, 0.62, mat, studs=3, tilt=6)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': [flash], 'arm': arm}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=4.0, bob=0.025)
    frame = model['frame']
    if name.startswith('act'):
        frame.location.z = BODY_Z - 0.09
        frame.rotation_euler.x = math.radians(-10)
    if name == 'act1':
        frame.location.y = -0.04
    else:
        frame.location.y = 0.0
    model['arm'].rotation_euler.x = math.radians(4 if name.startswith('act') else -8)


SHEETS = [{'name': 'piercer', 'dirs': 16, 'poses': POSES, 'ortho': 1.9, 'target': (0.3, 0.14, 0.42),
           'samples': 48, 'preview_angle': 35.0}]
