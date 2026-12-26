"""Texture baking for sculpted dogs: every texel looks up the sculpt itself."""

import struct
import zlib

import numpy as np

import sdf


def overlapping(triangle, others, slack=1e-5):
    """Which of the 2D `others` (n,3,2) cover some of the same area as `triangle`."""
    hit = ((others.min(axis=1) < triangle.max(axis=0) - slack) & (others.max(axis=1) > triangle.min(axis=0) + slack)).all(axis=1)
    near = np.flatnonzero(hit)
    others = others[near]
    apart = np.zeros(len(near), dtype=bool)
    for k in range(3):
        for edge in (np.broadcast_to(triangle[k - 1] - triangle[k], (len(near), 2)), others[:, k - 1] - others[:, k]):
            axis = np.stack([-edge[:, 1], edge[:, 0]], axis=1) / np.maximum(np.linalg.norm(edge, axis=1), 1e-12)[:, None]
            a, b = axis @ triangle.T, np.einsum('nd,nkd->nk', axis, others)
            apart |= (a.max(axis=1) <= b.min(axis=1) + slack) | (b.max(axis=1) <= a.min(axis=1) + slack)
    hit[near] = ~apart
    return hit


def flat_islands(uv, corner):
    """Number the UV islands so that no island covers itself.

    Blender's smart projection lets a curled island fold over itself, and both layers would then
    share texels. `corner` (n,3) holds the joined UV corner ids. Each island grows from its
    largest triangle and leaves out the triangles that would overlap; those start new islands.
    """
    edges = {}
    for face, ids in enumerate(corner.tolist()):
        for k in range(3):
            edges.setdefault(tuple(sorted((ids[k - 1], ids[k]))), []).append(face)
    beside = [[] for _ in corner]
    for faces in edges.values():
        for face in faces:
            beside[face] += [other for other in faces if other != face]
    a, b = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    size = np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])
    island = np.full(len(uv), -1)
    count = 0
    for start in np.argsort(-size, kind='stable'):
        if island[start] >= 0:
            continue
        members, queue, seen = [], [start], {start}
        for face in queue:
            if members and overlapping(uv[face], uv[members]).any():
                continue
            members.append(face)
            fresh = [other for other in beside[face] if island[other] < 0 and other not in seen]
            seen.update(fresh)
            queue += fresh
        island[members] = count
        count += 1
    return island


def rasterize(uv, corners, normals, size):
    """Interpolate position and normal for each covered texel of a triangle UV layout.

    `uv` (n,3,2), `corners` (n,3,3) and `normals` (n,3,3) are per triangle corner. Row 0 is
    the top of the image, as in the exported PNG.
    """
    position = np.zeros((size, size, 3), dtype=np.float32)
    normal = np.zeros_like(position)
    triangle = np.full((size, size), -1, dtype=np.int32)
    pixels = np.stack([uv[..., 0] * size - 0.5, (1 - uv[..., 1]) * size - 0.5], axis=-1)
    for index, (a, b, c) in enumerate(pixels):
        low = np.maximum(np.ceil(np.min([a, b, c], axis=0) - 0.01).astype(int), 0)
        high = np.minimum(np.floor(np.max([a, b, c], axis=0) + 0.01).astype(int), size - 1)
        ab, ac = b - a, c - a
        area = ab[0] * ac[1] - ab[1] * ac[0]
        if np.any(high < low) or abs(area) < 1e-9:
            continue
        x, y = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
        v = ((x - a[0]) * ac[1] - (y - a[1]) * ac[0]) / area
        w = (ab[0] * (y - a[1]) - ab[1] * (x - a[0])) / area
        inside = (v >= -1e-3) & (w >= -1e-3) & (v + w <= 1.001)
        x, y = x[inside], y[inside]
        weights = np.column_stack([1 - v[inside] - w[inside], v[inside], w[inside]])
        position[y, x] = weights @ corners[index]
        normal[y, x] = weights @ normals[index]
        triangle[y, x] = index
    # A triangle thinner than a texel may cover no texel centre, and would then show another island's padding.
    for index, points in enumerate(pixels):
        lengths = np.linalg.norm(points - np.roll(points, -1, axis=0), axis=1)
        start = int(np.argmax(lengths))
        end = (start + 1) % 3
        for t in np.linspace(0, 1, int(np.ceil(lengths[start] * 2)) + 1):
            x, y = np.clip(np.round(points[start] * (1 - t) + points[end] * t).astype(int), 0, size - 1)
            if triangle[y, x] < 0:
                position[y, x] = corners[index, start] * (1 - t) + corners[index, end] * t
                normal[y, x] = normals[index, start] * (1 - t) + normals[index, end] * t
                triangle[y, x] = index
    return position, normal, triangle


def tangent_normals(uv, corners, triangle, base, detail):
    """Express `detail` normals in the frame three.js derives from the UV gradients."""
    e1, e2 = corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]
    d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    face = np.cross(e1, e2)
    # Surface gradients of U and V, up to the shared positive factor that cancels below.
    grad_u = (d1[:, 0:1] * np.cross(e2, face) + d2[:, 0:1] * np.cross(face, e1))
    grad_v = (d1[:, 1:2] * np.cross(e2, face) + d2[:, 1:2] * np.cross(face, e1))
    base = sdf.unit(base)
    flat = lambda g: g - (g * base).sum(axis=1, keepdims=True) * base
    t, b = flat(grad_u[triangle]), flat(grad_v[triangle])
    size = np.sqrt(np.maximum(np.maximum((t * t).sum(axis=1), (b * b).sum(axis=1)), 1e-30))[:, None]
    frame = np.stack([t / size, b / size, base], axis=-1)
    good = np.abs(np.linalg.det(frame)) > 0.05
    out = np.zeros_like(base)
    out[:, 2] = 1
    out[good] = np.linalg.solve(frame[good], detail[good][..., None])[..., 0]
    out[out[:, 2] < 0.15, 2] = 0.15
    return sdf.unit(out)


def occlusion(shape, points, normals):
    """Soft contact shade from the distance field, 0 (deep crease) to 1 (open)."""
    shade = np.zeros(len(points), dtype=np.float32)
    for height, weight in ((0.008, 1.0), (0.020, 0.8), (0.045, 0.5), (0.085, 0.3)):
        reach = np.minimum(sdf.sample(shape, points + normals * height), height)
        shade += weight * (1 - np.maximum(reach, 0) / height)
    return 1 - np.clip(shade / 2.6, 0, 1)


def despeckle(image, covered, threshold=90):
    """Replace lone texels that landed on the wrong side of a material edge, such as black in the ruff."""
    image = spread(image, covered, 2)
    for _ in range(2):
        around = np.stack([np.roll(image, (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
        middle = np.median(around, axis=0)
        stray = np.abs(image - middle).max(axis=2) > threshold
        image[stray] = middle[stray]
    return image


def spread(image, covered, rounds):
    """Grow island colours outwards, so mipmaps never pull in the background."""
    image, covered = image.copy(), covered.copy()
    for _ in range(rounds):
        total = np.zeros_like(image, dtype=np.float32)
        count = np.zeros(covered.shape, dtype=np.float32)
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(covered, step, axis)
            total += np.roll(image, step, axis) * near[..., None]
            count += near
        grow = ~covered & (count > 0)
        image[grow] = total[grow] / count[grow][:, None]
        covered |= grow
    return image


def palette_png(image, colors=256, seed=1):
    """An 8-bit indexed PNG. `image` holds 0..255 RGB. Returns the file's bytes."""
    height, width = image.shape[:2]
    flat = np.clip(np.round(image), 0, 255).astype(np.uint8).reshape(-1, 3)
    unique, inverse, counts = np.unique(flat, axis=0, return_inverse=True, return_counts=True)
    if len(unique) > colors:
        values, weight = unique.astype(np.float32), np.sqrt(counts.astype(np.float32))
        boxes = [np.arange(len(unique))]
        while len(boxes) < colors:
            errors = [np.ptp(values[box], axis=0).max() * weight[box].sum() ** 0.5 if len(box) > 1 else -1 for box in boxes]
            box = boxes.pop(int(np.argmax(errors)))
            axis = int(np.argmax(np.ptp(values[box], axis=0)))
            order = box[np.argsort(values[box, axis])]
            half = np.searchsorted(np.cumsum(weight[order]), weight[order].sum() / 2)
            half = min(max(int(half), 1), len(order) - 1)
            boxes += [order[:half], order[half:]]
        table = np.array([np.average(values[box], axis=0, weights=weight[box]) for box in boxes])
        for _ in range(3):
            nearest = np.concatenate([
                np.argmin(((part[:, None] - table[None]) ** 2).sum(axis=2), axis=1) for part in np.array_split(values, max(1, len(values) // 4000))
            ])
            for channel in range(3):
                total = np.bincount(nearest, values[:, channel] * weight, len(table))
                table[:, channel] = np.where(np.bincount(nearest, weight, len(table)) > 0,
                                             total / np.maximum(np.bincount(nearest, weight, len(table)), 1e-9), table[:, channel])
        table = np.round(table).astype(np.uint8)
    else:
        table, nearest = unique, np.arange(len(unique))
    index = nearest[inverse.reshape(-1)].astype(np.uint8).reshape(height, width)
    rows = np.column_stack([np.zeros(height, dtype=np.uint8), index])

    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))

    header = struct.pack('>IIBBBBB', width, height, 8, 3, 0, 0, 0)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'PLTE', table.tobytes())
            + chunk(b'IDAT', zlib.compress(rows.tobytes(), 9)) + chunk(b'IEND', b''))


def bake_materials(objects, directory, size=1024):
    """Bake Blender shader surfaces to glTF image inputs using Cycles CPU.

    The dog sculpt rasterizer above serves SDF surfaces; arbitrary shader graphs
    must be evaluated by Blender. Native bake margins provide island padding.
    """
    import bpy
    from pathlib import Path

    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 1
    scene.render.bake.margin = 16
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    for obj in objects:
        if not obj.data.polygons:
            raise ValueError(f'{obj.name}: empty geometry')
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        if not obj.data.uv_layers:
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.uv.smart_project(island_margin=0.03)
            bpy.ops.object.mode_set(mode='OBJECT')
        obj.data.uv_layers.active_index = 0
        obj.data.uv_layers[0].active_render = True
        if not obj.material_slots:
            obj.data.materials.append(bpy.data.materials.new(obj.name + '-surface'))
        for slot in obj.material_slots:
            if not slot.material:
                slot.material = bpy.data.materials.new(obj.name + '-surface')
            slot.material = slot.material.copy()
            slot.material.use_nodes = True
        images = {}
        for label, kind in [('base-color', 'DIFFUSE'), ('normal', 'NORMAL'), ('roughness', 'ROUGHNESS')]:
            image = bpy.data.images.new(obj.name + '-' + label, width=size, height=size)
            image.colorspace_settings.name = 'sRGB' if label == 'base-color' else 'Non-Color'
            for slot in obj.material_slots:
                nodes = slot.material.node_tree.nodes
                target = nodes.new('ShaderNodeTexImage')
                target.image = image
                nodes.active = target
            bpy.ops.object.bake(type=kind)
            image.filepath_raw = str(directory / (bpy.path.clean_name(obj.name) + '-' + label + '.png'))
            image.file_format = 'PNG'
            image.save()
            images[label] = image
        # Only replace the shader after every pass has sampled the original graph.
        for slot in obj.material_slots:
            tree = slot.material.node_tree
            tree.nodes.clear()
            output = tree.nodes.new('ShaderNodeOutputMaterial')
            shader = tree.nodes.new('ShaderNodeBsdfPrincipled')
            tree.links.new(shader.outputs['BSDF'], output.inputs['Surface'])
            for label, socket in [('base-color', 'Base Color'), ('roughness', 'Roughness'), ('normal', 'Normal')]:
                texture = tree.nodes.new('ShaderNodeTexImage')
                texture.image = images[label]
                source = texture.outputs['Color']
                if label == 'normal':
                    normal = tree.nodes.new('ShaderNodeNormalMap')
                    tree.links.new(source, normal.inputs['Color'])
                    source = normal.outputs['Normal']
                tree.links.new(source, shader.inputs[socket])
