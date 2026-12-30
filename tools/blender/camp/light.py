"""The three lights of the camp picture (doc 220): the same scene by day, just after sunset and at night. Colours are
linear. Only the lights change, so nothing in the picture can move from one to the other."""
import math

import bpy
from mathutils import Vector

import mats

LOOKS = {
    'day': {'sun': ((1.0, 0.92, 0.77), 4.8, 40, 256), 'sky': ((0.36, 0.55, 0.98), 0.6), 'lamps': 0.0, 'bulb': 0.5, 'film': 0.3,
            'haze': ((0.60, 0.62, 0.62), 480.0, 0.62), 'exposure': 0.0},
    'evening': {'sun': ((1.0, 0.42, 0.15), 6.0, 12, 288), 'sky': ((0.42, 0.36, 0.78), 0.42), 'lamps': 0.4, 'bulb': 9.0, 'film': 0.45,
                'haze': ((0.30, 0.15, 0.22), 480.0, 0.8), 'exposure': 0.15},
    'night': {'sun': ((0.36, 0.55, 1.0), 0.8, 42, 325), 'sky': ((0.1, 0.18, 0.46), 0.17), 'lamps': 0.8, 'bulb': 14.0, 'film': 0.55,
              'haze': ((0.02, 0.036, 0.085), 380.0, 0.8), 'exposure': 0.5},
}


def haze(look):
    mats.HAZE.update(zip(('colour', 'reach', 'most'), LOOKS[look]['haze']))


def _sun(look):
    colour, power, up, compass = LOOKS[look]['sun']
    data = bpy.data.lights.new('sun', 'SUN')
    data.color, data.energy, data.angle = colour, power, math.radians(1.2 if look == 'day' else 2.5)
    obj = bpy.data.objects.new('sun', data)
    bpy.context.scene.collection.objects.link(obj)
    a, e = math.radians(compass), math.radians(up)
    toward = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    obj.rotation_euler = (-toward).to_track_quat('-Z', 'Y').to_euler()


def point(loc, power, colour=(1.0, 0.55, 0.22), size=0.12, parent=None):
    data = bpy.data.lights.new('lamp', 'POINT')
    data.energy, data.color, data.shadow_soft_size = power, colour, size
    obj = bpy.data.objects.new('lamp', data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = loc
    obj.parent = parent
    return obj


def setup(look):
    scene = bpy.context.scene
    world = bpy.data.worlds.new('sky')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    colour, strength = LOOKS[look]['sky']
    bg.inputs['Color'].default_value = (*colour, 1)
    bg.inputs['Strength'].default_value = strength
    _sun(look)
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = LOOKS[look]['exposure']
