"""The steppe's prop sheet (doc 266), `steppe/props` with its shadow sheet: the granite formations under the desert's frame
names (rocks_steppe.py) and what the farmers left behind (ruins_steppe*.py). One frame each, anchored on the ground
at the area's middle, 96 px a cell; seventeen
large pictures, so at a lower quality than the small sheets."""
from assets import rocks_steppe, ruins_steppe, ruins_steppe_iron, ruins_steppe_wheels
from kit import shapes as S

SET = 'steppe'


def build():
    return {'root': S.root('props'), 'hull': []}


ITEMS = [*rocks_steppe.ITEMS, *ruins_steppe.ITEMS, *ruins_steppe_iron.ITEMS, *ruins_steppe_wheels.ITEMS]
SHEETS = [{'name': 'props', 'items': ITEMS, 'px': 96, 'q': 64, 'alpha_q': 60}]
