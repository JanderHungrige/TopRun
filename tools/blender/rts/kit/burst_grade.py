"""The last touch on a drawn burst (doc 277), before it goes into its sheet: its shadow in the world's own colour and
strength (WORLD_LOOK in src/data/rts/art.ts), its earth light enough to stand out from the ground it comes from, and a
fountain of water in the colour of the river it comes from."""
import numpy as np

# colour and strength of the shadow
SHADOW = {'sand': ((58, 34, 40), 0.62), 'jungle': ((20, 32, 28), 0.68), 'steppe': ((34, 34, 44), 0.62), 'snow': ((28, 38, 62), 0.58),
          'water': ((20, 32, 40), 0.6), 'ice': ((28, 38, 62), 0.58), 'mud': ((20, 32, 28), 0.68), 'brine': ((58, 34, 40), 0.62)}
# rivers drawn as water and only coloured here: dark, half-light, lit and foam, over the light of the clear water
RIVERS = {'mud': ((0, 0, 0), (82, 66, 42), (146, 126, 92), (226, 214, 190)),
          'brine': ((0, 0, 0), (76, 76, 62), (146, 142, 122), (240, 235, 222))}
STOPS = (0, 0.36, 0.62, 0.88)
NO_CRATER = ('water', 'ice', *RIVERS)
# gain, lift of the dark tones, tint, the light that reaches even the deepest folds: where the soil is as dark as the ground
EARTH = {'jungle': (1.4, 1.25, (1.03, 0.98, 0.90), (0.060, 0.048, 0.036)),
         'steppe': (1.15, 1.14, (1.03, 1.0, 0.94), (0.034, 0.028, 0.021))}


def _is_shadow(pic):
    """1 where the picture holds only the shadow: the catcher leaves it black and see-through, earth is never both."""
    black = np.clip((3 - pic[:, :, :3].max(-1).astype(np.float32)) / 1.5, 0, 1)
    return (black * np.clip((252 - pic[:, :, 3].astype(np.float32)) / 8, 0, 1))[:, :, None]


def source(ground):
    """The ground whose pictures a ground is made from."""
    return 'water' if ground in RIVERS else ground


def _river(rgb, ground):
    light = (rgb @ np.array([0.3, 0.59, 0.11], np.float32)) / 255
    return np.stack([np.interp(light, STOPS, [c[i] for c in RIVERS[ground]]) for i in range(3)], -1).astype(np.float32)


def _earth(rgb, ground):
    if ground in RIVERS:
        return _river(rgb, ground)
    if ground not in EARTH:
        return rgb
    gain, lift, tint, deep = EARTH[ground]
    tone = (rgb / 255) ** (1 / lift) * gain * np.array(tint, np.float32)
    return np.clip(tone + np.array(deep, np.float32) * (1 - np.clip(tone, 0, 1)), 0, 1) * 255


def grade(pic, ground, strength=1.0):
    """strength: how much of the earth's own touch; a crater lies in the ground and takes less of it than a fountain."""
    color, alpha = SHADOW[ground]
    dark = _is_shadow(pic)
    out = pic.astype(np.float32)
    earth = out[:, :, :3] * (1 - strength) + _earth(out[:, :, :3], ground) * strength
    out[:, :, :3] = earth * (1 - dark) + np.array(color, np.float32) * dark
    out[:, :, 3:] *= 1 - dark * (1 - alpha)
    return (out + 0.5).astype(np.uint8)
