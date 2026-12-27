"""The three Tatsugiri on their leaf. The one of the middle leads."""
import math

import numpy as np
from mathutils import Matrix, Vector

from forge import rgb
from shapes import ball, drawn, plain, plate, smooth, strip

FILES = {'curly': None, 'droopy': 'public/models/painted/10258.glb', 'stretchy': 'public/models/painted/10259.glb'}
LONG = 1.5


def serve(forge, left, middle, right):
    # The curly one is the base: its copies go where it is wanted
    whole = lambda p: True
    for who, x, y, turn, size in ((left, -0.62, -0.18, -0.42, 1.0), (middle, 0.0, 0.10, 0.10, 1.08), (right, 0.62, -0.10, 0.45, 1.0)):
        lift = 0.10 if who == middle else 0
        put = Matrix.Translation((x, y, lift)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(size, 4)
        if FILES[who]:
            forge.guest(FILES[who], LONG, put)
        else:
            forge.copy(whole, put @ Matrix.Scale(LONG / 2.42, 4))
    forge.clear()

    # The leaf, from pink to blue
    outline = []
    for n in range(40):
        a = n / 40 * math.tau
        r = 1 + 0.045 * math.sin(a * 13) + 0.03 * math.sin(a * 5 + 1)
        outline.append((math.cos(a) * 1.22 * r, math.sin(a) * 0.82 * r))

    def colour(a, b):
        t = (a * 0.8 + b * 0.2)[..., None]
        first, second, third = rgb('#f07af0'), rgb('#8a68ec'), rgb('#5cc4f8')
        inner = np.where(t < 0.5, first + (second - first) * t * 2, second + (third - second) * (t * 2 - 1))
        edge = np.hypot((a - 0.5) * 2, (b - 0.5) * 2) > 0.88
        return np.where(edge[..., None], inner * 0.86, inner)

    forge.hang(plate(smooth(outline, 3), lambda x, y, z: Vector((x, y - 0.05, z - 0.02 + 0.10 * (x / 1.2) ** 2)), 0.05, drawn('Tray', colour)))
    GRASS = strip((0, '#0c8a4c'), (1, '#1fc878'))
    for s in (1, -1):
        teeth = [(-0.42, 0.0), (0.42, 0.0)]
        for n in range(7):
            x = 0.42 - n * 0.14
            teeth += [(x - 0.03, 0.42 + 0.20 * math.sin((n + 0.6) * 1.1)), (x - 0.13, 0.20)]
        side = lambda x, y, z: Vector((s * 0.315 + z, x - 0.12, y))
        forge.hang(plate(teeth[:-1], side, 0.018, GRASS))
    ROE = plain('#f2582c', 0.35)
    for x, y, z in ((0, 0, 0), (0.085, 0.01, -0.005), (-0.085, 0.0, -0.005), (0.04, 0.075, 0), (-0.04, 0.075, 0), (0.04, -0.07, -0.01), (-0.045, -0.07, -0.01), (0, 0.02, 0.075), (0.05, 0.05, 0.06), (0.02, -0.03, 0.15)):
        forge.hang(ball((x, -0.18 + y, 0.76 + z), 0.052, ROE, 14, 9))
