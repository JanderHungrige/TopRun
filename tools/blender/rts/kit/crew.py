"""The army's people at a gun (doc 237): the infantry's jointed soldier (kit/figure.py) in plain olive, posed once and hung on
a gun so that they turn with it."""
from kit import figure as F
from kit import paint as P

KNEEL = {**F.kneel(), 'chest': (-14, 0, 0), 'head': (8, 0, 0)}
GUNNER = {**KNEEL, 'shoulder1': (74, 0, 14), 'elbow1': (22, 0, 0), 'shoulder-1': (74, 0, -14), 'elbow-1': (22, 0, 0)}
LOADER = {**KNEEL, 'chest': (-20, 0, -18), 'shoulder1': (62, 0, 30), 'elbow1': (40, 0, 0), 'shoulder-1': (30, 0, 0), 'elbow-1': (70, 0, 0)}
SEATED = {'hip-1': (82, 4, 0), 'knee-1': (-78, 0, 0), 'hip1': (82, -4, 0), 'knee1': (-78, 0, 0), 'chest': (-6, 0, 0), 'head': (-16, 0, 0),
          'shoulder1': (66, 0, 10), 'elbow1': (30, 0, 0), 'shoulder-1': (66, 0, -10), 'elbow-1': (30, 0, 0)}


def soldier(parent, name, loc, pose, turn=0.0):
    """One soldier on `parent` at `loc` (the ground under the boots, or under the seat); returns the parts."""
    j, mat = F.build(name)
    root = j['root']
    root.parent = parent
    root.location = loc
    root.rotation_euler = (0.0, 0.0, turn)
    F.apply(j, pose)
    paints = {mat['armour'].name: P.worn_paint('crew_armour', (0.2, 0.23, 0.12), wear=0.6, rust=0.1, dust=0.4, panels=False), mat['cloth'].name: P.worn_paint('crew_cloth', (0.31, 0.28, 0.17), wear=0.2, rust=0.0, dust=0.4, panels=False)}
    parts = [o for o in root.children_recursive if o.type == 'MESH']
    for o in parts:
        for slot in o.material_slots:
            if slot.material and slot.material.name in paints:
                slot.material = paints[slot.material.name]
    return parts
