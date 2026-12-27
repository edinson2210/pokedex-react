"""Pikachu Libre: a champion of wrestling"""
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

HEART = [(0.0, 0.655), (0.03, 0.685), (0.05, 0.715), (0.045, 0.745), (0.02, 0.752), (0.0, 0.735), (-0.02, 0.752), (-0.045, 0.745), (-0.05, 0.715), (-0.03, 0.685)]
BOLT = [(-0.018, 0.70), (0.022, 0.70), (0.006, 0.665), (0.028, 0.668), (-0.012, 0.60), (-0.002, 0.645), (-0.026, 0.642)]


def ring_(x, z, cx, cz, rx, rz):
    return np.hypot((x - cx) / rx, (z - cz) / rz)


def libre(x, y, z, old):
    u = np.abs(x)
    face = np.minimum(ring_(u, z, 0.112, 0.545, 0.088, 0.105), ring_(u, z, 0, 0.485, 0.12, 0.08))
    front = y < -0.04
    head = (z > 0.405) & (z < 0.765) & ~((z > 0.70) & (u > 0.105 + (0.765 - z) * 0.6))
    chest = np.hypot(x, z - 0.315)
    zig = 0.013 * np.abs((x * 24) % 2 - 1)
    return layers(
        x.shape,
        (head & front & (inside(HEART, x, z) | inside(BOLT, x, z)), '#fdfdfd'),
        (head & front & (face >= 1) & (face < 1.13), '#fdfdfd'),
        (head & ~(front & (face < 1.13)), '#f59a2a'),
        ((z < 0.045), '#2e2c31'),
        (front & (y > -0.33) & (chest < 0.018), '#fdfdfd'),
        (front & (y > -0.33) & (chest < 0.028), '#2e2c31'),
        (front & (y > -0.33) & (z < 0.385) & (z > 0.255) & (u < 0.10), '#dc4030'),
        ((z < 0.205) & (z > 0.17) & (y < -0.265), '#f7d23c'),
        ((z < 0.40) & (z > 0.225 + zig), '#2e2c31'),
        ((z < 0.225 + zig) & (z > 0.20 + zig), '#fdfdfd'),
        ((z < 0.20 + zig) & (z > 0.10 + zig), '#f59a2a'),
        ((z < 0.10 + zig) & (z > 0.082 + zig), '#fdfdfd'),
        ((z < 0.40), '#2e2c31'),
    )


suit.paint(libre)
suit.done()
