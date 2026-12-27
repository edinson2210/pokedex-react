"""Mega Staraptor: ash feathers, wings on high and a great orange crest"""
# base: 398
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

forge.apart(lambda p: abs(p.x) > 0.55, '-wing')
forge.apart(lambda p: 0.28 < abs(p.x) <= 0.55, '-arm')


def ash(material, colours, places):
    if 'Eye' in material:
        return colours
    if material.endswith('-wing'):
        return colours * 1.3
    x = np.nan_to_num(np.abs(places[..., 0]))
    grey = np.abs(colours[..., 0] - colours[..., 2]) < 0.16
    dark = (light(colours) < 0.42) & grey
    ashes = rgb('#b7aaa6') * np.clip(0.72 + light(colours) * 1.1, 0.7, 1.15)[..., None]
    if material.endswith('-arm'):
        ashes = np.where((np.abs((x * 12) % 1 - 0.5) < 0.16)[..., None], rgb('#f0dc78'), ashes)
    return np.where(dark[..., None], ashes, colours)


forge.repaint(ash)
forge.remove(lambda p, *_: p.z > 0.80 and abs(p.x) < 0.13)
forge.close(lambda p: p.z > 0.7 and abs(p.x) < 0.2)


def lift(p, *_):
    """Its wings go up"""
    x = abs(p.x)
    if x < 0.2:
        return None
    s = 1 if p.x > 0 else -1
    a = min(0.75, (x - 0.2) * 1.5)
    long = x - 0.2
    rise = 0.52
    level = rise + long * 0.13
    off = p.z - level
    return Vector((s * (0.2 + long * math.cos(a) - off * math.sin(a)), p.y + long * 0.10, rise + long * math.sin(a) + off * math.cos(a)))


forge.reshape(lift)
CREST = strip((0, '#f5673a'), (0.6, '#f4552a'), (1, '#e03a18'))
forge.hang(ball((0, -0.42, 0.79), (0.085, 0.13, 0.075), plain('#d8d0cc')))
forge.hang(tube([(0, -0.36, 0.84), (0, -0.50, 0.96), (0, -0.70, 0.95), (0, -0.82, 0.82), (0, -0.84, 0.66)], [0.055, 0.12, 0.13, 0.085, 0.003], CREST, 14, 34, flat=0.5, normal=(1, 0, 0)))
PALE = plain('#e3dcd9')
for s in (1, -1):
    forge.hang(tube([(s * 0.05, -0.34, 0.80), (s * 0.12, -0.20, 0.90), (s * 0.17, -0.06, 0.94)], [0.045, 0.035, 0.003], PALE, 10, 16, flat=0.5))
    forge.hang(tube([(s * 0.03, -0.30, 0.83), (s * 0.06, -0.20, 1.0), (s * 0.05, -0.28, 1.14)], [0.04, 0.035, 0.003], PALE, 10, 16, flat=0.5))
    forge.hang(spike((s * 0.14, -0.33, 0.66), (s * 0.18, -0.30, 0.50), 0.035, CREST, flat=0.5))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
