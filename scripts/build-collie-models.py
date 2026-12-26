"""Build Pip's and Buddy's Blender files and GLB exports from their clay sculpts.

    blender --background --python-exit-code 1 --python scripts/build-collie-models.py -- [pip] [buddy]

Writes art/blender/dogs/<dog>-<variant>.blend (rigged, textures packed) and
art/models/actors/dogs/<dog>/<variant>.glb. See docs/agents/model-creation.md.
"""

import argparse
import importlib.util
import math
from pathlib import Path
import sys
import tempfile
import time

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
sys.path.insert(0, str(SCRIPTS / 'blender'))

import collies  # noqa: E402
from crew import Crew  # noqa: E402
import dog_bake  # noqa: E402
import dog_rig  # noqa: E402
import sdf  # noqa: E402

spec = importlib.util.spec_from_file_location('export_gltf', SCRIPTS / 'export-gltf.py')
export_gltf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export_gltf)

# `face` is Blender's vertex group factor for keeping the head denser. The gameplay mesh
# leaves the thumb dents to its normal map. `size` is the texture width.
VARIANTS = {
    'gameplay': {'triangles': 3900, 'face': 0.03, 'dents': False, 'gloss': None, 'size': 512, 'colors': 128, 'normal_colors': 96},
    'preview': {'triangles': 28500, 'face': 0.002, 'dents': True, 'gloss': 512, 'size': 1024, 'colors': 256, 'normal_colors': 256},
}


def log(message, start=time.time()):
    print(f'[{time.time() - start:6.1f}s] {message}', flush=True)


def surface_arrays(dog, crew, step, dents=True):
    """The sculpt's outer skin as points and triangles, without sealed pockets inside."""
    points, triangles, quads = sdf.mesh(dog.surface, step, lambda points: crew.call('distance' if dents else 'smooth_distance', points))
    faces = np.concatenate([triangles, quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]).astype(np.int64)
    parent = np.arange(len(points))
    edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]]])
    while True:  # Propagate the lowest vertex index through each connected piece.
        low = np.minimum(parent[edges[:, 0]], parent[edges[:, 1]])
        after = parent.copy()
        np.minimum.at(after, edges[:, 0], low)
        np.minimum.at(after, edges[:, 1], low)
        after = after[after]
        if np.array_equal(after, parent):
            break
        parent = after
    roots, counts = np.unique(parent, return_counts=True)
    keep = parent == roots[np.argmax(counts)]
    faces = faces[keep[faces[:, 0]]]
    index = np.cumsum(keep) - 1
    points, faces = points[keep].astype(np.float32), index[faces]
    a, b, c = (points[faces[:, k]] for k in range(3))
    if np.einsum('ij,ij->', a, np.cross(b, c)) < 0:
        faces = faces[:, ::-1]
    return points, faces


def edge_list(faces):
    edges = np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1)
    return np.unique(edges, axis=0)


def simplify(dog, points, faces, triangles, face_density):
    """Quadric decimation that spends more triangles on the head."""
    mesh = bpy.data.meshes.new('sculpt')
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    sculpt = bpy.data.objects.new('sculpt', mesh)
    bpy.context.scene.collection.objects.link(sculpt)
    head = sdf.fade(-points[:, 1], 0.42, 0.55) * sdf.fade(points[:, 2], 0.86, 0.94)
    group = sculpt.vertex_groups.new(name='density')
    for level in range(11):
        chosen = np.flatnonzero(np.round((1 - head) * 10) == level)
        # Weight 0 would lock a vertex, so the body keeps a small one.
        group.add(chosen.tolist(), 0.02 + 0.098 * level, 'REPLACE')
    modifier = sculpt.modifiers.new('Decimate', 'DECIMATE')
    modifier.ratio = triangles / len(faces)
    modifier.vertex_group = group.name
    modifier.vertex_group_factor = face_density
    bpy.context.view_layer.update()
    evaluated = sculpt.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    evaluated.calc_loop_triangles()
    out_points = np.empty(len(evaluated.vertices) * 3, dtype=np.float32)
    evaluated.vertices.foreach_get('co', out_points)
    out_faces = np.empty(len(evaluated.loop_triangles) * 3, dtype=np.int64)
    evaluated.loop_triangles.foreach_get('vertices', out_faces)
    bpy.data.objects.remove(sculpt)
    out_points, out_faces = out_points.reshape(-1, 3), out_faces.reshape(-1, 3)
    middle = out_points[out_faces].mean(axis=1)
    share = np.mean((middle[:, 1] < -0.5) & (middle[:, 2] > 0.9))
    log(f'{dog.id}: {len(out_faces):,} triangles, {share:.0%} on the head')
    return out_points, out_faces


def skin_weights(dog, crew, bones, points):
    """Blend on an even mid-resolution skin, then read the weights at `points`."""
    if not hasattr(dog, 'skin'):
        skin_points, skin_faces = surface_arrays(dog, crew, 0.008)
        edges = edge_list(skin_faces)
        weights = dog_rig.diffuse_weights(skin_points, edges, crew.call('owners', skin_points), crew.call('ear_shares', skin_points), bones)
        weights = dog_rig.relax_folds(skin_points, edges, weights, bones)
        tree = BVHTree.FromPolygons(skin_points.tolist(), skin_faces.tolist())
        dog.skin = (skin_points, skin_faces, weights, tree)
    skin_points, skin_faces, weights, tree = dog.skin
    out = np.zeros((len(points), len(bones)))
    for i, point in enumerate(points):
        near, _, face, _ = tree.find_nearest(Vector(point))
        corners = skin_faces[face]
        distance = np.linalg.norm(skin_points[corners] - np.array(near), axis=1)
        share = 1 / np.maximum(distance, 1e-6)
        out[i] = share @ weights[corners] / share.sum()
    order = list(bones)
    out = dog_rig.part_ears(dog.part_lips(points, out, order.index('Head'), order.index('Jaw')), bones)
    return dog_rig.limit_weights(dog_rig.split_chest(points, out, bones))


def make_mesh(points, faces):
    mesh = bpy.data.meshes.new('DogMesh')
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    mesh.shade_smooth()
    skin = bpy.data.objects.new('DogMesh', mesh)
    bpy.context.scene.collection.objects.link(skin)
    bpy.context.view_layer.objects.active = skin
    skin.select_set(True)
    mesh.uv_layers.new(name='Atlas')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.003, area_weight=0.6, rotate_method='AXIS_ALIGNED')
    bpy.ops.object.mode_set(mode='OBJECT')
    arrange_islands(skin, points, faces)
    return skin


def arrange_islands(skin, points, faces, factor=1.7):
    """Split islands that fold over themselves, give the head's more of the atlas, then repack."""
    mesh = skin.data
    uv = corner_uvs(mesh).astype(np.float64)
    # Corners at the same vertex and UV are joined, so shared keys mark one island.
    keys = np.column_stack([faces.reshape(-1), np.round(uv.reshape(-1, 2) * 1e5).astype(np.int64)])
    _, corner = np.unique(keys, axis=0, return_inverse=True)
    owner = dog_bake.flat_islands(uv, corner.reshape(-1, 3))
    middle = points[faces].mean(axis=1)
    head = ((middle[:, 1] < -0.50) & (middle[:, 2] > 0.90)).astype(float)
    share = np.bincount(owner, head) / np.bincount(owner)
    uv *= np.where(share > 0.5, factor, 1.0)[owner][:, None, None]
    # A grid keeps the parts of a split island apart, so the packer moves each on its own, and the numbers small enough for 32 bits.
    uv += 2 * np.column_stack([owner % 32, owner // 32])[:, None]
    mesh.uv_layers['Atlas'].data.foreach_set('uv', uv.astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')


def corner_uvs(mesh):
    uv = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    mesh.uv_layers['Atlas'].data.foreach_get('uv', uv)
    return uv.reshape(-1, 3, 2)


def vertex_normals(mesh):
    normals = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertex_normals.foreach_get('vector', normals)
    return normals.reshape(-1, 3)


def bake(crew, points, faces, normals, uv, options):
    """Albedo, tangent-normal and (for the preview) roughness PNG bytes."""
    size = options['size']
    position, normal, triangle = dog_bake.rasterize(uv, points[faces], normals[faces], size)
    covered = triangle >= 0
    color, detail, gloss = crew.call('bake', position[covered], sdf.unit(normal[covered]))
    albedo = np.zeros((size, size, 3), dtype=np.float32) + collies.BLACK
    albedo[covered] = color
    tangent = np.zeros((size, size, 3), dtype=np.float32) + [128, 128, 255]
    tangent[covered] = (dog_bake.tangent_normals(uv, points[faces], triangle[covered], normal[covered], detail) + 1) * 127.5
    grow = max(4, size // 128)
    images = [
        dog_bake.palette_png(dog_bake.spread(dog_bake.despeckle(albedo, covered), covered, grow), options['colors']),
        dog_bake.palette_png(dog_bake.spread(tangent, covered, grow), options['normal_colors']),
    ]
    if options['gloss']:
        # glTF reads roughness from green and metalness from blue.
        packed = np.zeros((size, size, 3), dtype=np.float32) + [255, 200, 0]
        packed[covered] = np.column_stack([np.full(len(gloss), 255), np.round(gloss * 32) * 8 - 1, np.zeros(len(gloss))])
        packed = dog_bake.spread(packed, covered, grow)
        ratio = size // options['gloss']
        images.append(dog_bake.palette_png(packed[::ratio, ::ratio], 32))
    return images


def packed_image(name, data, folder, color):
    path = Path(folder) / f'{name}.png'
    path.write_bytes(data)
    image = bpy.data.images.load(str(path))
    image.name = name
    image.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
    image.pack()
    image.filepath = image.filepath_raw = f'//{name}.png'
    return image


def make_material(images):
    material = bpy.data.materials.new('DogCoat')
    material.use_nodes = True
    # The sculpt is closed, so its inside never needs drawing. Blender exports `doubleSided` without this.
    material.use_backface_culling = True
    tree = material.node_tree
    shader = tree.nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = 0.7
    shader.inputs['Metallic'].default_value = 0
    nodes = []
    for index, image in enumerate(images):
        node = tree.nodes.new('ShaderNodeTexImage')
        node.image, node.location = image, (-700, 300 - 400 * index)
        nodes.append(node)
    albedo, normal = nodes[:2]
    bump = tree.nodes.new('ShaderNodeNormalMap')
    bump.location = (-350, -100)
    bump.uv_map = 'Atlas'
    tree.links.new(albedo.outputs['Color'], shader.inputs['Base Color'])
    tree.links.new(normal.outputs['Color'], bump.inputs['Color'])
    tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    if len(nodes) > 2:
        channels = tree.nodes.new('ShaderNodeSeparateColor')
        channels.location = (-350, -500)
        tree.links.new(nodes[2].outputs['Color'], channels.inputs['Color'])
        tree.links.new(channels.outputs['Green'], shader.inputs['Roughness'])
        tree.links.new(channels.outputs['Blue'], shader.inputs['Metallic'])
    return material


def make_rig(bones, ends):
    data = bpy.data.armatures.new('DogRig')
    rig = bpy.data.objects.new('Dog', data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    # Every bone points up with its Z axis forward, which exports as neutral glTF axes.
    neutral = Matrix.Rotation(math.pi / 2, 4, 'X')
    for name, (parent, head) in bones.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = (0, 0, 0), (0, 0.08, 0)
        bone.matrix = Matrix.Translation(Vector(head)) @ neutral
        bone.parent = data.edit_bones[parent] if parent else None
    bpy.ops.object.mode_set(mode='OBJECT')
    # glTF bones have no length, so the last ones say where they end, in glTF axes.
    for name, (x, y, z) in ends.items():
        data.bones[name]['flockBoneEnd'] = [round(float(value), 4) for value in (x, z, -y)]
    data.display_type = 'STICK'
    return rig


def bind(skin, rig, bones, points, normals, weights):
    """Move the standing sculpt to the bind pose and attach it to the rig."""
    pose = dog_rig.standing_pose(bones)
    matrices = np.tensordot(weights, np.stack([pose[name][:3, :3] for name in bones]), axes=1)
    rest = dog_rig.unpose(points, weights, bones)
    mesh = skin.data
    mesh.vertices.foreach_set('co', rest.astype(np.float32).ravel())
    mesh.update()
    mesh.normals_split_custom_set_from_vertices(sdf.unit(np.linalg.solve(matrices, normals[..., None])[..., 0]).tolist())
    for index, name in enumerate(bones):
        group = skin.vertex_groups.new(name=name)
        for vertex in np.flatnonzero(weights[:, index]):
            group.add([int(vertex)], float(weights[vertex, index]), 'REPLACE')
    skin.parent = rig
    skin.modifiers.new('Armature', 'ARMATURE').object = rig


def coat_layers(crew, mesh, points, normals):
    """Vertex coat weights for saved alternate coats, in the second and third UV maps."""
    _, mask, _ = crew.call('paint', points, normals)
    loops = np.empty(len(mesh.loops), dtype=np.int64)
    mesh.loops.foreach_get('vertex_index', loops)
    for name, u, v in (('CoatBasePatch', mask[:, 0], mask[:, 1]), ('CoatCream', mask[:, 2], np.zeros(len(mask)))):
        layer = mesh.uv_layers.new(name=name)
        # The glTF exporter flips V, so store it flipped.
        layer.data.foreach_set('uv', np.column_stack([u, 1 - v])[loops].astype(np.float32).ravel())
    mesh.uv_layers.active_index = 0


def build(dog_id, crew, variants, step):
    dog = collies.DOGS[dog_id]()
    bones = dog.bones
    log(f'{dog_id}: sculpting')
    for variant in variants:
        options = VARIANTS[variant]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sculpt_points, sculpt_faces = surface_arrays(dog, crew, step, options['dents'])
        log(f'{dog_id} {variant}: sculpt has {len(sculpt_faces):,} triangles')
        points, faces = simplify(dog, sculpt_points, sculpt_faces, options['triangles'], options['face'])
        skin = make_mesh(points, faces)
        mesh = skin.data
        normals = vertex_normals(mesh)
        weights = skin_weights(dog, crew, bones, points)
        log(f'{dog_id} {variant}: {len(faces):,} triangles, baking')
        textures = bake(crew, points, faces, normals, corner_uvs(mesh), options)
        coat_layers(crew, mesh, points, normals)
        rig = make_rig(bones, dog_rig.bone_ends(dog.joints))
        bind(skin, rig, bones, dog.close_lips(points), normals, weights)
        skin['flockCoatMask'] = True
        skin['flockPaintedBorders'] = True
        if variant == 'preview':
            skin['flockClay'] = True
        with tempfile.TemporaryDirectory() as folder:
            images = [packed_image(f'{dog_id}-{variant}-{kind}', data, folder, kind == 'albedo')
                      for kind, data in zip(('albedo', 'normal', 'roughness'), textures)]
            mesh.materials.append(make_material(images))
            blend = ROOT / f'art/blender/dogs/{dog_id}-{variant}.blend'
            blend.parent.mkdir(parents=True, exist_ok=True)
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
        glb = ROOT / f'art/models/actors/dogs/{dog_id}/{variant}.glb'
        export_gltf.export_scene(glb, animations=False, compact=True)
        sizes = ', '.join(f'{len(data):,}' for data in textures)
        log(f'{dog_id} {variant}: textures {sizes}, blend {blend.stat().st_size:,}, glb {glb.stat().st_size:,} bytes')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('dogs', nargs='*', choices=[*collies.DOGS, []], default=[])
    parser.add_argument('--variant', choices=VARIANTS, action='append')
    parser.add_argument('--step', type=float, default=0.005, help='Sculpt resolution in metres')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else [])
    for dog_id in args.dogs or collies.DOGS:
        with Crew(dog_id) as crew:
            build(dog_id, crew, args.variant or list(VARIANTS), args.step)


if __name__ == '__main__':
    main()
