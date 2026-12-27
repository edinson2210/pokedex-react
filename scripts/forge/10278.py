"""Mega Clefable: a dream hat, big wings of a fairy and headphones"""
# base: 36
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
# Its ears, its curl and its small wings go; its tail too
forge.remove(
    lambda p, *_: (abs(p.x) > 0.17 and p.z > 0.66 + (0.3 - abs(p.x)) * 0.25 and p.y > -0.42)
    or p.y > 0.03
    or (abs(p.x) > 0.3 and p.y > -0.12)
)
forge.close(lambda p: p.y > -0.42)


def slimmer(p, *_):
    """Rounder and shorter, as a child"""
    if p.z < 0.45:
        return Vector((p.x * (0.8 + 0.2 * p.z / 0.45), p.y, p.z))


forge.reshape(slimmer)
WHITE, HAT = plain('#fbeeea'), plain('#fdfbfb')
# A hat that ends in a pompon, over its curl
forge.hang(ball((0, -0.25, 0.80), (0.285, 0.27, 0.085), HAT))
forge.hang(ball((0, -0.24, 0.86), (0.225, 0.21, 0.15), HAT))
forge.hang(tube([(0, -0.24, 0.96), (0.01, -0.24, 1.05), (0.05, -0.25, 1.10)], [0.12, 0.055, 0.045], HAT))
forge.hang(ball((0.055, -0.25, 1.12), 0.058, HAT))

PINK = strip((0, '#e8507f'), (0.12, '#f57e96'), (0.7, '#fb93a2'), (1, '#f9808f'))
DAWN = strip((0, '#ec5a86'), (0.35, '#fb9aa4'), (0.65, '#fbd9a0'), (1, '#fbf39a'))
ROSE = plain('#dc4684')


def wings(s):
    back = 0.05
    big = leaf((s * 0.10, back, 0.55), (s * 1.22, back + 0.10, 0.99), 0.40, PINK, widths=(0.2, 0.75, 1, 0.75, 0), thick=0.02, bend=0.05)
    mid = leaf((s * 0.10, back + 0.02, 0.50), (s * 0.95, back + 0.10, 0.40), 0.32, PINK, widths=(0.2, 0.8, 1, 0.8, 0), thick=0.02)
    low = leaf((s * 0.08, back + 0.04, 0.45), (s * 0.60, back + 0.08, 0.02), 0.30, DAWN, widths=(0.2, 0.6, 1, 0.95, 0), thick=0.02)
    thorns = [
        spike((s * 0.2, back - 0.02, z), (s * (0.2 + x), back - 0.04, z + up), 0.035, ROSE, flat=0.5)
        for z, x, up in ((0.62, 0.22, 0.14), (0.5, 0.26, -0.02), (0.38, 0.2, -0.13))
    ]
    return join([big, mid, low, *thorns], 'Wings')


for wing in both(wings):
    forge.hang(wing)
# Its ears are now like headphones
INK, GLASS = plain('#332b2c'), plain('#a9dcf2', 0.3)
for s in (1, -1):
    forge.hang(tube([(s * 0.26, -0.22, 0.64), (s * 0.43, -0.24, 0.60)], [0.075, 0.115], INK, 20, 6))
    forge.hang(ball((s * 0.435, -0.241, 0.599), (0.028, 0.095, 0.095), INK))
    forge.hang(ball((s * 0.447, -0.243, 0.597), (0.026, 0.068, 0.068), GLASS))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
