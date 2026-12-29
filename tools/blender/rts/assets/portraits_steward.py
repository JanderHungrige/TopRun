"""The Stewards' portraits (docs 166, 207): every unit kind close up, for the match panel."""
from kit import portraits as PT

SET = 'steward'
SHEETS = [PT.sheet('steward_portraits', [
    ('gleaner', 'gleaner', 2.6, 0.28), ('lancer', 'lancer', 1.5, 0.55), ('seer', 'seer', 1.5, 0.6),
    ('caller', 'caller', 1.25, 0.65), ('skimmer', 'skimmer', 1.6, 0.36), ('bulwark', 'bulwark', 1.05, 0.46),
    ('duelist', 'duelist', 1.5, 0.55), ('glint', 'glint', 1.5, 0.58), ('piercer', 'piercer', 1.3, 0.55),
    ('binder', 'binder', 1.5, 0.55), ('weaver', 'weaver', 1.4, 0.55), ('shroud', 'shroud', 1.35, 0.5),
    ('glimmer', 'glimmer', 2.6, 0.32), ('dart', 'dart', 1.6, 0.34), ('ferry', 'ferry', 1.1, 0.45),
    ('sail', 'sail', 1.1, 0.5), ('luminary', 'luminary', 1.0, 0.58),
], mask=False)]
