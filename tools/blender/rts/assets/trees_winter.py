"""The winter's trees (doc 273), `winter/trees`: spruces under their snow, pines, bare birches in rime, larches, and what the
frost has broken. One frame each, anchored on the ground under the trunk, 96 px a cell."""
from assets import winter_spruce, winter_trees
from kit import shapes as S

SET = 'winter'


def build():
    return {'root': S.root('trees'), 'hull': []}


ITEMS = [*winter_spruce.TALL, *winter_trees.ITEMS]
SHEETS = [{'name': 'trees', 'items': ITEMS, 'px': 96, 'q': 72, 'alpha_q': 60}]
