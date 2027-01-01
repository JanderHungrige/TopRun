"""The winter's prop sheet (doc 273), `winter/props` with its shadow sheet: the slate formations under the desert's frame names
(rocks_winter.py) and what the research winter left behind (ruins_winter*.py). One frame each, anchored on the ground at
the area's middle, 96 px a cell."""
from assets import rocks_winter, ruins_winter, ruins_winter_iron
from kit import shapes as S

SET = 'winter'


def build():
    return {'root': S.root('props'), 'hull': []}


ITEMS = [*rocks_winter.ITEMS, *ruins_winter.ITEMS, *ruins_winter_iron.ITEMS]
SHEETS = [{'name': 'props', 'items': ITEMS, 'px': 96, 'q': 66, 'alpha_q': 60}]
