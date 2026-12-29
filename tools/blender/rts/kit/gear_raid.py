"""What the commando team carries (doc 197): a long suppressed carbine, a satchel charge with a coil of detonating
cord, a fighting knife, and a knitted watch cap with night goggles pushed up on it in place of the helmet. In metres,
hung on the figure's joints (kit/figure.py)."""
import math

import bpy

from kit import figure as F
from kit import shapes as S

R90 = math.radians(90)


def suppressed_carbine(j, mat, glint):
    """A short carbine along +Y with a long can on the muzzle; its grip at the 'gun' joint (a child of the chest)."""
    gun = j['gun'] = F.joint('gun', j['chest'], (0.08, 0.22, 0.12))
    S.box('receiver', (0.065, 0.34, 0.1), (0, 0.0, 0.03), mat['metal'], gun, bevel=0.01)
    S.box('stock', (0.05, 0.16, 0.09), (0, -0.24, 0.02), mat['metal'], gun, bevel=0.012)
    S.box('cheek', (0.06, 0.08, 0.03), (0, -0.2, 0.08), mat['web'], gun, bevel=0.01)
    S.box('rail', (0.07, 0.2, 0.07), (0, 0.24, 0.04), mat['web'], gun, bevel=0.012)
    S.cyl('can', 0.03, 0.3, (0, 0.48, 0.05), mat['metal'], gun, rot=(R90, 0, 0), verts=12)
    S.box('mag', (0.038, 0.06, 0.14), (0, -0.04, -0.08), mat['metal'], gun, bevel=0.008)
    S.box('grip', (0.04, 0.05, 0.1), (0, 0.08, -0.06), mat['metal'], gun, bevel=0.008)
    S.box('sight', (0.035, 0.09, 0.05), (0, 0.04, 0.11), mat['metal'], gun, bevel=0.008)
    S.box('lens', (0.025, 0.008, 0.025), (0, 0.087, 0.115), glint, gun, bevel=0.004)


def satchel(j, mat, canvas, cord):
    """The satchel charge on the left hip, its strap across the chest, and the cord coiled on the bag."""
    pelvis, chest = j['pelvis'], j['chest']
    S.box('satchel', (0.12, 0.26, 0.2), (-0.21, -0.05, -0.02), canvas, pelvis, bevel=0.03)
    S.box('flap', (0.125, 0.2, 0.06), (-0.215, -0.05, 0.08), canvas, pelvis, bevel=0.02)
    for y in (-0.12, 0.02):
        S.box(f'buckle{y}', (0.01, 0.025, 0.08), (-0.275, y, 0.04), mat['metal'], pelvis, bevel=0.003)
    S.pipe('strap', [(-0.2, 0.06, 0.1), (-0.1, 0.16, 0.3), (0.12, 0.15, 0.48), (0.2, 0.0, 0.5)], 0.016, mat['web'], chest)
    coil = bpy.data.objects.new('cord_coil', None)
    bpy.context.scene.collection.objects.link(coil)
    coil.parent = pelvis
    pts = [(-0.285, -0.05 + 0.07 * math.cos(a * 0.5), -0.02 + 0.07 * math.sin(a * 0.5)) for a in range(14)]
    S.pipe('cord', pts, 0.009, cord, pelvis)


def knife(j, mat):
    """A fighting knife upside down on the chest rig."""
    chest = j['chest']
    S.box('sheath', (0.045, 0.03, 0.18), (0.13, 0.15, 0.3), mat['web'], chest, bevel=0.01, rot=(0, math.radians(20), 0))
    S.box('handle', (0.03, 0.03, 0.08), (0.155, 0.15, 0.2), mat['boot'], chest, bevel=0.008, rot=(0, math.radians(20), 0))


def watch_cap(j, mat, cap):
    """Takes the helmet and its brim off and puts a knitted cap on, the goggles pushed up on its front."""
    for name in ('helmet', 'brim', 'nape'):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            bpy.data.objects.remove(obj, do_unlink=True)
    head = j['head']
    S.sphere('cap', 0.15, (0, -0.01, 0.1), cap, head, scale=(1.0, 1.08, 0.82), seg=16)
    S.cyl('cap_fold', 0.155, 0.05, (0, -0.01, 0.08), cap, head, verts=18)
    S.box('goggle_band', (0.3, 0.03, 0.035), (0, 0.0, 0.17), mat['web'], head, bevel=0.01)
    for side in (-1, 1):
        S.cyl(f'goggle{side}', 0.032, 0.07, (side * 0.045, 0.14, 0.2), mat['metal'], head, rot=(math.radians(60), 0, 0),
              verts=10)
