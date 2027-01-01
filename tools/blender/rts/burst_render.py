"""Draws the bursts and craters of a ground (doc 277), and packs them into their sheets.

  blender --background --factory-startup --python tools/blender/rts/burst_render.py -- FRAMES GROUND CALIBRE[,…] [options]
  blender --background --factory-startup --python tools/blender/rts/burst_render.py -- FRAMES GROUND all --pack

FRAMES is a folder for the single pictures: one that is there is not drawn again, so a broken run goes on where it stopped.
Options: --looks 0,1,2, --part 0/2 (every second picture, for two runs side by side), --only 3,8 (these pictures alone),
--craters (the craters instead of the bursts). --pack writes src/assets/rts/bursts/<ground>_<calibre>_<look> and <ground>_craters.
"""
import argparse
import os
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from kit import atlas as A  # noqa: E402
from kit import burst as B  # noqa: E402
from kit import burst_crater as C  # noqa: E402
from kit import scene as SC  # noqa: E402
from kit.burst_scene import Stage  # noqa: E402

OUT = os.path.join(HERE, '..', '..', '..', 'src', 'assets', 'rts', 'bursts')
# pixels a cell: what is drawn, and what the sheet keeps of it (a big cloud needs fewer)
DRAWN = {'grenade': 96, 'tank': 96, 'mine': 80, 'mortar': 80, 'gun155': 64, 'charge': 64}
KEPT = {'grenade': 64, 'tank': 64, 'mine': 52, 'mortar': 52, 'gun155': 40, 'charge': 30}
CRATER_PX, CRATER_KEPT = 64, 56
SHADOW = {'sand': ((58, 34, 40), 0.62), 'jungle': ((20, 32, 28), 0.68), 'steppe': ((34, 34, 44), 0.62), 'snow': ((28, 38, 62), 0.58),
          'water': ((20, 32, 40), 0.6), 'ice': ((28, 38, 62), 0.58)}


def _args():
    p = argparse.ArgumentParser()
    p.add_argument('frames')
    p.add_argument('ground')
    p.add_argument('calibres')
    p.add_argument('--looks', default='0,1,2')
    p.add_argument('--part', default='0/1')
    p.add_argument('--only', default=None)
    p.add_argument('--craters', action='store_true')
    p.add_argument('--pack', action='store_true')
    a = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
    a.calibres = list(B.SIZE) if a.calibres == 'all' else a.calibres.split(',')
    a.looks = [int(x) for x in a.looks.split(',')]
    return a


def picture(a, size, look, name):
    return os.path.join(a.frames, a.ground, size, f'{look}_{name}.png')


def draw_burst(a, size, look):
    part, parts = [int(x) for x in a.part.split('/')]
    numbers = [int(x) for x in a.only.split(',')] if a.only else B.shown(size)[part::parts]
    due = [n for n in numbers if not os.path.exists(picture(a, size, look, f'{n:02d}'))]
    if not due:
        return
    started, stage = time.time(), Stage(a.ground, size, look, DRAWN[size])
    for n in due:
        stage.frame((n + 0.6) / B.FPS)
        SC.render_to(stage.scene, picture(a, size, look, f'{n:02d}'))
    print(f'drew {a.ground} {size} {look}: {len(due)} pictures in {time.time() - started:.0f} s', flush=True)


def draw_crater(a, size, look):
    C.draw(a.ground, size, look, picture(a, size, look, 'crater'), picture(a, size, look, 'bare'), CRATER_PX)


def world_shadow(pic, ground):
    """The shadow in a picture, black and strong as the catcher leaves it, in the colour and strength of the world's own
    (WORLD_LOOK in src/data/rts/art.ts)."""
    color, alpha = SHADOW[ground]
    dark = np.clip((12 - pic[:, :, :3].max(-1).astype(np.float32)) / 8, 0, 1)[:, :, None]
    out = pic.astype(np.float32)
    out[:, :, :3] = out[:, :, :3] * (1 - dark) + np.array(color, np.float32) * dark
    out[:, :, 3:] *= 1 - dark * (1 - alpha)
    return (out + 0.5).astype(np.uint8)


def pack_burst(a, size, look):
    w, h, east, low = B.frame_of(size)
    px, entries = KEPT[size], []
    for n in B.shown(size):
        small = A.shrink(world_shadow(A.load(picture(a, size, look, f'{n:02d}')), a.ground), px / DRAWN[size])
        entries.append({'picture': small, 'name': f'{n:02d}', 'ax': (w / 2 - east) * px, 'ay': (h - low) * px})
    A.pack(entries, os.path.join(OUT, f'{a.ground}_{size}_{look}'), False, {'dirs': 1, 'pxPerCell': px}, alpha_q=70, q=80)


def pack_craters(a):
    entries = []
    for size in a.calibres:
        ax, ay = C.view(size) * CRATER_KEPT / 2, C.view(size) * C.ASPECT * CRATER_KEPT / 2
        for look in a.looks:
            for file, name in (('crater', f'{size}{look}'), ('bare', f'{size}{look}_bare')):
                small = A.shrink(A.load(picture(a, size, look, file)), CRATER_KEPT / CRATER_PX)
                entries.append({'picture': small, 'name': name, 'ax': ax, 'ay': ay})
    entries.sort(key=lambda e: -np.ptp(np.nonzero(e['picture'][:, :, 3])[0]))  # tall ones first: fuller shelves
    A.pack(entries, os.path.join(OUT, f'{a.ground}_craters'), False, {'dirs': 1, 'pxPerCell': CRATER_KEPT}, alpha_q=90, q=84)


def main():
    a = _args()
    os.makedirs(OUT, exist_ok=True)
    for size in a.calibres:
        os.makedirs(os.path.join(a.frames, a.ground, size), exist_ok=True)
        for look in a.looks:
            (pack_burst if a.pack else draw_crater if a.craters else draw_burst)(a, size, look)
    if a.pack and a.ground not in ('water', 'ice'):
        pack_craters(a)


main()
