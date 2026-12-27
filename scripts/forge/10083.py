"""Pikachu, doctor: a white coat and dizzy glasses"""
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

def coat(x, y, z, old):
    u = np.abs(x)
    front = (y < -0.12) & (y > -0.33)
    arm = y < -0.25
    neck = 0.40 - z
    return layers(
        x.shape,
        ((z < 0.035), '#2c2a2e'),
        ((z < 0.125), '#38363b'),
        ((z < 0.205) & (y < -0.29) & (u > 0.03), '#f7d23c'),
        (front & (z < 0.40) & (u < neck * 0.55) & (z > 0.32), '#fbfbf8'),
        (front & (z < 0.40) & (u < neck * 0.55 + 0.013) & (z > 0.30), '#6b4a38'),
        (front & (z < 0.40) & (u < 0.075 - (z - 0.13) * 0.10), '#62a83c'),
        ((z < 0.40), '#f8f8fa'),
    )


suit.paint(coat)
WHITE, INK, HAIR, LEAFY = plain('#f8f8fa'), plain('#2f2d32'), strip((0, '#6e4a3a'), (1, '#8a6250')), plain('#7cc05a')
# The skirts of its coat, open at the front
for n in range(9):
    a = 0.62 + (math.tau - 1.24) * n / 8
    way = Vector((math.sin(a), -math.cos(a), 0))
    root = Vector((way.x * 0.235, -0.06 + way.y * 0.215, 0.24))
    suit.put('Waist_33', leaf(root, root + way * 0.10 - Vector((0, 0, 0.19)), 0.20, WHITE, normal=way + Vector((0, 0, 0.3)), widths=(0.85, 1, 1.1, 1, 0.75), thick=0.02, bend=0.06))
# Its cap of doctor
suit.put('Head_9', tube([(0, -0.12, 0.735), (0, -0.12, 0.80)], [0.175, 0.165], INK, 28, 4))
place = lambda x, y, z: Vector((x, -0.12 + y, 0.812 + z))
suit.put('Head_9', plate([(0, -0.25), (0.25, 0), (0, 0.25), (-0.25, 0)], place, 0.018, INK), ball((0, -0.12, 0.826), 0.014, INK))
suit.put('Head_9', tube([(0, -0.12, 0.826), (0.14, -0.14, 0.828), (0.245, -0.13, 0.79), (0.25, -0.15, 0.70)], [0.006, 0.006], INK, 6, 24))
suit.put('Head_9', ball((0.25, -0.15, 0.685), 0.034, drawn('Ball', lambda a, b: pick((np.hypot((a - 0.5) * 2, b - 0.5) < 0.12, '#fbfbf8'), (np.abs(b - 0.5) < 0.06, '#26231f'), (b > 0.5, '#d8372a'), other='#fbfbf8'), 128)))
suit.put('Head_9', tube([(0.25, -0.15, 0.655), (0.255, -0.15, 0.57)], [0.012, 0.026], INK, 10, 6))
# Its fringe and its braids
for n in range(6):
    x = -0.115 + n * 0.046
    y = -0.335 + abs(x) * 0.28
    suit.put('Head_9', leaf((x * 0.92, y + 0.045, 0.75), (x, y - 0.02, 0.648), 0.056, HAIR, normal=(x * 2, -1, 0.35), widths=(0.9, 1, 1, 0.8), thick=0.03, bend=0.12))
for s in (1, -1):
    chain = [(0.225, 0.70, 0.045), (0.275, 0.66, 0.042), (0.305, 0.605, 0.039), (0.315, 0.545, 0.036)]
    for x, z, r in chain:
        suit.put('Head_9', ball((s * x, -0.12, z), (r, r * 0.9, r * 0.95), HAIR, 14, 10))
    suit.put('Head_9', *bow((s * 0.318, -0.145, 0.50), 0.055, LEAFY, LEAFY, deep=0.016))
    suit.put('Head_9', spike((s * 0.318, -0.12, 0.505), (s * 0.325, -0.12, 0.425), 0.034, HAIR, power=0.5))
# Glasses that turn


def swirl(a, b):
    x, y = (a - 0.5) * 2, (b - 0.5) * 2
    far, turn = np.hypot(x, y), np.arctan2(y, x) / math.tau
    return pick((far > 0.86, '#26231f'), (np.abs((far * 2.6 - turn) % 1 - 0.5) < 0.17, '#3a383d'), other='#fbfbf8')


GLASS = drawn('Glass', swirl, 256)
for s in (1, -1):
    way = Vector((s * 0.30, -1, 0)).normalized()
    side = Vector((-way.y, way.x, 0))
    middle = Vector((s * 0.108, -0.372, 0.592))
    disc = [(math.cos(a) * 0.068, math.sin(a) * 0.068) for a in (i / 32 * math.tau for i in range(32))]
    suit.put('Head_9', plate(disc, lambda x, y, z: middle + side * x + Vector((0, 0, y)) + way * z, 0.012, GLASS))
suit.put('Head_9', tube([(-0.045, -0.392, 0.60), (0, -0.402, 0.606), (0.045, -0.392, 0.60)], [0.006, 0.006], INK, 8, 10))
suit.done()
