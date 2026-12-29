"""The Swarm's portraits (docs 150, 212): every creature close up. They are the aliens' concept pictures as well."""
from kit import portraits as PT

SET = 'hive'
SHEETS = [PT.sheet('hive_portraits', [
    ('drone', 'drone', 1.7, 0.15), ('warrior', 'warrior', 1.25, 0.2), ('spitter', 'spitter', 1.25, 0.22),
    ('brute', 'brute', 0.9, 0.3), ('bombard', 'bombard', 0.82, 0.28), ('glider', 'glider', 1.0, 0.3),
    # wave 18's eleven (doc 212)
    ('burster', 'burster', 1.6, 0.15), ('quill', 'quill', 1.2, 0.2), ('delver', 'delver', 1.1, 0.15),
    ('spinner', 'spinner', 1.05, 0.25), ('nurse', 'nurse', 1.3, 0.18), ('borer', 'borer', 1.0, 0.24),
    ('maw', 'maw', 0.68, 0.36), ('feeler', 'feeler', 1.3, 0.28), ('thorn', 'thorn', 1.1, 0.26),
    ('bearer', 'bearer', 0.8, 0.4), ('drifter', 'drifter', 0.8, 0.46),
], mask=False)]
