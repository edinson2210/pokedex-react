"""The caps of Pikachu: all of them have the same shape. Each recipe paints its own."""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

from forge import Forge, apply, arguments, grid, inside, join, mesh, paint, picture, rgb

WIDE, TALL = 2048, 1024
#: Rows of the picture for the crown, from the top. The rest is for the visor.
CROWN = 0.75


class Cloth:
    """The picture of a cap. `x` goes to the right of who looks at it and `y` up from the rim, both in
    the measures of the model (the cap is 0.94 wide); `side` is the share of a turn from the front."""

    def __init__(self, crown, visor, seam):
        u, v = np.meshgrid((np.arange(WIDE) + 0.5) / WIDE, (np.arange(TALL) + 0.5) / TALL)
        self.h = 1 - v / CROWN
        self.x, self.y = (u - 0.5) * math.tau * 0.472, self.h * 0.56
        self.side = np.abs(u - 0.5)
        self.crown = v < CROWN
        self.seam = rgb(seam)
        self.sheet = np.empty((TALL, WIDE, 3), dtype=np.float32)
        self.sheet[:] = rgb(crown)
        self.sheet[~self.crown] = rgb(visor)
        b = (v - CROWN - 0.02) / (1 - CROWN - 0.04)
        self.stitch = ~self.crown & (np.abs(b - 0.86) < 0.018)
        self.draw(np.abs(self.side - 0.25) < 0.0015, seam)
        self.draw(self.side > 0.4985, seam)
        self.draw(self.h < 0.02, seam)

    def draw(self, where, colour):
        self.sheet[self.crown & where] = rgb(colour)

    def front(self, colour, wide=0.232, top=0.182):
        """The panel of the front, up to its seam"""
        border = wide - (wide - top) * np.clip(self.h, 0, 1) ** 2
        self.draw(self.side < border, colour)
        self.sheet[self.crown & (np.abs(self.side - border) < 0.0022)] = self.seam

    def patch(self, colour, line, half, bottom, top, round_):
        """A panel with round corners at its bottom, and at its top if it ends before the button"""
        middle, tall = (bottom + top) / 2, (top - bottom) / 2
        dx, dy = np.abs(self.x) - half + round_, np.abs(self.y - middle) - tall + round_
        apart = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - round_
        self.draw(apart < 0.008, line)
        self.draw(apart < 0, colour)

    def ring(self, colour, at, small, big, where=True):
        away = np.hypot(self.x - at[0], self.y - at[1])
        self.draw((away >= small) & (away <= big) & where, colour)

    def stroke(self, colour, points, wide):
        """A band through some places, with straight corners"""
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            long = math.hypot(bx - ax, by - ay)
            along = ((self.x - ax) * (bx - ax) + (self.y - ay) * (by - ay)) / long
            off = np.abs((self.x - ax) * (by - ay) - (self.y - ay) * (bx - ax)) / long
            self.draw((along >= 0) & (along <= long) & (off <= wide / 2), colour)
        for x, y in points[1:-1]:
            self.ring(colour, (x, y), 0, wide / 2)

    def shape(self, colour, polygon):
        self.draw(inside(polygon, self.x, self.y), colour)


#: Its ears, pushed down by the cap: the left one to a side, the right one hangs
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


REACH = math.radians(78)


def on_visor(a, t, falls=0.14):
    x = 2 * a - 1
    angle = x * REACH
    rim = Vector((math.sin(angle) * RX, -math.cos(angle) * RY, 0.012))
    long = 0.40 * max(0, 1 - abs(x) ** 2.6) ** 0.8
    out = Vector((math.sin(angle) * 0.35, -1, 0)).normalized() * long * t
    fall = falls * t**1.3 * (long / 0.4) + 0.10 * abs(x) ** 2 * t * (long / 0.4)
    return rim + out - Vector((0, 0, fall))


def rise(t):
    return math.sin(t * math.pi / 2) ** 0.9


def wear(cloth, stitch=None, button=None, under=None, falls=0.14):
    """Puts it on: `button` and `under`, what is seen from below the visor, are colours"""
    if stitch:
        cloth.sheet[cloth.stitch] = rgb(stitch)
    if button:
        cloth.sheet[-12:, :24] = rgb(button)
    source, target, pictures = arguments()
    forge = Forge(source)
    forge.reshape(ears)
    skin = paint('Cap', picture('Cap', cloth.sheet), 0.8)
    crown = grid(
        'Crown', 73, 22, lambda a, t: on_crown(a, rise(t)),
        lambda a, t: (a, 1 - (1 - rise(t)) * CROWN), skin,
    )
    visor = grid(
        'Visor', 41, 12, lambda a, t: on_visor(a, t, falls),
        lambda a, t: (a, 1 - (CROWN + 0.02 + t * (1 - CROWN - 0.04))), skin,
    )
    apply(crown, 'SOLIDIFY', thickness=0.018, offset=0, use_even_offset=True)
    apply(visor, 'SOLIDIFY', thickness=0.024, offset=0, use_even_offset=True)
    if under:
        visor.data.materials.append(paint('Under', picture('Under', np.full((8, 8, 3), rgb(under))), 0.8))
        for face in visor.data.polygons:
            if face.normal.z < -0.3:
                face.material_index = 1
    apply(visor, 'BEVEL', width=0.006, segments=2, limit_method='ANGLE')
    pieces = [crown, visor]
    if button:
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
                    k = (i + 1) % 24
                    faces.append((j * 24 + i, (j + 1) * 24 + i, (j + 1) * 24 + k, j * 24 + k))
        pieces.append(mesh('Button', points, faces, [(0.004, 0.004)] * len(points), skin))
    cap = join(pieces, 'Cap')
    tilt = Matrix.Rotation(math.radians(-13), 4, 'Y') @ Matrix.Rotation(math.radians(-7), 4, 'X')
    cap.matrix_world = Matrix.Translation((-0.016, -0.25, 0.125)) @ tilt
    bpy.context.view_layer.update()
    forge.hang(cap, 'Head_9')
    forge.save(target)
    forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
