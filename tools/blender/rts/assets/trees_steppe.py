"""The steppe's trees (doc 266), `steppe/trees`: the windbreaks a farmer planted and nobody cuts any more. One frame each,
anchored on the ground under the trunk, 96 px a cell."""
from assets import steppe_thorns, steppe_trees
from kit import shapes as S

SET = 'steppe'


def build():
    return {'root': S.root('trees'), 'hull': []}


ITEMS = [*steppe_trees.ITEMS, *steppe_thorns.ITEMS]
SHEETS = [{'name': 'trees', 'items': ITEMS, 'px': 96, 'q': 72, 'alpha_q': 60}]
