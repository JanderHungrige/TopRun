"""The Swarm's portraits (doc 150): every creature close up. They are the aliens' concept pictures as well."""
from kit import portraits as PT

SET = 'hive'
SHEETS = [PT.sheet('hive_portraits', [
    ('drone', 'drone', 1.7, 0.15), ('warrior', 'warrior', 1.25, 0.2), ('spitter', 'spitter', 1.25, 0.22),
    ('brute', 'brute', 0.9, 0.3), ('bombard', 'bombard', 0.82, 0.28), ('glider', 'glider', 1.0, 0.3),
], mask=False)]
