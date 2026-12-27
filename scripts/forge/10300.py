"""Mega Hawlucha: a champion with its wings open"""
# base: 701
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

def dressed(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    mask = (g > r + 0.05) & (g > b)
    trim = (r > 0.6) & (g > 0.4) & (r - b > 0.2) & (r - g < 0.4)
    out = np.where(mask[..., None], rgb('#2c2a30') * (0.7 + light(colours))[..., None], colours)
    out = np.where(trim[..., None], like(colours, '#f7cf3c', 0.6), out)
    red = (r - g > 0.25) & (r - b > 0.15) & ~trim
    return np.where(red[..., None], like(colours, '#d8202c', 0.35), out)


forge.repaint(dressed)
forge.remove(lambda p, *_: p.z > 0.845 and p.y > -0.10)
forge.close(lambda p: p.z > 0.75)
SHOULDER, TURN = Vector((0.16, 0.0, 0.50)), math.radians(118)


def lift(p, *_):
    """Its arms go up"""
    x = abs(p.x)
    if p.z > 0.58 or x < 0.17 + (0.5 - p.z) * 0.24 or p.z < 0.06:
        return None
    s = 1 if p.x > 0 else -1
    share = min(1, (x - 0.17 - (0.5 - p.z) * 0.24) / 0.05)
    a = TURN * share
    dx, dz = x - SHOULDER.x, p.z - SHOULDER.z
    return Vector((s * (SHOULDER.x + dx * math.cos(a) - dz * math.sin(a)), p.y, SHOULDER.z + dx * math.sin(a) + dz * math.cos(a)))


forge.reshape(lift)
GREEN = strip((0, '#0c8a63'), (1, '#12a878'))
GOLD, WHITE = strip((0, '#e9b92c'), (1, '#f9ee9a')), plain('#f6f5f3')
for s in (1, -1):
    # The fan of each wing, under its arm
    for n in range(7):
        t = n / 6
        root = Vector((s * (0.16 + 0.34 * t), 0.045, 0.50 + 0.18 * t))
        angle = math.radians(168 - 118 * t)
        long = 0.40 + 0.22 * math.sin(t * math.pi * 0.62)
        tip = root + Vector((s * math.sin(angle) * long, 0.05, math.cos(angle) * long))
        forge.hang(leaf(root, tip, 0.17, GREEN, normal=(0, -1, 0.05), widths=(0.55, 0.95, 1, 0.85, 0.1), thick=0.022, bend=0.05))
    # Ribbons of fire behind its mask
    for n, (x, y, z) in enumerate(((0.10, 0.24, 1.04), (0.17, 0.30, 0.95), (0.06, 0.36, 0.93))):
        way = [(s * 0.02, 0.01, 0.83), (s * (0.05 + 0.02 * n), 0.08, 0.90), (s * x * 0.7, 0.17, 0.89 + 0.03 * n), (s * x, y, z)]
        forge.hang(tube(way, [0.022, 0.028, 0.022, 0.003], strip((0, '#f8a02c'), (1, '#f2601e')), 10, 20, flat=0.5))
# Its collar, and its belt of feathers
for row, (z, r, y0, long, count, material) in enumerate(((0.615, 0.135, -0.075, 0.115, 15, GOLD), (0.645, 0.115, -0.085, 0.10, 13, GOLD), (0.345, 0.115, -0.055, 0.10, 14, WHITE))):
    for n in range(count):
        a = (n + 0.5 * row) / count * math.tau
        way = Vector((math.sin(a), -math.cos(a), 0))
        root = Vector((0, y0, z)) + way * r * 0.85
        forge.hang(spike(root, root + way * long * 0.75 - Vector((0, 0, long * 0.75)), 0.036, material, 8, flat=0.55, normal=(way.x, way.y, 1)))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
