"""Adds modelled pieces to a model that we already have, inside Blender. See README.md."""
import math
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


def arguments():
    return sys.argv[sys.argv.index('--') + 1 :]


class Forge:
    """A model, posed at a frame. Every place is of the world at that frame: Z up, looks at -Y.

    `still` is for those without animation: its skeleton is left out, and its places are in heights of
    the model, with its feet at 0 and its middle at 0."""

    def __init__(self, source, frame=1, still=False, turn=0):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=source)
        self.scene = bpy.context.scene
        for o in list(self.scene.objects):
            # The shape that the importer gives to the bones
            if o.name.startswith('Icosphere'):
                bpy.data.objects.remove(o)
        self.scene.frame_set(frame)
        self.arm = next((o for o in self.scene.objects if o.type == 'ARMATURE'), None)
        self.meshes = [o for o in self.scene.objects if o.type == 'MESH']
        if still:
            self.freeze(turn)
        for o in self.meshes:
            weld(o)

    def freeze(self, turn):
        graph = bpy.context.evaluated_depsgraph_get()
        fixed = []
        for o in self.meshes:
            data = bpy.data.meshes.new_from_object(o.evaluated_get(graph), depsgraph=graph)
            data.transform(Matrix.Rotation(turn, 4, 'Z') @ o.matrix_world)
            fixed.append((o.name, data))
        for o in list(self.scene.objects):
            bpy.data.objects.remove(o)
        for action in list(bpy.data.actions):
            bpy.data.actions.remove(action)
        self.arm, self.meshes = None, []
        places = np.array([v.co for _, data in fixed for v in data.vertices])
        low, high = places.min(0), places.max(0)
        size = Matrix.Scale(1 / (high[2] - low[2]), 4)
        middle = Vector(((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, low[2]))
        for name, data in fixed:
            data.transform(size @ Matrix.Translation(-middle))
            o = bpy.data.objects.new(name, data)
            self.scene.collection.objects.link(o)
            self.meshes.append(o)

    def carries(self, bone):
        """How a bone moves what hangs from it, from its rest to this frame"""
        to = self.arm.matrix_world
        pose = self.arm.pose.bones[bone]
        return to @ pose.matrix @ pose.bone.matrix_local.inverted() @ to.inverted()

    def reshape(self, change):
        """`change(place, weights by bone, object, vertex)` gives its new place, or None to leave it"""
        if not self.arm:
            for o in self.meshes:
                for v in o.data.vertices:
                    place = change(v.co.copy(), {}, o, v)
                    if place is not None:
                        v.co = place
            return
        moves = {b.name: self.carries(b.name) for b in self.arm.pose.bones}
        for o in self.meshes:
            names = [g.name for g in o.vertex_groups]
            to, back = o.matrix_world.copy(), o.matrix_world.inverted()
            for v in o.data.vertices:
                weights = {names[g.group]: g.weight for g in v.groups if g.weight > 0}
                total = sum(weights.values())
                if not total:
                    continue
                move = Matrix(((0,) * 4,) * 4)
                for name, weight in weights.items():
                    move += moves[name] * (weight / total)
                place = change(move @ (to @ v.co), weights, o, v)
                if place is not None:
                    v.co = back @ (move.inverted() @ place)

    def remove(self, chosen):
        """Takes away the vertices for which `chosen(place, weights)` is true"""
        doomed = {o.name: [] for o in self.meshes}

        def look(place, weights, o, v):
            if chosen(place, weights):
                doomed[o.name].append(v.index)

        self.reshape(look)
        for o in self.meshes:
            body = bmesh.new()
            body.from_mesh(o.data)
            body.verts.ensure_lookup_table()
            bmesh.ops.delete(body, geom=[body.verts[i] for i in doomed[o.name]], context='VERTS')
            body.to_mesh(o.data)
            body.free()

    def islands(self):
        """The loose parts of the body: (object, indices of its vertices), ..."""
        found = []
        for o in self.meshes:
            up = list(range(len(o.data.vertices)))

            def top(i):
                while up[i] != i:
                    up[i] = up[up[i]]
                    i = up[i]
                return i

            for edge in o.data.edges:
                a, b = (top(i) for i in edge.vertices)
                up[a] = b
            parts = {}
            for i in range(len(up)):
                parts.setdefault(top(i), []).append(i)
            found += [(o, part) for part in parts.values()]
        return found

    def close(self, where=lambda p: True):
        """Covers the holes that are left where something was taken away"""
        for o in self.meshes:
            body = bmesh.new()
            body.from_mesh(o.data)
            old = set(body.faces)
            edges = [edge for edge in body.edges if edge.is_boundary and where(edge.verts[0].co)]
            made = bmesh.ops.holes_fill(body, edges=edges, sides=0)['faces']
            made = bmesh.ops.triangulate(body, faces=made)['faces']
            layer = body.loops.layers.uv.active
            for face in made:
                for loop in face.loops:
                    near = next((one for one in loop.vert.link_loops if one.face in old), None)
                    if near and layer:
                        loop[layer].uv = near[layer].uv
                        face.material_index = near.face.material_index
                face.smooth = True
            body.to_mesh(o.data)
            body.free()

    def split(self, share, move):
        """Cuts the body where `share(place)` of its faces changes, and moves each share by `move`"""
        for o in self.meshes:
            body = bmesh.new()
            body.from_mesh(o.data)
            kinds = {face: share(face.calc_center_median(), o.data.materials[face.material_index].name) for face in body.faces}
            cut = [e for e in body.edges if len({kinds[face] for face in e.link_faces}) > 1]
            kinds = {face.index: kind for face, kind in kinds.items()}
            body.faces.ensure_lookup_table()
            bmesh.ops.split_edges(body, edges=cut)
            done = set()
            for face in body.faces:
                by = move(kinds[face.index])
                for vertex in face.verts:
                    if by is not None and vertex not in done:
                        done.add(vertex)
                        vertex.co += by
            body.to_mesh(o.data)
            body.free()

    def copy(self, chosen, matrix):
        """Another one of a part of the body, somewhere else"""
        for o in list(self.meshes):
            data = o.data.copy()
            body = bmesh.new()
            body.from_mesh(data)
            bmesh.ops.delete(body, geom=[v for v in body.verts if not chosen(v.co)], context='VERTS')
            body.transform(matrix)
            if matrix.determinant() < 0:
                bmesh.ops.reverse_faces(body, faces=body.faces)
            body.to_mesh(data)
            body.free()
            if data.vertices:
                self.scene.collection.objects.link(bpy.data.objects.new(f'{o.name}-copy', data))

    def apart(self, chosen, suffix):
        """Gives the faces for which `chosen(place)` is true their own copy of their picture. Bodies
        use the same piece of it at both sides, and only so they can have different colours."""
        for o in self.meshes:
            copies = {}
            for face in o.data.polygons:
                if not chosen(face.center):
                    continue
                slot = face.material_index
                if slot not in copies:
                    material = o.data.materials[slot].copy()
                    material.name = f'{o.data.materials[slot].name}{suffix}'
                    for node in material.node_tree.nodes:
                        if node.type == 'TEX_IMAGE' and node.image:
                            node.image = node.image.copy()
                    o.data.materials.append(material)
                    copies[slot] = len(o.data.materials) - 1
                face.material_index = copies[slot]

    def clear(self):
        """Leaves nothing of the body: for those that are made of copies of it"""
        for o in self.meshes:
            bpy.data.objects.remove(o)
        self.meshes = []

    def guest(self, source, long, matrix):
        """Another model, still, `long` from its front to its back"""
        before = set(self.scene.objects)
        bpy.ops.import_scene.gltf(filepath=source)
        came = [o for o in self.scene.objects if o not in before]
        graph = bpy.context.evaluated_depsgraph_get()
        fixed = []
        for o in came:
            if o.type == 'MESH' and not o.name.startswith('Icosphere'):
                data = bpy.data.meshes.new_from_object(o.evaluated_get(graph), depsgraph=graph)
                data.transform(o.matrix_world)
                fixed.append(data)
        for o in came:
            bpy.data.objects.remove(o)
        places = np.array([v.co for data in fixed for v in data.vertices])
        low, high = places.min(0), places.max(0)
        middle = Vector(((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, low[2]))
        put = matrix @ Matrix.Scale(long / (high[1] - low[1]), 4) @ Matrix.Translation(-middle)
        for data in fixed:
            data.transform(put)
            self.scene.collection.objects.link(bpy.data.objects.new('Guest', data))

    def without(self, *names):
        """Takes away the faces of some materials"""
        for o in self.meshes:
            slots = {i for i, m in enumerate(o.data.materials) if m.name in names}
            body = bmesh.new()
            body.from_mesh(o.data)
            faces = [face for face in body.faces if face.material_index in slots]
            bmesh.ops.delete(body, geom=faces, context='FACES')
            body.to_mesh(o.data)
            body.free()

    def repaint(self, change, size=None):
        """`change(material, colours, places)` gives the new colours of the points of a picture, both
        as rows of three. Its places are of the world; NaN for the points that no face uses.
        `size`: pixels of a side from now on."""
        graph = bpy.context.evaluated_depsgraph_get()
        for material in {m for o in self.meshes for m in o.data.materials}:
            image = next(
                (n.image for n in material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None
            )
            if not image:
                continue
            if size:
                # Room for new drawings
                image.scale(size, size)
            wide, tall = image.size
            places = np.full((tall, wide, 3), np.nan, dtype=np.float32)
            for o in self.meshes:
                slots = [i for i, m in enumerate(o.data.materials) if m == material]
                if not slots:
                    continue
                seen = o.evaluated_get(graph)
                shape = seen.to_mesh()
                at = np.array([seen.matrix_world @ v.co for v in shape.vertices], dtype=np.float32)
                uv = shape.uv_layers.active.data
                shape.calc_loop_triangles()
                for face in shape.loop_triangles:
                    if face.material_index in slots:
                        corners = np.array([uv[i].uv for i in face.loops])
                        # Some files repeat their picture
                        corners = (corners - np.floor(corners.mean(0))) * (wide, tall) - 0.5
                        fill(places, corners, at[list(face.vertices)])
                seen.to_mesh_clear()
            pixels = np.empty(wide * tall * 4, dtype=np.float32)
            image.pixels.foreach_get(pixels)
            pixels = pixels.reshape(tall, wide, 4)
            pixels[..., :3] = np.clip(change(material.name, pixels[..., :3], places), 0, 1)
            image.pixels.foreach_set(pixels.ravel())
            image.pack()

    def hang(self, piece, bone=None):
        """A piece made in the world follows a bone from now on"""
        if not self.arm:
            return piece
        back = self.carries(bone).inverted()
        piece.data.transform(back @ piece.matrix_world)
        piece.matrix_world = Matrix()
        piece.vertex_groups.clear()
        piece.vertex_groups.new(name=bone).add(range(len(piece.data.vertices)), 1.0, 'REPLACE')
        piece.parent = self.arm
        piece.matrix_parent_inverse = self.arm.matrix_world.inverted()
        piece.modifiers.new('Armature', 'ARMATURE').object = self.arm
        return piece

    def save(self, target):
        bpy.ops.export_scene.gltf(
            filepath=target,
            export_format='GLB',
            export_animation_mode='ACTIONS',
            export_yup=True,
            export_image_format='AUTO',
            export_apply=False,
        )

    def draw(self, target, views, size=700, lens=None):
        """Quick pictures to work with. The truth is what the app draws."""
        scene = self.scene
        low, high = Vector((1e9,) * 3), Vector((-1e9,) * 3)
        graph = bpy.context.evaluated_depsgraph_get()
        for o in scene.objects:
            if o.type != 'MESH':
                continue
            seen = o.evaluated_get(graph)
            for v in seen.to_mesh().vertices:
                p = seen.matrix_world @ v.co
                low = Vector(map(min, low, p))
                high = Vector(map(max, high, p))
        middle, wide = (low + high) / 2, (high - low).length
        if lens:
            middle, wide = Vector(lens[:3]), lens[3]
        scene.render.engine = 'BLENDER_WORKBENCH'
        scene.display.shading.light = 'STUDIO'
        scene.display.shading.color_type = 'TEXTURE'
        scene.view_settings.view_transform = 'Standard'
        scene.render.resolution_x = scene.render.resolution_y = size
        camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
        scene.collection.objects.link(camera)
        scene.camera = camera
        camera.data.type = 'ORTHO'
        camera.data.ortho_scale = wide * (1 if lens else 0.92)
        camera.data.clip_end = 100
        for name, (turn, lift) in views.items():
            a, e = math.radians(turn), math.radians(lift)
            way = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
            camera.location = middle + way * 20
            camera.rotation_euler = (-way).to_track_quat('-Z', 'Y').to_euler()
            scene.render.filepath = f'{target}-{name}.png'
            bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(camera)


def fill(places, corners, at, loose=1.5):
    """Writes the place of each point of a triangle of a picture, and a little around it"""
    tall, wide = places.shape[:2]
    low = np.maximum(np.floor(corners.min(0) - loose), 0).astype(int)
    high = np.minimum(np.ceil(corners.max(0) + loose), (wide - 1, tall - 1)).astype(int)
    if (high < low).any():
        return
    x, y = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
    (ax, ay), (bx, by), (cx, cy) = corners
    area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if abs(area) < 1e-9:
        return
    b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area
    c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area
    a = 1 - b - c
    slack = loose * np.linalg.norm(corners - corners[[1, 2, 0]], axis=1).max() / abs(area)
    near = np.minimum(np.minimum(a, b), c) >= -slack
    into = places[low[1] : high[1] + 1, low[0] : high[0] + 1]
    # What is inside a face wins over what is only near another one
    real = np.minimum(np.minimum(a, b), c) >= 0
    write = real | (near & np.isnan(into[..., 0]))
    into[write] = (a[..., None] * at[0] + b[..., None] * at[1] + c[..., None] * at[2])[write]


def weld(o):
    """Files come cut along the borders of their pictures: as one skin its light is smooth"""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.shade_smooth()


def mesh(name, points, faces, uv=None, material=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(p) for p in points], [], faces)
    if uv is not None:
        layer = data.uv_layers.new(name='UVMap')
        for loop in data.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    if material:
        data.materials.append(material)
    for face in data.polygons:
        face.use_smooth = True
    return o


def grid(name, across, along, place, uv, material=None, closed=False):
    """A sheet of across x along vertices, from two functions of (0 to 1, 0 to 1)"""
    points, coordinates, faces = [], [], []
    for j in range(along):
        for i in range(across):
            a, b = i / (across - 1), j / (along - 1)
            points.append(place(a, b))
            coordinates.append(uv(a, b))
    for j in range(along - 1):
        for i in range(across - 1):
            k = j * across + i
            faces.append((k, k + 1, k + across + 1, k + across))
    return mesh(name, points, faces, coordinates, material)


def apply(o, kind, **settings):
    modifier = o.modifiers.new(kind, kind)
    for key, value in settings.items():
        setattr(modifier, key, value)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    return o


def join(pieces, name):
    bpy.ops.object.select_all(action='DESELECT')
    for piece in pieces:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    pieces[0].name = name
    return pieces[0]


def picture(name, pixels):
    """From an array of rows from the top, sRGB from 0 to 1"""
    tall, wide = pixels.shape[:2]
    image = bpy.data.images.new(name, wide, tall)
    whole = np.ones((tall, wide, 4), dtype=np.float32)
    whole[..., :3] = pixels[::-1]
    image.pixels.foreach_set(whole.ravel())
    image.pack()
    return image


def paint(name, image, rough=0.7):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree
    skin = next(n for n in nodes.nodes if n.type == 'BSDF_PRINCIPLED')
    skin.inputs['Roughness'].default_value = rough
    texture = nodes.nodes.new('ShaderNodeTexImage')
    texture.image = image
    nodes.links.new(texture.outputs['Color'], skin.inputs['Base Color'])
    nodes.nodes.active = texture
    return material


def rgb(text):
    return np.array([int(text[i : i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32)


def inside(polygon, x, y):
    """Which points of two arrays are inside a polygon"""
    found = np.zeros(x.shape, dtype=bool)
    for (ax, ay), (bx, by) in zip(polygon, polygon[1:] + polygon[:1]):
        crosses = (ay > y) != (by > y)
        with np.errstate(divide='ignore', invalid='ignore'):
            found ^= crosses & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return found
