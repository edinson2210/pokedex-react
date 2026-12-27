"""Mega Falinks: six that make one"""
# base: 870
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

# The first of the row, taken to the middle
FIRST = Matrix.Translation((0.075, 0.665, -0.49))
leader = lambda p: p.y < -0.40 and abs(p.x + 0.075) < 0.46
RED, GOLD, INK, WHITE = strip((0, '#c9161c'), (1, '#f0262a')), plain('#f7cc1c', 0.5), plain('#26262a'), plain('#f8f8f8')


def unit(at, size, turn=0.0, lean=0.0, legs=False):
    chosen = leader if legs else (lambda p: leader(p) and p.z > 0.235)
    matrix = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Scale(size, 4) @ FIRST
    forge.copy(chosen, matrix)


unit((0, 0, 0.98), 0.85)
unit((0, 0.02, 0.50), 0.52)
for s in (1, -1):
    unit((s * 0.24, 0, 0.205), 0.42, turn=s * 0.3, legs=True)
    forge.hang(tube([(s * 0.10, 0, 0.44), (s * 0.20, 0, 0.32)], [0.055, 0.05], INK, 12, 6))
    forge.hang(tube([(s * 0.12, 0, 0.60), (s * 0.15, 0, 0.72)], [0.07, 0.085], INK, 12, 6))
    forge.hang(tube([(s * 0.26, 0, 1.0), (s * 0.44, 0, 1.0)], [0.075, 0.075], WHITE, 14, 6))
    unit((s * 0.62, 0, 1.0), 0.62, turn=s * 0.25)
# A lance at one side and a shield at the other
forge.hang(spike((-0.70, -0.02, 0.98), (-1.48, -0.16, 0.74), 0.19, RED, 20, power=1))
forge.hang(tube([(-0.60, 0.0, 1.0), (-0.74, -0.03, 0.97)], [0.24, 0.215], RED, 22, 6))
SHIELD = Vector((0.92, -0.10, 1.0))
way = Vector((0.92, -0.38, 0.08)).normalized()
forge.hang(tube([SHIELD - way * 0.03, SHIELD + way * 0.02, SHIELD + way * 0.09, SHIELD + way * 0.13], [0.52, 0.54, 0.34, 0.14], GOLD, 36, 12))
forge.hang(tube([SHIELD + way * 0.10, SHIELD + way * 0.15], [0.17, 0.13], WHITE, 24, 4))
forge.hang(spike(SHIELD + way * 0.12, SHIELD + way * 0.34, 0.11, RED, 18, power=1))
forge.clear()

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
