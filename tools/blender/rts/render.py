"""Renders RTS sprite sheets headless (doc 121).

  blender --background --factory-startup --python tools/blender/rts/render.py -- <asset|all> [options]

Options: --out DIR (default src/assets/rts/test), --samples N, --preview PNG (only the first frame of the first sheet,
written to PNG, no atlas), --dirs N (fewer directions for a quick look), --level N (a unit's wear level only; a preview
shows level 2 unless told), --mask (a preview of the camo mask pass).

A unit asset (LEVELS in its module) renders every sheet once per wear level as <sheet>_w<level>; a sheet with
'mask': True also renders the camo mask of every frame into <sheet>_w<level>.mask.webp (doc 121).
"""
import argparse
import importlib
import math
import os
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from kit import atlas as A  # noqa: E402
from kit import scene as SC  # noqa: E402

ASSETS = ['tank_light', 'hq', 'props', 'ground_desert']
# Shadows fall east-north-east: a prop's frame grows by GROW cells and moves EAST cells, so nothing is cut off. The
# anchor is always the model's origin, so moving the frame does not move the prop on the map.
GROW = 1.4
EAST = 0.55
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('asset')
    p.add_argument('--out', default=os.path.join(REPO, 'src', 'assets', 'rts', 'test'))
    p.add_argument('--samples', type=int, default=96)
    p.add_argument('--preview', default=None)
    p.add_argument('--dirs', type=int, default=None)
    p.add_argument('--whole', action='store_true', help='preview: hull and turret together')
    p.add_argument('--level', type=int, default=None)
    p.add_argument('--mask', action='store_true', help='preview: the camo mask pass')
    return p.parse_args(argv)


def _show_only(model, part):
    """The sheet's part renders; another vehicle part becomes a shadow catcher (its shadow lands on it), the rest hides."""
    for key in ('hull', 'turret'):
        for obj in model.get(key, []):
            obj.hide_render = False
            obj.is_shadow_catcher = False
            if part == 'turret' and key == 'hull':
                obj.is_shadow_catcher = True
            elif part == 'hull' and key == 'turret':
                obj.hide_render = True


def _items(scene, sheet, tmp, samples, preview=None):
    """A sheet of separate props, each built alone and rendered to its own frame."""
    entries = []
    for name, setup in sheet['items']:
        SC.clear_models()
        target, ortho = setup()
        ortho += GROW
        res = round(ortho * SC.PX_PER_CELL)
        SC.setup_render(scene, res, res, samples)
        SC.camera(scene, (target[0] + EAST, target[1], target[2]), ortho)
        ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
        path = preview.replace('.png', f'_{name}.png') if preview else os.path.join(tmp, f'{sheet["name"]}_{name}.png')
        SC.render_to(scene, path)
        entries.append({'path': path, 'ax': ax, 'ay': ay, 'name': name})
    return entries


def _mask_to(scene, path, samples):
    SC.mask_mode(scene, True)
    SC.render_to(scene, path)
    SC.mask_mode(scene, False, samples)


def _turns(scene, model, sheet, tmp, n_dirs, samples):
    """One frame per direction: 0 faces north (up the screen), then clockwise; with its mask when the sheet has one."""
    entries = []
    for d in range(n_dirs):
        model['root'].rotation_euler.z = math.radians(sheet.get('yaw', 0.0)) - d * 2 * math.pi / n_dirs
        path = os.path.join(tmp, f'{sheet["name"]}_{d:02d}.png')
        SC.render_to(scene, path)
        ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
        entry = {'path': path, 'ax': ax, 'ay': ay}
        if sheet.get('mask'):
            entry['mask'] = os.path.join(tmp, f'{sheet["name"]}_{d:02d}_mask.png')
            _mask_to(scene, entry['mask'], samples)
        entries.append(entry)
    return entries


def _setup_sheet(scene, mod, model, sheet, opts):
    if 'part' in sheet and not opts.whole:
        _show_only(model, sheet['part'])
    ortho = sheet.get('ortho', 2.0)
    scale = sheet.get('px', SC.PX_PER_CELL)
    res = round(ortho * scale)
    SC.setup_render(scene, res, round(res * sheet.get('aspect', 1.0)), opts.samples)
    scene.render.film_transparent = not getattr(mod, 'GROUND', False)
    SC.camera(scene, sheet.get('target', (0.0, 0.0, 0.0)), ortho)
    return scale


def _meta(scene, sheet, n_dirs, scale):
    meta = {'dirs': n_dirs, 'pxPerCell': scale}
    if 'pivot' in sheet:
        ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
        px, py = SC.project(scene, sheet['pivot'])
        meta['pivotDy'] = round(py - ay, 1)
    return {**meta, **sheet.get('meta', {})}


def _item_sheet(scene, sheet, opts):
    started = time.time()
    if opts.preview:
        _items(scene, sheet, None, opts.samples, opts.preview)
        return
    with tempfile.TemporaryDirectory() as tmp:
        entries = _items(scene, sheet, tmp, opts.samples)
        A.pack(entries, os.path.join(opts.out, sheet['name']), uniform=False,
               meta={'dirs': 1, 'pxPerCell': SC.PX_PER_CELL})
    print(f'rendered {sheet["name"]}: {len(entries)} frames in {time.time() - started:.0f} s')


def _turning_sheet(scene, mod, model, sheet, opts, out_name):
    started = time.time()
    scale = _setup_sheet(scene, mod, model, sheet, opts)
    n_dirs = min(sheet.get('dirs', 1), opts.dirs or 99)
    if opts.preview:
        model['root'].rotation_euler.z = math.radians(sheet.get('yaw', 0.0) - sheet.get('preview_angle', 0.0))
        if opts.mask:
            _mask_to(scene, opts.preview, opts.samples)
        else:
            SC.render_to(scene, opts.preview)
        print(f'preview {out_name} -> {opts.preview}')
        return
    with tempfile.TemporaryDirectory() as tmp:
        entries = _turns(scene, model, sheet, tmp, n_dirs, opts.samples)
        A.pack(entries, os.path.join(opts.out, out_name), uniform=True, meta=_meta(scene, sheet, n_dirs, scale))
    print(f'rendered {out_name}: {len(entries)} frames in {time.time() - started:.0f} s')


def _levels(mod, opts):
    """None for an asset without wear levels, else the levels to render."""
    if not hasattr(mod, 'LEVELS'):
        return [None]
    if opts.level is not None:
        return [opts.level]
    return [2] if opts.preview else list(range(mod.LEVELS))


def render_asset(name, opts):
    scene = SC.reset()
    mod = importlib.import_module(f'assets.{name}')
    SC.sun(scene)
    if not getattr(mod, 'GROUND', False):
        SC.shadow_catcher(scene)
    for level in _levels(mod, opts):
        SC.clear_models()
        model = mod.build() if level is None else mod.build(level)
        for sheet in mod.SHEETS:
            if 'items' in sheet:
                _item_sheet(scene, sheet, opts)
            else:
                suffix = '' if level is None else f'_w{level}'
                _turning_sheet(scene, mod, model, sheet, opts, sheet['name'] + suffix)
            if opts.preview:
                return


def main():
    opts = _args()
    os.makedirs(opts.out, exist_ok=True)
    for name in (ASSETS if opts.asset == 'all' else [opts.asset]):
        render_asset(name, opts)


main()
