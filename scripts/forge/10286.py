"""Mega Emboar: a robe of fire and a staff that burns"""
# base: 500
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

forge.without('EnbuohFireNl')
forge.remove(lambda p, *_: p.y > 0.015 and abs(p.x) < 0.12 and p.z < 0.42)
forge.close(lambda p: p.y > -0.1 and p.z < 0.45)
OUT, IN, COAL = '#ef5a36', '#f9b43a', plain('#33302f')


def tongue(a, b):
    front = np.abs(a - 0.25)
    front = np.minimum(front, 1 - front) * 2
    return pick((front < 0.27 * np.sqrt(np.clip(1 - (b / 0.86) ** 2, 0, 1)), IN), other=OUT)


FIRE, RED = drawn('Fire', tongue), strip((0, '#e8482e'), (1, '#f0683e'))
ribbon = lambda points, sizes, material=FIRE: forge.hang(tube(points, sizes, material, 14, 26, flat=0.4, normal=(0, -1, 0.1)))
for s in (1, -1):
    # The great flames of its shoulders
    ribbon([(s * 0.30, -0.28, 0.66), (s * 0.40, -0.26, 0.82), (s * 0.36, -0.25, 0.98), (s * 0.45, -0.24, 1.14)], [0.10, 0.12, 0.075, 0.003])
    ribbon([(s * 0.22, -0.32, 0.64), (s * 0.31, -0.31, 0.78), (s * 0.29, -0.30, 0.92)], [0.07, 0.075, 0.003], RED)
    # Those of its chest, that open from the middle
    for z, x, up, wide in ((0.44, 0.30, 0.27, 0.075), (0.55, 0.27, 0.14, 0.07)):
        ribbon([(0, -0.55, z), (s * x * 0.55, -0.55, z + up * 0.35), (s * x, -0.46, z + up)], [wide * 0.7, wide, 0.003])
    forge.hang(spike((s * 0.10, -0.46, 0.74), (s * 0.13, -0.50, 0.87), 0.02, plain('#f4f2ee')))
    # Its crest
    ribbon([(s * 0.01, -0.36, 0.88), (s * 0.03, -0.35, 0.99), (s * 0.12, -0.34, 1.09)], [0.035, 0.045, 0.003], COAL)
ribbon([(0, -0.36, 0.88), (0, -0.35, 1.0), (0, -0.34, 1.07)], [0.04, 0.035, 0.003], COAL)
# A skirt of flames
for row, (z, r, long) in enumerate(((0.33, 0.31, 0.22), (0.26, 0.315, 0.20))):
    for n in range(14):
        a = (n + row * 0.5) / 14 * math.tau
        root = Vector((math.sin(a) * r, -0.24 - math.cos(a) * r * 0.93, z))
        tip = Vector((math.sin(a) * (r + 0.07), -0.24 - math.cos(a) * (r + 0.07) * 0.93, z - long))
        forge.hang(leaf(root, tip, 0.17, RED, normal=(math.sin(a), -math.cos(a), 0.3), widths=(0.9, 1, 0.75, 0), thick=0.02, bend=0.06))
ribbon([(-0.22, -0.12, 0.26), (-0.42, -0.06, 0.16), (-0.58, -0.10, 0.13)], [0.06, 0.07, 0.10, 0.003], RED)
# Its staff, that it holds with a hand
SHAPE = [(0.0, -0.72), (0.055, -0.55), (0.005, -0.38), (0.06, -0.22), (0.0, -0.05), (0.055, 0.12), (0.0, 0.28), (0.05, 0.44), (0.02, 0.58)]


def staff(wide, material, thick):
    left = [(x - wide, z) for x, z in SHAPE]
    right = [(x + wide, z) for x, z in reversed(SHAPE)]
    forge.hang(plate(left + right, lambda x, y, z: (0.74 + x, -0.44 + z, 0.62 + y), thick, material))


staff(0.034, plain(OUT), 0.035)
staff(0.013, plain(IN), 0.045)
for s in (1, -1):
    forge.hang(tube([(0.76, -0.44, 1.17), (0.76 + s * 0.05, -0.44, 1.27), (0.76 + s * 0.13, -0.44, 1.28), (0.76 + s * 0.16, -0.44, 1.21)], [0.032, 0.034, 0.028, 0.003], plain(OUT), 10, 20, flat=0.5, normal=(0, -1, 0)))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
