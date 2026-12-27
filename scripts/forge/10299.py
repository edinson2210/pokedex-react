"""Mega Dragalge: a cloak of seaweed"""
# base: 691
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

def rot(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    if 'Eye' in material:
        return colours
    lilac = (b > g + 0.05) & (light(colours) > 0.42)
    pink = (r - g > 0.2) & ~lilac
    z = np.nan_to_num(places[..., 2])
    out = np.where(lilac[..., None], like(colours, '#7e52cc', 0.62), like(colours, '#6b382c', 0.38))
    out = np.where((lilac & (z > 0.55))[..., None], like(colours, '#d64a66', 0.62), out)
    return np.where(pink[..., None], like(colours, '#e8506c', 0.45), out)


forge.repaint(rot)
# The long blades of its sides
forge.remove(lambda p, *_: abs(p.x) > 0.215)
OUT = strip((0, '#e8566e'), (0.6, '#dd4a68'), (1, '#c93f66'))
IN = strip((0, '#7a48d0'), (1, '#5d34b8'))
GREEN, WOOD = strip((0, '#7d9150'), (1, '#a5b565')), plain('#6b382c')


def cape(root, tip, wide, normal, bend, wave=0.05):
    root, tip, normal = Vector(root), Vector(tip), Vector(normal).normalized()
    shape = dict(widths=(0.35, 0.85, 1, 0.8, 0.15), bend=bend, cup=-0.18, wave=wave, thick=0.012, across=13, along=26)
    forge.hang(leaf(root, tip, wide, OUT, normal=normal, **shape))
    forge.hang(leaf(root - normal * 0.013, tip - normal * 0.013, wide * 0.985, IN, normal=normal, **shape))


for s in (1, -1):
    cape((s * 0.04, -0.12, 0.95), (s * 0.92, 0.50, 0.50), 0.36, (s * 0.35, -0.1, 1), 0.12)
    cape((s * 0.03, -0.06, 0.96), (s * 0.50, 0.92, 0.42), 0.40, (s * 0.3, 0.3, 1), 0.13)
    cape((s * 0.05, -0.16, 0.94), (s * 0.46, 0.12, 0.20), 0.22, (s, -0.45, 0.6), 0.10)
    # Its antlers, with an eye that is not one
    forge.hang(tube([(s * 0.03, -0.14, 0.93), (s * 0.09, -0.15, 1.02), (s * 0.17, -0.15, 1.06), (s * 0.16, -0.15, 1.16), (s * 0.25, -0.15, 1.22)], [0.02, 0.024, 0.02, 0.016, 0.003], GREEN, 9, 30, flat=0.6, normal=(0, -1, 0)))
    forge.hang(tube([(s * 0.08, -0.15, 1.01), (s * 0.06, -0.15, 1.10), (s * 0.10, -0.15, 1.16), (s * 0.07, -0.15, 1.22)], [0.016, 0.018, 0.013, 0.003], GREEN, 9, 22, flat=0.6, normal=(0, -1, 0)))
    forge.hang(ball((s * 0.115, -0.155, 1.075), (0.03, 0.028, 0.036), strip((0, '#e8506c'), (0.55, '#d04a78'), (0.6, '#6a40c8'), (1, '#5d34b8'))))
    # Thin arms of seaweed
    arm = [(s * 0.04, -0.13, 0.64), (s * 0.12, -0.17, 0.50), (s * 0.09, -0.20, 0.36), (s * 0.15, -0.20, 0.20)]
    forge.hang(tube(arm, [0.013, 0.010, 0.010], WOOD, 8, 24))
    forge.hang(leaf((s * 0.145, -0.20, 0.23), (s * 0.21, -0.22, 0.04), 0.085, WOOD, normal=(0.3 * s, -1, 0), widths=(0.3, 1, 0.8, 0), thick=0.012, bend=0.12))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
