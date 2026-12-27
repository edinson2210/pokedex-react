"""Mega Meowstic: half blue and half white, with its eyes on its ears"""
import math

import numpy as np

from forge import rgb
from shapes import ball, drawn, leaf, light, pick, plain, tube

BLUE, WHITE = '#17549c', '#f6f7fb'


def halves(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    warm = r - b > 0.12
    pale = (light(colours) > 0.62) & ~warm
    out = np.where((pale & material.endswith('-right'))[..., None], rgb(BLUE) * np.clip(light(colours), 0.7, 1.05)[..., None], colours)
    blue = (b - r > 0.10) & (light(colours) < 0.6)
    return np.where(blue[..., None], rgb(BLUE) * np.clip(0.75 + light(colours) * 0.6, 0, 1.1)[..., None], out)


def dress(forge):
    forge.apart(lambda p: p.x < 0, '-right')
    forge.repaint(halves)
    # Its folded ears and its tail
    forge.remove(lambda p, *_: (p.z > 0.70 and abs(p.x) > 0.135) or (p.y > 0.0 and p.z < 0.42) or (abs(p.x) > 0.11 and p.z > 0.60 and p.y < -0.27))
    forge.close(lambda p: True)
    eye = lambda a, b: pick(
        (np.hypot((a - 0.5) * 2.2, b - 0.5) < 0.10, '#3f8f5a'), (np.hypot((a - 0.5) * 2.2, b - 0.5) < 0.26, '#f3ee4a'), (np.hypot((a - 0.5) * 2.2, b - 0.5) < 0.32, '#c9c22a'), other='#f3ee4a'
    )
    EYE = drawn('Eye', eye, 256)
    for s, colour in ((-1, BLUE), (1, WHITE)):
        forge.hang(tube([(s * 0.10, -0.20, 0.76), (s * 0.17, -0.20, 0.92), (s * 0.19, -0.21, 1.08), (s * 0.24, -0.23, 1.22)], [0.05, 0.062, 0.072, 0.088, 0.07, 0.01], plain(colour), 18, 30))
        forge.hang(ball((s * 0.215, -0.285, 1.155), (0.045, 0.014, 0.066), EYE))
        # The hair of its cheeks
        for z, long, up in ((0.66, 0.24, 0.10), (0.58, 0.26, 0.02), (0.50, 0.20, -0.05)):
            forge.hang(leaf((s * 0.15, -0.22, z), (s * (0.15 + long), -0.12, z + up), 0.10, plain(WHITE), normal=(0, -1, 0.3), widths=(0.6, 1, 0.7, 0), thick=0.02, bend=0.12))
    for x, tx, tz in ((0.02, -0.22, 0.70), (0.05, -0.14, 0.66), (0.0, 0.18, 0.70), (-0.04, 0.10, 0.665)):
        forge.hang(leaf((x, -0.30, 0.83), (tx, -0.40, tz), 0.10, plain(WHITE), normal=(0, -1, 0.5), widths=(0.6, 1, 0.8, 0), thick=0.018, bend=0.14))
    # Two tails as clouds
    for s in (1, -1):
        way = [(s * 0.03, -0.14, 0.24), (s * 0.12, 0.05, 0.14), (s * 0.17, 0.12, -0.08), (s * 0.12, 0.06, -0.26), (s * 0.24, 0.02, -0.34), (s * 0.34, 0.02, -0.26)]
        forge.hang(tube(way, [0.03, 0.075, 0.125, 0.125, 0.10, 0.07, 0.01], plain(WHITE), 18, 40))
