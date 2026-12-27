"""Terapagos, stellar form: it rests on a world of crystal, among the gems of all the types"""
# base: 10276
import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
import bmesh
import bpy

from forge import Forge, arguments, paint, picture, rgb
from shapes import *

source, target, pictures = arguments()
forge = Forge(source, still=True)
LONG = 0.36
forge.reshape(lambda p, *_: Vector((p.x * LONG, p.y * LONG, 1.0 + p.z * LONG)))

# --- A crystal: each face has a colour of its own --------------------------------------------------
DEEP = ['#2a1f8c', '#3b2bb4', '#5a35d0', '#7a3fd8', '#2c58d8', '#2fa8e8', '#58e0ee', '#e85ac8', '#f7a3e6', '#231a6e', '#432aa8', '#1f3fb0']
PALETTE = paint('Crystal', picture('Crystal', np.repeat(np.stack([rgb(c) for c in DEEP])[None], 4, 0)), 0.2)
chance = random.Random(7)


def crystal(at, size, detail, weights=None):
    body = bmesh.new()
    bmesh.ops.create_icosphere(body, subdivisions=detail, radius=1)
    for vertex in body.verts:
        vertex.co *= 1 + chance.uniform(-0.035, 0.035)
    layer = body.loops.layers.uv.new('UVMap')
    for face in body.faces:
        # Darker below, with sparks here and there
        light = face.calc_center_median().z
        pool = [0, 1, 2, 3, 4, 9, 10, 11] if light < -0.2 else [1, 2, 3, 4, 5, 7, 11] if light < 0.45 else [4, 5, 6, 8, 3]
        k = chance.choice(pool) if chance.random() > 0.14 else chance.choice([5, 6, 7, 8])
        for loop in face.loops:
            loop[layer].uv = ((k + 0.5) / len(DEEP), 0.5)
        face.smooth = False
    data = bpy.data.meshes.new('Crystal')
    body.to_mesh(data)
    body.free()
    data.transform(Matrix.Translation(at) @ Matrix.Diagonal((*size, 1)))
    data.materials.append(PALETTE)
    o = bpy.data.objects.new('Crystal', data)
    forge.scene.collection.objects.link(o)
    return o


forge.hang(crystal((0, 0, 0.47), (0.58, 0.58, 0.55), 3))

# --- The gems, one for each type ---------------------------------------------------------------------
TYPES = ['#a8a878', '#e8503a', '#3f8ff0', '#f7d23c', '#5cc84a', '#7fe0ea', '#c8322c', '#a848b8', '#d8b05a', '#9a8cf0', '#f7589a', '#a0c02a', '#b8a048', '#6a58a8', '#6a48f8', '#5a4a58', '#a8b0c8', '#f29ad0']


def gem(turn, r, z, size, colour):
    way = Vector((math.sin(turn), -math.cos(turn), 0))
    side = Vector((math.cos(turn), math.sin(turn), 0))
    middle = way * r + Vector((0, 0, z))
    six = [(math.sin(a) * size * 0.88, math.cos(a) * size) for a in (i / 6 * math.tau for i in range(6))]
    star = [(math.sin(a) * size * (0.5 if i % 2 else 0.24), math.cos(a) * size * (0.5 if i % 2 else 0.24)) for i, a in enumerate(i / 10 * math.tau for i in range(10))]
    put = lambda x, y, d: middle + side * x + Vector((0, 0, y)) + way * d
    pale = '#' + ''.join(f'{int((1 + c) / 2 * 255):02x}' for c in rgb(colour))
    forge.hang(plate(six, put, size * 0.36, plain(colour, 0.25)))
    forge.hang(plate([(x * 0.80, y * 0.80) for x, y in six], put, size * 0.46, plain(pale, 0.25)))
    forge.hang(plate(star, put, size * 0.56, plain(colour, 0.25)))


for n, colour in enumerate(TYPES):
    turn = n / len(TYPES) * math.tau
    # The ring leans: low at the front, high behind
    gem(turn, 0.70, 0.42 - math.cos(turn) * 0.17, 0.098, colour)
for n in range(26):
    turn = chance.uniform(0, math.tau)
    r = chance.uniform(0.72, 0.92)
    at = Vector((math.sin(turn) * r, -math.cos(turn) * r, chance.uniform(0.05, 1.1)))
    shard = plain(chance.choice(['#7fe8f2', '#f7a3e6', '#8a7af7', '#fbf3b0']), 0.25)
    forge.hang(spike(at, at + Vector((0, 0, 0.045)), 0.012, shard, 4))
    forge.hang(spike(at, at - Vector((0, 0, 0.045)), 0.012, shard, 4))

# --- Its crown, and the star over it --------------------------------------------------------------------
ICE = strip((0, '#6ff0e2'), (0.6, '#d6fbf6'), (1, '#ffffff'), rough=0.25)
for row, (count, r, high, lean) in enumerate(((12, 0.085, 0.13, 0.05), (9, 0.055, 0.17, 0.02))):
    for n in range(count):
        a = (n + row * 0.5) / count * math.tau
        way = Vector((math.sin(a), -math.cos(a), 0))
        forge.hang(spike(way * r + Vector((0, 0, 1.33)), way * (r + lean) + Vector((0, 0, 1.28 + high)), 0.028, ICE, 5, power=1))
BLUE = plain('#2f3fd8', 0.25)
STAR = Vector((0, 0, 1.72))
six = [(math.sin(a) * 0.075, math.cos(a) * 0.10) for a in (i / 6 * math.tau for i in range(7))]
for (ax, az), (bx, bz) in zip(six, six[1:]):
    forge.hang(tube([STAR + Vector((ax, 0, az)), STAR + Vector((bx, 0, bz))], [0.013, 0.013], BLUE, 6, 2))
    forge.hang(spike(STAR + Vector((ax, 0, az)), STAR + Vector((ax * 1.55, 0, az * (2.1 if ax == 0 or abs(ax) < 1e-6 else 1.4))), 0.018, BLUE, 5, power=1))

forge.save(target)
forge.draw(pictures, {'front': (0, 0), 'q': (30, 10), 'side': (90, 0), 'back': (180, 12)})
