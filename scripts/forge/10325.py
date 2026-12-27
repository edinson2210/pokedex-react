"""Mega Baxcalibur: its blade is now a great sword of ice"""
# base: 998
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

BLUE, ICE, LILAC, INK = '#2b5f98', '#c5ecf2', '#a9a0dc', '#2d2d33'


def bright(material, colours, places):
    if material != 'BodyA':
        return colours
    r, g, b = np.moveaxis(colours, -1, 0)
    skin = (b - r > 0.05) & (b < 0.62)
    light = (0.72 + 0.9 * np.clip(b, 0, 0.6))[..., None]
    y, z = places[..., 1], places[..., 2]
    chest = np.nan_to_num((z > 0.50) & (z < 0.70) & (y < 0.10) & (np.abs(places[..., 0]) < 0.115 + 0.03 * np.sin(z * 90)))
    out = np.where(skin[..., None], rgb(BLUE) * light, colours)
    return np.where(chest.astype(bool)[..., None], rgb(ICE) * 0.97, out)


forge.repaint(bright)
forge.remove(lambda p, *_: abs(p.x) < 0.062 and p.y > -0.17 and p.z > 0.555 + max(0, -0.05 - p.y) * 0.8 and p.y < 0.40)
# The sword, seen from its side: along its back, up and behind
AT, WAY = Vector((0, -0.10, 0.55)), Vector((0, 0.60, 0.80)).normalized()
ACROSS = Vector((0, 0.80, -0.60)).normalized()
place = lambda x, y, z: AT + ACROSS * x + WAY * y + Vector((z, 0, 0))
EDGE = [
    (-0.10, -0.02), (-0.13, 0.10), (-0.22, 0.17), (-0.14, 0.22), (-0.185, 0.40), (-0.215, 0.62), (-0.285, 0.72), (-0.20, 0.76),
    (-0.155, 0.93), (-0.12, 1.06), (-0.05, 0.965), (0.06, 1.0), (0.10, 1.12), (0.145, 0.97), (0.215, 0.90), (0.175, 0.83),
    (0.20, 0.64), (0.275, 0.56), (0.19, 0.50), (0.155, 0.32), (0.24, 0.22), (0.14, 0.17), (0.12, 0.04), (0.06, -0.06),
]


def ice(a, b):
    grain = np.sin(a * 17 + b * 9) * 0.03
    return pick((b + grain > 0.80, LILAC), ((a > 0.88) | (a < 0.10), LILAC), other=ICE)


forge.hang(plate(EDGE, place, 0.055, drawn('Ice', ice), sharp=True))
DARK = plain(INK, 0.5)
forge.hang(plate([(-0.10, 0.46), (-0.125, 0.66), (-0.08, 0.72), (-0.09, 0.90), (0.0, 0.88), (0.125, 0.86), (0.12, 0.62), (0.075, 0.58), (0.10, 0.44), (0.02, 0.33), (-0.03, 0.42)], place, 0.075, DARK))
forge.hang(plate([(-0.055, 0.17), (-0.07, 0.30), (-0.01, 0.27), (0.06, 0.32), (0.045, 0.14), (0.0, 0.10)], place, 0.075, DARK))
SHARD = strip((0, ICE), (0.6, '#c3d2ee'), (1, LILAC))
for s in (1, -1):
    for root, tip, size in (
        ((0.05, -0.06, 0.60), (0.17, 0.09, 0.76), 0.05), ((0.07, -0.05, 0.53), (0.23, 0.10, 0.58), 0.05),
        ((0.09, -0.12, 0.62), (0.21, -0.03, 0.73), 0.04), ((0.05, -0.20, 0.40), (0.10, -0.33, 0.27), 0.045),
        ((0.06, -0.47, 0.83), (0.11, -0.45, 0.72), 0.025), ((0.05, -0.42, 0.86), (0.115, -0.33, 0.93), 0.025),
    ):
        forge.hang(spike((s * root[0], *root[1:]), (s * tip[0], *tip[1:]), size, SHARD, 6, flat=0.55, power=1))
forge.hang(spike((0, -0.50, 0.88), (0, -0.61, 0.93), 0.028, SHARD, 6, power=1))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
