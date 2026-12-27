"""What the costumes of Pikachu share. They are painted on its body, so that they move with it, and
what stands out of them hangs from its bones.

Places are in heights of Pikachu: x from its middle, z from the ground. It looks at -Y."""
import math

import numpy as np
from mathutils import Matrix, Vector

from forge import Forge, arguments, join, rgb
from shapes import drawn, plain, plate, smooth

TALL = 2.17


def at(x, y, z):
    return Vector((x * TALL - 0.01, y * TALL + 0.083, z * TALL - 1.373))


SCALE = Matrix.Translation(at(0, 0, 0)) @ Matrix.Scale(TALL, 4)


class Suit:
    def __init__(self):
        source, self.target, self.pictures = arguments()
        self.forge = Forge(source)
        self.heart()

    def put(self, bone, *pieces):
        """Pieces made in heights, on a bone"""
        for piece in pieces:
            piece.data.transform(SCALE)
            self.forge.hang(piece, bone)

    def paint(self, colour):
        """`colour(x, y, z, old)` gives rows of colours, NaN where the body stays as it is"""

        def change(material, colours, places):
            if material in ('Mouth', 'material'):
                return colours
            x = (places[..., 0] + 0.01) / TALL
            y = (places[..., 1] - 0.083) / TALL
            z = (places[..., 2] + 1.373) / TALL
            tail = (x > 0.27) | ((y > 0.155) & (z > 0.05))
            with np.errstate(invalid='ignore'):
                new = colour(x, y, z, colours)
            keep = np.isnan(new[..., 0]) | np.isnan(z) | tail
            return np.where(keep[..., None], colours, new)

        self.forge.repaint(change, 1024)

    def heart(self):
        """She has a tail that ends in a black heart"""
        way, middle = Vector((0.90, 0.44, 0)).normalized(), Vector((0.475, 0.365, 0.60))
        outline = smooth([(-0.10, -0.118), (0.02, -0.15), (0.11, -0.155), (0.175, -0.10), (0.165, -0.03), (0.085, 0.0), (0.165, 0.03), (0.175, 0.10), (0.11, 0.155), (0.02, 0.15), (-0.10, 0.118), (-0.05, 0.0)], 5)
        put = lambda x, y, z: middle + way * x + Vector((0, 0, y)) + Vector((-way.y, way.x, 0)) * z
        self.put('Tail3_28', plate(outline, put, 0.026, plain('#26231f')))

    def done(self):
        self.forge.save(self.target)
        self.forge.draw(self.pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})


def layers(shape, *cases):
    """Colours by masks, the first that is true wins; NaN where there is none"""
    out = np.full((*shape, 3), np.nan, dtype=np.float32)
    for mask, colour in reversed(cases):
        out[mask] = rgb(colour)
    return out


def bow(middle, wide, material, knot, lean=0.0, deep=0.03, tails=None):
    """Two loops and a knot, that look to the front"""
    from shapes import ball, leaf

    middle = Vector(middle)
    turn = Matrix.Rotation(lean, 3, 'Y')
    pieces = []
    for s in (1, -1):
        for up in (0.30, -0.22):
            tip = middle + turn @ Vector((s * wide, 0, up * wide))
            pieces.append(leaf(middle, tip, wide * 0.85, material, widths=(0.25, 0.85, 1.05, 0.85, 0.3), thick=deep * 1.6, bend=0.10))
        if tails:
            tip = middle + turn @ Vector((s * wide * 0.55, 0, -wide * 1.25))
            pieces.append(leaf(middle, tip, wide * 0.55, tails, widths=(0.4, 0.8, 1, 1), thick=deep * 0.6))
    pieces.append(ball(middle + Vector((0, -deep * 0.9, 0)), (wide * 0.21, deep, wide * 0.24), knot, 16, 10))
    return pieces


def ring(z, rx, ry, material, count, make, y=-0.06, start=0.0, end=math.tau):
    """Pieces around its body: `make(root, way, n)`"""
    pieces = []
    for n in range(count):
        a = start + (end - start) * (n + 0.5) / count
        way = Vector((math.sin(a), -math.cos(a), 0))
        pieces.append(make(Vector((way.x * rx, y + way.y * ry, z)), way, n))
    return join(pieces, 'Ring')


def skirt(top, low, top_r, low_r, material, y=-0.06, waves=0, deep=0.02, front=1.0, steps=60):
    """Cloth around its body, that may have waves"""
    from forge import apply, grid

    def place(a, b):
        turn = (a - 0.5) * math.tau
        r = top_r + (low_r - top_r) * b
        wave = math.cos(turn * waves) * deep * b if waves else 0
        return Vector((math.sin(turn) * (r + wave), y - math.cos(turn) * (r + wave) * front, top + (low - top) * b + wave * 0.8))

    piece = grid('Skirt', steps + 1, 9, place, lambda a, b: (a, 1 - b), material)
    return apply(piece, 'SOLIDIFY', thickness=0.012, offset=0)
