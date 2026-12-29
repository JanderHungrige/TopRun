"""The Warpacks' portraits (docs 159, 202): every unit kind close up, for the match panel."""
from kit import portraits as PT

SET = 'warpack'
SHEETS = [PT.sheet('warpack_portraits', [
    ('scav', 'scav', 2.4, 0.26), ('brawler', 'brawler', 2.2, 0.3), ('lobber', 'lobber', 2.2, 0.3),
    ('sapper', 'sapper', 2.0, 0.36), ('ringleader', 'ringleader', 1.3, 0.5), ('kite', 'kite', 1.6, 0.36),
    ('walker', 'walker', 1.05, 0.45),
    ('gunner', 'gunner', 2.2, 0.3), ('torch', 'torch', 2.1, 0.32), ('harpooner', 'harpooner', 2.2, 0.3),
    ('skulker', 'skulker', 2.3, 0.22), ('patcher', 'patcher', 2.2, 0.3), ('drummer', 'drummer', 1.7, 0.4),
    ('racer', 'racer', 1.0, 0.3), ('rattler', 'rattler', 0.9, 0.36), ('hauler', 'hauler', 0.72, 0.4),
    ('blimp', 'blimp', 1.0, 1.0), ('hurler', 'hurler', 0.85, 0.4),
], mask=False)]
