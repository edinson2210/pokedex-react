"""Mega Meganium: three crowns of petals around its neck, and curled feelers"""
# base: 154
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

# Its old flower and its straight feelers have a material of their own
forge.without('Material #77')

#: Along its neck, from its body to its head
NECK = Vector((0, -0.27, 0.28)).normalized()
SIDE = Vector((1, 0, 0))
UP = NECK.cross(SIDE) * -1


def petals(name, main, tip, dash):
    """Pointed petals, lighter at their border, some with a mark in the middle"""

    def colour(a, b):
        aside = np.abs(a - 0.5) * 2
        return pick((dash & (aside < 0.10 * (1 - b) + 0.02) & (b > 0.42) & (b < 0.85), dash_colour(name)), ((b > 0.8) | (aside > 0.86), tip), other=main)

    return drawn(name, colour, 256)


def dash_colour(name):
    return {'Red': '#fbf4f2', 'Pink': '#fbf4f2', 'White': '#e8484e'}[name]


def crown(at, reach, back, material, count, start, wide):
    pieces = []

    def petal(angle, n):
        way = SIDE * math.sin(angle) + UP * math.cos(angle)
        root = Vector(at) + way * 0.03
        tip = Vector(at) + way * reach - NECK * back
        return leaf(root, tip, wide, material, normal=NECK, widths=(0.4, 0.9, 1.05, 0.75, 0), thick=0.03, bend=0.10, cup=-0.10)

    for row in (0, 1):
        start_row = start + row * math.pi / count
        pieces += around(count, petal, start_row)
        at = Vector(at) - NECK * 0.028
        reach *= 1.10
    forge.hang(join(pieces, 'Crown'))


crown((0, -0.345, 0.585), 0.205, 0.05, petals('Red', '#e5363c', '#d3262f', True), 7, 0, 0.17)
crown((0, -0.255, 0.485), 0.265, 0.12, petals('Pink', '#ee6f9f', '#f79dbd', True), 7, 0.3, 0.20)
crown((0, -0.165, 0.395), 0.305, 0.15, petals('White', '#fbf3f5', '#ffffff', True), 7, 0.1, 0.23)
GOLD, LEAFY = plain('#f3d533'), strip((0, '#4cae4e'), (1, '#1f8a3c'))
for s in (1, -1):
    stalk = [(s * 0.025, -0.53, 0.70), (s * 0.05, -0.57, 0.80), (s * 0.075, -0.575, 0.90), (s * 0.12, -0.57, 1.0)]
    forge.hang(tube(stalk, [0.0085, 0.0085, 0.008], GOLD, 8))
    turn = [
        (s * (0.075 + math.sin(a) * 0.036 + 0.036), -0.575, 0.90 + math.cos(a) * 0.045)
        for a in (i / 10 * math.tau for i in range(11))
    ]
    forge.hang(tube(turn, [0.0085, 0.0085], GOLD, 8))
    forge.hang(tube([(s * 0.115, -0.57, 0.99), (s * 0.15, -0.565, 1.04), (s * 0.20, -0.56, 1.07)], [0.012, 0.024, 0.026, 0.004], GOLD, 10))
    for x, y in ((0.115, -0.145), (0.115, 0.205)):
        frill = around(
            9,
            lambda a, n: leaf(
                (s * x + math.sin(a) * 0.05, y + math.cos(a) * 0.055, 0.085),
                (s * x + math.sin(a) * 0.098, y + math.cos(a) * 0.105, 0.022),
                0.07, LEAFY, normal=(math.sin(a), math.cos(a), 0.8), widths=(0.8, 1, 0.8, 0.1), thick=0.012,
            ),
        )
        forge.hang(join(frill, 'Frill'))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
