"""Pikachu with the cap of the first season, out of our Pikachu"""
import math
import os
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, apply, arguments, grid, inside, join, mesh, paint, picture, rgb

source, target, pictures = arguments()
forge = Forge(source)

# --- Its ears, pushed down by the cap: the left one to a side, the right one hangs ---------------
PIVOT = {'L': Vector((0.3, -0.22, 0.17)), 'R': Vector((-0.31, -0.22, 0.17))}
GOES = {'L': Vector((0.40, -0.16, 0.03)), 'R': Vector((-0.41, 0.0, 0.0))}
TURN = {'L': math.radians(46), 'R': math.radians(-143)}


def ears(place, weights, *_):
    for side in 'LR':
        share = sum(w for name, w in weights.items() if name.startswith(f'{side}Ear'))
        if share < 0.02:
            continue
        # The border of the ear is shared with the head: it goes with it as much as it is an ear
        share = min(1, share * 1.4)
        turn = Matrix.Rotation(TURN[side], 4, 'Y')
        there = GOES[side] + turn @ (place - PIVOT[side])
        return place.lerp(there, share)


forge.reshape(ears)

# --- The cap --------------------------------------------------------------------------------------
RED, WHITE, GREEN = rgb('#d8142c'), rgb('#fbfbf9'), rgb('#08b84a')
SEAM, DEEP = rgb('#b9b9bd'), rgb('#a80f22')
WIDE, TALL = 2048, 1024
#: Rows of the picture for the crown, from the top. The rest is for the visor.
CROWN = 0.75
u, v = np.meshgrid((np.arange(WIDE) + 0.5) / WIDE, (np.arange(TALL) + 0.5) / TALL)
sheet = np.empty((TALL, WIDE, 3), dtype=np.float32)
sheet[:] = RED
h = 1 - v / CROWN  # 0 at the rim, 1 at the top
side = np.abs(u - 0.5)
front = 0.232 - 0.05 * np.clip(h, 0, 1) ** 2
crown = v < CROWN
sheet[crown & (side < front)] = WHITE
line = lambda where, colour: sheet.__setitem__(crown & where, colour)
line(np.abs(side - front) < 0.0022, DEEP)
line(side < 0.0016, SEAM)
line((np.abs(u - 0.75) < 0.0015) | (np.abs(u - 0.25) < 0.0015) | (u < 0.0015) | (u > 0.9985), DEEP)
line(h < 0.02, DEEP)
mark = [(0.35, 0.0), (0.62, 0.2), (0.46, 0.2), (0.27, 0.72), (0.92, 0.48), (1.0, 0.63), (0.0, 1.0)]
left, right, top, bottom = 0.425, 0.568, 0.70, 0.13
line(inside(mark, (u - left) / (right - left), (top - h) / (top - bottom)), GREEN)
b = (v - CROWN - 0.02) / (1 - CROWN - 0.04)
sheet[~crown & (np.abs(b - 0.86) < 0.018)] = DEEP
cloth = paint('Cap', picture('Cap', sheet), 0.8)

RX, RY, UP = 0.472, 0.475, 0.53
POWER = 2.9


def on_crown(a, height):
    round_ = (1 - height**POWER) ** (1 / POWER)
    angle = (a - 0.5) * math.tau
    # The front of a cap stands, and its back falls
    stands = 1 + 0.05 * math.cos(angle) * math.sin(height * math.pi)
    return Vector(
        (math.sin(angle) * RX * round_, -math.cos(angle) * RY * round_ * stands, height * UP)
    )


rise = lambda t: math.sin(t * math.pi / 2) ** 0.9
crown_piece = grid(
    'Crown', 73, 22, lambda a, t: on_crown(a, rise(t)), lambda a, t: (a, 1 - (1 - rise(t)) * CROWN), cloth
)

REACH = math.radians(78)


def on_visor(a, t):
    x = 2 * a - 1
    angle = x * REACH
    rim = Vector((math.sin(angle) * RX, -math.cos(angle) * RY, 0.012))
    long = 0.40 * max(0, 1 - abs(x) ** 2.6) ** 0.8
    out = Vector((math.sin(angle) * 0.35, -1, 0)).normalized() * long * t
    fall = 0.14 * t**1.3 * (long / 0.4) + 0.10 * abs(x) ** 2 * t * (long / 0.4)
    return rim + out - Vector((0, 0, fall))


visor = grid(
    'Visor', 41, 12, on_visor, lambda a, t: (a, 1 - (CROWN + 0.02 + t * (1 - CROWN - 0.04))), cloth
)
for piece, thick in ((crown_piece, 0.018), (visor, 0.024)):
    apply(piece, 'SOLIDIFY', thickness=thick, offset=0, use_even_offset=True)
apply(visor, 'BEVEL', width=0.006, segments=2, limit_method='ANGLE')

points, faces = [], []
for j in range(9):
    for i in range(24):
        lift, around = j / 8 * math.pi, i / 24 * math.tau
        points.append(
            (
                math.sin(lift) * math.cos(around) * 0.055,
                math.sin(lift) * math.sin(around) * 0.055,
                UP + 0.004 + math.cos(lift) * 0.026,
            )
        )
        if j < 8:
            faces.append((j * 24 + i, (j + 1) * 24 + i, (j + 1) * 24 + (i + 1) % 24, j * 24 + (i + 1) % 24))
button = mesh('Button', points, faces, [(0.02, 0.5)] * len(points), cloth)

cap = join([crown_piece, visor, button], 'Cap')
tilt = Matrix.Rotation(math.radians(-13), 4, 'Y') @ Matrix.Rotation(math.radians(-7), 4, 'X')
cap.matrix_world = Matrix.Translation((-0.016, -0.25, 0.125)) @ tilt
import bpy

bpy.context.view_layer.update()
forge.hang(cap, 'Head_9')

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
