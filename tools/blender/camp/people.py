"""The army's own vehicles and people in the camp picture (doc 220): the very models the game's units are rendered from
(tools/blender/rts/assets), in the desert's colours."""
import importlib
import math

import ground as G
import mats
from kit import crew as C
from kit import figure as F
from kit import materials as M
from kit import paint as P

CELL = 3.4  # metres to one cell of the RTS models
SAND = (0.5, 0.36, 0.19)

STAND = {'shoulder1': (6, 0, 8), 'elbow1': (12, 0, 0), 'shoulder-1': (6, 0, -8), 'elbow-1': (14, 0, 0)}
LEAN = {**STAND, 'chest': (-20, 0, 0), 'head': (-10, 0, 0), 'shoulder1': (52, 0, 6), 'elbow1': (6, 0, 0), 'shoulder-1': (46, 0, -10), 'elbow-1': (14, 0, 0)}
POINT = {**STAND, 'chest': (-10, 0, 8), 'head': (-14, 0, 0), 'shoulder1': (66, 0, 6), 'elbow1': (6, 0, 0)}
STIR = {**STAND, 'chest': (-8, 0, 0), 'head': (-18, 0, 0), 'shoulder1': (58, 0, -6), 'elbow1': (44, 0, 0)}


def _place(root, x, y, turn, s=CELL, z=0.0):
    root.location = (x, y, float(G.height(x, y)) + z)
    root.rotation_euler.z = math.radians(turn)
    root.scale = tuple(c * s for c in root.scale)


def vehicles():
    """A tank under its net and a buggy on the street, painted in sand instead of the game's neutral grey."""
    plain = P.unit_paint
    P.unit_paint = lambda name, level, panels=True, base=None: plain(name, level, panels, SAND)
    try:
        tank = importlib.import_module('assets.tank_light').build(1)
        _place(tank['root'], 10.6, 18.2, 148)
        tank['turret_root'].rotation_euler.z = math.radians(14)
        M.set_reference(None)
        buggy = importlib.import_module('assets.buggy').build()
        _place(buggy['root'], -3.5, 16.0, 208)
        M.set_reference(None)
    finally:
        P.unit_paint = plain


CREW = [  # x, y, turn (0 = back to the camera), pose, metres above the ground
    (2.65, 9.1, 195, LEAN, 0), (4.85, 8.75, 150, POINT, 0), (-7.1, 10.2, 20, STIR, 0),
    (-1.9, 16.6, 6, C.SEATED, -0.34), (-1.05, 16.6, -4, C.SEATED, -0.34), (1.2, 16.6, -8, C.SEATED, -0.34),
    (-5.2, 13.4, 165, F.walk(0), 0), (-9.3, 30.6, 170, STAND, 6.45), (-5.6, 24.5, 20, F.walk(2), 0),
]


def crew():
    suits = {'crew_armour': mats.flat('vest', (0.24, 0.21, 0.1), noise=0.3), 'crew_cloth': mats.flat('fatigues', (0.42, 0.33, 0.17), noise=0.25)}
    for n, (x, y, turn, pose, up) in enumerate(CREW):
        parts = C.soldier(None, f'crew{n}', (0, 0, 0), pose)
        for slot in (slot for o in parts for slot in o.material_slots):
            slot.material = suits.get(slot.material.name.split('.')[0], slot.material)
        root = parts[0]
        while root.parent is not None:
            root = root.parent
        _place(root, x, y, turn, z=up)
        M.set_reference(None)
