"""The jungle's thirty trees (doc 242), `jungle/trees`: ten giants for the map's groves, eleven of the middle storey, nine
young and low ones for the deep green. One frame each, anchored on the ground under the trunk, 96 px a cell."""
from assets import jungle_giants, jungle_mids, jungle_smalls
from assets import jungle_trees as T
from kit import shapes as S

SET = 'jungle'


def build():
    return {'root': S.root('trees'), 'hull': []}


ITEMS = [('tree_a', T.tree_a), ('tree_b', T.tree_b), ('tree_c', T.tree_c), *jungle_giants.ITEMS, *jungle_mids.ITEMS, *jungle_smalls.ITEMS]
SHEETS = [{'name': 'trees', 'items': ITEMS, 'px': 96, 'q': 82, 'alpha_q': 80}]
