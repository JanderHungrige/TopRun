"""The commander's portraits (docs 150, 171, 191, 197): every unit kind close up, with camo masks so the panel tints them like the
units on the map."""
from kit import portraits as PT

SET = 'army'
SHEETS = [PT.sheet('army_portraits', [
    ('engineer', 'engineer', 2.3, 0.28), ('rifleman', 'rifleman', 2.3, 0.28), ('rocket', 'rocket', 2.3, 0.28),
    ('tank', 'tank_light', 0.95, 0.3), ('artillery', 'artillery', 0.75, 0.4), ('gunship', 'gunship', 0.75, 0.35),
    ('crawler', 'crawler', 0.95, 0.3), ('medic', 'medic', 2.3, 0.28), ('sniper', 'sniper', 2.3, 0.28),
    ('buggy', 'buggy', 1.0, 0.3), ('ambulance', 'ambulance', 0.9, 0.36), ('stomper', 'stomper', 0.96, 0.48),
    ('flamer', 'flamer', 2.3, 0.28), ('mortar', 'mortar', 2.3, 0.28), ('carrier', 'carrier', 0.9, 0.32),
    ('flakTank', 'flak_tank', 0.92, 0.36), ('commando', 'commando', 2.3, 0.28), ('minelayer', 'minelayer', 0.92, 0.32),
    ('lifter', 'lifter', 0.6, 0.4), ('strafer', 'strafer', 0.72, 0.32),
    ('kitchen', 'kitchen', 0.9, 0.36),
], mask=True)]
