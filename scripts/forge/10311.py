"""Mega Heatran: lava all over it, and a volcano on its back"""
# base: 485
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

def lava(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    steel = (np.abs(r - b) < 0.12)
    dark = steel & (light(colours) < 0.30)
    hot = (r > 0.62) & (g > 0.36) & ~steel
    out = np.where((~steel)[..., None], rgb('#d93a12') * np.clip(0.62 + light(colours) * 1.5, 0.7, 1.15)[..., None], colours * 0.74)
    out = np.where(hot[..., None], rgb('#fbd32c'), out)
    return np.where(dark[..., None], rgb('#8f1410') * (0.8 + light(colours))[..., None], out)


forge.repaint(lava)


def stand(p, *_):
    """Bigger front legs, on which it raises its chest"""
    x = abs(p.x)
    if x > 0.42:
        s = 1 if p.x > 0 else -1
        k = 1.32 if p.y < 0 else 1.0
        y = -0.33 if p.y < 0 else 0.33
        return Vector((s * (0.42 + (x - 0.42) * 0.82), y + (p.y - y) * k - (0.12 if p.y < 0 else 0), (p.z - 0.02) * (1.12 if p.y < 0 else 1)))
    if p.y < 0.1:
        return Vector((p.x, p.y, p.z + 0.16 * (0.1 - p.y) / 0.75))


forge.reshape(stand)
STEEL, FIRE, RED = plain('#878c96', 0.4), plain('#fbd32c'), plain('#d93a12')
# The lava of its throat, between drops of steel
forge.hang(tube([(0, -0.60, 0.72), (0, -0.68, 0.55), (0, -0.62, 0.34), (0, -0.50, 0.22)], [0.11, 0.17, 0.155, 0.05], FIRE, 16, 20, flat=0.6))
for s in (1, -1):
    for y, z, r in ((-0.67, 0.66, 0.05), (-0.70, 0.52, 0.055), (-0.65, 0.38, 0.055), (-0.57, 0.27, 0.05)):
        forge.hang(ball((s * 0.155, y, z), (r * 0.8, r * 0.9, r * 1.15), STEEL, 14, 10))
    for x, y, z, long in ((0.26, -0.50, 0.55, 0.20), (0.34, -0.38, 0.50, 0.24), (0.22, -0.55, 0.42, 0.15)):
        forge.hang(tube([(s * x, y, z), (s * (x + 0.01), y - 0.02, z - long)], [0.035, 0.03, 0.045, 0.02], RED, 10, 10))
    for y, z, r in ((-0.52, 0.15, 0.30), (0.34, 0.12, 0.22)):
        x = 0.80 if y < 0 else 0.86
        forge.hang(tube([(s * x, y, -0.04), (s * x, y, 0.07)], [r, r * 0.86], FIRE, 20, 6))
        forge.hang(tube([(s * x, y, 0.06), (s * x, y, 0.20), (s * x, y, 0.30)], [r * 0.93, r * 0.86, r * 0.66], STEEL, 20, 8))
        for n in range(5):
            a = n / 5 * math.tau + 0.4
            forge.hang(ball((s * x + math.sin(a) * r * 1.05, y + math.cos(a) * r * 1.05, 0.0), (0.075, 0.075, 0.035), STEEL, 12, 8))
    forge.hang(ball((s * 0.62, -0.62, 0.52), (0.10, 0.05, 0.15), FIRE))
# The mouth of its volcano, and its smoke
forge.hang(tube([(0, 0.28, 0.86), (0, 0.33, 1.02), (0, 0.35, 1.10)], [0.23, 0.15, 0.13], RED, 20, 8))
forge.hang(ball((0, 0.35, 1.10), (0.12, 0.12, 0.03), FIRE))
SMOKE = strip((0, '#5f5c52'), (1, '#8f8c80'))
for x, y, z, r in ((0, 0.42, 1.20, 0.10), (0.10, 0.52, 1.28, 0.14), (-0.07, 0.56, 1.33, 0.13), (0.03, 0.68, 1.40, 0.16), (0.17, 0.72, 1.45, 0.12), (0.12, 0.90, 1.55, 0.07), (-0.18, 0.40, 1.42, 0.06)):
    forge.hang(ball((x, y, z), r, SMOKE, 14, 10))
for s in (1, -1):
    forge.hang(ball((s * 0.27, 0.12, 0.98), (0.09, 0.12, 0.12), STEEL))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
