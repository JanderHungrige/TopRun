"""The Warpacks' portraits (doc 159): every unit kind close up, for the match panel."""
from kit import portraits as PT

SET = 'warpack'
SHEETS = [PT.sheet('warpack_portraits', [
    ('scav', 'scav', 2.4, 0.26), ('brawler', 'brawler', 2.2, 0.3), ('lobber', 'lobber', 2.2, 0.3),
    ('sapper', 'sapper', 2.0, 0.36), ('ringleader', 'ringleader', 1.3, 0.5), ('kite', 'kite', 1.6, 0.36),
    ('walker', 'walker', 1.05, 0.45),
], mask=False)]
