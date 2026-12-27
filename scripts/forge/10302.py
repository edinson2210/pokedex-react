"""Mega Drampa: a storm that carries it"""
# base: 780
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

forge.apart(lambda p: p.z < 0.42, '-low')


def storm(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    teal = (g - r > 0.10)
    pale = (light(colours) > 0.6) & ~teal & (np.abs(r - b) < 0.2)
    out = np.where(teal[..., None], like(colours, '#12925e', 0.55), colours)
    if material.endswith('-low'):
        out = np.where(pale[..., None], like(colours, '#424b5e', 0.85), out)
    return out


forge.repaint(storm)
forge.remove(lambda p, *_: p.y > 0.13 and p.z < 0.45)
forge.close(lambda p: p.z < 0.5 and p.y > 0)
DARK, BLUE = strip((0, '#2f3644'), (1, '#4a556c')), strip((0, '#55637f'), (1, '#8897bd'))


def curl(at, size, material, s=1, y=0.0, turns=1.6):
    """A cloud that rolls up, as in old paintings"""
    points = []
    for i in range(22):
        t = i / 21
        a = t * turns * math.tau
        r = size * (1 - t * 0.78)
        points.append((at[0] + y, at[1] + s * math.cos(a) * r, at[2] + math.sin(a) * r))
    forge.hang(tube(points, [size * 0.16, size * 0.42, size * 0.36, size * 0.28, size * 0.18], material, 12, 60))
    forge.hang(ball(at, (size * 0.42, size * 0.85, size * 0.85), material, 18, 12))


for s in (1, -1):
    curl((s * 0.20, -0.20, 0.10), 0.12, DARK, 1)
    curl((s * 0.25, 0.02, 0.09), 0.11, BLUE, -1)
    curl((s * 0.23, 0.24, 0.12), 0.13, BLUE, 1)
    curl((s * 0.17, 0.46, 0.17), 0.15, BLUE, -1)
    forge.hang(ball((s * 0.12, 0.10, 0.16), (0.15, 0.34, 0.17), DARK, 20, 14))
    # Its paws of cloud
    forge.hang(tube([(s * 0.13, -0.15, 0.20), (s * 0.17, -0.32, 0.17), (s * 0.16, -0.46, 0.10), (s * 0.16, -0.50, 0.02)], [0.10, 0.115, 0.10, 0.05], DARK, 14, 18))
    for n in range(3):
        forge.hang(spike((s * (0.12 + n * 0.04), -0.53, 0.08), (s * (0.115 + n * 0.045), -0.60, 0.02), 0.018, plain('#d5d8de'), 8))
curl((0, 0.50, 0.34), 0.21, BLUE, 1, turns=1.8)
forge.hang(tube([(0, 0.12, 0.26), (0, 0.32, 0.32), (0, 0.52, 0.22)], [0.19, 0.22, 0.12], DARK, 18, 18))
for y, z, ty, tz in ((0.66, 0.46, 0.80, 0.60), (0.70, 0.30, 0.88, 0.34), (0.60, 0.12, 0.76, 0.02)):
    forge.hang(tube([(0, y - 0.08, z - 0.03), (0, y, z), (0, ty, tz)], [0.07, 0.06, 0.003], BLUE, 12, 12))
LEAFY = strip((0, '#0f7f52'), (1, '#18a86c'))
for n in range(9):
    a = n / 9 * math.tau
    way = Vector((math.sin(a), -math.cos(a), 0))
    root = Vector((0, -0.14, 0.32)) + way * 0.07
    forge.hang(leaf(root, root + way * 0.13 - Vector((0, 0, 0.09)), 0.09, DARK, normal=way + Vector((0, 0, 0.6)), widths=(0.7, 1, 0.7, 0), thick=0.02, bend=0.12))
for s in (1, -1):
    for n in range(4):
        forge.hang(leaf((s * 0.10, 0.0 + n * 0.03, 0.26), (s * (0.16 + 0.03 * n), 0.07 + n * 0.06, 0.44 - n * 0.045), 0.08, LEAFY, normal=(s, -0.4, 0.3), widths=(0.7, 1, 0.7, 0), thick=0.02))
# Its mane, up in the wind
for x, y, z, wide in ((0, -0.18, 1.30, 0.10), (0.09, -0.12, 1.24, 0.09), (-0.09, -0.12, 1.24, 0.09), (0.15, -0.06, 1.12, 0.08), (-0.15, -0.06, 1.12, 0.08), (0.05, 0.02, 1.13, 0.08), (-0.05, 0.02, 1.13, 0.08)):
    root = Vector((x * 0.25, -0.30, 0.95))
    tip = Vector((x, y, z))
    forge.hang(tube([root, root.lerp(tip, 0.45) + Vector((x * 0.35, -0.045, 0.02)), tip], [0.035, wide * 0.55, 0.003], strip((0, '#2f3644'), (0.5, '#4a556c'), (1, '#7f8fb8')), 10, 18, flat=0.5))
for s in (1, -1):
    forge.hang(tube([(s * 0.04, -0.38, 0.93), (s * 0.08, -0.43, 1.0), (s * 0.13, -0.40, 1.06)], [0.012, 0.010, 0.002], plain('#f2d63c'), 8, 14))
forge.hang(tube([(0, -0.37, 0.80), (0, -0.40, 0.72), (0, -0.37, 0.64)], [0.035, 0.04, 0.003], DARK, 10, 12))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
