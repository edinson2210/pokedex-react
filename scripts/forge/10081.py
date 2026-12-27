"""Pikachu, belle: a gown of a court"""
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

def gown(x, y, z, old):
    u = np.abs(x)
    return layers(
        x.shape,
        ((z < 0.035), '#2f5fae'),
        ((z < 0.40) & (z > 0.19) & (u < 0.030) & (y < -0.12) & (y > -0.33), '#fbfbf8'),
        ((z < 0.40) & (z > 0.19) & (u < 0.042) & (y < -0.12) & (y > -0.33), '#cdb35a'),
        ((z < 0.245) & (z > 0.205) & (y < -0.24), '#fbfbf8'),
        ((z < 0.205) & (y < -0.27), '#f7d23c'),
        ((z < 0.40), '#2f5fae'),
    )


suit.paint(gown)
from cap import ears

suit.forge.reshape(ears)
BLUE, CREAM, WHITE, GOLD = strip((0, '#27549f'), (0.9, '#3a70c4'), (0.91, '#fbfbf8'), (1, '#fbfbf8')), strip((0, '#fbe9ae'), (1, '#fdf3cf')), plain('#fbfbf8'), plain('#cdb35a', 0.5)
suit.put('Waist_33', skirt(0.215, 0.015, 0.235, 0.315, CREAM))
suit.put('Waist_33', skirt(0.225, 0.175, 0.243, 0.268, WHITE, waves=16, deep=0.012, steps=120))
for s in (1, -1):
    for y, wide, reach in ((-0.05, 0.26, 0.40), (0.10, 0.28, 0.34), (-0.17, 0.17, 0.36)):
        suit.put('Waist_33', leaf((s * 0.20, y, 0.26), (s * reach, y + 0.02, 0.01), wide, BLUE, normal=(s, -0.3, 0.3), widths=(0.6, 0.9, 1.05, 1.15, 0.9), thick=0.02, bend=0.10))
    suit.put('Waist_33', ball((s * 0.205, -0.21, 0.225), (0.032, 0.022, 0.038), GOLD), spike((s * 0.235, -0.27, 0.12), (s * 0.215, -0.23, 0.215), 0.035, GOLD, flat=0.5))
    suit.put('Spine2_18', ball((s * 0.205, -0.10, 0.335), (0.075, 0.085, 0.06), plain('#2f5fae')))
# The hood behind its head
hood = ball((0, 0.0, 0.66), (0.265, 0.20, 0.345), plain('#fbfbf8'), 40, 26)
carve(hood, lambda p: p.y < -0.055 or p.z < 0.36)
apply(hood, 'SOLIDIFY', thickness=0.02, offset=0)
outside = ball((0, 0.0, 0.66), (0.283, 0.222, 0.36), plain('#2f5fae'), 40, 26)
carve(outside, lambda p: p.y < -0.055 or p.z < 0.34)
suit.put('Head_9', hood, outside)
rim = [(math.sin(a) * 0.258, -0.055, 0.66 + math.cos(a) * 0.335) for a in (i / 24 * 4.9 - 2.45 for i in range(25))]
suit.put('Head_9', tube(rim, [0.016, 0.02, 0.016], GOLD, 10, 60))
SAPPHIRE = plain('#2c62c8', 0.25)
suit.put('Spine2_18', *bow((0, -0.335, 0.375), 0.115, WHITE, GOLD, deep=0.03))
suit.put('Spine2_18', ball((0, -0.375, 0.375), (0.026, 0.014, 0.02), SAPPHIRE, 8, 6))
# Feathers at a side of its head
for x, z, tx, tz, wide, colour in ((-0.24, 0.62, -0.42, 0.86, 0.17, '#fbfbf8'), (-0.25, 0.60, -0.33, 0.82, 0.11, '#a89a90'), (-0.25, 0.57, -0.46, 0.70, 0.12, '#fbfbf8'), (-0.24, 0.58, -0.36, 0.50, 0.10, '#dfe6f4')):
    suit.put('Head_9', leaf((x, -0.12, z), (tx, -0.12, tz), wide, plain(colour), widths=(0.4, 1, 1.1, 0.5), thick=0.05, bend=0.1))
suit.put('Head_9', ball((-0.25, -0.15, 0.595), 0.028, SAPPHIRE))
suit.done()
