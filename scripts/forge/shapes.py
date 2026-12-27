"""Pieces to add to a body: leaves, tubes, drops, balls, spikes and plates, with their colours"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

from forge import apply, inside, join, mesh, paint, picture, rgb

V = lambda *at: Vector(at)
_made = {}


def plain(colour, rough=0.7):
    """A material of one colour"""
    key = (colour, rough)
    if key not in _made:
        _made[key] = paint(colour, picture(colour, np.tile(rgb(colour), (8, 8, 1))), rough)
    return _made[key]


def strip(*stops, rough=0.7):
    """Colours along a piece, from its root (0) to its tip (1): (place, colour), ..."""
    key = (stops, rough)
    if key not in _made:
        at = (np.arange(256) + 0.5) / 256
        places = [place for place, _ in stops]
        colours = np.stack([rgb(colour) for _, colour in stops])
        row = np.stack([np.interp(at, places, colours[:, k]) for k in range(3)], -1)
        name = f'Strip{len(_made)}'
        # Along v, so that the same material serves for leaves and for tubes
        _made[key] = paint(name, picture(name, np.repeat(row[::-1, None], 8, 1)), rough)
    return _made[key]


def drawn(name, colour, size=512, rough=0.7):
    """A material from a function of (across, along), both arrays from 0 to 1, that gives colours"""
    a, b = np.meshgrid((np.arange(size) + 0.5) / size, 1 - (np.arange(size) + 0.5) / size)
    return paint(name, picture(name, colour(a, b).astype(np.float32)), rough)


def pick(*cases, other):
    """Colours by masks, the first that is true wins: (mask, colour), ..."""
    shape = np.shape(cases[0][0])
    out = np.broadcast_to(rgb(other), (*shape, 3)).copy()
    for mask, colour in reversed(cases):
        out[mask] = rgb(colour)
    return out


def spline(points, t):
    """A smooth way through some places, from 0 to 1"""
    n = len(points) - 1
    k = max(0, min(n - 1, int(t * n)))
    f = t * n - k
    a, b, c, d = (points[max(0, min(n, k + i))] for i in (-1, 0, 1, 2))
    return 0.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3)


def _rings(name, rings, sides, material, caps=True):
    points = [p for ring in rings for p in ring]
    uv = [(i / sides, j / (len(rings) - 1)) for j in range(len(rings)) for i in range(sides)]
    faces = []
    for j in range(len(rings) - 1):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    if caps:
        last = (len(rings) - 1) * sides
        faces += [tuple(reversed(range(sides))), tuple(last + i for i in range(sides))]
    return mesh(name, points, faces, uv, material)


def tube(points, sizes, material, sides=12, steps=32, flat=1, normal=None):
    """Round along a smooth way. `flat` under 1 makes it a ribbon, flat across `normal`."""
    points = [Vector(p) for p in points]
    rings, front = [], None
    for j in range(steps + 1):
        t = j / steps
        here = spline(points, t)
        way = (spline(points, min(1, t + 0.01)) - spline(points, max(0, t - 0.01))).normalized()
        # The front of a ring follows the one before, so that it does not twist
        up = Vector(normal) if normal else (front or V(0, 1, 0.01))
        side = way.cross(up)
        if side.length < 1e-4:
            side = way.cross(V(1, 0, 0.01))
        side.normalize()
        front = side.cross(way)
        size = float(np.interp(t, np.linspace(0, 1, len(sizes)), sizes))
        rings.append(
            [
                here + side * math.cos(a) * size + front * math.sin(a) * size * flat
                for a in (i / sides * math.tau for i in range(sides))
            ]
        )
    return _rings('Tube', rings, sides, material)


def spike(root, tip, size, material, sides=14, flat=1, normal=(0, 1, 0), power=0.9):
    """A cone that ends in a point: horns, claws, thorns"""
    root, tip = Vector(root), Vector(tip)
    way = (tip - root).normalized()
    side = way.cross(Vector(normal))
    if side.length < 1e-3:
        side = way.cross(V(1, 0, 0))
    side.normalize()
    front = side.cross(way)
    rings = []
    for j in range(7):
        t = j / 6
        r = size * ((1 - t) ** power) + size * 0.02
        rings.append(
            [
                root + (tip - root) * t + (side * math.cos(a) + front * math.sin(a) * flat) * r
                for a in (i / sides * math.tau for i in range(sides))
            ]
        )
    return _rings('Spike', rings, sides, material)


def ball(at, size, material, across=24, tall=14):
    """Its size is a radius, or three of them"""
    size = (size,) * 3 if isinstance(size, (int, float)) else size
    points, uv, faces = [], [], []
    for j in range(tall + 1):
        for i in range(across + 1):
            a, b = i / across * math.tau, j / tall * math.pi
            # From behind, so that the middle of its picture looks to the front
            way = (-math.sin(b) * math.sin(a), math.sin(b) * math.cos(a), math.cos(b))
            points.append(Vector(at) + V(*(w * s for w, s in zip(way, size))))
            uv.append((i / across, 1 - j / tall))
    for j in range(tall):
        for i in range(across):
            k = j * (across + 1) + i
            faces.append((k, k + across + 1, k + across + 2, k + 1))
    piece = mesh('Ball', points, faces, uv, material)
    return piece


def leaf(root, tip, wide, material, normal=(0, -1, 0), widths=(0.35, 1, 0.9, 0), thick=0.012, bend=0.0, cup=0.0, wave=0.0, across=9, along=18):
    """A petal, a feather or a wing. `widths` are shares of `wide` along it; `bend` lifts its middle
    towards `normal` and `cup` its borders, in shares of its length and of its width."""
    root, tip, normal = Vector(root), Vector(tip), Vector(normal).normalized()
    way = tip - root
    long = way.length
    way.normalize()
    side = way.cross(normal).normalized()
    normal = side.cross(way).normalized()
    line = [Vector((w, 0, 0)) for w in widths]
    faces, uv, points = [], [], []
    for face in (1, -1):
        for j in range(along + 1):
            t = j / along
            half = max(0.0, spline(line, t).x) * wide / 2
            for i in range(across + 1):
                s = i / across * 2 - 1
                height = bend * long * math.sin(math.pi * t) + cup * wide * s * s * (half * 2 / wide)
                height += wave * long * math.sin(t * math.tau) * 0.5
                puff = thick / 2 * math.sqrt(max(0, 1 - s * s * 0.97)) * min(1, (1 - t) * 6 + 0.15)
                points.append(root + way * long * t + side * s * half + normal * (height + face * puff))
                uv.append((i / across, t))
    n = across + 1
    half_count = n * (along + 1)
    for j in range(along):
        for i in range(across):
            k = j * n + i
            faces.append((k, k + 1, k + n + 1, k + n))
            k += half_count
            faces.append((k, k + n, k + n + 1, k + 1))
    for j in range(along):
        for i in (0, across):
            k = j * n + i
            quad = (k, k + n, k + n + half_count, k + half_count)
            faces.append(quad if i == 0 else tuple(reversed(quad)))
    return mesh('Leaf', points, faces, uv, material)


def smooth(outline, steps=6):
    """A closed outline through some places of the plane, without corners"""
    points = [V(*p, 0) for p in outline]
    n = len(points)
    out = []
    for k in range(n):
        a, b, c, d = (points[(k + i) % n] for i in (-1, 0, 1, 2))
        for step in range(steps):
            f = step / steps
            p = 0.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3)
            out.append((p.x, p.y))
    return out


def plate(outline, place, thick, material, sharp=True):
    """A flat piece with any outline. `place(x, y, z)` puts it in the world, z from -1 to 1 through it.
    Its picture covers the rectangle around the outline."""
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    low, size = (min(xs), min(ys)), (max(xs) - min(xs), max(ys) - min(ys))
    uv = [((x - low[0]) / size[0], (y - low[1]) / size[1]) for x, y in outline]
    n = len(outline)
    points = [Vector(place(x, y, z * thick / 2)) for z in (1, -1) for x, y in outline]
    turned = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(outline, outline[1:] + outline[:1])) > 0
    faces = []
    for a, b, c in tessellate_polygon([[V(x, y, 0) for x, y in outline]]):
        faces.append((a, b, c))
        faces.append((c + n, b + n, a + n))
    for i in range(n):
        k = (i + 1) % n
        faces.append((i, i + n, k + n, k) if turned else (k, k + n, i + n, i))
    piece = mesh('Plate', points, faces, uv * 2, material)
    outwards(piece)
    if sharp:
        crease(piece)
    return piece


def outwards(piece):
    bpy.context.view_layer.objects.active = piece
    bpy.ops.object.select_all(action='DESELECT')
    piece.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return piece


def crease(piece, degrees=40):
    """Hard edges where two faces make a corner"""
    bpy.context.view_layer.objects.active = piece
    bpy.ops.object.select_all(action='DESELECT')
    piece.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(degrees))
    return piece


def carve(piece, gone):
    """Takes away the vertices of a piece for which `gone(place)` is true"""
    body = bmesh.new()
    body.from_mesh(piece.data)
    bmesh.ops.delete(body, geom=[v for v in body.verts if gone(v.co)], context='VERTS')
    body.to_mesh(piece.data)
    body.free()
    return piece


def light(colours):
    return colours @ np.array([0.3, 0.59, 0.11], dtype=np.float32)


def like(colours, colour, usual=0.7):
    """Another colour with the lights and shadows of the old ones, that were `usual` in general"""
    return rgb(colour) * np.clip(light(colours) / usual, 0.55, 1.25)[..., None]


def both(make):
    """The same piece at each side: `make(s)`, with s 1 and -1"""
    return [make(1), make(-1)]


def move(piece, matrix):
    piece.data.transform(matrix)
    return piece


def around(count, make, start=0.0):
    """Pieces in a ring: `make(angle, n)`"""
    return [make(start + n / count * math.tau, n) for n in range(count)]


def flame(at, high, wide, material, lean=0.25, phase=0.0, steps=26):
    """A soft flame that sways"""
    at = Vector(at)
    points = [
        at + V(math.sin(t * math.pi * 1.7 + phase) * lean * high * t, math.cos(t * 5 + phase) * lean * high * t * 0.25, high * t)
        for t in (i / 6 for i in range(7))
    ]
    return tube(points, [wide * 0.35, wide * 0.5, wide * 0.42, wide * 0.27, wide * 0.15, wide * 0.07, 0.001], material, 12, steps)


__all__ = [name for name in dir() if not name.startswith('_')]
