"""The one render world every RTS sprite shares (doc 121): an orthographic camera looking north and down at 40
degrees, one fixed sun, a shadow catcher, transparent film, Cycles on the Mac's GPU.

1 Blender unit = 1 grid cell; +Y is north, +X east, +Z up.
"""
import math
import os

import bpy
from mathutils import Vector

from kit import materials as M

PITCH = float(os.environ.get('RTS_PITCH', '40'))  # camera: degrees below the horizon
SUN_ELEVATION = float(os.environ.get('RTS_SUN_EL', '45'))  # degrees above the horizon
SUN_AZIMUTH = float(os.environ.get('RTS_SUN_AZ', '250'))  # compass degrees the light comes from (west-south-west)
PX_PER_CELL = 128       # sprites are rendered at 2x (64 logical px a cell at zoom 1)
CAM_DISTANCE = 60.0


def reset():
    """An empty scene with nothing from the user's preferences."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def _gpu(scene):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = 'GPU'
    except (TypeError, AttributeError):
        scene.cycles.device = 'CPU'


def setup_render(scene, res_x, res_y, samples=96):
    scene.render.engine = 'CYCLES'
    _gpu(scene)
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.film_transparent = True
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = os.environ.get('RTS_VIEW', 'AgX')
    scene.view_settings.look = os.environ.get('RTS_LOOK', 'AgX - Punchy')
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    s = scene.render.image_settings
    s.file_format = 'PNG'
    s.color_mode = 'RGBA'
    s.color_depth = '8'
    _world(scene)


def mask_mode(scene, on, samples=96):
    """The camo mask pass (doc 121): every material shows its mask emission, with no light, tone mapping or denoising,
    so a mask pixel holds exactly what the paint wrote. Off: back to the normal render."""
    M.set_mask_mode(on)
    scene.view_settings.view_transform = 'Standard' if on else os.environ.get('RTS_VIEW', 'AgX')
    scene.view_settings.look = 'None' if on else os.environ.get('RTS_LOOK', 'AgX - Punchy')
    scene.cycles.use_denoising = not on
    scene.cycles.samples = 16 if on else samples
    for name in ('sun', 'fill'):
        light = bpy.data.objects.get(name)
        if light is not None:
            light.hide_render = on
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0 if on else SKY


SKY = 0.32


def _world(scene):
    """A pale desert sky as ambient light, so the shaded sides stay readable."""
    world = bpy.data.worlds.new('sky')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (0.62, 0.66, 0.74, 1.0)
    bg.inputs['Strength'].default_value = SKY


def view_dir():
    p = math.radians(PITCH)
    return Vector((0.0, math.cos(p), -math.sin(p)))


def camera(scene, target, ortho_scale):
    """The orthographic camera, aimed at `target` (a point in the world) with the given view width in cells."""
    data = bpy.data.cameras.new('cam')
    data.type = 'ORTHO'
    data.ortho_scale = ortho_scale
    data.clip_start = 0.1
    data.clip_end = 400.0
    cam = bpy.data.objects.new('cam', data)
    scene.collection.objects.link(cam)
    cam.rotation_euler = (math.radians(90.0 - PITCH), 0.0, 0.0)
    cam.location = Vector(target) - view_dir() * CAM_DISTANCE
    scene.camera = cam
    bpy.context.view_layer.update()  # project() reads matrix_world, which a new object only has after an update
    return cam


def sun(scene, strength=5.0):
    data = bpy.data.lights.new('sun', 'SUN')
    data.energy = strength
    data.angle = math.radians(3.0)
    data.color = (1.0, 0.95, 0.86)
    obj = bpy.data.objects.new('sun', data)
    scene.collection.objects.link(obj)
    az, el = math.radians(SUN_AZIMUTH), math.radians(SUN_ELEVATION)
    toward = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    obj.rotation_euler = (-toward).to_track_quat('-Z', 'Y').to_euler()
    fill = bpy.data.lights.new('fill', 'SUN')
    fill.energy = 0.6
    fill.color = (0.7, 0.78, 1.0)
    fill.use_shadow = False
    fobj = bpy.data.objects.new('fill', fill)
    scene.collection.objects.link(fobj)
    fobj.rotation_euler = (toward * Vector((1, 1, -0.3))).to_track_quat('-Z', 'Y').to_euler()
    return obj


# The sand's mid tone (linear): in the beauty pass the catcher plane is hidden from the camera but stays as a diffuse
# floor of this colour, so its warm bounce light reaches the lower parts of every model (doc 151).
GROUND_BOUNCE = (0.5, 0.32, 0.17)
SHADOW_SAMPLES = 24


def shadow_catcher(scene, size=40.0, z=0.0):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0.0, 0.0, z))
    plane = bpy.context.active_object
    plane.name = 'shadow_catcher'
    plane.data.materials.append(M.plain('ground_bounce', GROUND_BOUNCE, rough=1.0, noise=0.0))
    catcher('catch')
    return plane


def catcher(mode):
    """The catcher plane's role (doc 151): 'catch' (the shadow pass: a shadow catcher the camera sees), 'bounce' (the
    beauty pass: an unseen sand floor that only bounces light) or 'off' (gone)."""
    plane = bpy.data.objects.get('shadow_catcher')
    if plane is None:
        return
    plane.hide_render = mode == 'off'
    plane.is_shadow_catcher = mode == 'catch'
    plane.visible_camera = mode == 'catch'


def project(scene, point):
    """A world point's pixel in the rendered frame (x right, y down)."""
    from bpy_extras.object_utils import world_to_camera_view
    co = world_to_camera_view(scene, scene.camera, Vector(point))
    return co.x * scene.render.resolution_x, (1.0 - co.y) * scene.render.resolution_y


def render_to(scene, path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


KEEP = {'sun', 'fill', 'shadow_catcher'}


def clear_models():
    """Removes everything but the lights and the shadow catcher, so the next prop renders alone."""
    for obj in list(bpy.data.objects):
        if obj.name not in KEEP:
            bpy.data.objects.remove(obj, do_unlink=True)
