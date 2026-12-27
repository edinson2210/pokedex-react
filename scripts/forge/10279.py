"""Mega Victreebel: a great bag, tied by its own vine, with a crown of leaves"""
# base: 71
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

forge.remove(lambda p, *_: abs(p.x) > 0.205 or (abs(p.x) > 0.17 and 0.27 < p.z < 0.375) or p.z > 0.835 or p.z < 0.50 or p.y > -0.095)
forge.close(lambda p: p.z < 0.7)
MIDDLE = -0.31


def bag(p, *_):
    """Its belly swells, and its neck and its head get thin"""
    t = (p.z - 0.2) / 0.4
    if p.z < 0.6:
        t = max(0, min(1, t))
        far = math.hypot(p.x, p.y - MIDDLE)
        # As round as a bag that lies on the ground
        full = 0.205 - 0.05 * t if t > 0.12 else 0.06 + 1.1 * t
        wide = 0.56 * math.sin(math.pi * (0.10 + 0.83 * t)) ** 0.6 / full if far > 1e-3 else 1
        return Vector((p.x * wide, (p.y - MIDDLE) * wide * 0.92, -0.20 + (t ** 1.15) * 0.76))
    k = 0.64
    return Vector((p.x * k, (p.y - MIDDLE) * k, 0.56 + (p.z - 0.6) * 0.95))


forge.reshape(bag)
# The bag itself, round as one that lies on the ground, with its spots
SPOTS = [(0.12, 0.62, 0.030), (0.21, 0.40, 0.034), (0.30, 0.66, 0.026), (0.36, 0.36, 0.03), (0.52, 0.58, 0.035), (0.66, 0.42, 0.03), (0.80, 0.62, 0.032), (0.92, 0.38, 0.034)]


def bagged(a, b):
    skin = rgb('#ecd935') * (0.78 + 0.24 * np.clip(b * 1.4, 0, 1))[..., None]
    for u, v, r in SPOTS:
        x, y = (a - u) * 1.7, b - v
        turn = np.arctan2(y, x)
        skin = np.where((np.hypot(x, y) < r * (1 + 0.22 * np.cos(4 * turn + u * 9)))[..., None], rgb('#b5a52a'), skin)
    return skin


forge.hang(ball((0, 0, 0.17), (0.57, 0.53, 0.385), drawn('Bag', bagged, 1024), 40, 26))
VINE = plain('#8a5a3b')
coil = [(math.sin(a) * 0.125, -math.cos(a) * 0.125, 0.555 + a * 0.0030) for a in (i * math.tau / 12 for i in range(42))]
forge.hang(tube(coil, [0.017, 0.017], VINE, 8, 120))
forge.hang(tube([(-0.12, 0.03, 0.60), (0.02, -0.16, 0.56), (0.22, -0.30, 0.50), (0.42, -0.22, 0.42), (0.55, 0.0, 0.44), (0.42, 0.14, 0.55), (0.14, 0.12, 0.60)], [0.016, 0.016], VINE, 8, 50))
forge.hang(tube([(0.0, 0.10, 0.66), (0.10, 0.16, 0.70), (0.20, 0.10, 0.80), (0.17, 0.02, 0.93), (0.04, 0.03, 0.93)], [0.016, 0.014], VINE, 8, 40))
forge.hang(tube([(-0.44, 0.08, 0.30), (-0.62, 0.05, 0.32), (-0.68, 0.0, 0.44), (-0.60, 0.0, 0.52)], [0.018, 0.013], VINE, 8, 30))
LIP = plain('#e88fa0')
forge.hang(tube([(math.sin(a) * 0.105, -math.cos(a) * 0.10, 0.775 + 0.012 * math.cos(3 * a)) for a in (i / 16 * math.tau for i in range(17))], [0.034, 0.034], LIP, 10, 40))


def flame_leaf(a, b):
    aside = np.abs(a - 0.5) * 2
    warm = np.clip((b - 0.42) / 0.45 + np.maximum(0, aside - 0.55) * 0.8, 0, 1)[..., None]
    green = rgb('#8fc63d') * (1 - np.clip((b - 0.2) * 0.6, 0, 1))[..., None] + rgb('#c9dd4a') * np.clip((b - 0.2) * 0.6, 0, 1)[..., None]
    colour = green * (1 - warm) + rgb('#f58a52') * warm
    return np.where(((aside < 0.03) & (b < 0.7))[..., None], rgb('#5f9a34'), colour)


LEAF = drawn('Leaf', flame_leaf)
TOP = Vector((0, 0.0, 0.80))
for angle, long, wide, y in ((0, 0.66, 0.40, 0.03), (0.55, 0.58, 0.32, 0.0), (-0.55, 0.58, 0.32, 0.0), (1.1, 0.50, 0.28, -0.03), (-1.1, 0.50, 0.28, -0.03), (0.28, 0.50, 0.28, -0.08), (-0.3, 0.50, 0.28, -0.08), (0.75, 0.52, 0.3, 0.12), (-0.75, 0.52, 0.3, 0.12), (0, 0.56, 0.32, 0.14)):
    tip = TOP + Vector((math.sin(angle) * long, y * 1.6, math.cos(angle) * long))
    forge.hang(leaf(TOP + Vector((0, y * 0.3, 0)), tip, wide, LEAF, widths=(0.3, 0.95, 1.05, 0.62, 0), thick=0.02, bend=0.10, cup=-0.05))
for x, y, z, tx, tz in ((0.36, -0.30, 0.38, 0.56, 0.60), (-0.34, -0.20, 0.42, -0.42, 0.66)):
    forge.hang(leaf((x, y, z), (tx, y - 0.10, tz), 0.17, LEAF, widths=(0.5, 1.1, 0.9, 0), thick=0.03, bend=0.2, normal=(0.2, -1, 0.5)))
forge.hang(leaf((-0.61, 0, 0.51), (-0.55, -0.02, 0.66), 0.09, LEAF, widths=(0.4, 1, 0.8, 0), thick=0.03))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
