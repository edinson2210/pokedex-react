"""Pikachu, pop star: bows and a skirt with waves"""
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

def dress(x, y, z, old):
    u = np.abs(x)
    button = np.hypot(x, z - 0.285) < 0.013
    arm = y < -0.25
    return layers(
        x.shape,
        ((z < 0.035), '#d23a62'),
        ((z < 0.225) & (z > 0.19) & arm & (u > 0.03), '#fbfbf8'),
        (button & (y < -0.12), '#f6ecae'),
        ((z < 0.345) & (z > 0.245) & ~arm, '#fbfbf8'),
        ((z < 0.36) & (z > 0.235) & ~arm, '#ee7fae'),
    )


suit.paint(dress)
PINK = lambda a, b: pick((b < 0.10, '#fbfbf8'), (np.abs(b - 0.42) < 0.10, '#b0479c'), (np.abs(b - 0.27) < 0.06, '#ee6fa4'), other='#e85a94')
FRILL, ROSE, LILAC = drawn('Frill', PINK), strip((0, '#d8407e'), (0.6, '#ee6fa4'), (1, '#f293bb')), plain('#f2a3c4')
WHITE = plain('#fbfbf8')
suit.put('Waist_33', skirt(0.225, 0.135, 0.235, 0.395, FRILL, waves=9, deep=0.026, steps=130))
suit.put('Waist_33', skirt(0.215, 0.115, 0.23, 0.365, WHITE, waves=9, deep=0.022, steps=110))
suit.put('Spine2_18', *bow((0, -0.335, 0.365), 0.105, ROSE, LILAC, deep=0.03))
# The bow of its head, with a ribbon of three colours
RIBBON = drawn('Ribbon', lambda a, b: pick((a < 0.34, '#d8407e'), (a < 0.66, '#fbf3b0'), other='#a0489c'), 128)
suit.put('Head_9', *bow((-0.07, -0.215, 0.775), 0.15, ROSE, plain('#e0407c'), lean=-0.25, deep=0.045))
suit.put('Head_9', leaf((-0.07, -0.225, 0.77), (-0.27, -0.24, 0.66), 0.12, RIBBON, widths=(0.4, 0.8, 1, 1.1), thick=0.015, bend=0.12))
for s in (1, -1):
    # Lashes
    for n in range(2):
        suit.put('Head_9', spike((s * (0.142 + 0.008 * n), -0.345, 0.625 - 0.012 * n), (s * (0.172 + 0.008 * n), -0.345, 0.645 - 0.018 * n), 0.005, plain('#26231f'), 6))
suit.done()
