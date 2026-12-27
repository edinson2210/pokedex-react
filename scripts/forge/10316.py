"""Mega Golisopod: a dark armour, with thorns and more claws"""
# base: 768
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

def rust(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    if 'Eye' in material:
        return colours
    pale = (np.abs(r - b) < 0.12) & (light(colours) > 0.42)
    flesh = (r - g > 0.05) & (r > b) & ~pale
    violet = (b - g > 0.12)
    out = np.where(pale[..., None], like(colours, '#6d7278', 0.8), colours)
    out = np.where(flesh[..., None], like(colours, '#7a5050', 0.55), out)
    return np.where(violet[..., None], rgb('#9b2fb0'), out)


forge.repaint(rust)
arms = lambda p: abs(p.x) > 0.30 and p.z > 0.655 and p.z < 0.90
for s in (1, -1):
    mine = lambda p: arms(p) and p.x * s > 0
    at = Vector((s * 0.30, 0, 0.73))
    # Another pair, raised behind, and its own ones lower and to the front
    raised = Matrix.Translation((s * 0.15, 0.14, 0.86)) @ Matrix.Rotation(-s * 0.95, 4, 'Y') @ Matrix.Scale(0.82, 4) @ Matrix.Translation(-at)
    forge.copy(mine, raised)
    forge.hang(tube([(s * 0.10, 0.08, 0.80), (s * 0.15, 0.14, 0.86), (s * 0.19, 0.14, 0.92)], [0.05, 0.04, 0.035], plain('#6d7278'), 10, 8))


def lower(p, *_):
    """Its great arms come down and to the front, bigger"""
    x = abs(p.x)
    if x < 0.27 or p.z < 0.60 or p.z > 0.90:
        return None
    s = 1 if p.x > 0 else -1
    a = 0.62 * min(1, (x - 0.27) / 0.10)
    grow = 1 + 0.5 * min(1, max(0, (x - 0.38) / 0.1))
    long, off = x - 0.27, (p.z - 0.73) * grow
    return Vector((s * (0.27 + long * math.cos(a) - off * math.sin(a) * 0.4), p.y * grow - long * 0.45, 0.73 - long * math.sin(a) + off * math.cos(a)))


forge.reshape(lower)
THORN = strip((0, '#7b2391'), (1, '#b23fc6'))
for s in (1, -1):
    for t, long in ((0.30, 0.16), (0.42, 0.19), (0.54, 0.15)):
        at = Vector((s * (0.27 + t * 0.81), -0.02 - t * 0.45 + 0.05, 0.735 - t * 0.58))
        forge.hang(spike(at, at + Vector((s * 0.05, 0.10, long)), 0.045, THORN, 6, flat=0.5))
    for z, y, x in ((0.90, 0.02, 0.17), (0.78, 0.16, 0.20)):
        forge.hang(spike((s * x * 0.8, y, z), (s * (x + 0.12), y + 0.10, z + 0.11), 0.045, THORN, 6, flat=0.5))
    # Its whiskers, as lightning
    way = [(0.015, -0.41), (0.085, -0.38), (0.075, -0.30), (0.17, -0.28), (0.15, -0.20), (0.24, -0.14)]
    heights = [0.70, 0.78, 0.86, 0.93, 1.02, 1.14]
    forge.hang(tube([(s * x, y - 0.02, z) for (x, y), z in zip(way, heights)], [0.02, 0.018, 0.016, 0.013, 0.003], THORN, 8, 40, flat=0.6))
    for y in (-0.13, 0.03, 0.17):
        forge.hang(spike((0, y, 0.955 - abs(y) * 0.1), (0, y + 0.03, 1.0), 0.04, plain('#4f9484'), 3))
forge.hang(tube([(0, -0.42, 0.69), (0, -0.44, 0.60), (0, -0.40, 0.50)], [0.022, 0.018, 0.003], THORN, 8, 14, flat=0.6))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
