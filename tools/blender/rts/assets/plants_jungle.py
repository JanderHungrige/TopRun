"""The jungle's plants below the trees (doc 242), `jungle/plants`: fourteen bushes for the green (props_jungle.py's first
four among them), the small growth, and what stands where green has burnt. One frame each, 96 px a cell."""
from assets import jungle_brush, jungle_small
from assets import props_jungle as J
from kit import shapes as S

SET = 'jungle'


def build():
    return {'root': S.root('plants'), 'hull': []}


ITEMS = [*J.BUSHES, *jungle_brush.ITEMS, *jungle_small.ITEMS]
SHEETS = [{'name': 'plants', 'items': ITEMS, 'px': 96, 'q': 82, 'alpha_q': 80}]
