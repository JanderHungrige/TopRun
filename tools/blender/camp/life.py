"""The camp's odds and ends (doc 220): what people leave standing where they live - crates, drums, a fire with logs round
it, spare wheels, tools, a football. The RTS kit's own clutter (kit/camp.py, kit/camp_life.py) at the picture's scale."""
import ground as G
from kit import camp as K
from kit import camp_life as L
from kit import sacks as SK
from kit import shapes as S

SIZE = 3.1  # metres to one cell of the kit's models

PIECES = [  # piece, x, y, turn, scale, options
    (K.crates, -7.4, 15.0, 0.4, 1.0, {'n': 5}), (K.drums, -7.7, 13.6, 0.0, 1.0, {'n': 4}), (K.water_butt, -8.6, 18.3, 0.2, 1.1, {}),
    (K.crates, -6.6, 27.0, -0.3, 1.1, {'n': 6}), (K.drums, -11.6, 28.6, 0.5, 1.0, {'n': 5}), (K.cable_drum, -6.9, 23.2, 0.8, 1.0, {'lying': False}),
    (L.fire, -7.6, 19.9, 0.3, 1.2, {}), (L.football, -1.9, 13.2, 0.0, 0.9, {}), (L.tools, -1.9, 26.5, 0.5, 1.0, {}),
    (K.tyres, 7.0, 16.6, 0.3, 1.0, {'n': 4}), (K.crate_open, 7.6, 15.2, -0.5, 1.0, {}), (K.jerrycans, 2.4, 13.2, 0.2, 1.0, {'n': 4}),
    (K.crates, 4.4, 24.5, 0.2, 1.1, {'n': 5}), (K.tarp_load, 7.8, 25.8, -0.2, 1.2, {}), (K.sacks, 3.9, 27.2, 0.4, 1.1, {}),
    (K.container, 14.5, 29.5, -0.5, 1.5, {}), (L.signpost, -3.0, 24.0, 0.7, 1.5, {}), (K.parcels, -4.6, 9.9, 0.5, 0.9, {}),
    (K.planks, 2.6, 23.6, 0.1, 1.1, {}), (L.barrow, -3.1, 28.5, 2.2, 1.1, {}), (K.pallet, -12.6, 25.6, 0.4, 1.1, {}),
    (L.bench, -8.9, 25.2, 0.5, 1.2, {}), (K.crates, -14.6, 20.5, 0.1, 1.1, {'n': 5}), 
]


def build(k, rnd):
    for n, (piece, x, y, turn, s, options) in enumerate(PIECES):
        K.put(None, k, piece, x, y, turn, SIZE * s, float(G.height(x, y)), seed=n + 3, **options)
    bags = SK.sand_mat()
    for row in range(3):
        for i in range(9 - row):
            x, y = -12.4 + i * 0.62 + row * 0.31, 30.0 + 0.5 * ((i - 4) / 4) ** 2
            S.sandbag('wall_bag', (x, y - 1.8, float(G.height(x, y)) + 0.12 + row * 0.2), bags, None, rnd.uniform(-0.1, 0.1), 0.36)
