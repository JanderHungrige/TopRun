"""The glint (doc 207): a being with a crown of six short prongs round its head, each tipped with light, that flick
fast beams up at fliers. act0 lifts the head and the crown to aim, act1 shows the prongs' flashes. 16 directions × 7
poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.26
PRONGS = 6


def _body(frame, mat):
    L.blade('tail', 0.2, 0.06, 0.045, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.cyl('waist', 0.07, 0.12, (0, 0, 0.08), mat['trim'], frame, verts=12, r2=0.085)
    S.cyl('torso', 0.09, 0.22, (0, 0, 0.24), mat['hull'], frame, verts=14, r2=0.12)
    for side in (-1, 1):
        S.sphere(f'pauldron{side}', 0.06, (side * 0.12, 0, 0.33), mat['trim'], frame, scale=(1, 1.1, 0.7), seg=14)
        S.cyl(f'arm{side}', 0.024, 0.2, (side * 0.13, 0.02, 0.22), mat['hull'], frame, rot=(math.radians(-15), 0, 0), verts=10)
        S.cyl(f'arm_vein{side}', 0.006, 0.16, (side * 0.13, 0.045, 0.22), mat['glow'], frame, rot=(math.radians(-15), 0, 0), verts=6)


def _crown(frame, mat):
    head = F.joint('head', frame, (0, 0.01, 0.42))
    S.sphere('helm', 0.06, (0, 0, 0.02), mat['hull'], head, scale=(0.9, 1.05, 1.4), seg=16)
    S.box('slit', (0.06, 0.012, 0.014), (0, 0.058, 0.03), mat['glow'], head, bevel=0.003)
    L.torus('band', 0.07, 0.012, (0, 0, 0.05), mat['trim'], head)
    flashes = []
    for k in range(PRONGS):
        a = 2 * math.pi * k / PRONGS
        x, y = math.cos(a) * 0.07, math.sin(a) * 0.07
        tilt = (-math.sin(a) * 0.45, math.cos(a) * 0.45, 0)
        L.blade(f'prong{k}', 0.11, 0.016, 0.012, (x, y, 0.05), mat['hull'], head, rot=tilt)
        tip = (x + math.cos(a) * 0.045, y + math.sin(a) * 0.045, 0.15)
        S.sphere(f'prong_tip{k}', 0.014, tip, mat['core'], head, seg=8)
        flashes.append(L.beam_flash(f'flash{k}', tip, head, mat, 0.026))
    return head, flashes


def build():
    root = S.root('glint')
    M.set_reference(root)
    mat = L.materials('glint')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _body(frame, mat)
    head, flashes = _crown(frame, mat)
    halo = L.halo('halo', frame, 0.1, 0.7, mat, studs=3, tilt=4, tube=0.014)
    model = {'root': root, 'frame': frame, 'rings': [halo], 'flashes': flashes, 'head': head}
    pose(model, 'stand')
    return model


def pose(model, name):
    L.hover(model, name, BODY_Z, lean=5.0)
    model['head'].rotation_euler.x = math.radians(28 if name.startswith('act') else 0)


SHEETS = [{'name': 'glint', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.42),
           'samples': 48, 'preview_angle': 35.0}]
