"""Mega Dragonite, out of our Dragonite: wings on its head, small ones on its back, feathers, an orb"""
# base: 149
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(__file__))
from forge import Forge, apply, arguments, join, mesh, paint, picture, rgb

source, target, pictures = arguments()
forge = Forge(source)

# --- What a mega loses: its feelers and the horn of its crown; the wings of its back get small -----
FEELERS = ('left_feeler', 'right_feeler')
forge.remove(lambda p, w: sum(x for n, x in w.items() if n.startswith(FEELERS)) > 0.35)
SHRINKS = 0.52


#: Its tail comes round to a side, so that its orb is seen from the front
TAIL, ROUND, LONG = Vector((-0.02, 0.36, 0.5)), math.radians(74), 1.75


def curled(place):
    away = Vector((place.x - TAIL.x, place.y - TAIL.y, 0)).length
    t = min(1.1, away / LONG)
    return TAIL + Matrix.Rotation(ROUND * t, 4, 'Z') @ (place - TAIL)


def slimmer(place, weights, *_):
    tail = sum(x for n, x in weights.items() if n.startswith('tail'))
    if tail > 0.02:
        return place.lerp(curled(place), min(1, tail * 1.15))
    if weights.get('head_17', 0) > 0.5 and place.z > 1.99:
        return Vector((place.x, place.y, 1.99 + (place.z - 1.99) * 0.22))
    for side, root in (('left', Vector((0.13, 0.2, 1.42))), ('right', Vector((-0.13, 0.2, 1.42)))):
        wing = sum(x for n, x in weights.items() if n.startswith(f'{side}_wing'))
        if wing > 0.02:
            small = root + (place - root) * SHRINKS
            return place.lerp(small, min(1, wing * 1.2))
    return None


forge.reshape(slimmer)

# --- Colours ----------------------------------------------------------------------------------------
CREAM, SHADOW, TIP = rgb('#f7ecc8'), rgb('#e3d2a0'), rgb('#ffffff')
TEAL, DARK_TEAL = rgb('#12a08c'), rgb('#0b7d70')


def ramp(stops, wide=256):
    """A strip from left to right, of (place, colour)"""
    at = (np.arange(wide) + 0.5) / wide
    places, colours = zip(*stops)
    strip = np.stack([np.interp(at, places, [c[k] for c in colours]) for k in range(3)], -1)
    return np.repeat(strip[None], 16, 0).astype(np.float32)


feather_paint = paint(
    'Feathers', picture('Feathers', ramp([(0, SHADOW), (0.45, CREAM), (0.74, CREAM), (0.84, TIP), (1, TIP)])), 0.75
)
teal = paint('Wings', picture('Wings', ramp([(0, DARK_TEAL), (1, TEAL)])), 0.7)
for o in forge.meshes:
    names = [g.name for g in o.vertex_groups]
    winged = {
        v.index for v in o.data.vertices
        if sum(g.weight for g in v.groups if '_wing_' in names[g.group]) > 0.5
    }
    if winged:
        o.data.materials.append(teal)
        at = len(o.data.materials) - 1
        layer = o.data.uv_layers.active.data
        for face in o.data.polygons:
            if all(i in winged for i in face.vertices):
                face.material_index = at
                for loop in face.loop_indices:
                    layer[loop].uv = (0.85, 0.5)

EYES = [('#544d30', '#0a6b66'), ('#a3a27a', '#1fb5a3'), ('#2d2b1a', '#08282e')]


def recolour(material, colours, places):
    r, g, b = np.moveaxis(colours, -1, 0)
    with np.errstate(invalid='ignore', divide='ignore'):
        blue, green = b / r, g / r
    if 'eye' in material:
        old = np.stack([rgb(a) for a, _ in EYES])
        new = np.stack([rgb(b) for _, b in EYES])
        apart = np.linalg.norm(colours[..., None, :] - old, axis=-1)
        return np.where((apart.min(-1) < 0.16)[..., None], new[apart.argmin(-1)], colours)
    if material != 'body_a':
        return colours
    x, y, z = np.moveaxis(places, -1, 0)
    belly = (blue > 0.46) & (blue < 0.88) & (green > 0.8) & ~np.isnan(z)
    # A little darker towards the bottom, and its marks, that fall to the middle
    light = np.clip(0.9 + 0.1 * (z - 0.2), 0.86, 1)[..., None]
    skin = CREAM * light
    falls = z - 0.55 * np.sqrt((x - 0.015) ** 2 + 0.0004)
    marks = np.zeros(z.shape, dtype=bool)
    for at in (1.22, 0.93, 0.62, 0.30):
        marks |= np.abs(falls - at) < 0.0065
    skin = np.where(marks[..., None], rgb('#6b5a35'), skin)
    claws = (blue >= 0.88) & ~np.isnan(z)
    return np.where(belly[..., None], skin, np.where(claws[..., None], colours * 1.28, colours))


forge.repaint(recolour)

# --- Feathers ---------------------------------------------------------------------------------------


def feather(root, tip, wide, thick, normal):
    """A soft drop, flat across `normal`, narrow at its root and round at its tip"""
    along = tip - root
    long = along.length
    way = along.normalized()
    across = way.cross(normal).normalized()
    up = across.cross(way).normalized()
    rings, sides = 20, 14
    points, faces = [], []
    for j in range(rings + 1):
        t = j / rings
        # Wider towards its end, which is round
        cap = min(0.45, wide * 0.7 / long)
        round_ = math.sqrt(max(0, 1 - ((t - 1 + cap) / cap) ** 2)) if t > 1 - cap else 1
        swell = max(0.03, round_) * (0.5 + 0.5 * math.sin(math.pi / 2 * min(1, t / 0.6)))
        for i in range(sides):
            a = i / sides * math.tau
            points.append(
                root + way * long * t
                + across * math.cos(a) * swell * wide / 2
                + up * math.sin(a) * swell * thick / 2
            )
    for j in range(rings):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    faces += [tuple(reversed(range(sides))), tuple(rings * sides + i for i in range(sides))]
    return mesh('Feather', points, faces)


def spline(points, t):
    """A smooth way through some places, from 0 to 1"""
    n = len(points) - 1
    k = min(n - 1, int(t * n))
    f = t * n - k
    a, b, c, d = (points[max(0, min(n, k + i))] for i in (-1, 0, 1, 2))
    return 0.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3)


def tube(points, sizes, sides=14, steps=40):
    places, faces = [], []
    for j in range(steps + 1):
        t = j / steps
        here = spline(points, t)
        way = (spline(points, min(1, t + 0.01)) - spline(points, max(0, t - 0.01))).normalized()
        side = way.cross(Vector((0, 1, 0))).normalized()
        front = side.cross(way)
        size = np.interp(t, np.linspace(0, 1, len(sizes)), sizes)
        for i in range(sides):
            a = i / sides * math.tau
            places.append(here + side * math.cos(a) * size + front * math.sin(a) * size)
    for j in range(steps):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    faces += [tuple(reversed(range(sides))), tuple(steps * sides + i for i in range(sides))]
    return mesh('Tube', places, faces)


def melt(pieces, tips, fine, name, reach, faces=9000):
    """Many pieces as one soft body, white towards the tips"""
    body = join(pieces, name)
    body.data.materials.clear()
    apply(body, 'REMESH', mode='VOXEL', voxel_size=fine)
    apply(body, 'SMOOTH', factor=0.5, iterations=5)
    count = len(body.data.polygons) * 2
    if count > faces:
        apply(body, 'DECIMATE', ratio=faces / count)
    body.data.materials.append(feather_paint)
    tree = KDTree(len(tips))
    for i, (tip, _) in enumerate(tips):
        tree.insert(tip, i)
    tree.balance()
    layer = body.data.uv_layers.new(name='UVMap').data
    for loop in body.data.loops:
        p = body.data.vertices[loop.vertex_index].co
        white = max(
            # Those behind are not whitened by the ones in front
            1 - (Vector((1, 2.6, 1)) * (p - tips[i][0])).length / (tips[i][1] * reach)
            for _, i, _ in tree.find_n(p, 4)
        )
        layer[loop.index].uv = (min(0.99, max(0.02, 0.5 + 0.5 * white)), 0.5)
    for face in body.data.polygons:
        face.use_smooth = True
    return body


def head_wing(s):
    """The one of a side of its head: s is 1 or -1. An arm that goes up and falls, and its feathers."""
    way = [
        Vector((s * x, y, z))
        for x, y, z in (
            (0.035, -0.12, 1.98), (0.13, -0.08, 2.17), (0.16, -0.04, 2.42), (0.27, -0.02, 2.63),
            (0.52, -0.02, 2.69), (0.80, 0.0, 2.60), (1.02, 0.03, 2.42),
        )
    ]
    pieces = [tube(way, [0.05, 0.05, 0.055, 0.07, 0.075, 0.07, 0.045])]
    tips = []
    front = Vector((s * 0.12, -1, 0.1)).normalized()

    def row(places, back, wide, thick):
        for t, angle, long in places:
            root = spline(way, t)
            a = math.radians(angle)
            fall = Vector((s * math.sin(a), 0.10, -math.cos(a))).normalized()
            root = root + Vector((0, back, 0)) - fall * 0.04
            tip = root + fall * long
            pieces.append(feather(root, tip, wide * (0.85 + long * 0.35), thick, front))
            if angle > 12:
                tips.append((tip, long))

    # The sail by its head, without tips: scallops
    row([(0.24, 14, 0.30), (0.34, 10, 0.44), (0.44, 6, 0.60), (0.52, 4, 0.68), (0.60, 3, 0.66)], 0.05, 0.30, 0.09)
    # The long ones, that fall outside
    row(
        [(0.68, 14, 0.74), (0.76, 20, 0.86), (0.83, 27, 0.90), (0.90, 35, 0.86), (0.96, 45, 0.74), (1.0, 57, 0.56)],
        0.03, 0.145, 0.085,
    )
    # Over them, short ones
    row([(0.62, 17, 0.36), (0.71, 24, 0.44), (0.80, 32, 0.48), (0.88, 42, 0.46), (0.95, 53, 0.40)], -0.045, 0.16, 0.08)
    wing = melt(pieces, tips, 0.016, 'HeadWing', 0.66, 12000)
    root = Matrix.Translation((0, -0.1, 1.97))
    wing.data.transform(root @ Matrix.Scale(1.13, 4) @ root.inverted())
    return wing


forge.hang(join([head_wing(1), head_wing(-1)], 'HeadWings'), 'head_17')


def tuft(places, bone, fine=0.012):
    pieces, tips = [], []
    for root, tip, wide, normal in places:
        root, tip = Vector(root), Vector(tip)
        pieces.append(feather(root, tip, wide, wide * 0.5, Vector(normal)))
        tips.append((tip, (tip - root).length))
    forge.hang(melt(pieces, tips, fine, 'Tuft', 0.7, 1800), bone)


for s, side, arm, leg in ((1, 'left', 'left_arm_01_24', 'left_leg_02_56'), (-1, 'right', 'right_arm_01_31', 'right_leg_02_63')):
    out = (s * 0.8, -0.5, 0.3)
    tuft(
        [
            ((s * 0.33, 0.02, 1.30), (s * 0.70, 0.22, 1.50), 0.13, out),
            ((s * 0.36, 0.0, 1.24), (s * 0.74, 0.16, 1.36), 0.13, out),
            ((s * 0.38, -0.02, 1.18), (s * 0.70, 0.10, 1.22), 0.12, out),
        ],
        arm,
    )
    tuft(
        [
            ((s * 0.52, 0.10, 0.34), (s * 0.70, 0.36, 0.72), 0.13, (s, -0.3, 0)),
            ((s * 0.56, 0.05, 0.30), (s * 0.78, 0.24, 0.55), 0.12, (s, -0.3, 0)),
        ],
        leg,
    )

# --- The horn of its forehead, and the orb of its tail ----------------------------------------------
root, tip = Vector((0.018, -0.24, 1.935)), Vector((0.02, -0.44, 2.09))
way = (tip - root).normalized()
side = way.cross(Vector((1, 0, 0))).normalized()
other = way.cross(side)
points, faces, sides, rings = [], [], 18, 8
for j in range(rings + 1):
    t = j / rings
    size = 0.052 * (1 - t) ** 0.8 + 0.002
    points += [
        root + (tip - root) * t + (side * math.cos(i / sides * math.tau) + other * math.sin(i / sides * math.tau)) * size
        for i in range(sides)
    ]
for j in range(rings):
    for i in range(sides):
        k = (i + 1) % sides
        faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
forge.hang(mesh('Horn', points, faces, [(0.97, 0.5)] * len(points), feather_paint), 'head_17')

TALL, WIDE = 256, 512
u, v = np.meshgrid((np.arange(WIDE) + 0.5) / WIDE * math.tau, (np.arange(TALL) + 0.5) / TALL * math.pi)
x, y, z = np.sin(v) * np.cos(u), np.sin(v) * np.sin(u), np.cos(v)
shift = z * 0.5 + 0.5 + 0.10 * np.sin(2 * u) * np.sin(v)
stops = [
    (0.0, '#d23fd0'), (0.2, '#9a62dc'), (0.42, '#5d8fe0'), (0.62, '#35b3b4'), (0.8, '#6fd08c'), (1.0, '#eef08a'),
]
colours = [rgb(c) for _, c in stops]
pearl = np.stack([np.interp(shift, [s for s, _ in stops], [c[k] for c in colours]) for k in range(3)], -1)
glint = x * -0.35 + y * -0.62 + z * 0.70
glint = np.clip((glint - 0.955) / 0.02, 0, 1)[..., None]
pearl = pearl * (1 - glint) + glint
orb_paint = paint('Orb', picture('Orb', pearl.astype(np.float32)), 0.2)
across, tall = 40, 24
points, faces, coordinates = [], [], []
#: On the tail, a little before its end, which comes out at the other side
MIDDLE, SIZE = curled(Vector((-0.83, 1.83, 0.615))), 0.2
for j in range(tall + 1):
    for i in range(across + 1):
        a, b = i / across, j / tall
        points.append(
            MIDDLE + Vector((math.sin(b * math.pi) * math.cos(a * math.tau), math.sin(b * math.pi) * math.sin(a * math.tau), math.cos(b * math.pi))) * SIZE
        )
        coordinates.append((a, 1 - b))
for j in range(tall):
    for i in range(across):
        k = j * (across + 1) + i
        faces.append((k, k + across + 1, k + across + 2, k + 1))
forge.hang(mesh('Orb', points, faces, coordinates, orb_paint), 'tail_06_45')

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (32, 8), 'side': (90, 0), 'back': (180, 12)}, 900)
