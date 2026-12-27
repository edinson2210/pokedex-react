"""Mega Scrafty: a white hood, and sleeves that hang"""
# base: 560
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

def clean(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    cloth = (r > 0.55) & (g > 0.48) & (r - b > 0.12) & (r - g < 0.17)
    skin = (r - g > 0.13) & ~cloth & (r > 0.45)
    out = np.where(cloth[..., None], rgb('#f7f7f9') * np.clip(0.55 + light(colours) * 0.6, 0.8, 1)[..., None], colours)
    red = skin & (g < 0.50) & (r > 0.6) & (b > 0.38)
    out = np.where(skin[..., None], like(colours, '#f08226', 0.62), out)
    return np.where(red[..., None], rgb('#d62c3c'), out)


forge.repaint(clean)
forge.remove(lambda p, *_: abs(p.x) < 0.03 and p.z > 0.785 or (abs(p.x) < 0.03 and p.y > 0.055 and p.z > 0.6))
forge.close(lambda p: p.z > 0.7)
WHITE, RED = plain('#f8f8fa'), plain('#d62c3c')
# Its hood, open at its face
hood = ball((0, -0.09, 0.735), (0.235, 0.225, 0.215), WHITE, 40, 26)
carve(hood, lambda p: p.y < -0.15 or p.z < 0.545)
apply(hood, 'SOLIDIFY', thickness=0.028, offset=1)
forge.hang(hood)
forge.hang(spike((0, 0.02, 0.86), (0, 0.17, 1.03), 0.13, WHITE, 18, power=0.6))
edge = [(math.sin(a) * 0.232, -0.155, 0.735 + math.cos(a) * 0.212) for a in (i / 20 * 5.0 - 2.5 for i in range(21))]
forge.hang(tube(edge, [0.022, 0.034, 0.022], WHITE, 10, 50))
# Tired eyes
for s in (1, -1):
    at, way = Vector((s * 0.128, -0.225, 0.705)), Vector((s * 0.62, -0.78, 0))
    forge.hang(ball(at, 0.052, WHITE))
    forge.hang(ball(at + way * 0.034 - Vector((0, 0, 0.008)), 0.022, plain('#1f1d20')))
    lid = ball(at, 0.0545, plain('#77757c'))
    carve(lid, lambda p: p.z < at.z - 0.002)
    forge.hang(lid)
# Its crest comes down over its face, as a visor
forge.hang(leaf((0, -0.20, 0.93), (0, -0.44, 0.70), 0.26, RED, normal=(0, -0.7, 0.72), widths=(0.75, 1, 0.95, 0.35), thick=0.03, bend=0.16, cup=-0.22))
for s in (1, -1):
    forge.hang(leaf((s * 0.21, -0.04, 0.82), (s * 0.25, 0.05, 0.93), 0.085, RED, normal=(s, 0, 0.2), widths=(0.5, 1, 0.8, 0.2), thick=0.02))
    forge.hang(leaf((s * 0.10, 0.12, 0.60), (s * 0.17, 0.19, 0.78), 0.11, RED, normal=(s * 0.4, 1, 0), widths=(0.6, 1, 1, 0.5), thick=0.02))
    # A sleeve that nobody wears
    way = [(s * 0.12, 0.05, 0.50), (s * 0.25, 0.20, 0.46), (s * 0.33, 0.38, 0.38 + 0.05 * s), (s * 0.38, 0.52, 0.36 + 0.06 * s), (s * 0.44, 0.66, 0.30 + 0.06 * s)]
    forge.hang(tube(way, [0.06, 0.07, 0.055, 0.045, 0.035, 0.05, 0.015], WHITE, 12, 30, flat=0.6))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
