"""The steppe's plants (doc 266), `steppe/plants`: fourteen clumps of tall grass for the map's green (steppe_grass.py), what a
fire leaves of them, and the small growth of the open (steppe_small.py). One frame each, 96 px a cell."""
from assets import steppe_grass, steppe_small
from kit import shapes as S

SET = 'steppe'


def build():
    return {'root': S.root('plants'), 'hull': []}


ITEMS = [*steppe_grass.ITEMS, *steppe_small.ITEMS]
SHEETS = [{'name': 'plants', 'items': ITEMS, 'px': 96, 'q': 74, 'alpha_q': 60}]
