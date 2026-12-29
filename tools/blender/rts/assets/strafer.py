"""The ground-attack plane (doc 194, art doc 197): an original straight-winged single-seater — a slab-sided armoured
fuselage with a bubble canopy well forward, one engine buried in the tail with two side intakes, a single tall fin over
a straight tailplane, a nose cannon, four rocket pods under the wings and wingtip fences. It flies a circle while it
waits (flight-look.ts). Rendered once, camo-tinted, without ground; strafer_shadow is its shadow alone, lifted to the
flying height. Forward is +Y."""
import math

from kit import materials as M
from kit import paint as P
from kit import shapes as S

SET = 'army'
SCALE = 0.8
FLY = 1.175
WEAR = 1
R90 = math.radians(90)


def _fuselage(root, paint, metal, glass, stencil):
    parts = [
        S.box('fuselage', (0.24, 1.3, 0.22), (0, -0.05, 0.3), paint, root, bevel=0.05),
        S.prism('nose', [(0.58, 0.19), (0.9, 0.24), (0.94, 0.29), (0.9, 0.34), (0.58, 0.41)], 0.2, (0, 0, 0), paint,
                root, bevel=0.02),
        S.sphere('canopy', 0.11, (0, 0.38, 0.42), glass, root, scale=(0.9, 1.7, 0.75), seg=18),
        S.box('canopy_frame', (0.2, 0.03, 0.06), (0, 0.26, 0.43), metal, root, bevel=0.01),
        S.box('spine', (0.12, 0.6, 0.06), (0, -0.2, 0.42), paint, root, bevel=0.02),
        S.cyl('exhaust', 0.07, 0.16, (0, -0.74, 0.3), metal, root, rot=(R90, 0, 0), verts=16, r2=0.06),
        S.box('fin', (0.03, 0.3, 0.36), (0, -0.64, 0.56), paint, root, bevel=0.01, rot=(math.radians(-18), 0, 0)),
        S.box('tailplane', (0.62, 0.18, 0.025), (0, -0.66, 0.34), paint, root, bevel=0.006),
        S.cyl('cannon', 0.018, 0.22, (0.05, 0.98, 0.26), metal, root, rot=(R90, 0, 0), verts=8),
        S.box('cannon_fairing', (0.06, 0.16, 0.05), (0.05, 0.84, 0.25), metal, root, bevel=0.01),
    ]
    for side in (-1, 1):
        parts.append(S.box(f'intake{side}', (0.08, 0.22, 0.12), (side * 0.15, -0.2, 0.34), paint, root, bevel=0.025))
        parts.append(S.box(f'intake_mouth{side}', (0.06, 0.012, 0.09), (side * 0.15, -0.09, 0.34),
                           M.plain('intake_dark', (0.03, 0.03, 0.03)), root, bevel=0.0))
        parts.append(S.text(f'num{side}', '77', (side * 0.122, 0.12, 0.28), 0.07, stencil, root,
                            rot=(R90, 0, math.radians(90 * side))))
    return parts


def _wings(root, paint, metal):
    parts = []
    hole = M.plain('pod_holes', (0.03, 0.03, 0.03))
    for side in (-1, 1):
        parts.append(S.box(f'wing{side}', (0.78, 0.32, 0.035), (side * 0.5, 0.02, 0.27), paint, root, bevel=0.01,
                           rot=(0, side * math.radians(-4), 0)))
        parts.append(S.box(f'flap{side}', (0.5, 0.06, 0.02), (side * 0.45, -0.17, 0.27), metal, root, bevel=0.004))
        parts.append(S.box(f'fence{side}', (0.02, 0.3, 0.09), (side * 0.89, 0.02, 0.3), paint, root, bevel=0.006))
        for k, x in enumerate((0.34, 0.6)):
            parts.append(S.cyl(f'pod{side}{k}', 0.055, 0.32, (side * x, 0.08, 0.2), metal, root, rot=(R90, 0, 0),
                               verts=14))
            parts.append(S.cyl(f'pod_face{side}{k}', 0.053, 0.01, (side * x, 0.24, 0.2), hole, root, rot=(R90, 0, 0),
                               verts=14, bevel=0.0))
            parts.append(S.box(f'pylon{side}{k}', (0.02, 0.14, 0.05), (side * x, 0.06, 0.245), metal, root,
                               bevel=0.004))
    return parts


def build():
    root = S.root('strafer')
    root.scale = (SCALE, SCALE, SCALE)
    M.set_reference(root)
    paint = P.unit_paint('strafer_paint', WEAR)
    metal, glass = M.gun_metal(), M.glass()
    stencil = M.plain('stencil', (0.78, 0.74, 0.62), rough=0.8)
    return {'root': root, 'hull': _fuselage(root, paint, metal, glass, stencil) + _wings(root, paint, metal)}


SHEETS = [
    {'name': 'strafer', 'dirs': 16, 'ortho': 2.6, 'target': (0.0, -0.1, 0.3), 'catcher': False, 'mask': True,
     'preview_angle': 35.0, 'px': 96},
    {'name': 'strafer_shadow', 'dirs': 16, 'ortho': 3.8, 'target': (1.1, 0.3, 0.0), 'shadow_only': True, 'lift': FLY,
     'samples': 32, 'once': True, 'px': 96},
]
