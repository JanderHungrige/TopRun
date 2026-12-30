"""The camp's clutter as sprites (doc 239): each piece alone, for the details that gather where buildings stand together.
One items sheet; the names are read by src/data/rts/camp-clutter.ts."""
import random

from kit import camp as C
from kit import camp_life as L
from kit import materials as M
from kit import shapes as S

SET = 'army'

# name: (piece, turn, size of the picture in cells, options)
ITEMS = {
    'crate': (C.crate, 0.3, 0.7, {}), 'crate2': (C.crate, -0.5, 0.7, {'mat': 'wood'}), 'crates': (C.crates, 0.25, 1.2, {}),
    'crates2': (C.crates, -0.4, 1.2, {'n': 5}), 'shells': (C.crate_open, 0.35, 0.9, {}), 'parcels': (C.parcels, 0.2, 0.8, {}),
    'container': (C.container, 0.12, 1.6, {}), 'container2': (C.container, -0.16, 1.6, {'mat': 'sand', 'open_door': True}),
    'container3': (C.container, 1.2, 1.6, {'mat': 'rust'}),
    'drum': (C.drum, 0.0, 0.7, {}), 'drum2': (C.drum, 0.4, 0.8, {'mat': 'rust', 'lying': True}), 'drums': (C.drums, 0.2, 1.1, {}),
    'drums2': (C.drums, 2.4, 1.1, {'n': 3}), 'jerrycans': (C.jerrycans, 0.3, 0.8, {}), 'reel': (C.cable_drum, 0.0, 0.8, {}),
    'reel2': (C.cable_drum, 0.7, 0.9, {'lying': False}), 'tyres': (C.tyres, 0.3, 0.9, {}), 'bottles': (C.bottles, -0.2, 0.9, {}),
    'water': (C.water_butt, 0.2, 1.1, {}), 'sacks': (C.sacks, 0.25, 0.9, {}), 'tarp': (C.tarp_load, -0.2, 1.0, {}),
    'tarp2': (C.tarp_load, 0.5, 1.0, {'mat': 'tarp2'}), 'planks': (C.planks, 0.15, 0.9, {}), 'timber': (L.timber, -0.3, 1.1, {}),
    'pipes': (L.pipes, 0.35, 1.2, {}), 'scrap': (L.scrap, 0.0, 0.9, {}), 'tent': (L.tent, 0.25, 1.5, {}),
    'tent2': (L.tent, -0.3, 1.5, {'mat': 'tarp'}), 'awning': (L.awning, 0.1, 1.5, {}), 'washing': (L.washing, 0.2, 1.2, {}),
    'bench': (L.bench, -0.15, 0.9, {}), 'table': (L.table, 0.3, 0.9, {}), 'fire': (L.fire, 0.0, 0.9, {}),
    'lamp': (L.lamp_post, 0.3, 1.2, {}), 'signpost': (L.signpost, 0.0, 1.0, {}), 'plant': (L.plant, 0.0, 0.5, {}),
    'ball': (L.football, 0.0, 0.4, {}), 'barrow': (L.barrow, 0.6, 0.9, {}), 'tools': (L.tools, 0.2, 0.9, {}),
}


def _item(name):
    fn, turn, ortho, kw = ITEMS[name]

    def run():
        r = S.root(name)
        r.rotation_euler.z = 3.14159 + turn  # pieces face +y; the camera looks north
        M.set_reference(r)
        fn(r, C.materials(), random.Random(name), **kw)
        return (0.0, 0.0, ortho * 0.14), ortho
    return run


SHEETS = [{'name': 'clutter', 'grow': 0.35, 'east': 0.12, 'samples': 64, 'items': [(n, _item(n)) for n in ITEMS]}]
