"""Mega Chandelure: a chandelier with twelve candles"""
# base: 609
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

# Only its glass and the metal around it stay
forge.remove(lambda p, *_: (abs(p.x) > 0.195 or p.z > 0.40 or p.z < 0.125))
INK, BRASS = plain('#26232b', 0.5), strip((0, '#2b2630'), (0.45, '#5f4c3d'), (1, '#8d7257'), rough=0.5)
FIRE = strip((0, '#c9b4ff'), (0.3, '#8f6cff'), (1, '#5b36f0'))
CUP = strip((0, '#26232b'), (0.55, '#4b3f3b'), (1, '#8a7159'), rough=0.5)
# Its column and its crown
forge.hang(tube([(0, 0, 0.14), (0, 0, 0.05), (0, 0, -0.06), (0, 0, -0.12)], [0.075, 0.06, 0.05, 0.03], INK, 12))
forge.hang(spike((0, 0, -0.10), (0, 0, -0.27), 0.05, CUP, sides=4))
forge.hang(tube([(0, 0, 0.37), (0, 0, 0.42), (0, 0, 0.47)], [0.10, 0.055, 0.05], INK, 16))
for a in range(8):
    turn = a / 8 * math.tau
    way = Vector((math.sin(turn), math.cos(turn), 0))
    points = [way * 0.05 + Vector((0, 0, 0.45)), way * 0.115 + Vector((0, 0, 0.50)), way * 0.105 + Vector((0, 0, 0.58)), way * 0.05 + Vector((0, 0, 0.63))]
    forge.hang(tube(points, [0.012, 0.014, 0.012], INK, 8, 14))
    forge.hang(spike(way * 0.05 + Vector((0, 0, 0.62)), way * 0.09 + Vector((0, 0, 0.72)), 0.014, INK, 8))
forge.hang(ball((0, 0, 0.54), (0.055, 0.055, 0.08), plain('#7a5cf0')))


def candle(at, size, phase):
    x, y, z = at
    forge.hang(tube([(x, y, z - size * 0.9), (x, y, z - size * 0.25), (x, y, z + size * 0.35)], [size * 0.16, size * 0.42, size * 0.33], CUP, 12, 10))
    forge.hang(flame((x, y, z + size * 0.2), size * 2.9, size * 1.15, FIRE, lean=0.14, phase=phase, steps=14))


for n in range(4):
    turn = (n + 0.5) / 4 * math.tau
    way = Vector((math.sin(turn), math.cos(turn) * 0.9, 0))
    arm = [way * 0.05 + Vector((0, 0, 0.0)), way * 0.20 + Vector((0, 0, -0.045)), way * 0.38 + Vector((0, 0, 0.0)), way * 0.45 + Vector((0, 0, 0.12))]
    forge.hang(tube(arm, [0.032, 0.028, 0.024], INK, 10))
    candle(tuple(way * 0.455 + Vector((0, 0, 0.20))), 0.10, n)
    curl = [
        way * (0.27 + math.cos(t * 1.5) * (0.085 - t * 0.016)) + Vector((0, 0, 0.06 + math.sin(t * 1.5) * (0.085 - t * 0.016)))
        for t in (i * 0.42 for i in range(11))
    ]
    forge.hang(tube(curl, [0.022, 0.02, 0.012], INK, 8, 30))
for n in range(8):
    turn = n / 8 * math.tau
    way = Vector((math.sin(turn), math.cos(turn), 0))
    arm = [way * 0.04 + Vector((0, 0, -0.04)), way * 0.16 + Vector((0, 0, -0.17)), way * 0.38 + Vector((0, 0, -0.215)), way * 0.53 + Vector((0, 0, -0.13)), way * 0.55 + Vector((0, 0, -0.04))]
    forge.hang(tube(arm, [0.026, 0.022, 0.017], BRASS, 9))
    candle(tuple(way * 0.55 + Vector((0, 0, 0.0))), 0.058, n * 1.7)
great = [(0, 0, 0.60), (-0.05, 0, 0.74), (-0.03, 0, 0.88), (0.07, 0, 1.02), (0.05, 0, 1.18), (-0.02, 0, 1.30), (0.04, 0, 1.46)]
forge.hang(tube(great, [0.05, 0.10, 0.095, 0.085, 0.062, 0.035, 0.002], FIRE, 16, 40, flat=0.7))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
