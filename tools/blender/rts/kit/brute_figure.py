"""The Warpacks' brute figure (doc 159): the soldier's joints and poses (kit/figure.py) with Warpack proportions —
shoulders half again as broad, big hands and feet, a forward hunch, a heavy head low between the shoulders.
Ash-grey-brown scarred skin, scrap armour of dark iron with bone-white paint marks, rust only as an accent; no green,
no tusks. The joints have the soldier's names, so figure.apply and figure.down pose it; `walk` swings the arms wide
of the big body. Modelled in metres like the soldier and scaled into cells by the unit."""
from kit import figure as F
from kit import materials as M
from kit import paint as P
from kit import shapes as S

SCALE = 0.34
UPPER = 0.32
FORE = 0.3
HUNCH = {'chest': (-16, 0, 0), 'head': (12, 0, 0)}  # negative X leans the chest forward; the head looks up again


def skin(name='w_skin', base=(0.27, 0.205, 0.155)):
    """Ash-grey-brown hide, mottled, with pale wiggly scars and a little sheen."""
    t = M.Tree(name)
    mottle = t.ramp(t.noise(5.0, 5.0, 0.6), 'Fac', [(0.3, (0, 0, 0, 1)), (0.7, (1, 1, 1, 1))])
    col = t.mix(t.rgb(base), 'Color', t.rgb(tuple(c * 0.72 for c in base)), 'Color', mottle, 'Color')
    wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    wave.inputs['Scale'].default_value = 2.2
    wave.inputs['Distortion'].default_value = 6.0
    t.link(t.coords(), 'Object', wave, 'Vector')
    scars = t.ramp(wave, 'Fac', [(0.0, (1, 1, 1, 1)), (0.022, (0, 0, 0, 1))])
    col = t.mix(col, 'Result', t.rgb((0.4, 0.32, 0.27)), 'Color', scars, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.6
    t.bsdf.inputs['Subsurface Weight'].default_value = 0.12
    bump = t.node('ShaderNodeBump', Strength=0.35, Distance=0.02)
    t.link(t.noise(22.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def materials():
    return {
        'skin': skin(),
        'iron': P.worn_paint('w_iron', (0.085, 0.08, 0.075), wear=0.75, rust=0.5, dust=0.55, panels=False),
        'bone': M.plain('w_bone', (0.78, 0.74, 0.62), rough=0.75, noise=0.25),
        'hide': M.plain('w_hide', (0.12, 0.08, 0.055), rough=0.85, noise=0.3),
        'rag': M.plain('w_rag', (0.23, 0.2, 0.16), rough=0.95, noise=0.35),
        'rust': M.plain('w_rust', (0.32, 0.13, 0.05), rough=0.9, noise=0.4),
        'metal': M.gun_metal(),
        'eye': M.light('w_eye', (1.0, 0.5, 0.12), 2.5),
        'glow': M.light('w_glow', (1.0, 0.42, 0.06), 9.0),
        'dark': M.plain('w_dark', (0.03, 0.025, 0.02), rough=0.9),
    }


def _torso(j, mat):
    pelvis, chest = j['pelvis'], j['chest']
    S.box('hips', (0.44, 0.3, 0.2), (0, 0, 0.02), mat['hide'], pelvis, bevel=0.06)
    S.cyl('belt', 0.235, 0.07, (0, 0, 0.09), mat['iron'], pelvis, verts=16)
    S.box('loin', (0.24, 0.03, 0.3), (0, 0.16, -0.12), mat['rag'], pelvis, bevel=0.01)
    S.cyl('waist', 0.2, 0.28, (0, 0, 0.15), mat['skin'], chest, verts=16)
    S.sphere('belly', 0.21, (0, 0.06, 0.16), mat['skin'], chest, scale=(1.1, 0.95, 0.9), seg=16)
    S.sphere('torso', 0.3, (0, 0.0, 0.36), mat['skin'], chest, scale=(1.3, 0.85, 0.95), seg=20)
    S.frustum('hump', (0.5, 0.18), (0.36, 0.12), 0.2, 0.56, (0, -0.2, 0), mat['iron'], chest, bevel=0.03)
    S.box('strap', (0.1, 0.5, 0.05), (0.05, 0.02, 0.38), mat['hide'], chest, rot=(0.0, 0.75, 0.0), bevel=0.01)
    for k in range(3):  # the family's three slash marks, painted bone-white on the chest
        S.box(f'slash{k}', (0.03, 0.012, 0.16), (-0.13 + k * 0.06, 0.255, 0.4), mat['bone'], chest,
              rot=(0.0, 0.35, 0.0), bevel=0.0)


def _head(j, mat):
    head = j['head'] = F.joint('head', j['chest'], (0.0, 0.08, 0.56))
    S.cyl('neck', 0.13, 0.14, (0, 0, -0.04), mat['skin'], head, verts=12)
    S.sphere('skull', 0.15, (0, 0.02, 0.1), mat['skin'], head, scale=(1.05, 1.1, 0.95), seg=16)
    S.box('brow', (0.27, 0.09, 0.06), (0, 0.13, 0.15), mat['skin'], head, bevel=0.03)
    S.box('jaw', (0.26, 0.17, 0.11), (0, 0.09, 0.0), mat['skin'], head, bevel=0.045)
    S.box('paint', (0.25, 0.012, 0.035), (0, 0.172, 0.105), mat['bone'], head, bevel=0.0)
    for side in (-1, 1):
        S.sphere(f'eye{side}', 0.019, (side * 0.06, 0.17, 0.11), mat['eye'], head, seg=8)


def _leg(j, side, mat):
    hip = j[f'hip{side}'] = F.joint(f'hip{side}', j['pelvis'], (side * 0.14, 0.0, -0.03))
    S.cyl(f'thigh{side}', 0.13, F.THIGH, (0, 0, -F.THIGH / 2), mat['skin'], hip, r2=0.11, verts=12)
    knee = j[f'knee{side}'] = F.joint(f'knee{side}', hip, (0, 0, -F.THIGH))
    S.cyl(f'shin{side}', 0.11, F.SHIN, (0, 0, -F.SHIN / 2), mat['skin'], knee, r2=0.09, verts=12)
    S.box(f'kneeplate{side}', (0.17, 0.08, 0.18), (0, 0.09, -0.03), mat['iron'], knee, bevel=0.035)
    S.cyl(f'wrap{side}', 0.105, 0.14, (0, 0, -F.SHIN + 0.12), mat['rag'], knee, verts=12)
    ankle = j[f'ankle{side}'] = F.joint(f'ankle{side}', knee, (0, 0, -F.SHIN))
    S.box(f'foot{side}', (0.2, 0.36, 0.13), (0, 0.06, -0.03), mat['hide'], ankle, bevel=0.05)


def _arm(j, side, mat):
    sh = j[f'shoulder{side}'] = F.joint(f'shoulder{side}', j['chest'], (side * 0.36, 0.0, 0.44))
    S.sphere(f'delt{side}', 0.14, (side * 0.02, 0.0, -0.02), mat['skin'], sh, seg=14)
    S.cyl(f'upper{side}', 0.1, UPPER, (0, 0, -UPPER / 2), mat['skin'], sh, r2=0.09, verts=12)
    el = j[f'elbow{side}'] = F.joint(f'elbow{side}', sh, (0, 0, -UPPER))
    S.cyl(f'fore{side}', 0.095, FORE, (0, 0, -FORE / 2), mat['skin'], el, r2=0.085, verts=12)
    S.cyl(f'bracer{side}', 0.105, 0.13, (0, 0, -FORE + 0.09), mat['iron'], el, verts=12)
    hand = j[f'hand{side}'] = F.joint(f'hand{side}', el, (0, 0, -FORE))
    S.box(f'fist{side}', (0.15, 0.16, 0.17), (0, 0.02, -0.06), mat['skin'], hand, bevel=0.05)


def pauldron(j, side, mat, size=1.0):
    """A shoulder plate of scrap with bone-white stripes."""
    sh = j[f'shoulder{side}']
    S.sphere(f'plate{side}', 0.17 * size, (side * 0.03, 0.0, 0.03), mat['iron'], sh, scale=(1.2, 1.15, 0.62), seg=14)
    for k in range(2):
        S.box(f'stripe{side}{k}', (0.03, 0.2 * size, 0.012), (side * (0.0 + k * 0.07), 0.0, 0.13 * size),
              mat['bone'], sh, bevel=0.0)


def build(name, scale=SCALE):
    """The figure's root (scaled into cells), its joints by name and its materials."""
    root = S.root(name)
    root.scale = (scale, scale, scale)
    M.set_reference(root)
    mat = materials()
    j = {'root': root}
    j['pelvis'] = F.joint('pelvis', root, (0.0, 0.0, F.HIP_Z))
    j['chest'] = F.joint('chest', j['pelvis'], (0.0, 0.0, 0.1))
    _torso(j, mat)
    _head(j, mat)
    for side in (-1, 1):
        _leg(j, side, mat)
        _arm(j, side, mat)
    return j, mat


def stance(extra=None):
    """Feet apart, knees soft, arms hanging clear of the body, hunched."""
    p = {**HUNCH, 'hip-1': (2, 6, 0), 'hip1': (-2, -6, 0), 'knee-1': (-10, 0, 0), 'knee1': (-10, 0, 0),
         'shoulder-1': (6, 14, 0), 'shoulder1': (6, -14, 0), 'elbow-1': (16, 0, 0), 'elbow1': (16, 0, 0), 'drop': 0.04}
    p.update(extra or {})
    return p


def walk(frame, base=None):
    """A heavy stride: the soldier's legs, the arms swinging wide unless the base holds them."""
    base = dict(base or HUNCH)
    p = F.walk(frame, base, swing=False)
    lh, _, rh, _, _ = F.STRIDE[frame]
    p.setdefault('shoulder-1', (-lh * 0.7, 14, 0))
    p.setdefault('shoulder1', (-rh * 0.7, -14, 0))
    p.setdefault('elbow-1', (24, 0, 0))
    p.setdefault('elbow1', (24, 0, 0))
    return p
