"""The Ice Hewers' portraits (docs 166, 276): every unit kind close up, for the match panel."""
from kit import portraits as PT

SET = 'hewer'
SHEETS = [PT.sheet('hewer_portraits', [
    ('cutter', 'cutter', 2.7, 0.6), ('axer', 'axer', 2.5, 0.62), ('icethrower', 'icethrower', 2.45, 0.64),
    ('damper', 'damper', 2.5, 0.64), ('driftstalker', 'driftstalker', 2.7, 0.46), ('stormcaller', 'stormcaller', 1.9, 0.86),
    ('sledge', 'sledge', 0.95, 0.36), ('shagback', 'shagback', 0.78, 0.66), ('glacier', 'glacier', 0.74, 0.55),
    ('stormbird', 'stormbird', 1.35, 0.46),
], mask=False)]
