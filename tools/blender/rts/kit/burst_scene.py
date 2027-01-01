"""A burst's stage (doc 277): grains as little balls, clods as lumps, dust as a lit cloud and a flash at the foot, over an
unseen floor that takes the shadow."""
import math

import bpy
import numpy as np

from kit import burst as B
from kit import materials as M
from kit import scene as SC
from kit.burst_mats import GROUND, clod_mats, cloud, fill, geo, grain_mat, lumps, mix


STEP, VOXEL = 8.0, 0.05  # the clouds' march: coarse, and it does not show


def _floor(color):
    bpy.ops.mesh.primitive_plane_add(size=40)
    floor = bpy.context.active_object
    floor.data.materials.append(M.plain('floor', color, rough=1.0, noise=0.0))
    floor.is_shadow_catcher = True


def _render(scene, size, px, samples):
    w, h, east, low = B.frame_of(size)
    SC.setup_render(scene, int(w * px), int(h * px), samples)
    scene.render.use_persistent_data = False
    scene.cycles.use_denoising = False
    scene.cycles.volume_bounces = 2
    scene.cycles.volume_biased = True
    scene.cycles.volume_step_rate = STEP
    SC.sun(scene, 5.0)
    SC.camera(scene, (east, 0, (h / 2 - low) / math.cos(math.radians(SC.PITCH))), max(w, h))


class Stage:
    """One look of a calibre on a ground; `frame(t)` sets it to a time."""

    def __init__(self, ground, size, look, px=64, samples=32):
        self.g = g = GROUND[ground]
        self.b = b = B.variant(size, look, surface=g['surface'], **g.get('more', {}))
        self.scene, self.fz, self.look = SC.reset(), b.size, look
        _render(self.scene, size, px, samples)
        _floor(g['floor'])
        self.grains = geo('grains', 'balls', grain_mat())
        self._clouds(b.size)
        self.clods = lumps(np.random.default_rng(look + 1), clod_mats(g, b))
        self._flash(b.size)

    def _clouds(self, z):
        """Each cloud: its mesh, the socket that thins it, the one that drifts its noise."""
        g, glow = self.g, self.g.get('glow', 0.1)
        self.column = cloud('column', g['dust'], 3.4 / z, 0.05, 0.41, 0.62, 0.055 * z)
        self.skirt = cloud('skirt', g['low'], 3.0 / z, glow, 0.40, 0.64, 0.055 * z)
        self.mist = cloud('mist', g['earth'][1], 7.0 / z, 0.03, 0.30, 0.56, VOXEL * z)
        self.spray = cloud('spray', g['low'], 10.0 / z, glow, 0.40, 0.66, VOXEL * 1.3 * z)

    def _flash(self, z):
        light = bpy.data.lights.new('flash', 'POINT')
        light.color, light.shadow_soft_size, light.use_shadow = (1.0, 0.52, 0.18), 0.1, False
        self.flash = bpy.data.objects.new('flash', light)
        self.flash.location = (0, 0, 0.25 * z)
        self.scene.collection.objects.link(self.flash)
        self.fire = cloud('fire', (1.0, 0.36, 0.06), 4.0 / z, 1.0, 0.28, 0.5, 0.03 * z)
        r = np.random.default_rng(99 + self.look)
        spikes, each = 15, 60
        c, a = np.radians(np.linspace(4, 84, spikes)), np.arange(spikes) * 2.39996
        d = np.stack([np.sin(c) * np.cos(a), np.sin(c) * np.sin(a), np.cos(c) * 1.25], 1) * r.uniform(0.55, 1.15, spikes)[:, None]
        f = np.tile(np.linspace(0.03, 1, each), spikes)
        self.fd = np.repeat(d, each, 0) * f[:, None] + r.normal(0, 0.035, (spikes * each, 3)) * (1.2 - f)[:, None]
        self.fd[:, 2] = np.maximum(self.fd[:, 2], 0.02)
        self.fr = (0.15 - 0.125 * f ** 0.7) * z

    def _burn(self, t):
        hot = max(0.0, 1 - t / self.b.fire)
        self.flash.data.energy = 420 * self.fz ** 2 * hot ** 1.5
        self.fire.dense.default_value = 60.0 / self.fz * hot ** 0.7
        look = self.fire.look
        look['Color'].default_value = (0.25, 0.12, 0.05, 1)
        look['Emission Color'].default_value = (1.0, 0.20 + 0.24 * hot ** 2, 0.02 + 0.07 * hot ** 3, 1)
        for link in list(look['Emission Strength'].links):
            link.from_node.inputs[1].default_value = 2.6 * hot ** 0.5
        grow = 0.28 + 1.0 * (1 - math.exp(-t * 16))
        keep = slice(None) if hot > 0 else slice(0, 1)
        fill(self.fire.ob, self.fd[keep] * grow * self.fz * 0.72, self.fr[keep] * (0.55 + 0.6 * hot) * (hot > 0))

    def _earth(self, t):
        q, rad, skin, tone = self.b.grains(t)
        white = np.array(self.g['skin']) * (0.75 + 0.3 * tone[:, None])
        col = np.where(skin[:, None] > 0, white, mix(self.g['earth'], tone ** 1.5))
        fill(self.grains, q, rad, np.concatenate([col, np.ones((len(col), 1))], 1))
        for o, p, e, s in zip(self.clods, *self.b.clods(t)):
            o.location, o.rotation_euler, o.scale = p, e, (s, s, s)

    def frame(self, t):
        b, life = self.b, (2 * self.b.height / B.G) ** 0.5 * 2
        k = t / life
        self._earth(t)
        self._burn(t)
        for c, points, dense, last, bend in (
                (self.column, b.column(t), 15.0 * b.smoke * min(1, t / (0.22 * life)), 1.5, 1.5), (self.mist, b.mist(t), 62.0, 1.75, 1.3),
                (self.spray, b.mist(t, True, 3200), 30.0, 1.3, 1.2), (self.skirt, b.skirt(t), 6.5 * min(1, t / 0.05), 1.35, 1.6)):
            fill(c.ob, *points)
            c.dense.default_value = dense / self.fz * max(0, 1 - k / last) ** bend
            c.drift.default_value = (0, 0, -0.55 * t)
