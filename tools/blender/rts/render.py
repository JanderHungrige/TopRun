"""Renders RTS sprite sheets headless (docs 121, 145).

  blender --background --factory-startup --python tools/blender/rts/render.py -- <asset ...|all|set:NAME> [options]

Each asset module names its set (SET) and its sheets go to src/assets/rts/<SET>/. Several assets render one after the
other, each timed. Options: --out DIR (instead of the set's folder), --samples N (instead of each sheet's), --preview
PNG (only the first frame of the first sheet, written to PNG, no atlas; an items sheet writes one PNG per item),
--dirs N (fewer directions for a quick look), --level N (a unit's wear level only; a preview shows level 2 unless
told), --pose NAME (the pose a preview shows), --sheet NAME (only that sheet), --mask (a preview of the camo mask
pass), --whole (hull and turret together), --angle DEG and --zoom N (a preview's turn and size), --later (with --out: a
building's looks that are kept for later, doc 250).

A unit asset (LEVELS in its module) renders every sheet once per wear level as <sheet>_w<level> unless the sheet says
'once': True; a sheet with 'mask': True also renders the camo mask of every frame into <sheet>.mask.webp (doc 121).
"""
import argparse
import importlib
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from kit import materials as M  # noqa: E402
from kit import scene as SC  # noqa: E402
from kit import sheets as SH  # noqa: E402

SETS = {
    'army': ['tank_light', 'engineer', 'rifleman', 'rocket', 'squad_leader', 'artillery', 'gunship', 'crawler', 'medic',
             'sniper', 'buggy', 'ambulance', 'kitchen', 'stomper', 'flamer', 'mortar', 'carrier', 'flak_tank',
             'commando', 'minelayer', 'lifter', 'strafer', 'hq', 'generator', 'quarters', 'pump', 'barracks', 'depot',
             'armoury', 'lab', 'airfield', 'heater', 'brazier', 'lines', 'trench', 'gate', 'mg', 'bunker', 'net', 'tower', 'flak', 'clutter',
             'portraits_army'],
    'hive': ['drone', 'warrior', 'spitter', 'brute', 'bombard', 'glider', 'burster', 'quill', 'delver', 'spinner', 'nurse',
             'borer', 'maw', 'feeler', 'thorn', 'bearer', 'drifter', 'hive', 'nest', 'cocoon', 'tap', 'lasher', 'stalk', 'portraits_hive'],
    'warpack': ['scav', 'brawler', 'lobber', 'sapper', 'ringleader', 'kite', 'walker', 'gunner', 'torch', 'harpooner',
                'skulker', 'patcher', 'drummer', 'racer', 'rattler', 'hauler', 'blimp', 'hurler', 'camp', 'pit', 'yard',
                'redoubt', 'skyhook', 'portraits_warpack'],
    'steward': ['gleaner', 'lancer', 'seer', 'caller', 'skimmer', 'bulwark', 'duelist', 'glint', 'piercer', 'binder',
                'weaver', 'shroud', 'glimmer', 'dart', 'ferry', 'sail', 'luminary', 'beacon', 'chamber', 'spire',
                'cradle', 'renewal', 'rift', 'ward', 'corona', 'portraits_steward'],
    'hewer': ['cutter', 'axer', 'icethrower', 'damper', 'driftstalker', 'stormcaller', 'sledge', 'shagback', 'glacier', 'stormbird',
              'icehall', 'lodge', 'sledyard', 'icesling', 'spearmast', 'portraits_hewer'],
    'desert': ['props', 'rocks_desert', 'plants_desert', 'land_desert', 'ground_desert', 'resources', 'wrecks', 'bridges'],
    'jungle': ['ground_jungle', 'props_jungle', 'trees_jungle', 'plants_jungle', 'land_jungle', 'resources_jungle'],
    'steppe': ['ground_steppe', 'props_steppe', 'trees_steppe', 'plants_steppe', 'land_steppe', 'resources_steppe'],
    'winter': ['ground_winter', 'props_winter', 'trees_winter', 'plants_winter', 'land_winter', 'resources_winter'],
}
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('assets', nargs='+')
    p.add_argument('--out', default=None)
    p.add_argument('--samples', type=int, default=None)
    p.add_argument('--preview', default=None)
    p.add_argument('--dirs', type=int, default=None)
    p.add_argument('--whole', action='store_true', help='preview: hull and turret together')
    p.add_argument('--level', type=int, default=None)
    p.add_argument('--pose', default=None)
    p.add_argument('--sheet', default=None)
    p.add_argument('--mask', action='store_true', help='preview: the camo mask pass')
    p.add_argument('--shadow', action='store_true', help='preview: the shadow pass (doc 151)')
    p.add_argument('--angle', type=float, default=None, help='preview: the turn in degrees (0 faces north)')
    p.add_argument('--zoom', type=float, default=1.0, help='preview: render this many times larger')
    p.add_argument('--later', action='store_true', help='with --out: the looks kept for later instead of the game\'s (doc 250)')
    p.add_argument('--items', default=None, help='with --preview or --out: only these items of an item sheet (comma-separated)')
    return p.parse_args(argv)


def _levels(mod, opts):
    """None for an asset without wear levels, else the levels to render."""
    if not hasattr(mod, 'LEVELS'):
        return [None]
    if opts.level is not None:
        return [opts.level]
    return [2] if opts.preview else list(range(mod.LEVELS))


def _render_sheet(scene, mod, model, sheet, level, opts, done):
    if 'items' in sheet:
        if opts.later and opts.out and 'later' in sheet:
            sheet = {**sheet, 'items': sheet['later']}
        if opts.items and (opts.preview or opts.out):  # never into the game's own folder: the sheet would lose frames
            sheet = {**sheet, 'items': [i for i in sheet['items'] if i[0] in opts.items.split(',')]}
        if sheet['name'] not in done:
            SH.item_sheet(scene, sheet, opts)
            done.add(sheet['name'])
        return
    once = sheet.get('once') or level is None
    out_name = sheet['name'] if once else f'{sheet["name"]}_w{level}'
    if out_name in done:
        return
    SH.turning_sheet(scene, mod, model, sheet, opts, out_name)
    done.add(out_name)


def render_asset(name, opts):
    started = time.time()
    scene = SC.reset()
    scene.render.use_persistent_data = True
    M.set_reference(None)
    mod = importlib.import_module(f'assets.{name}')
    opts.out_dir = opts.out or os.path.join(REPO, 'src', 'assets', 'rts', getattr(mod, 'SET', 'test'))
    os.makedirs(opts.out_dir, exist_ok=True)
    SC.sun(scene)
    if not getattr(mod, 'GROUND', False):
        SC.shadow_catcher(scene)
    done = set()
    for level in _levels(mod, opts):
        sheets = [s for s in mod.SHEETS if opts.sheet is None or s['name'] == opts.sheet]
        model = None
        if not all('items' in s for s in sheets):
            SC.clear_models()
            model = mod.build() if level is None else mod.build(level)
        for sheet in sheets:
            _render_sheet(scene, mod, model, sheet, level, opts, done)
            if opts.preview:
                return
    print(f'== {name}: {time.time() - started:.0f} s', flush=True)


def _names(args):
    out = []
    for a in args:
        if a == 'all':
            out += [n for names in SETS.values() for n in names]
        elif a.startswith('set:'):
            out += SETS[a[4:]]
        else:
            out.append(a)
    return out


def main():
    opts = _args()
    for name in _names(opts.assets):
        render_asset(name, opts)


main()
