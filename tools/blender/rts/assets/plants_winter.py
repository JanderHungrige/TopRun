"""The winter's plants (doc 273), `winter/plants`: twelve young spruces for the map's green (winter_spruce.py), what a fire
leaves of them, and the small growth of the open (winter_small.py). One frame each, 96 px a cell."""
from assets import winter_small, winter_spruce
from kit import shapes as S

SET = 'winter'


def build():
    return {'root': S.root('plants'), 'hull': []}


ITEMS = [*winter_spruce.YOUNG, *winter_small.ITEMS]
SHEETS = [{'name': 'plants', 'items': ITEMS, 'px': 96, 'q': 74, 'alpha_q': 60}]
