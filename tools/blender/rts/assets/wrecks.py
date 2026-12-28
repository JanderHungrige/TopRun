"""Wrecks and scrap heaps (docs 157, 159): four heaps of old scrap, two kinds of building rubble, and the burnt-out
wrecks of the tank, the artillery, the gunship and the scrap walker in 8 directions (`tank_0` … `tank_7`, 0 facing
north, then clockwise), sunk a little and tilted where they died. Map art: both enemy families' matches have them."""
import importlib
import math
import random

import bpy

from kit import build as B
from kit import materials as M
from kit import scene as SC
from kit import scrap as W
from kit import shapes as S

SET = 'desert'
DIRS = 8
LOOKS = {'tank': ('tank_light', 2.3, 0.15), 'artillery': ('artillery', 2.5, 0.15), 'gunship': ('gunship', 2.6, 0.15),
         'walker': ('walker', 2.4, 0.2)}


def _burn():
    """Every part of the model in scorched metal; lamps and muzzle flashes go out."""
    burnt = M.burnt()
    for obj in bpy.data.objects:
        if obj.type == 'FONT':  # stencilled numbers burn off
            obj.hide_render = True
        if obj.type != 'MESH' or obj.name in SC.KEEP:
            continue
        if 'flash' in obj.name or 'rotor' in obj.name or 'blade' in obj.name:
            obj.hide_render = True
        obj.data.materials.clear()
        obj.data.materials.append(burnt)


def _collapse(mod, model):
    if hasattr(mod, '_set'):  # the walker folds over its legs
        mod._set(model['joints'], {'hip-1': (74, 0, 0), 'knee-1': (-140, 0, 0), 'hip1': (60, 0, 8), 'knee1': (-130, 0, 0),
                                   'body': (16, 0, 10), 'gun': (30, 0, 0), 'drop': 0.92})
    turret = bpy.data.objects.get('turret')
    if turret is not None:
        turret.rotation_euler.z = 0.7


def _vehicle(look, d):
    module, ortho, z = LOOKS[look]

    def run():
        M.set_reference(None)
        mod = importlib.import_module(f'assets.{module}')
        model = mod.build(4) if hasattr(mod, 'LEVELS') else mod.build()
        _collapse(mod, model)
        _burn()
        rnd = random.Random(d * 7 + len(look))
        root = model['root']
        root.rotation_euler = (rnd.uniform(-0.06, 0.06), rnd.uniform(-0.12, 0.12) + (0.25 if look == 'gunship' else 0),
                               -d * 2 * math.pi / DIRS)
        root.location.z = -0.03
        return (0.0, 0.0, z), ortho
    return run


def _heap(seed):
    def run():
        r = S.root('heap')
        M.set_reference(r)
        mat = W.materials()
        W.junk(r, 'scrap', (0, 0), 0.45, 26, mat, seed=seed)
        rnd = random.Random(seed)
        S.cyl('wheel', 0.14, 0.08, (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0.14), M.rubber(), r,
              rot=(1.2, 0.3, rnd.uniform(0, 3)), verts=16)
        S.box('sheet', (0.4, 0.04, 0.3), (rnd.uniform(-0.2, 0.2), 0.3, 0.16), mat['rust'], r, rot=(0.4, 0.2, 0.5))
        S.cyl('tube', 0.05, 0.6, (-0.2, 0.0, 0.1), mat['metal'], r, rot=(1.4, 0, rnd.uniform(0, 3)), verts=10)
        return (0.0, 0.0, 0.1), 1.5
    return run


def _rubble(seed):
    def run():
        r = S.root('rubble')
        M.set_reference(r)
        B.rubble(r, 1.6, B.materials(), random.Random(seed), n=34)
        return (0.0, 0.0, 0.08), 2.0
    return run


ITEMS = ([(f'heap{k}', _heap(k + 3)) for k in range(4)] + [(f'rubble{k}', _rubble(k + 11)) for k in range(2)]
         + [(f'{look}_{d}', _vehicle(look, d)) for look in LOOKS for d in range(DIRS)])
SHEETS = [{'name': 'wrecks', 'items': ITEMS, 'samples': 40}]
