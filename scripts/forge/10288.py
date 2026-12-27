"""Mega Scolipede: an armour of poison, and great horns"""
# base: 545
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

forge.apart(lambda p: p.y < -0.03 and p.z > 0.16, '-front')


def armour(material, colours, places):
    if 'Eye' in material:
        return colours
    r, g, b = np.moveaxis(colours, -1, 0)
    red = r - g > 0.16
    front = np.full(r.shape, material.endswith('-front'))
    pale = red & (b > 0.42)
    out = np.where((red & front)[..., None], like(colours, '#9a85a6', 0.24), colours * 1.15)
    out = np.where((pale & front)[..., None], rgb('#b23a8c'), out)
    return np.where((red & ~front)[..., None], np.clip(colours * np.array([1.45, 1.1, 1.35], dtype=np.float32), 0, 1), out)


forge.repaint(armour)
forge.remove(lambda p, *_: (p.y < -0.27 and p.z > 0.745 + max(0, p.y + 0.33) * 1.2) or (p.y > 0.36 and p.z > 0.21))


def stripes(tips):
    def colour(a, b):
        front = np.abs(np.abs(a - 0.5) - 0.25) * 4
        zig = (b * 5 + front * 0.6) % 1
        bands = pick((zig < 0.42, '#a23a92'), other='#27242c')
        if not tips:
            return bands
        mint = np.clip((b - 0.76) / 0.2, 0, 1)[..., None]
        return np.where((b > 0.55)[..., None], rgb('#12e0b4') * (1 - mint) + rgb('#eafff6') * mint, bands)

    return drawn(f'Horn{tips}', colour)


FRONT, BACK, TEAL = stripes(True), stripes(False), plain('#1fd6b2')
for s in (1, -1):
    forge.hang(tube([(s * 0.05, -0.34, 0.74), (s * 0.10, -0.46, 0.88), (s * 0.15, -0.66, 1.04), (s * 0.18, -0.86, 1.24)], [0.045, 0.085, 0.075, 0.003], FRONT, 12, 30, flat=0.5, normal=(1, 0, 0.2)))
    forge.hang(tube([(s * 0.05, 0.30, 0.26), (s * 0.08, 0.40, 0.36), (s * 0.12, 0.58, 0.46), (s * 0.15, 0.74, 0.64)], [0.035, 0.065, 0.055, 0.003], BACK, 12, 26, flat=0.5, normal=(1, 0, 0.2)))
    forge.hang(spike((s * 0.09, 0.48, 0.42), (s * 0.12, 0.50, 0.60), 0.035, BACK, 8, flat=0.5))
    # The plates of its chest, open as a shield
    for z, y, out, down in ((0.52, -0.33, 0.10, 0.20), (0.40, -0.36, 0.14, 0.24)):
        forge.hang(leaf((s * 0.05, y, z), (s * (0.09 + out), y - 0.10, z - down), 0.20, plain('#9a85a6'), normal=(s * 0.8, -1, 0.1), widths=(0.8, 1, 0.75, 0), thick=0.03, bend=0.12))
    for z in (0.60, 0.65):
        forge.hang(tube([(s * 0.075, -0.32, z - 0.02), (s * 0.128, -0.20, z), (s * 0.12, -0.08, z + 0.03)], [0.009, 0.010, 0.003], TEAL, 8, 14))
    forge.hang(tube([(s * 0.10, -0.33, 0.42), (s * 0.15, -0.30, 0.30), (s * 0.14, -0.33, 0.18)], [0.014, 0.016, 0.004], TEAL, 8, 14))
    forge.hang(spike((s * 0.08, -0.30, 0.79), (s * 0.15, -0.20, 0.90), 0.05, plain('#9a85a6'), 8, flat=0.6))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
