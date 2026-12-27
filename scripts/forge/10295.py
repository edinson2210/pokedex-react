"""Mega Pyroar: a mane like a great fire"""
# base: 668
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

RED, YELLOW = '#cf1a1f', '#f8d23c'
# Its tail was a straight stick
forge.remove(lambda p, *_: p.y > -0.03 and abs(p.x) < 0.075 and 0.46 < p.z < 0.66)
forge.close()
BROWN, SAND = plain('#4a3c38'), plain('#d2ae74')
forge.hang(tube([(0, -0.10, 0.56), (0, 0.05, 0.50), (0, 0.17, 0.36), (0, 0.32, 0.32), (0, 0.42, 0.42), (0, 0.42, 0.54)], [0.03, 0.021, 0.02], BROWN, 10))
forge.hang(tube([(0, 0.42, 0.51), (0, 0.41, 0.60), (0, 0.37, 0.70), (0, 0.40, 0.79)], [0.02, 0.058, 0.045, 0.003], SAND, 12, flat=0.7))


FACE = Vector((0, -0.68, 0.70))


# Yellow inside and red around. In a tube the picture goes round: yellow is at the front
def ring(a, b):
    front = np.abs(((a - 0.25) % 1) - 0.0)
    front = np.minimum(front, 1 - front) * 2
    return pick(((front < 0.27 * np.sqrt(np.clip(1 - (b / 0.88) ** 2, 0, 1))), YELLOW), other=RED)


FIRE = drawn('Locks', ring, 512)
def lock(angle, long, wide, back=0.10, sway=0.0, start=0.06):
    """A lock that leaves its face at an angle from the top"""
    way = Vector((math.sin(angle), 0, math.cos(angle)))
    aside = Vector((math.cos(angle), 0, -math.sin(angle)))
    root = FACE + way * start
    points = [root + way * long * t + aside * sway * 1.9 * long * math.sin(t * 3.0) + Vector((0, back * t, 0)) for t in (0, 0.33, 0.66, 1)]
    return tube(points, [wide * 0.40, wide * 0.55, wide * 0.42, 0.004], FIRE, 16, 26, flat=0.32, normal=(0, -1, 0))


for s in (1, -1):
    for angle, long, wide, sway in (
        (0.52, 0.52, 0.22, 0.16), (1.02, 0.50, 0.23, 0.14), (1.52, 0.50, 0.22, -0.10),
        (2.02, 0.52, 0.23, -0.14), (2.55, 0.52, 0.22, -0.10),
    ):
        forge.hang(lock(s * angle, long, wide, sway=s * sway))
forge.hang(lock(math.pi, 0.50, 0.20, back=0.02))
# The great one of its top, that bends to a side
crest = [(0, -0.66, 0.78), (0.01, -0.65, 1.02), (-0.02, -0.62, 1.26), (-0.13, -0.58, 1.45), (-0.33, -0.55, 1.55), (-0.52, -0.55, 1.50)]
forge.hang(tube(crest, [0.12, 0.17, 0.15, 0.10, 0.055, 0.004], FIRE, 18, 36, flat=0.4, normal=(0, -1, 0)))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
