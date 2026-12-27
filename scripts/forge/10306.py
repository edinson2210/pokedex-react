"""Mega Chimecho: it hangs from a great golden ring, among small chimes"""
# base: 358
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

SMALL = 0.5
forge.reshape(lambda p, *_: Vector((p.x * SMALL, p.y * SMALL, 0.90 - (1 - p.z) * SMALL)))
GOLD, RED, WHITE, SKY = plain('#f5dc62', 0.5), plain('#e8315a'), plain('#f8f9fd'), plain('#cdeef5', 0.4)
MIDDLE = Vector((0, 0, 0.48))


def ring(at, r, wide, deep, start, end, taper=False):
    turns = [start + (end - start) * i / 24 for i in range(25)]
    points = [Vector(at) + Vector((math.sin(a) * r, 0, math.cos(a) * r)) for a in turns]
    sizes = [0.35 * deep, deep, deep, deep, 0.35 * deep] if taper else [deep, deep]
    forge.hang(tube(points, sizes, GOLD, 12, 70, flat=wide / deep, normal=(0, -1, 0.001)))


ring(MIDDLE, 0.46, 0.045, 0.03, -math.pi * 0.965, math.pi * 0.965, taper=True)
for s in (1, -1):
    ring((s * 0.255, 0, 0.56), 0.125, 0.04, 0.02, 0, math.tau)
    forge.hang(tube([(s * 0.36, 0, 0.44), (s * 0.24, 0, 0.415), (s * 0.12, 0, 0.375), (0, 0, 0.365)], [0.022, 0.022], GOLD, 10, 20, flat=1.8, normal=(0, -1, 0.001)))
    forge.hang(tube([(s * 0.45, 0, 0.56), (s * 0.55, 0, 0.58), (s * 0.63, 0, 0.60)], [0.035, 0.06, 0.055, 0.02], GOLD, 14, 14))
    # An arm that ends in a hand, with its stripes
    arm = [(s * 0.05, 0, 0.98), (s * 0.18, 0, 1.03), (s * 0.31, 0, 1.12), (s * 0.41, 0, 1.23)]
    stripes = strip((0, '#e8315a'), (0.34, '#e8315a'), (0.36, '#f8f9fd'), (0.62, '#f8f9fd'), (0.64, '#e8315a'), (1, '#e8315a'))
    forge.hang(tube(arm, [0.04, 0.095, 0.12, 0.125, 0.10], stripes, 18, 30))
    forge.hang(ball((s * 0.40, 0, 1.22), (0.105, 0.10, 0.10), RED))
    for x, z, tx, tz, colour in ((0.42, 1.25, 0.53, 1.24, RED), (0.41, 1.27, 0.47, 1.38, RED), (0.37, 1.27, 0.36, 1.37, WHITE)):
        forge.hang(tube([(s * x, 0, z), (s * tx, 0, tz)], [0.045, 0.05, 0.045, 0.012], colour, 12, 10))
forge.hang(ball((0, 0, 0.96), (0.075, 0.07, 0.05), GOLD))


def chime(x, z, size, colour):
    forge.hang(tube([(x, 0, z + size * 1.5), (x, 0, z)], [0.004, 0.004], GOLD, 6, 3))
    pattern = lambda a, b: pick((np.abs(b - 0.45 - 0.08 * np.sign(np.sin(a * 40))) < 0.07, colour), other='#d6f1f7')
    forge.hang(ball((x, 0, z), (size, size, size * 0.72), drawn(f'Chime{x}', pattern, 128)))
    paper = lambda a, b: pick((b < 0.42 + 0.10 * np.sign(np.sin(a * 9)), colour), other='#d6f1f7')
    outline = [(-0.45, 0), (0.45, 0), (0.6, -3.2), (0.05, -2.7), (-0.5, -3.3)]
    forge.hang(plate([(u * size, v * size) for u, v in outline], lambda a, b, c: (x + a + b * -0.06, c, z - size * 0.6 + b), 0.008, drawn(f'Paper{x}', paper, 128)))


for s in (1, -1):
    chime(s * 0.59, 0.45, 0.052, '#e8315a')
    chime(s * 0.32, 0.36, 0.042, '#2d78a8')
    chime(s * 0.195, 0.355, 0.042, '#5aa83c')

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
