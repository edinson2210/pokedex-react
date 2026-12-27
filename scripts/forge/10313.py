"""Mega Golurk: the power that was inside of it comes out"""
# base: 623
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, arguments, rgb
from shapes import *

source, target, pictures = arguments()
forge = Forge(source, still=True, turn=-math.pi / 2)

LIGHT, SMOKE = plain('#fbe49a'), strip((0, '#8a3fa0'), (0.6, '#b65cc8'), (1, '#c97ad8'))


def clear(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    stone = (b >= r - 0.02) & (light(colours) > 0.12)
    return np.where(stone[..., None], np.clip(colours * np.array([1.12, 1.28, 1.28], dtype=np.float32), 0, 1), colours)


forge.repaint(clear)
for s in (1, -1):
    # The light of its shoulders, its wrists and its ankles, with thorns
    forge.hang(ball((s * 0.345, 0.075, 0.80), (0.15, 0.15, 0.15), LIGHT))
    for x, z, r, tall in ((0.32, 0.42, 0.125, 0.075), (0.105, 0.21, 0.115, 0.06)):
        forge.hang(tube([(s * x, 0, z - tall), (s * x, 0, z), (s * x, 0, z + tall)], [r * 0.95, r * 1.06, r * 0.95], LIGHT, 24, 8))
        for n in range(3):
            a = (0.6 + n * 0.9) * s
            way = Vector((math.sin(a), -math.cos(a) * 0.4 + 0.2, 0))
            forge.hang(spike(Vector((s * x, 0, z)) + way * r, Vector((s * x, 0, z + 0.03)) + way * (r + 0.09), 0.035, LIGHT))
    # The straps of its chest
    forge.hang(tube([(s * 0.21, -0.10, 0.93), (s * 0.12, -0.235, 0.80), (-s * 0.02, -0.262, 0.67), (-s * 0.17, -0.20, 0.52)], [0.034, 0.034], LIGHT, 12, 30, flat=0.5, normal=(0, -1, 0.1)))
    forge.hang(tube([(s * 0.21, -0.10, 0.93), (s * 0.17, 0.10, 0.93), (0, 0.24, 0.72)], [0.034, 0.034], LIGHT, 12, 20, flat=0.5))
    way = [(s * 0.17, 0.05, 0.92), (s * 0.27, 0.07, 1.04), (s * 0.24, 0.07, 1.16), (s * 0.35, 0.07, 1.27), (s * 0.46, 0.07, 1.24), (s * 0.44, 0.07, 1.16), (s * 0.39, 0.07, 1.18)]
    forge.hang(tube(way, [0.07, 0.10, 0.085, 0.07, 0.05, 0.03, 0.004], SMOKE, 14, 40, flat=0.6, normal=(0, -1, 0)))
forge.hang(ball((0, -0.262, 0.67), (0.045, 0.03, 0.045), LIGHT))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
