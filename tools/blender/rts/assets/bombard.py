"""The bombard beetle (doc 150): a broad, low beetle with a pulsing mortar sac caged in chitin ribs on its back and a
spout that lobs acid. Legs braced wide. The detail pass (kit/hive_wear, doc 219): chitin scutes along the
carapace's flanks, a pore and a short vein either side, pale scratches on the head, a ring of bone barbs round the
spout's lip and acid drool from it. 16 directions × 7 poses."""
import math

from kit import creature as C
from kit import figure as F
from kit import hive_wear as H
from kit import shapes as S

SET = 'hive'
POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1']
SCALE = 1.0
BODY_Z = 0.26


def _mortar(j, mat):
    sac = j['sac'] = F.joint('sac', j['body'], (0, -0.08, 0.2))
    S.sphere('sac', 0.24, (0, 0, 0.06), mat['glow'], sac, scale=(1.0, 1.1, 0.95), seg=18)
    for k in range(5):
        a = math.radians(-60 + k * 30)
        pts = [(math.sin(a) * 0.26 * math.cos(t), math.sin(t) * 0.3, 0.06 + math.cos(a) * 0.26 * math.cos(t) * 0.95)
               for t in (math.radians(v) for v in range(-80, 81, 20))]
        S.pipe(f'rib{k}', pts, 0.018, mat['shell'], sac)
    spout = j['spout'] = F.joint('spout', j['body'], (0, 0.16, 0.24))
    C.cone('spout', (0, 0, 0), (0, 0.12, 0.2), 0.08, 0.055, mat['shell'], spout)
    S.cyl('lip', 0.06, 0.03, (0, 0.12, 0.2), mat['bone'], spout, rot=(-0.55, 0, 0), verts=12)
    S.sphere('muzzle', 0.04, (0, 0.12, 0.21), mat['glow'], spout, seg=10)


CARAPACE = ((0, -0.05, 0.0), (0.345, 0.375, 0.165))  # the carapace's centre and radii
LIP = (0.0, 0.12, 0.2)  # the spout's lip, and its axis and cross axis (the lip is turned -0.55 about X)
AXIS, ACROSS = (0.0, math.sin(0.55), math.cos(0.55)), (0.0, math.cos(0.55), -math.sin(0.55))


def _top(u, v, lift=0.0):
    (cx, cy, cz), (a, b, c) = CARAPACE
    return cx + u, cy + v, cz + c * math.sqrt(max(0.0, 1 - (u / a) ** 2 - (v / b) ** 2)) + lift


def _detail(j, mat):
    body = j['body']
    H.scutes('scute', body, mat, [(*_top(s * 0.28, v, -0.02), s * 0.4) for s in (-1, 1) for v in (0.12, -0.18)],
             size=0.06, flat=0.45)
    H.pores('pore', body, mat, [_top(s * 0.3, -0.03, -0.004) for s in (-1, 1)], r=0.022)
    H.veins('vein', body, mat, [[_top(s * (0.2 + 0.012 * math.sin(k * 1.4)), -0.1 - k * 0.035, -0.004)
                                 for k in range(5)] for s in (-1, 1)], r=0.008)
    H.scars('scar', j['head'], mat, [(-0.05, 0.05, 0.085, 0.5), (0.06, 0.02, 0.084, -0.4)], length=0.06)
    for k, (cx, cy, _) in enumerate(H.ring_of(5, 0.06, 0.0, start=math.pi / 2)):  # barbs round the spout's lip
        base = tuple(p + cx * e1 + cy * e2 for p, e1, e2 in zip(LIP, (1.0, 0.0, 0.0), ACROSS))
        lean = tuple(a + 0.8 * (cx * e1 + cy * e2) / 0.06 for a, e1, e2 in zip(AXIS, (1.0, 0.0, 0.0), ACROSS))
        H.barbs(f'lip_barb{k}', j['spout'], mat, base, (0, 0, 0), 1, length=0.05, lean=lean)
    H.drool('drool', j['spout'], mat, (0.0, 0.155, 0.17), n=2, length=0.04)


def build():
    j, mat = C.start('bombard', SCALE, BODY_Z, base=(0.17, 0.035, 0.03))
    body = j['body']
    C.shell('carapace', 0.3, (0, -0.05, 0.0), mat['shell'], body, scale=(1.15, 1.25, 0.55), bumps=0.03)
    C.shell('belly', 0.26, (0, -0.05, -0.06), mat['flesh'], body, scale=(1.05, 1.2, 0.45), bumps=0.0)
    head = j['head'] = F.joint('head', body, (0, 0.36, -0.02))
    C.shell('head', 0.12, (0, 0.04, 0), mat['shell'], head, scale=(1.3, 0.9, 0.7), bumps=0.015)
    C.eyes(head, mat, [(-0.08, 0.12, 0.03), (0.08, 0.12, 0.03)], r=0.022)
    _mortar(j, mat)
    C.legs6(j, body, 0.26, (0.2, -0.05, -0.3), -BODY_Z, 0.3, 0.035, (mat['limb'], mat['limb']), knee_up=0.14)
    _detail(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


def pose(model, name):
    if name.startswith('walk'):
        f = int(name[4])
        p = C.walk(f, {'body@': (0, 0, BODY_Z + 0.012 * (f % 2)), 'sac%': 1.0 + 0.03 * (f % 2)}, swing=18)
    elif name == 'act0':  # the sac swollen, the spout raised
        p = {'sac%': 1.14, 'spout': (-12, 0, 0), 'body@': (0, 0, BODY_Z - 0.02)}
    elif name == 'act1':  # the lob: the sac squeezed, the spout kicked back
        p = {'sac%': 0.86, 'spout': (-26, 0, 0), 'body': (-5, 0, 0), 'body@': (0, -0.03, BODY_Z)}
    else:
        p = {'body@': (0, 0, BODY_Z)}
    C.apply(model['joints'], p)


# Lossy alpha: the baked shadow in it packs a third smaller, no visible change (doc 182, the wave 12 budget).
SHEETS = [{'name': 'bombard', 'alpha_q': 70, 'dirs': 16, 'poses': POSES, 'ortho': 1.8, 'target': (0.35, 0.12, 0.25),
           'samples': 48, 'preview_angle': 35.0, 'px': 96}]
