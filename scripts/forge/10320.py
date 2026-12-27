"""Mega Scovillain: two heads on long necks, and a mantle of dry leaves"""
# base: 952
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

forge.apart(lambda p: 0.375 < p.z < 0.80 and abs(p.x) < 0.17, '-neck')


def dry(material, colours, places):
    green = colours[..., 1] > colours[..., 0] + 0.03
    if material.endswith('-neck'):
        return np.where(green[..., None], rgb('#2e2d30') * (0.75 + light(colours) * 0.6)[..., None], colours)
    return colours


forge.repaint(dry)


def stretch(p, *_):
    """The red head goes up, and the green one to a side"""
    t = max(0, min(1, (p.z - 0.52) / 0.20))
    t = t * t * (3 - 2 * t)
    if p.z > 0.5 and p.x < -0.005:
        return p + Vector((0.13, 0.0, 0.25)) * t
    if p.z > 0.5 and p.x > 0.005:
        return p + Vector((0.17, -0.05, 0.0)) * t


forge.reshape(stretch)
IVORY = strip((0, '#d9d6c4'), (0.4, '#f6f4ea'), (1, '#ffffff'))
DRY, FIRE = strip((0, '#232225'), (1, '#3a393d')), strip((0, '#f0a13a'), (1, '#f0502c'))
RED_AT, GREEN_AT = Vector((-0.09, -0.12, 1.24)), Vector((0.41, -0.17, 0.98))
for x, y, z, long, size in ((0, -0.10, 0.0, 0.24, 0.038), (-0.075, -0.04, -0.02, 0.17, 0.03), (0.075, -0.04, -0.02, 0.17, 0.03), (0, 0.05, -0.03, 0.18, 0.032)):
    root = RED_AT + Vector((x, y, z - 0.03))
    forge.hang(spike(root, root + Vector((x * 0.6, 0.05, long)), size, IVORY, power=0.6))
for x, z, tx, tz in ((0, -0.03, 0.0, 0.15), (-0.12, -0.10, -0.23, 0.02), (0.12, -0.10, 0.23, 0.02)):
    root = GREEN_AT + Vector((x, 0.0, z))
    forge.hang(leaf(root, root + Vector((tx - x, 0.05, tz - z)), 0.12, IVORY, widths=(0.8, 1, 0.7, 0.1), thick=0.045))
# Its mantle
for n in range(11):
    a = n / 11 * math.tau
    way = Vector((math.sin(a), -math.cos(a) * 0.8, 0))
    long = 0.20 + 0.09 * (n % 3)
    root = Vector((0, 0.05, 0.545)) + way * 0.035
    middle = root + way * long * 0.55 + Vector((0, 0, 0.015))
    forge.hang(tube([root, middle, root + way * long - Vector((0, 0, 0.13 + 0.03 * (n % 2)))], [0.05, 0.052, 0.003], DRY, 10, 16, flat=0.35, normal=(way.x * 0.3, way.y * 0.3, 1)))
for s in (1, -1):
    forge.hang(tube([(s * 0.05, 0.05, 0.54), (s * 0.20, 0.09, 0.60), (s * 0.27, 0.11, 0.55), (s * 0.40, 0.13, 0.61)], [0.03, 0.024, 0.02, 0.003], DRY, 8, 24, flat=0.5))
    # White nails at the end of its legs
    forge.hang(ball((s * 0.235, -0.115, 0.055), (0.075, 0.035, 0.05), IVORY, 16, 10))
# A tongue of fire
bolt = [(0.07, -0.10, 0.46), (0.13, -0.20, 0.33), (0.10, -0.22, 0.28), (0.19, -0.27, 0.15), (0.17, -0.28, 0.10), (0.25, -0.32, -0.04)]
forge.hang(tube(bolt, [0.03, 0.05, 0.035, 0.04, 0.025, 0.003], strip((0, '#f0502c'), (1, '#f2603a')), 8, 50, flat=0.35, normal=(0, -1, 0)))
forge.hang(tube([(0.41, -0.33, 0.80), (0.43, -0.42, 0.74), (0.40, -0.47, 0.69), (0.45, -0.53, 0.62)], [0.02, 0.022, 0.016, 0.003], FIRE, 8, 24, flat=0.5))
for y, z, long in ((0.23, 0.29, 0.10), (0.30, 0.285, 0.085), (0.36, 0.285, 0.065)):
    forge.hang(spike((0, y, z - 0.02), (0, y + 0.03, z + long), 0.024, IVORY, power=0.6))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
