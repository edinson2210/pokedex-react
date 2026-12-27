"""Mega Glimmora: its petals float around it, and its middle is a needle"""
# base: 970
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

MIDDLE = Vector((0, -0.02, 0.5))
forge.without('BodyA-0', 'BodyEnv-4')
VIOLET = strip((0, '#4b3fb0'), (0.6, '#7a6fdc'), (1, '#9088ea'))
AQUA = strip((0, '#35c9c4'), (1, '#7ff0dc'))


def petal(reach, back, wide, material, count, start):
    forge.hang(
        join(
            around(
                count,
                lambda a, n: leaf(
                    MIDDLE + Vector((math.sin(a) * 0.03, back * 0.2, math.cos(a) * 0.03)),
                    MIDDLE + Vector((math.sin(a) * reach, back, math.cos(a) * reach)),
                    wide, material, widths=(0.4, 0.9, 1, 0.6, 0), thick=0.025, bend=0.10, cup=-0.1,
                ),
                start,
            ),
            'Petals',
        )
    )


petal(0.34, 0.12, 0.14, VIOLET, 9, 0.0)
petal(0.28, 0.02, 0.12, VIOLET, 8, 0.2)
petal(0.16, -0.05, 0.075, AQUA, 7, 0.0)


# The blue petals: drops with a neck, and light veins
def blue(a, b):
    front = np.abs(a - 0.25)
    vein = (np.minimum(np.abs(front - 0.07), np.abs(front - 0.0)) < 0.006) & (b > 0.3) & (b < 0.8)
    neck = np.clip((0.22 - b) / 0.16, 0, 1)[..., None]
    skin = rgb('#1230a8') * (0.8 + 0.4 * b)[..., None] * (1 - neck) + rgb('#25c8b8') * neck
    return np.where(vein[..., None], rgb('#4fc3ee'), skin)


BLUE = drawn('Blue', blue)
for n in range(6):
    a = (n + 0.5) / 6 * math.tau
    way = Vector((math.sin(a), 0, math.cos(a)))
    side = Vector((math.cos(a), 0, -math.sin(a)))
    depth = Vector((0, 0.10 if n % 2 else 0.02, 0))
    far = 0.33 if n % 2 else 0.37
    points = [MIDDLE + depth + way * far, MIDDLE + depth + way * (far + 0.10) + side * 0.02, MIDDLE + depth + way * (far + 0.27) + side * 0.04, MIDDLE + depth + way * (far + 0.46) - side * 0.02]
    forge.hang(tube(points, [0.028, 0.03, 0.10, 0.128, 0.10, 0.045, 0.002], BLUE, 16, 26, flat=0.45, normal=(0, -1, 0)))
    for k in range(3):
        at = MIDDLE + way * (0.36 + k * 0.17) + side * (0.20 + 0.03 * k) + Vector((0, 0.08, 0))
        forge.hang(spike(at, at + side * 0.03 + way * 0.02, 0.013, BLUE, 4))
NEEDLE = strip((0, '#5f86b8'), (0.4, '#a9c6de'), (1, '#4a6d9c'), rough=0.3)
forge.hang(spike(MIDDLE + Vector((0, -0.02, 0)), MIDDLE + Vector((0, -0.78, 0.05)), 0.055, NEEDLE, power=1))
for s in (1, -1):
    forge.hang(ball(MIDDLE + Vector((s * 0.037, -0.10, 0.025)), 0.013, plain('#e8415c')))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
