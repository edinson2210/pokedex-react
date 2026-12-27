"""Pikachu, rock star: a leather jacket with fur"""
# base: 25
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import inside, rgb
from shapes import *
from suit import Suit, bow, layers, ring, skirt

suit = Suit()

def leather(x, y, z, old):
    u = np.abs(x)
    zig = 0.012 * np.sign(np.sin(z * 150))
    gem = np.abs((np.arctan2(x, -y - 0.06) * 2.6) % 1 - 0.5) * 0.09 + np.abs(z - 0.145) < 0.017
    return layers(
        x.shape,
        ((z < 0.035), '#d8372a'),
        ((z < 0.185) & gem, '#f4f4f6'),
        ((z < 0.185), '#2e2c31'),
        ((z < 0.215) & (u < 0.035) & (y < -0.1), '#f0cf4a'),
        ((z < 0.215), '#c2281f'),
        ((z < 0.385) & (u < 0.045 + (z - 0.2) * 0.12) & (y < -0.12) & (y > -0.33), '#302e33'),
        ((z < 0.385) & (u < 0.062 + (z - 0.2) * 0.12 + zig) & (y < -0.12), '#5cb83a'),
        ((z < 0.40) & ~((z < 0.205) & (y < -0.26)), '#d8372a'),
    )


suit.paint(leather)
GREY, RED, GOLD = strip((0, '#6f747c'), (1, '#a3a8b0')), strip((0, '#c8281e'), (1, '#e8503a')), strip((0, '#e8c33a'), (1, '#fbf08a'))
for row, (z, r, long) in enumerate(((0.405, 0.215, 0.12), (0.43, 0.205, 0.11), (0.385, 0.215, 0.11))):
    suit.put(
        'Spine2_18',
        ring(z, r, r * 0.92, GREY, 22, lambda root, way, n: spike(root, root + way * long + Vector((0, 0, 0.05 - 0.04 * row + 0.02 * (n % 2))), 0.036, GREY, 7), start=0.62 + row * 0.07, end=math.tau - 0.62 + row * 0.07),
    )
for x, z, tx, tz, wide, material in ((0.10, 0.665, 0.17, 0.80, 0.045, GOLD), (0.085, 0.665, 0.10, 0.86, 0.045, RED), (0.05, 0.67, 0.035, 0.80, 0.04, GOLD), (-0.10, 0.665, -0.18, 0.77, 0.04, RED), (-0.075, 0.67, -0.10, 0.79, 0.038, GOLD)):
    suit.put('Head_9', leaf((x, -0.335, z), (tx, -0.315, tz), wide, material, widths=(0.4, 1, 0.8, 0), thick=0.02, bend=0.12))
suit.done()
