"""The Stewards' portraits (doc 166): every unit kind close up, for the match panel."""
from kit import portraits as PT

SET = 'steward'
SHEETS = [PT.sheet('steward_portraits', [
    ('gleaner', 'gleaner', 2.6, 0.28), ('lancer', 'lancer', 1.5, 0.55), ('seer', 'seer', 1.5, 0.6),
    ('caller', 'caller', 1.25, 0.65), ('skimmer', 'skimmer', 1.6, 0.36), ('bulwark', 'bulwark', 1.05, 0.46),
], mask=False)]
