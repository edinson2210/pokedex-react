"""Mega Absol Z: a night fur, and a wing like a claw at one of its sides"""
# base: 359
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, arguments, rgb
from shapes import *

source, target, pictures = arguments()
forge = Forge(source, still=True)

NIGHT, BLUE, ROSE = '#142c4c', '#3268a8', '#e21863'


def dark(material, colours, places):
    if material != 'Material #11':
        return colours
    light = colours @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    fur = rgb(NIGHT) * (0.62 + 0.5 * np.clip((light - 0.6) / 0.4, 0, 1))[..., None]
    skin = rgb(BLUE) * (0.75 + 0.7 * np.clip(light, 0, 0.6))[..., None]
    bluish = (colours[..., 2] - colours[..., 0] > 0.09) & (light < 0.78)
    return np.where(bluish[..., None], skin, fur)


forge.repaint(dark)
# Its old horn and its old tail
forge.remove(lambda p, *_: (p.z > 0.70 and (p.x < -0.125 or p.z > 0.815)) or (p.y > 0.16 and p.z > 0.505 and abs(p.x) < 0.06))
HORN = strip((0, '#28558c'), (1, '#4c8ccc'))
horn = plate(
    [(0.02, 0.0), (-0.07, 0.02), (-0.115, 0.13), (-0.055, 0.20), (-0.10, 0.36), (0.03, 0.18), (0.0, 0.115), (0.055, 0.05)],
    lambda x, y, z: (x - 0.09, -0.40 + y * 0.16 + z, 0.70 + y), 0.035, plain(BLUE),
)
forge.hang(horn)
forge.hang(spike((0.12, -0.36, 0.76), (0.20, -0.30, 0.87), 0.035, plain(BLUE), flat=0.5))

FUR = strip((0, NIGHT), (0.34, '#1b2c55'), (0.52, '#a3185c'), (0.72, ROSE), (1, '#f0286f'))
SIDE = -1
claws = [
    # Where each one ends, and how wide it is
    ((-0.34, 0.02, 1.13), 0.15), ((-0.52, 0.16, 1.05), 0.15), ((-0.62, 0.28, 0.90), 0.14), ((-0.60, 0.36, 0.72), 0.12),
]
pieces = []
for (x, y, z), wide in claws:
    root = Vector((-0.10, -0.20, 0.50))
    tip = Vector((x, y, z))
    middle = root.lerp(tip, 0.5) + Vector((-0.02, -0.05, 0.10))
    pieces.append(tube([root, root.lerp(middle, 0.55), middle, middle.lerp(tip, 0.55) + Vector((0, 0, 0.025)), tip], [0.085, 0.10, wide * 0.62, wide * 0.36, 0.004], FUR, 12, 30, flat=0.45, normal=(0.55, -0.8, 0.1)))
forge.hang(join(pieces, 'Claw'))
DARK = plain(NIGHT)
for z, y, out in ((0.60, -0.26, 0.17), (0.52, -0.24, 0.19), (0.44, -0.25, 0.17)):
    forge.hang(spike((-0.09, y, z), (-0.09 - out, y + 0.09, z + 0.05), 0.055, DARK, flat=0.6))
# Its tail: a bow with thorns
TAIL = plain(BLUE)
bow = [(0, 0.15, 0.49), (0, 0.30, 0.53), (0, 0.42, 0.62), (0, 0.47, 0.75)]
forge.hang(tube(bow, [0.035, 0.032, 0.024, 0.003], TAIL, 10))
for t, long in ((0.3, 0.13), (0.55, 0.15), (0.78, 0.12)):
    at = spline([Vector(p) for p in bow], t)
    forge.hang(spike(at, at + Vector((0, 0.12, -0.02)).normalized() * long, 0.022, TAIL))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
