"""The Stomper (doc 171): a heavy two-legged walker, a hunched armoured cockpit hull on hydraulic legs with wide flat
feet, an autocannon on the right arm and a box of anti-air rocket pods on the left shoulder. Our own design: square
army plate and pistons, not the Warpack walker's welded scrap. Rendered once (no wear levels, doc 171), camo-tinted,
16 directions × 7 poses."""
import math

from kit import detail as D
from kit import figure as F
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 0.5
WEAR = 1  # medium, as the figures: a sheet with less weathering packs smaller (doc 171)
HIP = 1.02
THIGH = 0.5
SHIN = 0.5
R90 = math.radians(90)
STRIDE = [(22, -8, -18, -26, 0.05), (0, -8, 12, -48, 0.0), (-18, -26, 22, -8, 0.05), (12, -48, 0, -8, 0.0)]


def _leg(j, side, mat):
    hip = j[f'hip{side}'] = F.joint(f'hip{side}', j['body'], (side * 0.42, 0, -0.18))
    S.cyl(f'hipdrum{side}', 0.15, 0.22, (0, 0, 0), mat['metal'], hip, rot=(0, R90, 0), verts=16)
    S.box(f'thigh{side}', (0.24, 0.3, THIGH), (0, 0, -THIGH / 2), mat['paint'], hip, bevel=0.03)
    S.box(f'thighplate{side}', (0.05, 0.34, THIGH * 0.7), (side * 0.14, 0, -THIGH * 0.45), mat['paint'], hip, bevel=0.01)
    S.cyl(f'piston{side}', 0.035, THIGH * 0.8, (0, -0.19, -THIGH / 2), mat['metal'], hip, verts=8)
    knee = j[f'knee{side}'] = F.joint(f'knee{side}', hip, (0, 0, -THIGH))
    S.cyl(f'kneejoint{side}', 0.13, 0.3, (0, 0, 0), mat['metal'], knee, rot=(0, R90, 0), verts=16)
    S.box(f'kneecap{side}', (0.26, 0.1, 0.22), (0, 0.15, 0.02), mat['paint'], knee, bevel=0.03)
    S.box(f'shin{side}', (0.22, 0.26, SHIN), (0, -0.02, -SHIN / 2), mat['paint'], knee, bevel=0.03)
    S.cyl(f'shinpiston{side}', 0.03, SHIN * 0.7, (0, -0.17, -SHIN * 0.45), mat['metal'], knee, verts=8)
    S.box(f'shinstripe{side}', (0.23, 0.02, 0.06), (0, 0.115, -SHIN * 0.3), mat['hazard'], knee, bevel=0.0)
    ankle = j[f'ankle{side}'] = F.joint(f'ankle{side}', knee, (0, 0, -SHIN))
    S.cyl(f'anklejoint{side}', 0.08, 0.2, (0, 0, 0), mat['metal'], ankle, rot=(0, R90, 0), verts=12)
    S.box(f'foot{side}', (0.34, 0.52, 0.08), (0, 0.06, -0.06), mat['metal'], ankle, bevel=0.02)
    S.box(f'footplate{side}', (0.3, 0.32, 0.06), (0, 0.04, -0.0), mat['paint'], ankle, bevel=0.015)
    for t in (-1, 1):
        S.box(f'toe{side}{t}', (0.1, 0.16, 0.06), (t * 0.11, 0.36, -0.07), mat['metal'], ankle, bevel=0.015)
    S.box(f'heel{side}', (0.14, 0.12, 0.06), (0, -0.25, -0.07), mat['metal'], ankle, bevel=0.015)


def _hull(j, mat):
    body = j['body']
    S.box('pelvis', (0.62, 0.36, 0.2), (0, 0, -0.1), mat['metal'], body, bevel=0.03)
    S.frustum('hull', (1.06, 0.92), (0.86, 0.66), 0.0, 0.58, (0, -0.02, 0.0), mat['paint'], body, shift_y=-0.04,
              bevel=0.03)
    S.box('glacis', (0.86, 0.1, 0.4), (0, 0.45, 0.22), mat['paint'], body, rot=(math.radians(-30), 0, 0), bevel=0.02)
    S.box('canopy', (0.5, 0.03, 0.1), (0, 0.49, 0.36), mat['glass'], body, rot=(math.radians(-30), 0, 0),
          bevel=0.01)
    S.box('brow', (0.6, 0.12, 0.05), (0, 0.42, 0.49), mat['paint'], body, bevel=0.012)
    S.box('roof', (0.66, 0.48, 0.06), (0, -0.06, 0.61), mat['paint'], body, bevel=0.02)
    S.box('hatch', (0.22, 0.2, 0.03), (0.1, -0.06, 0.66), mat['metal'], body, bevel=0.01)
    S.box('engine', (0.64, 0.24, 0.38), (0, -0.52, 0.19), mat['metal'], body, bevel=0.03)
    for i in range(5):
        S.box(f'grille{i}', (0.54, 0.02, 0.015), (0, -0.65, 0.06 + i * 0.06), mat['paint'], body, bevel=0.0)
    for side in (-1, 1):
        S.cyl(f'stack{side}', 0.04, 0.34, (side * 0.22, -0.52, 0.52), mat['metal'], body, verts=10)
        S.cyl(f'lamp{side}', 0.03, 0.03, (side * 0.3, 0.42, 0.06), mat['lamp'], body,
              rot=(math.radians(-80), 0, 0), verts=10)
    S.text('number', '04', (-0.49, 0.05, 0.24), 0.12, mat['stencil'], body,
           rot=(math.radians(90), math.radians(-10), math.radians(-90)))


def _weapons(j, mat):
    body = j['body']
    gun = j['gun'] = F.joint('gun', body, (0.66, 0.02, 0.22))
    S.box('gun_arm', (0.24, 0.5, 0.3), (0, 0.04, 0), mat['paint'], gun, bevel=0.03)
    S.cyl('gun_barrel', 0.06, 0.86, (0, 0.68, 0.02), mat['metal'], gun, rot=(R90, 0, 0), verts=12)
    S.box('gun_brake', (0.14, 0.16, 0.11), (0, 1.1, 0.02), mat['metal'], gun, bevel=0.012)
    S.box('gun_feed', (0.08, 0.2, 0.1), (-0.12, -0.08, 0.05), mat['metal'], gun, bevel=0.01)
    flash = S.sphere('gun_flash', 0.13, (0, 1.27, 0.02), M.light('stomper_flash', (1.0, 0.7, 0.3), 16.0), gun, seg=10)
    pods = j['pods'] = F.joint('pods', body, (-0.52, -0.04, 0.64))
    S.box('pod_box', (0.36, 0.42, 0.3), (0, 0, 0.0), mat['paint'], pods, bevel=0.03)
    S.box('pod_face', (0.3, 0.02, 0.24), (0, 0.205, 0.0), mat['metal'], pods, bevel=0.0)
    for r in range(2):
        for c in range(3):
            S.cyl(f'pod_tube{r}{c}', 0.035, 0.02, (-0.1 + c * 0.1, 0.215, -0.055 + r * 0.11), mat['tip'], pods,
                  rot=(R90, 0, 0), verts=10)
    S.box('pod_stripe', (0.35, 0.06, 0.02), (0, 0.0, 0.15), mat['hazard'], pods, bevel=0.0)
    return flash


def _detail(j, mat):
    """Doc 217's kit: hydraulic hoses down the legs, claws on the toes and mud on the feet; vision slits, bolted
    plates, a searchlight, an ammo belt from its box to the cannon, soot on the stacks, rungs up the back, a pennant."""
    k, body = D.materials((0.28, 0.55, 0.9)), j['body']
    D.antenna('antenna', body, (-0.25, -0.3, 0.64), 0.6, k)
    for side in (-1, 1):
        S.box(f'slit{side}', (0.16, 0.02, 0.025), (side * 0.15, 0.48, 0.45), k['black'], body, bevel=0.0)
        S.cyl(f'stack_soot{side}', 0.044, 0.05, (side * 0.22, -0.52, 0.68), k['soot'], body, verts=10, bevel=0.0)
        D.bolts(f'side_bolt{side}', body, (side * 0.5, -0.3, 0.45), (0.0, 0.12, 0.0), 6, k['steel'],
                rot=(0, R90, 0))
        hip, knee, ankle = j[f'hip{side}'], j[f'knee{side}'], j[f'ankle{side}']
        S.pipe(f'hip_hose{side}', [(side * 0.13, -0.12, -0.04), (side * 0.15, -0.18, -0.25), (side * 0.12, -0.15,
                                    -THIGH + 0.04)], 0.016, k['rubber'], hip)
        S.pipe(f'shin_hose{side}', [(side * 0.12, -0.12, -0.04), (side * 0.13, -0.16, -0.3), (side * 0.1, -0.12,
                                     -SHIN + 0.05)], 0.014, k['rubber'], knee)
        S.box(f'foot_mud{side}', (0.35, 0.53, 0.035), (0, 0.06, -0.088), k['mud'], ankle, bevel=0.01)
        for t in (-1, 1):
            S.box(f'claw{side}{t}', (0.06, 0.08, 0.04), (t * 0.11, 0.47, -0.08), k['steel'], ankle, bevel=0.008,
                  rot=(math.radians(-20), 0, 0))
    D.bolts('glacis_bolt', body, (-0.36, 0.5, 0.36), (0.08, 0.0, 0.0), 10, k['steel'], rot=(math.radians(-30), 0, 0))
    S.cyl('searchlight', 0.06, 0.1, (-0.22, 0.2, 0.7), k['black'], body, rot=(R90, 0, 0), verts=14)
    S.cyl('searchlight_lens', 0.05, 0.01, (-0.22, 0.255, 0.7), k['lamp'], body, rot=(R90, 0, 0), verts=14)
    D.ammo_box('belt_box', body, (0.4, -0.3, 0.42), k, s=1.6)
    S.pipe('ammo_belt', [(0.42, -0.2, 0.46), (0.52, -0.1, 0.42), (0.56, -0.04, 0.3)], 0.03, k['olive'], body)
    for i in range(4):
        S.box(f'rung{i}', (0.2, 0.025, 0.02), (0.0, -0.655, 0.32 + i * 0.07), k['steel'], body, bevel=0.0)


def _materials():
    return {
        'paint': P.unit_paint('stomper_paint', WEAR), 'metal': M.gun_metal(), 'glass': M.glass(),
        'hazard': M.plain('stomper_hazard', (0.85, 0.62, 0.06), rough=0.6),
        'lamp': M.light('stomper_lamp', (1.0, 0.85, 0.55), 3.0),
        'stencil': M.plain('stomper_stencil', (0.78, 0.74, 0.62), rough=0.8),
        'tip': M.plain('stomper_tip', (0.5, 0.12, 0.08), rough=0.6),
    }


def build():
    root = S.root('stomper')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    mat = _materials()
    j = {'root': root, 'body': F.joint('body', root, (0, 0, HIP))}
    _hull(j, mat)
    flash = _weapons(j, mat)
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
             'body': (0, 0, (lh - rh) * 0.1)}
    elif name == 'act0':  # braced, the cannon levelled, the pods raised
        p = {'hip-1': (12, 0, 0), 'knee-1': (-22, 0, 0), 'hip1': (-8, 0, 0), 'knee1': (-18, 0, 0), 'drop': 0.1,
             'pods': (16, 0, 0)}
    elif name == 'act1':  # the recoil
        p = {'hip-1': (12, 0, 0), 'knee-1': (-28, 0, 0), 'hip1': (-8, 0, 0), 'knee1': (-24, 0, 0), 'drop': 0.14,
             'body': (5, 0, 0), 'gun': (6, 0, 0), 'pods': (16, 0, 0), 'fwd': -0.05}
    else:
        p = {'hip-1': (5, 0, 0), 'knee-1': (-10, 0, 0), 'hip1': (-4, 0, 0), 'knee1': (-10, 0, 0), 'drop': 0.05}
    _set(model['joints'], p)
    model['flash'].hide_render = name != 'act1'


# 96 px a cell like the rest of the army since doc 217 (112 before, doc 171): the biggest army sheet keeps the match
# inside the download budget; the game scales it up by its pxPerCell, a little softer at high zoom.
SHEETS = [{'name': 'stomper', 'dirs': 16, 'poses': POSES, 'ortho': 2.9, 'target': (0.4, 0.15, 0.55), 'mask': True,
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
