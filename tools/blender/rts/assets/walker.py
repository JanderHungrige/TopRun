"""The scrap walker (doc 159): two legs welded from tank parts carrying a turret ring for a chest, a long cannon arm
on the right, a slab of armour on the left, a brute rider in an open cockpit on top. Its wreck is drawn from the
wreck sheet (doc 157). The detail pass (kit/pack_wear, doc 219): the pack's wear on the rider, rivets round the
turret lip, along the glacis, the slab and the thighs, rust runs down the glacis, slab and shin plates, soot at the
stack and the muzzle brake, rags hanging off the slab, the three slash marks on it and bone charms on the gun house.
16 directions × 7 poses."""
import math

from mathutils import Euler, Vector

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import pack_wear as W
from kit import shapes as S

SET = 'warpack'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.42
HIP = 1.25
THIGH = 0.7
SHIN = 0.72
R90 = math.radians(90)
STRIDE = [(26, -10, -20, -30, 0.04), (0, -10, 14, -60, 0.0), (-20, -30, 26, -10, 0.04), (14, -60, 0, -10, 0.0)]


def _leg(j, side, mat):
    hip = j[f'hip{side}'] = F.joint(f'hip{side}', j['body'], (side * 0.42, 0, -0.1))
    S.sphere(f'hipball{side}', 0.17, (0, 0, 0), mat['rust'], hip, seg=12)
    S.box(f'thigh{side}', (0.22, 0.3, THIGH), (0, 0, -THIGH / 2), mat['iron'], hip, bevel=0.04)
    S.cyl(f'piston{side}', 0.04, THIGH * 0.8, (0, 0.18, -THIGH / 2), mat['metal'], hip, verts=8)
    knee = j[f'knee{side}'] = F.joint(f'knee{side}', hip, (0, 0, -THIGH))
    S.cyl(f'kneejoint{side}', 0.14, 0.3, (0, 0, 0), mat['metal'], knee, rot=(0, R90, 0), verts=14)
    S.box(f'shin{side}', (0.2, 0.26, SHIN), (0, -0.03, -SHIN / 2), mat['iron'], knee, bevel=0.04)
    S.box(f'shinplate{side}', (0.24, 0.05, SHIN * 0.7), (0, 0.13, -SHIN * 0.45), mat['bone'], knee, bevel=0.01)
    ankle = j[f'ankle{side}'] = F.joint(f'ankle{side}', knee, (0, 0, -SHIN))
    S.box(f'foot{side}', (0.34, 0.6, 0.14), (0, 0.08, -0.07), mat['iron'], ankle, bevel=0.04)
    for k in (-1, 1):
        S.box(f'toe{side}{k}', (0.1, 0.18, 0.1), (k * 0.11, 0.42, -0.08), mat['rust'], ankle, bevel=0.02)


def _hull(j, mat):
    body = j['body']
    S.box('pelvis', (0.8, 0.5, 0.3), (0, 0, -0.05), mat['iron'], body, bevel=0.05)
    S.cyl('ring', 0.62, 0.36, (0, 0, 0.3), mat['iron'], body, verts=24)
    S.cyl('ring_lip', 0.66, 0.06, (0, 0, 0.5), mat['iron'], body, verts=24)
    S.cyl('hatch', 0.36, 0.02, (0, -0.05, 0.535), mat['dark'], body, verts=20)
    S.box('rust_patch', (0.3, 0.25, 0.02), (0.3, 0.25, 0.535), mat['rust'], body, bevel=0.0)
    S.box('glacis', (0.9, 0.12, 0.4), (0, 0.6, 0.28), mat['iron'], body, rot=(-0.35, 0, 0), bevel=0.03)
    for k in range(3):
        S.box(f'paint{k}', (0.05, 0.02, 0.28), (-0.2 + k * 0.13, 0.67, 0.3), mat['bone'], body, rot=(-0.35, 0.4, 0),
              bevel=0.0)
    S.cyl('stack', 0.07, 0.5, (-0.32, -0.45, 0.65), mat['metal'], body, verts=10)
    S.sphere('smoke', 0.06, (-0.32, -0.45, 0.92), M.light('w_ember', (1.0, 0.35, 0.05), 5.0), body, seg=8)


def _arms(j, mat):
    body = j['body']
    gun = j['gun'] = F.joint('gun', body, (0.75, 0.0, 0.32))
    S.box('gun_house', (0.3, 0.5, 0.3), (0, 0.05, 0), mat['iron'], gun, bevel=0.04)
    S.cyl('barrel', 0.08, 1.5, (0, 1.0, 0.02), mat['metal'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('brake', 0.12, 0.2, (0, 1.75, 0.02), mat['iron'], gun, rot=(R90, 0, 0), verts=12)
    flash = S.sphere('flash', 0.18, (0, 1.98, 0.02), M.light('w_flash', (1.0, 0.7, 0.3), 16.0), gun, seg=10)
    shield = j['shield'] = F.joint('shield', body, (-0.75, 0.0, 0.3))
    S.box('slab', (0.12, 0.8, 0.7), (-0.06, 0.15, -0.1), mat['iron'], shield, bevel=0.03)
    S.box('slab_mark', (0.02, 0.5, 0.06), (-0.13, 0.15, 0.1), mat['bone'], shield, bevel=0.0)
    return flash


def _rider(j):
    r, rmat = B.build('walker_rider', 0.75)
    W.add(r, rmat)
    r['root'].parent = j['body']
    r['root'].location = (0, -0.05, 0.48 - F.HIP_Z * 0.75 + 0.1)
    F.apply(r, {'chest': (-12, 0, 0), 'head': (8, 0, 0), 'shoulder-1': (50, 20, 0), 'shoulder1': (50, -20, 0),
                'elbow-1': (50, 0, 0), 'elbow1': (50, 0, 0), 'hip-1': (70, 10, 0), 'hip1': (70, -10, 0),
                'knee-1': (-70, 0, 0), 'knee1': (-70, 0, 0)})


def _hull_wear(body, mat):
    for k in range(14):  # rivets round the turret lip, clear of the rust patch
        a = 2 * math.pi * (k + 0.5) / 14
        S.sphere(f'lip_rivet{k}', 0.022, (math.cos(a) * 0.6, math.sin(a) * 0.6, 0.53), mat['metal'], body, seg=6)
    tilt = Euler((-0.35, 0, 0)).to_matrix()
    for k, x in enumerate((-0.38, -0.26, 0.26, 0.38)):  # rivets along the glacis' top edge, rust running down two
        S.sphere(f'glacis_rivet{k}', 0.022, tuple(Vector((x, 0.6, 0.28)) + tilt @ Vector((0, 0.0, 0.2))),
                 mat['metal'], body, seg=6)
        if k in (0, 2):
            W.streak(f'glacis_rust{k}', body, tuple(Vector((x, 0.6, 0.28)) + tilt @ Vector((0, 0.062, 0.05))),
                     (0.04, 0.008, 0.2), mat, rot=(-0.35, 0, 0))
    soot = W.soot('stack_soot', body, (-0.32, -0.38, 0.533), (0.16, 0.12, 0.006))
    S.cyl('stack_lip', 0.078, 0.05, (-0.32, -0.45, 0.88), soot.active_material, body, verts=10)


def _slab_wear(shield, mat):
    W.rivets('slab_rivet', shield, (-0.124, -0.18, 0.2), (0.0, 0.13, 0.0), 6, mat, r=0.02)
    for k, y in enumerate((-0.1, 0.32)):
        W.streak(f'slab_rust{k}', shield, (-0.122, y, 0.02), (0.006, 0.035, 0.24), mat)
    for k, (y, length) in enumerate(((-0.18, 0.3), (0.47, 0.22))):  # pinned under two of the rivets
        W.rag(f'slab_rag{k}', shield, (-0.126, y, 0.24), mat, length=length, rot=(0.0, 0.0, R90))
    for k in range(3):  # the family's slash marks on the slab, under the old stripe
        S.box(f'slab_slash{k}', (0.012, 0.035, 0.16), (-0.127, 0.06 + k * 0.08, -0.1), mat['bone'], shield,
              rot=(0.35, 0.0, 0.0), bevel=0.0)


def _leg_wear(j, side, mat):
    hip, knee = j[f'hip{side}'], j[f'knee{side}']
    for k, x in enumerate((-0.08, 0.08)):
        W.rivets(f'thigh_rivet{side}{k}', hip, (x, 0.152, -0.12), (0.0, 0.0, -0.16), 3, mat, r=0.02)
    W.streak(f'shin_rust{side}', knee, (0.06 * side, 0.157, -0.3), (0.035, 0.008, 0.22), mat)


def _detail(j, mat):
    _hull_wear(j['body'], mat)
    _slab_wear(j['shield'], mat)
    for side in (-1, 1):
        _leg_wear(j, side, mat)
    W.charms('gun_charm', j['gun'], (0.0, 0.305, -0.09), mat)
    W.soot('brake_soot', j['gun'], (0.0, 1.76, 0.138), (0.07, 0.16, 0.006))


def build():
    root = S.root('walker')
    root.scale = (SCALE, SCALE, SCALE)
    j = {'root': root}
    _rider(j := {**j, 'body': F.joint('body', root, (0, 0, HIP))})
    M.set_reference(root)
    mat = B.materials()
    _hull(j, mat)
    flash = _arms(j, mat)
    for side in (-1, 1):
        _leg(j, side, mat)
    _detail(j, mat)
    model = {'root': root, 'joints': j, 'flash': flash}
    pose(model, 'stand')
    return model


def _set(j, p):
    for name, obj in j.items():
        if name != 'root' and obj.type == 'EMPTY':
            obj.rotation_euler = tuple(math.radians(a) for a in p.get(name, (0, 0, 0)))
    j['body'].location = (0, p.get('fwd', 0.0), HIP - p.get('drop', 0.0))
    for side in (-1, 1):
        a = p.get(f'hip{side}', (0, 0, 0))[0] + p.get(f'knee{side}', (0, 0, 0))[0] + p.get('body', (0, 0, 0))[0]
        j[f'ankle{side}'].rotation_euler = (math.radians(-a), 0, 0)


def pose(model, name):
    if name.startswith('walk'):
        lh, lk, rh, rk, drop = STRIDE[int(name[4])]
        p = {'hip-1': (lh, 0, 0), 'knee-1': (lk, 0, 0), 'hip1': (rh, 0, 0), 'knee1': (rk, 0, 0), 'drop': drop + 0.06,
             'body': (0, 0, (lh - rh) * 0.12)}
    elif name == 'act0':  # braced, the cannon levelled
        p = {'hip-1': (14, 0, 0), 'knee-1': (-24, 0, 0), 'hip1': (-8, 0, 0), 'knee1': (-20, 0, 0), 'drop': 0.12,
             'gun': (4, 0, 0)}
    elif name == 'act1':  # the recoil
        p = {'hip-1': (14, 0, 0), 'knee-1': (-30, 0, 0), 'hip1': (-8, 0, 0), 'knee1': (-26, 0, 0), 'drop': 0.16,
             'body': (6, 0, 0), 'gun': (12, 0, 0), 'fwd': -0.06}
    else:
        p = {'hip-1': (6, 0, 0), 'knee-1': (-12, 0, 0), 'hip1': (-4, 0, 0), 'knee1': (-12, 0, 0), 'drop': 0.06}
    _set(model['joints'], p)
    model['flash'].hide_render = name != 'act1'


SHEETS = [{'name': 'walker', 'dirs': 16, 'poses': POSES, 'ortho': 2.9, 'target': (0.4, 0.15, 0.5),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
