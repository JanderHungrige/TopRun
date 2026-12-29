"""The lancer (doc 166): the Stewards' core fighter. A tall, narrow hovering body that ends in a point, pointed
shoulder blades, a narrow helm with a magenta slit, a ring over its head, and a long lance-arm whose tip fires the
beam. The detail pass (kit/lumen_wear, doc 219): two glowing inlay bands round the torso's back, inset plates
between them, trim studs down the breast, swept fins at the upper back and on the helm, three shards turning with the
ring. 16 directions × 7 poses."""
import math

from kit import figure as F
from kit import lumen as L
from kit import lumen_wear as LW
from kit import materials as M
from kit import shapes as S

SET = 'steward'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
BODY_Z = 0.26
R90 = math.radians(90)


def _body(frame, mat):
    L.blade('tail', 0.2, 0.06, 0.045, (0, 0, 0.04), mat['hull'], frame, rot=(math.pi, 0, 0))
    S.sphere('wake', 0.03, (0, 0, -0.17), mat['glow'], frame, seg=10)
    S.cyl('waist', 0.065, 0.12, (0, 0, 0.08), mat['trim'], frame, verts=12, r2=0.08)
    S.cyl('torso', 0.085, 0.24, (0, 0, 0.25), mat['hull'], frame, verts=14, r2=0.13)
    S.box('breast', (0.12, 0.03, 0.14), (0, 0.1, 0.27), mat['trim'], frame, rot=(math.radians(-12), 0, 0), bevel=0.01)
    for k, x in enumerate((-0.035, 0.035)):
        S.cyl(f'vein{k}', 0.007, 0.2, (x, 0.118, 0.27), mat['glow'], frame, rot=(math.radians(-12), 0, 0), verts=6)
    for side in (-1, 1):
        L.blade(f'shoulder{side}', 0.2, 0.05, 0.03, (side * 0.12, -0.01, 0.34), mat['hull'], frame,
                rot=(0, side * math.radians(-38), 0))
        S.sphere(f'joint{side}', 0.035, (side * 0.12, 0, 0.34), mat['glow'], frame, seg=10)


def _head(frame, mat):
    head = F.joint('head', frame, (0, 0.01, 0.44))
    S.sphere('helm', 0.06, (0, 0, 0.02), mat['hull'], head, scale=(0.85, 1.1, 1.7), seg=16)
    S.box('slit', (0.06, 0.012, 0.014), (0, 0.06, 0.04), mat['glow'], head, bevel=0.003)
    L.blade('crest', 0.12, 0.012, 0.03, (0, -0.02, 0.1), mat['trim'], head, rot=(math.radians(-25), 0, 0))
    return head, L.halo('halo', frame, 0.085, 0.64, mat, studs=3, tilt=8)


def _arms(frame, mat):
    arm = F.joint('lance_arm', frame, (0.15, 0.0, 0.3))
    S.cyl('upper', 0.03, 0.16, (0, 0, -0.06), mat['trim'], arm, verts=10)
    lance = F.joint('lance', arm, (0, 0.02, -0.14))
    S.cyl('grip', 0.035, 0.12, (0, 0.02, 0), mat['hull'], lance, rot=(-R90, 0, 0), verts=10)
    L.blade('spear', 0.5, 0.03, 0.022, (0, 0.06, 0), mat['hull'], lance, rot=(-R90, 0, 0))
    S.cyl('spear_vein', 0.006, 0.4, (0, 0.24, 0.016), mat['glow'], lance, rot=(-R90, 0, 0), verts=6)
    S.sphere('tip', 0.022, (0, 0.5, 0), mat['core'], lance, seg=10)
    flash = L.beam_flash('flash', (0, 0.54, 0), lance, mat, 0.04)
    fin = F.joint('fin_arm', frame, (-0.15, 0.0, 0.3))
    L.blade('fin', 0.22, 0.045, 0.02, (0, 0.01, 0), mat['hull'], fin, rot=(math.pi, 0, 0))
    return arm, fin, flash


def _torso_r(z):
    """The torso's radius at height z (a cone, 0.085 at z 0.13 to 0.13 at z 0.37)."""
    return 0.085 + (z - 0.13) / 0.24 * 0.045


def _detail(frame, head, ring, mat):
    for k, z in enumerate((0.2, 0.33)):  # inlay bands round the back, open at the breast plate
        LW.inlay(f'inlay{k}', frame, mat, _torso_r(z), z, sweep=250.0, start=145.0, r=0.006)
    LW.panels('plate', frame, mat, [(math.cos(a) * (_torso_r(0.265) - 0.002), math.sin(a) * (_torso_r(0.265) - 0.002),
                                     0.265, a - math.pi / 2) for a in (math.radians(240), math.radians(300))],
              size=(0.05, 0.006, 0.05))
    LW.studs('breast_stud', frame, mat, [(0, 0.105, 0.22), (0, 0.115, 0.27), (0, 0.126, 0.32)], r=0.01)
    LW.fins('back_fin', frame, mat, [(s * 0.05, -0.105, 0.33, math.radians(-90), 40.0) for s in (-1, 1)], length=0.08)
    LW.fins('helm_fin', head, mat, [(s * 0.045, -0.01, 0.06, math.radians(-90 + s * 25), 50.0) for s in (-1, 1)],
            length=0.05)
    LW.shards('shard', ring, mat, 3, 0.135, 0.0, length=0.045, start=math.pi / 3)


def build():
    root = S.root('lancer')
    M.set_reference(root)
    mat = L.materials('lancer')
    frame = F.joint('frame', root, (0, 0, BODY_Z))
    _body(frame, mat)
    head, ring = _head(frame, mat)
    arm, fin, flash = _arms(frame, mat)
    _detail(frame, head, ring, mat)
    model = {'root': root, 'frame': frame, 'rings': [ring], 'flashes': [flash], 'arm': arm, 'fin': fin}
    pose(model, 'stand')
    return model


def pose(model, name):
    step = L.hover(model, name, BODY_Z)
    swing = math.sin(step * math.pi / 2) * 8 if name.startswith('walk') else 0
    aim = name.startswith('act')
    model['arm'].rotation_euler = (math.radians(-55 if aim else -20 + swing), 0, math.radians(-6 if aim else 0))
    model['fin'].rotation_euler = (math.radians(10 - swing), math.radians(-12), 0)


SHEETS = [{'name': 'lancer', 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.3, 0.12, 0.42),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
