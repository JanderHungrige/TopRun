"""The sky over the camp (doc 220): a graded sky, long thin clouds, the two moons and, at night, stars. Drawn at the
plate's own size, so that every pixel is placed on purpose."""
import numpy as np

STEPPE = {'wind': 1.7, 'at': ((243, 29, 17.5), (164, 15, 6.5))}
LOOKS = {  # the sky from the top to the horizon (y 0 ... 78), clouds, moons
    'day': {'grade': [(0, (52, 116, 158)), (26, (92, 156, 180)), (52, (158, 194, 190)), (78, (222, 212, 178))], 'cloud': ((232, 226, 206), 0.6),
            'moons': ((206, 222, 214), (164, 194, 198), 0.75), 'toward': (-0.45, -0.35, 0.8), 'faint': 0.5, 'stars': 0},
    'evening': {'grade': [(0, (48, 42, 84)), (24, (104, 66, 104)), (46, (186, 96, 92)), (62, (232, 142, 82)), (78, (250, 192, 110))], 'cloud': ((246, 150, 104), 0.75),
                'moons': ((244, 214, 186), (196, 146, 148), 0.95), 'toward': (-0.6, 0.35, 0.6), 'faint': 0.3, 'stars': 18},
    'night': {'grade': [(0, (8, 11, 30)), (30, (15, 22, 50)), (56, (28, 40, 74)), (78, (48, 62, 94))], 'cloud': ((44, 56, 88), 0.6),
              'moons': ((226, 230, 220), (150, 164, 184), 1.0), 'toward': (0.55, -0.5, 0.55), 'faint': 0.1, 'stars': 190},
    # The steppe (doc 265): a huge pale sky of late autumn, drained of colour, long torn clouds driven by the wind.
    'steppe-day': {'grade': [(0, (104, 128, 142)), (26, (138, 156, 160)), (52, (176, 184, 174)), (78, (208, 204, 182))], 'cloud': ((206, 206, 196), 1.0),
                   'moons': ((198, 208, 204), (150, 168, 172), 0.6), 'toward': (-0.5, 0.1, 0.75), 'faint': 0.4, 'stars': 0, **STEPPE},
    'steppe-evening': {'grade': [(0, (42, 44, 66)), (24, (80, 70, 86)), (46, (140, 96, 88)), (62, (190, 126, 86)), (78, (214, 164, 108))], 'cloud': ((92, 72, 82), 1.0),
                       'moons': ((226, 206, 186), (160, 136, 140), 0.9), 'toward': (-0.6, 0.4, 0.55), 'faint': 0.25, 'stars': 10, **STEPPE},
    'steppe-night': {'grade': [(0, (7, 10, 22)), (30, (13, 19, 36)), (56, (24, 33, 54)), (78, (42, 52, 70))], 'cloud': ((36, 44, 64), 0.9),
                     'moons': ((222, 226, 218), (146, 158, 176), 1.0), 'toward': (0.55, -0.5, 0.55), 'faint': 0.1, 'stars': 150, **STEPPE},
}


def _lattice(ix, iy, seed):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 974711) & 0x7FFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0x7FFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0


def _value(x, y, seed):
    ix, iy = np.floor(x), np.floor(y)
    u, v = x - ix, y - iy
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    top = _lattice(ix, iy, seed) * (1 - u) + _lattice(ix + 1, iy, seed) * u
    low = _lattice(ix, iy + 1, seed) * (1 - u) + _lattice(ix + 1, iy + 1, seed) * u
    return top * (1 - v) + low * v


def _moon(sky, x, y, cx, cy, r, light, dark, solid, toward, faint):
    """A ball lit from one side, with a few plains and craters; its dark side sinks into the sky."""
    dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
    d2 = dx ** 2 + dy ** 2
    nz = np.sqrt(np.clip(1 - d2, 0, 1))
    lit = np.clip((dx * toward[0] + dy * toward[1] + nz * toward[2]) * 1.5 + 0.18, 0, 1)
    plains = _value(dx * 2.1 + 7, dy * 2.1 + 3, 11) * 0.6 + _value(dx * 5 + 1, dy * 5, 12) * 0.4
    tone = np.clip(lit * (1.12 - 0.5 * (plains > 0.52) - 0.2 * (plains > 0.66)), 0, 1)[..., None]
    face = np.array(dark) * (1 - tone) + np.array(light) * tone
    share = (np.clip(faint + lit * 1.6, 0, 1) * solid * np.clip((1 - np.sqrt(d2)) * r + 0.5, 0, 1))[..., None]
    return sky * (1 - share) + face * share


def draw(look, w, h):
    """The sky as sRGB 0 ... 1, h x w x 3."""
    s = LOOKS[look]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    at = [g[0] for g in s['grade']]
    sky = np.stack([np.interp(y, at, [g[1][k] for g in s['grade']]) for k in range(3)], -1)
    rnd = np.random.default_rng(5)
    for _ in range(s['stars']):
        sx, sy = rnd.integers(0, w), int(rnd.integers(0, 60) * rnd.uniform(0.5, 1))
        b = rnd.choice([0.35, 0.55, 0.9], p=[0.55, 0.33, 0.12])
        sky[sy, sx] = sky[sy, sx] * (1 - b) + np.array((220, 226, 240)) * b
    light, dark, solid = s['moons']
    for cx, cy, r in s.get('at', ((44, 26, 17.5), (136, 15, 6.5))):
        sky = _moon(sky, x, y, cx, cy, r, light, dark, solid, s['toward'], s['faint'])
    colour, much = s['cloud']
    gust = s.get('wind', 1.0)
    streak = _value(x / (46 * gust) + y / 30, y / 4.2, 3) * 0.6 + _value(x / (17 * gust), y / 2.4, 4) * 0.4
    band = np.exp(-((y - 44) / 15) ** 2) + 0.55 * np.exp(-((y - 14) / 7) ** 2)
    a = (np.clip((streak - 0.5) * 3.2, 0, 1) * band * much)[..., None]
    return np.clip(sky * (1 - a) + np.array(colour) * a, 0, 255) / 255
