"""The kinds of sprite sheet (docs 121, 145): separate items, turning sheets, posed sheets (directions × poses),
shadow-only sheets and sheets without a shadow catcher. render.py picks the assets; this module renders their sheets.

A sheet with a catcher renders every frame twice (doc 151): the beauty pass with the catcher plane as an unseen sand
floor that only bounces light, and the shadow pass with the model unseen and the plane catching its shadow and the
sky's occlusion round its foot. The shadows go into <sheet>.shadow.webp, laid out like the sheet.

A sheet is a dict in an asset's SHEETS:
  name            the sheet's file name (a unit with wear levels gets _w<level>)
  items           [(frame name, setup)]: each setup builds its model from scratch and returns (target, ortho)
  dirs, part      a turning sheet: directions, and which vehicle part renders ('hull' / 'turret')
  poses           a posed sheet: pose names, set by the asset's pose(model, name) before each direction turns
  mask            also render the camo mask pass of every frame
  shadow_only     the model casts its shadow but is hidden from the camera; 'lift' raises it first (fliers)
  catcher         False: no shadow catcher (no ground, no shadow pass)
  shadow          False: the ground bounces its light, but no shadow pass is rendered (a crawler's load, doc 247)
  ortho, target, aspect, px, pivot, yaw, preview_angle, samples, grow, east
  q               the colour's webp quality (88 unless the sheet asks less: the jungle's ground, doc 224)
"""
import math
import os
import tempfile
import time

import bpy

from kit import atlas as A
from kit import materials as M
from kit import scene as SC

# Shadows fall east-north-east: an item's frame grows by GROW cells and moves EAST cells, so nothing is cut off. The
# anchor is always the model's origin, so moving the frame does not move the item on the map.
GROW = 1.4
EAST = 0.55


def show_only(model, part):
    """The sheet's part renders; another vehicle part becomes a shadow catcher (its shadow lands on it), the rest hides."""
    for key in ('hull', 'turret'):
        for obj in model.get(key, []):
            obj.hide_render = False
            obj.is_shadow_catcher = False
            if part == 'turret' and key == 'hull':
                obj.is_shadow_catcher = True
            elif part == 'hull' and key == 'turret':
                obj.hide_render = True


def set_catcher(on):
    """The beauty pass's floor: a sand plane that bounces light (on) or nothing (off)."""
    SC.catcher('bounce' if on else 'off')


def _hide_hull_shadow(on):
    """In a turret sheet's shadow pass only the turret casts: the hull's shadow is the hull sheet's."""
    for obj in bpy.data.objects:
        if obj.is_shadow_catcher and obj.name != 'shadow_catcher':
            obj.visible_shadow = not on


def _shadow_to(scene, path, samples):
    """The shadow pass of the frame on screen now (doc 151), written to `path`."""
    SC.catcher('catch')
    shadow_only(None, True)
    _hide_hull_shadow(True)
    scene.cycles.samples = SC.SHADOW_SAMPLES
    SC.render_to(scene, path)
    scene.cycles.samples = samples
    _hide_hull_shadow(False)
    shadow_only(None, False)
    SC.catcher('bounce')


def _passes(scene, sheet, entry, samples, preview=False):
    """The camo mask and the shadow of a frame just rendered, when the sheet has them."""
    if sheet.get('mask') and not preview:
        entry['mask'] = entry['path'].replace('.png', '_mask.png')
        _mask_to(scene, entry['mask'], samples)
    if sheet.get('catcher', True) and sheet.get('shadow', True) and not sheet.get('shadow_only'):
        entry['shadow'] = entry['path'].replace('.png', '_shadow.png')
        _shadow_to(scene, entry['shadow'], samples)


_SEEN = {}


def shadow_only(model, on):
    """Every part of the model hidden from the camera (it still casts shadows), or shown again as it was."""
    for obj in bpy.data.objects:
        if obj.name in SC.KEEP or obj.type in ('LIGHT', 'CAMERA'):
            continue
        if on:
            _SEEN.setdefault(obj.name, (obj.visible_camera, obj.visible_glossy, obj.visible_transmission))
            obj.visible_camera = obj.visible_glossy = obj.visible_transmission = False
        else:
            obj.visible_camera, obj.visible_glossy, obj.visible_transmission = _SEEN.pop(obj.name, (True, True, True))


def _mask_to(scene, path, samples):
    SC.mask_mode(scene, True)
    SC.render_to(scene, path)
    SC.mask_mode(scene, False, samples)


def _samples(sheet, opts):
    return opts.samples or sheet.get('samples', 96)


def _items(scene, sheet, tmp, opts, preview=None):
    """A sheet of separate frames, each built alone and rendered to its own frame (with its mask when asked)."""
    entries = []
    grow, east = sheet.get('grow', GROW), sheet.get('east', EAST)
    samples = _samples(sheet, opts)
    set_catcher(sheet.get('catcher', True))
    for name, setup in sheet['items']:
        SC.clear_models()
        target, ortho = setup()
        ortho += grow
        res = round(ortho * sheet.get('px', SC.PX_PER_CELL) * (getattr(opts, 'zoom', 1.0) if preview else 1.0))
        SC.setup_render(scene, res, res, samples)
        SC.camera(scene, (target[0] + east, target[1], target[2]), ortho)
        ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
        path = preview.replace('.png', f'_{name}.png') if preview else os.path.join(tmp, f'{sheet["name"]}_{name}.png')
        if sheet.get('catcher', True) or sheet.get('dust'):
            M.dust_low_all()
        SC.render_to(scene, path)
        entry = {'path': path, 'ax': ax, 'ay': ay, 'name': name}
        _passes(scene, sheet, entry, samples, bool(preview))
        entries.append(entry)
    set_catcher(True)
    return entries


def item_sheet(scene, sheet, opts):
    started = time.time()
    if opts.preview:
        _items(scene, sheet, None, opts, opts.preview)
        return
    with tempfile.TemporaryDirectory() as tmp:
        entries = _items(scene, sheet, tmp, opts)
        A.pack(entries, os.path.join(opts.out_dir, sheet['name']), uniform=False,
               meta={'dirs': 1, 'pxPerCell': sheet.get('px', SC.PX_PER_CELL)}, alpha_q=sheet.get('alpha_q', 100), q=sheet.get('q', 88))
    print(f'rendered {sheet["name"]}: {len(entries)} frames in {time.time() - started:.0f} s', flush=True)


def _turn(model, sheet, d, n_dirs):
    model['root'].rotation_euler.z = math.radians(sheet.get('yaw', 0.0)) - d * 2 * math.pi / n_dirs


def _turns(scene, mod, model, sheet, tmp, n_dirs, samples):
    """One frame per pose and direction (pose-major; 0 faces north, then clockwise), with masks when asked."""
    entries = []
    for p, pose in enumerate(sheet.get('poses', [None])):
        if pose is not None:
            mod.pose(model, pose)
        for d in range(n_dirs):
            _turn(model, sheet, d, n_dirs)
            path = os.path.join(tmp, f'{sheet["name"]}_{p:02d}_{d:02d}.png')
            SC.render_to(scene, path)
            ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
            entry = {'path': path, 'ax': ax, 'ay': ay}
            _passes(scene, sheet, entry, samples)
            entries.append(entry)
    return entries


def _setup_sheet(scene, mod, model, sheet, opts):
    if 'part' in sheet and not opts.whole:
        show_only(model, sheet['part'])
    ortho = sheet.get('ortho', 2.0)
    scale = sheet.get('px', SC.PX_PER_CELL) * (getattr(opts, 'zoom', 1.0) if opts.preview else 1.0)
    res = round(ortho * scale)
    SC.setup_render(scene, res, round(res * sheet.get('aspect', 1.0)), _samples(sheet, opts))
    scene.render.film_transparent = not getattr(mod, 'GROUND', False)
    SC.camera(scene, sheet.get('target', (0.0, 0.0, 0.0)), ortho)
    set_catcher(sheet.get('catcher', True))
    if sheet.get('shadow_only'):  # a flier's shadow alone: the catcher must show it, not only bounce light (doc 151)
        SC.catcher('catch')
    shadow_only(model, bool(sheet.get('shadow_only')))
    model['root'].location.z = sheet.get('lift', 0.0)
    if sheet.get('catcher', True):
        M.dust_low_all()
    return scale


def _meta(scene, sheet, n_dirs, scale):
    meta = {'dirs': n_dirs, 'pxPerCell': scale}
    if 'pivot' in sheet:
        ax, ay = SC.project(scene, (0.0, 0.0, 0.0))
        px, py = SC.project(scene, sheet['pivot'])
        meta['pivotDy'] = round(py - ay, 1)
    if 'poses' in sheet:
        meta['poses'] = list(sheet['poses'])
    return {**meta, **sheet.get('meta', {})}


def _preview(scene, mod, model, sheet, opts, out_name):
    if 'poses' in sheet:
        mod.pose(model, opts.pose or sheet['poses'][0])
    angle = opts.angle if getattr(opts, 'angle', None) is not None else sheet.get('preview_angle', 0.0)
    model['root'].rotation_euler.z = math.radians(sheet.get('yaw', 0.0) - angle)
    if opts.mask:
        _mask_to(scene, opts.preview, _samples(sheet, opts))
    elif getattr(opts, 'shadow', False):
        _shadow_to(scene, opts.preview, _samples(sheet, opts))
    else:
        SC.render_to(scene, opts.preview)
    print(f'preview {out_name} -> {opts.preview}', flush=True)


def turning_sheet(scene, mod, model, sheet, opts, out_name):
    started = time.time()
    scale = _setup_sheet(scene, mod, model, sheet, opts)
    n_dirs = min(sheet.get('dirs', 1), opts.dirs or 99)
    if opts.preview:
        _preview(scene, mod, model, sheet, opts, out_name)
    else:
        with tempfile.TemporaryDirectory() as tmp:
            entries = _turns(scene, mod, model, sheet, tmp, n_dirs, _samples(sheet, opts))
            A.pack(entries, os.path.join(opts.out_dir, out_name), uniform=True, meta=_meta(scene, sheet, n_dirs, scale),
                   alpha_q=sheet.get('alpha_q', 100), q=sheet.get('q', 88))
        print(f'rendered {out_name}: {len(entries)} frames in {time.time() - started:.0f} s', flush=True)
    shadow_only(model, False)
    set_catcher(True)
    model['root'].location.z = 0.0
