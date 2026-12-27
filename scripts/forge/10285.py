"""Mega Froslass: a tall lady of snow, with a long gown over a cloud"""
# base: 478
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

HEAD, UP = 0.60, 1.22


def tall(p, w, o, v):
    if p.z > 0.585 and not (abs(p.x) > 0.13 and p.y > -0.13 and p.y < 0.02 and p.z < 0.66):
        return Vector((p.x * HEAD, (p.y + 0.06) * HEAD, UP + (p.z - 0.585) * HEAD))
    if abs(p.x) > 0.118 and p.y < 0.17 and not (p.y > 0.01 and p.z > 0.27):
        s = 1 if p.x > 0 else -1
        # Its sleeves, long and wide, a little away
        t = 0.66 - p.z
        return Vector((s * (0.075 + t * 0.42 + (abs(p.x) - 0.14) * 0.8), (p.y + 0.05) * (1 + t * 1.3), 1.17 - t * 1.28))
    k = 0.62 + 0.25 * (1 - p.z / 0.6)
    return Vector((p.x * k, (p.y + 0.12) * k - 0.04, p.z * 2.05 if p.z < 0.585 else UP))


forge.reshape(tall)
WHITE, ICE = plain('#f6f7fd'), strip((0, '#bfe6f5'), (1, '#7cc4e8'))


def gown(a, b):
    """White above and lilac below, with stars of snow"""
    low = np.clip((0.62 - b) / 0.5, 0, 1)[..., None]
    colour = rgb('#f6f7fd') * (1 - low) + rgb('#8f88dc') * low
    border = (b < 0.13) & (b > 0.07)
    star = np.zeros(a.shape, dtype=bool)
    for u, v, r in ((0.25, 0.45, 0.035), (0.19, 0.62, 0.016), (0.31, 0.66, 0.014), (0.22, 0.30, 0.018), (0.72, 0.4, 0.03)):
        x, y = (a - u) * 2.2, b - v
        turn, far = np.arctan2(y, x), np.hypot(x, y)
        star |= far < r * (0.45 + 0.75 * np.abs(np.cos(turn * 3)) ** 6) * 1.5
    return np.where(star[..., None], rgb('#7fd3ef'), np.where(border[..., None], rgb('#5a4fc0'), colour))


GOWN = drawn('Gown', gown, 1024)
forge.hang(tube([(0, -0.05, 0.0), (0, -0.05, 0.10), (0, -0.05, 0.25), (0, -0.05, 0.45), (0, -0.05, 0.62)], [0.31, 0.215, 0.15, 0.115, 0.099], GOWN, 32, 30))
CLOUD = strip((0, '#d3eef7'), (1, '#f4fbfd'))
for n in range(13):
    a = n / 13 * math.tau
    r = 0.075 + 0.02 * math.sin(n * 2.7)
    forge.hang(ball((math.sin(a) * 0.30, -0.05 + math.cos(a) * 0.27, 0.0), (r * 1.2, r * 1.15, r * 0.8), CLOUD, 14, 9))
forge.hang(ball((0, -0.05, -0.02), (0.31, 0.28, 0.055), CLOUD))
HAIR = strip((0, '#f6f7fd'), (0.45, '#eaf3fb'), (1, '#a9d9ee'))
for s in (1, -1):
    forge.hang(tube([(s * 0.07, -0.05, 1.42), (s * 0.085, -0.06, 1.52), (s * 0.06, -0.07, 1.60), (s * 0.095, -0.06, 1.69)], [0.03, 0.026, 0.017, 0.002], ICE, 8, 18))
    # Its veil falls behind, as the wings of a moth
    forge.hang(leaf((s * 0.05, 0.06, 1.36), (s * 0.36, 0.20, 0.52), 0.30, HAIR, normal=(0.2 * s, -1, 0.1), widths=(0.35, 0.7, 1, 1, 0.25), thick=0.015, bend=-0.05, cup=0.1))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
