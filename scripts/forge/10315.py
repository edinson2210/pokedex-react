"""Mega Crabominable: fists of ice"""
# base: 740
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

def snow(material, colours, places):
    grey = np.abs(colours[..., 0] - colours[..., 2]) < 0.14
    return np.where((grey & (light(colours) > 0.45))[..., None], np.clip(rgb('#f6f7fd') * (0.55 + light(colours) * 0.65)[..., None], 0, 1), colours)


forge.repaint(snow)
TURN = 1.12
SHOULDER = Vector((0.33, 0, 0.47))


def lift(p, *_):
    x = abs(p.x)
    if x < 0.33:
        return None
    s = 1 if p.x > 0 else -1
    a = TURN * min(1, (x - 0.33) / 0.12)
    dx, dz = x - SHOULDER.x, p.z - SHOULDER.z
    return Vector((s * (SHOULDER.x + dx * math.cos(a) - dz * math.sin(a)), p.y, SHOULDER.z + dx * math.sin(a) + dz * math.cos(a)))


forge.reshape(lift)
ICE = strip((0, '#2fa9d8'), (0.5, '#5fd0ee'), (1, '#a8eefa'), rough=0.35)
INK, WHITE, GOLD = strip((0, '#4c456e'), (1, '#3a3458')), strip((0, '#ffffff'), (1, '#e9ecf8')), strip((0, '#f0d44a'), (1, '#e0bb1f'))
for s in (1, -1):
    way = Vector((s * math.cos(TURN), 0, math.sin(TURN)))
    side = Vector((-s * math.sin(TURN), 0, math.cos(TURN)))
    front = Vector((0, -1, 0))
    fist = Vector((s * SHOULDER.x, 0, SHOULDER.z)) + way * 0.98
    # A cuff of dark fur, and its crystals
    for row, (at, r, long) in enumerate(((0.04, 0.32, 0.46), (0.0, 0.29, 0.52))):
        for n in range(13):
            a = (n + row * 0.5) / 13 * math.tau
            out = side * math.cos(a) + front * math.sin(a)
            root = fist + way * at + out * r
            forge.hang(leaf(root, root - way * long + out * 0.09, 0.22, INK, normal=out, widths=(0.85, 1, 0.75, 0), thick=0.03, bend=0.12))
    forge.hang(tube([fist - way * 0.05, fist + way * 0.07], [0.30, 0.33], INK, 24, 4))
    for n in range(7):
        a = n / 7 * math.tau
        out = side * math.cos(a) + front * math.sin(a)
        forge.hang(spike(fist + way * 0.03 + out * 0.20, fist + way * 0.42 + out * 0.34, 0.125, ICE, 5, power=0.9))
    forge.hang(spike(fist, fist + way * 0.54, 0.17, ICE, 6, power=0.9))
    # Its front legs are now crystals
    for y, z in ((-0.26, -0.42), (0.26, -0.24)):
        knee = Vector((s * 0.36, y, 0.10))
        forge.hang(spike(knee, (s * 0.44, y * 1.35, z), 0.075, ICE, 5, power=0.8))
        forge.hang(spike(knee, knee + Vector((-s * 0.03, 0, 0.16)), 0.075, ICE, 5))
    for n, (x, z) in enumerate(((0.60, 0.10), (0.68, 0.24), (0.52, 0.0))):
        forge.hang(leaf((s * 0.22, 0.20, 0.38), (s * x, 0.52, z), 0.16, GOLD if n % 2 else WHITE, normal=(0.3 * s, 0.6, 1), widths=(0.6, 1, 0.8, 0), thick=0.03))
    # The hair over its eyes
    for x, tx, tz, y in ((0.02, 0.10, 0.60, -0.33), (0.08, 0.24, 0.58, -0.28), (0.12, 0.33, 0.52, -0.16), (0.10, 0.34, 0.50, 0.08)):
        forge.hang(leaf((s * x, y * 0.45, 0.83), (s * tx, y, tz), 0.13, WHITE, normal=(s * x * 3, y * 3, 0.6), widths=(0.7, 1, 0.8, 0), thick=0.03, bend=0.16))
forge.hang(leaf((0, -0.27, 0.50), (0.0, -0.33, 0.36), 0.38, plain('#4c456e'), normal=(0, -1, 0.1), widths=(0.8, 1, 0.5, 0), thick=0.05, bend=0.1))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
