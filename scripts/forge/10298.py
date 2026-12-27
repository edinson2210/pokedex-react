"""Mega Barbaracle: eight hands, on a single leg"""
# base: 689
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

COAL, ORANGE, STONE = '#2d2e33', '#f0713a', '#c3c7cf'


def burnt(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    pink = (r - b > 0.10) & (r > 0.52) & (r - g > 0.12)
    green = (r - b > 0.05) & (light(colours) < 0.5) & ~pink
    shell = b - r > 0.03
    white = (light(colours) > 0.55) & ~pink & (g > b)
    out = np.where(pink[..., None], like(colours, ORANGE, 0.62), colours)
    out = np.where(green[..., None], rgb(COAL) * (0.75 + light(colours))[..., None], out)
    out = np.where(shell[..., None], rgb(STONE) * np.clip(0.55 + light(colours) * 0.75, 0, 1.05)[..., None], out)
    return np.where(white[..., None], rgb('#3a3b41'), out)


forge.repaint(burnt)
# Its old legs
forge.remove(lambda p, *_: p.z < 0.285 and abs(p.x) < 0.385 and (abs(p.x) > 0.165 or p.z < 0.185))
upper = lambda p: p.z > 0.605 and abs(p.x) > 0.17
for s in (1, -1):
    mine = lambda p: upper(p) and p.x * s > 0
    at = Vector((s * 0.22, 0.02, 0.60))
    for turn, size, y in ((0.62, 1.0, 0.02), (1.22, 0.98, -0.03)):
        matrix = Matrix.Translation(at + Vector((s * turn * 0.05, y, -turn * 0.06))) @ Matrix.Rotation(s * turn, 4, 'Y') @ Matrix.Scale(size, 4) @ Matrix.Translation(-at)
        forge.copy(mine, matrix)


def bands(a, b):
    zig = np.abs(((a * 6) % 1) - 0.5)
    row = (b * 3.2 + zig * 0.35) % 1
    return pick((row < 0.5, ORANGE), other=COAL)


forge.hang(tube([(0, 0, 0.27), (0, 0, 0.08), (0, 0, -0.14), (0, 0, -0.33)], [0.10, 0.075, 0.08, 0.10], drawn('Leg', bands), 20, 20))
for n in range(5):
    a = n / 5 * math.tau
    forge.hang(spike((math.sin(a) * 0.07, -math.cos(a) * 0.07, -0.30), (math.sin(a) * 0.17, -math.cos(a) * 0.17, -0.36), 0.04, plain('#f3f3f0')))
for s in (1, -1):
    forge.hang(spike((s * 0.075, 0.0, 0.80), (s * 0.10, -0.03, 1.02), 0.024, strip((0, '#f0713a'), (0.4, '#f7f1ea'), (1, '#ffffff'))))
    forge.hang(spike((s * 0.17, -0.13, 0.60), (s * 0.18, -0.17, 0.72), 0.05, plain(COAL), 4))
    forge.hang(spike((s * 0.10, -0.10, 0.32), (s * 0.11, -0.14, 0.42), 0.04, plain(COAL), 4))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
