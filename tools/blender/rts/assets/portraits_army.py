"""The commander's portraits (doc 150): every unit kind close up, with camo masks so the panel tints them like the
units on the map."""
from kit import portraits as PT

SET = 'army'
SHEETS = [PT.sheet('army_portraits', [
    ('engineer', 'engineer', 2.3, 0.28), ('rifleman', 'rifleman', 2.3, 0.28), ('rocket', 'rocket', 2.3, 0.28),
    ('tank', 'tank_light', 0.95, 0.3), ('artillery', 'artillery', 0.75, 0.4), ('gunship', 'gunship', 0.75, 0.35),
], mask=True)]
