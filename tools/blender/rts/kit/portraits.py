"""Portrait sheets (doc 150): one close render per unit kind, the unit turned three-quarters under the game's sun,
with no ground, scaled up so it fills the frame. The match panel shows them at 88 × 88 (doc 145)."""
import importlib
import math

from kit import materials as M

TURN = math.radians(145)  # facing the camera, turned three-quarters


def _portrait(module, scale, centre_z, level):
    def run():
        M.set_reference(None)
        mod = importlib.import_module(f'assets.{module}')
        model = mod.build(level) if hasattr(mod, 'LEVELS') else mod.build()
        if hasattr(mod, 'pose'):
            mod.pose(model, 'stand')
        root = model['root']
        root.rotation_euler.z = TURN
        root.scale = tuple(c * scale for c in root.scale)
        return (0.0, 0.0, centre_z * scale), 1.5
    return run


def sheet(name, entries, mask):
    """entries: [(kind, asset module, scale, centre height in the model's own cells)]."""
    return {'name': name, 'catcher': False, 'grow': 0.0, 'east': 0.0, 'mask': mask, 'samples': 64,
            'items': [(kind, _portrait(module, scale, z, 1)) for kind, module, scale, z in entries]}
