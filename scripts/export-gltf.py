"""Export a Blender asset scene as glTF Separate or GLB."""

import argparse
import json
from pathlib import Path
import struct
import sys

import bpy
import numpy as np


FORMATS = {".gltf": "GLTF_SEPARATE", ".glb": "GLB"}


def compact_glb(path):
    """Store UVs, skin weights and indices in 8- and 16-bit core glTF types."""
    data = path.read_bytes()
    json_length = struct.unpack_from("<I", data, 12)[0]
    model = json.loads(data[20 : 20 + json_length])
    binary = data[28 + json_length :]
    views, accessors = model["bufferViews"], model["accessors"]
    chunks = [
        binary[view.get("byteOffset", 0) : view.get("byteOffset", 0) + view["byteLength"]] for view in views
    ]

    def read(accessor, kind):
        width = {"SCALAR": 1, "VEC2": 2, "VEC4": 4}[accessor["type"]]
        values = np.frombuffer(chunks[accessor["bufferView"]], kind, accessor["count"] * width, accessor.get("byteOffset", 0))
        return values.reshape(-1, width)

    def store(accessor, values, component, normalized):
        chunks[accessor["bufferView"]] = values.tobytes()
        accessor["componentType"] = component
        if normalized:
            accessor["normalized"] = True
        accessor.pop("min", None)
        accessor.pop("max", None)

    shared = [accessor.get("bufferView") for accessor in accessors]
    for mesh in model.get("meshes", []):
        for primitive in mesh["primitives"]:
            for name, index in primitive["attributes"].items():
                accessor = accessors[index]
                if accessor["componentType"] != 5126 or shared.count(accessor["bufferView"]) != 1:
                    continue
                if name.startswith("TEXCOORD_"):
                    values = read(accessor, "<f4")
                    if values.min() >= -1e-6 and values.max() <= 1 + 1e-6:
                        store(accessor, np.round(np.clip(values, 0, 1) * 65535).astype("<u2"), 5123, True)
                elif name.startswith("WEIGHTS_"):
                    steps = np.round(read(accessor, "<f4") * 255).astype(int)
                    steps[np.arange(len(steps)), steps.argmax(axis=1)] += 255 - steps.sum(axis=1)
                    store(accessor, steps.astype("u1"), 5121, True)
            accessor = accessors[primitive["indices"]] if "indices" in primitive else None
            if accessor and accessor["componentType"] == 5125 and shared.count(accessor["bufferView"]) == 1:
                values = read(accessor, "<u4")
                if values.max() < 65535:
                    store(accessor, values.astype("<u2"), 5123, False)

    packed = bytearray()
    for view, chunk in zip(views, chunks):
        packed.extend(b"\0" * (-len(packed) % 4))
        view["byteOffset"], view["byteLength"] = len(packed), len(chunk)
        packed.extend(chunk)
    packed.extend(b"\0" * (-len(packed) % 4))
    model["buffers"] = [{"byteLength": len(packed)}]
    text = json.dumps(model, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    path.write_bytes(
        struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(packed))
        + struct.pack("<I4s", len(text), b"JSON") + text
        + struct.pack("<I4s", len(packed), b"BIN\0") + bytes(packed)
    )


def visible_objects():
    """Objects seen both in the view layer and in renders."""
    renderable = set()
    def visit(collection):
        if collection.hide_render:
            return
        renderable.update(collection.objects)
        for child in collection.children:
            visit(child)
    visit(bpy.context.scene.collection)
    return [obj for obj in bpy.context.view_layer.objects
            if obj in renderable and obj.visible_get() and not obj.hide_render]


def select_for_export(meshes):
    """Select the given meshes and every non-mesh object. Hidden meshes stay in the scene,
    because visible ones may use them as parents or modifier targets. A non-mesh object in a hidden
    collection is skipped unless a selected mesh needs it."""
    needed = set(meshes)
    for mesh in meshes:
        parent = mesh.parent
        while parent:
            needed.add(parent)
            parent = parent.parent
        needed.update(m.object for m in mesh.modifiers if m.type == 'ARMATURE' and m.object)
    for obj in bpy.context.view_layer.objects:
        wanted = obj.type != 'MESH' or obj in meshes
        if wanted:
            obj.hide_select = False
            obj.hide_viewport = False
            obj.hide_set(False)
        obj.select_set(wanted)
        if obj in needed and obj.type != 'MESH' and not obj.select_get() or obj in meshes and not obj.select_get():
            raise RuntimeError(f'{obj.name}: cannot be selected for export; is its collection hidden?')


def export_scene(destination, animations=True, apply_modifiers=False, animation_mode="ACTIONS", compact=False, meshes=None):
    path = Path(destination).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    if meshes is not None:
        select_for_export(meshes)
    result = bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format=FORMATS[path.suffix],
        export_yup=True,
        use_selection=meshes is not None,
        use_active_scene=True,
        export_apply=apply_modifiers,
        export_animations=animations,
        export_extras=path.suffix == ".glb",
        export_armature_object_remove=False,
        export_force_sampling=False,
        export_animation_mode=animation_mode,
        export_cameras=False,
        export_lights=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"Blender could not export {path}")
    if compact:
        compact_glb(path)


def resize_gameplay_maps(objects, directory, size):
    """Downsample unique baked images after preview export, preserving preview files."""
    directory = Path(directory) / 'gameplay'
    directory.mkdir(parents=True, exist_ok=True)
    images = {node.image for obj in objects for slot in obj.material_slots
              for node in slot.material.node_tree.nodes
              if node.type == 'TEX_IMAGE' and node.image}
    for image in images:
        width, height = image.size
        ratio = min(1, size / max(width, height))
        if ratio < 1:
            image.scale(max(1, round(width * ratio)), max(1, round(height * ratio)))
        image.filepath_raw = str(directory / Path(image.filepath_raw).name)
        image.save()


def export_asset():
    parser = argparse.ArgumentParser(
        description="Export the open Blender scene as a versionable glTF 2.0 source."
    )
    parser.add_argument("destination", type=Path, help="Path to the output .gltf or .glb file")
    parser.add_argument(
        "--apply-modifiers", action="store_true",
        help="Export evaluated meshes. Leave off for assets that use shape keys."
    )
    parser.add_argument(
        "--animation-mode", choices=("ACTIONS", "NLA_TRACKS"), default="ACTIONS",
        help="Export named Blender actions or named NLA tracks."
    )
    parser.add_argument(
        "--no-animations", action="store_true",
        help="Omit animation clips for assets posed by the runtime, such as the dogs."
    )
    parser.add_argument(
        "--compact", action="store_true",
        help="Store UVs, skin weights and indices in smaller core glTF types (.glb only)."
    )
    parser.add_argument('--bake-textures', type=Path, help='Bake shader maps to this folder before exporting GLB')
    parser.add_argument('--texture-size', type=int, default=1024)
    parser.add_argument('--gameplay-texture-size', type=int,
                        help='Downsample baked gameplay maps after preview export (e.g. 512)')
    parser.add_argument('--preview', type=Path, help='Optional full-detail GLB; destination becomes reduced gameplay')
    parser.add_argument('--gameplay-ratio', type=float, default=0.5)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.destination.suffix not in FORMATS:
        parser.error("destination must end in .gltf or .glb")
    if args.compact and args.destination.suffix != ".glb":
        parser.error("--compact needs a .glb destination")
    if args.gameplay_texture_size is not None and (
        not args.bake_textures or not args.preview or not 0 < args.gameplay_texture_size <= args.texture_size
    ):
        parser.error('--gameplay-texture-size needs bake, preview and a positive size no larger than --texture-size')
    objects = None
    if args.bake_textures or args.preview:
        if args.destination.suffix != '.glb' or (args.preview and args.preview.suffix != '.glb'):
            parser.error('bake and preview exports require .glb paths')
        if args.preview and args.preview.resolve() == args.destination.resolve():
            parser.error('preview and gameplay must have different destinations')
        if not 0 < args.gameplay_ratio < 1 or args.texture_size < 1:
            parser.error('ratio must be between 0 and 1; texture size must be positive')
        if bpy.context.object and bpy.context.object.mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
        objects = [obj for obj in visible_objects() if obj.type == 'MESH']
        if not objects:
            parser.error('empty geometry')
        if args.preview:
            for obj in objects:
                if obj.data.shape_keys:
                    parser.error(f'{obj.name}: --preview reduction does not support shape keys')
        for obj in objects:
            obj.hide_select = False
        select_for_export(objects)  # Fail before any output is written.
        # Baking assigns material slots and UVs too, so isolate linked data first.
        for obj in objects:
            if obj.data.users > 1:
                obj.data = obj.data.copy()
        if args.bake_textures:
            sys.path.insert(0, str(Path(__file__).resolve().parent / 'blender'))
            from material_bake import bake_materials
            bake_materials(objects, args.bake_textures, args.texture_size)
        if args.preview:
            export_scene(args.preview, not args.no_animations, args.apply_modifiers, args.animation_mode, args.compact, objects)
            if args.gameplay_texture_size:
                resize_gameplay_maps(objects, args.bake_textures, args.gameplay_texture_size)
            for obj in objects:
                bpy.context.view_layer.objects.active = obj
                modifier = obj.modifiers.new('Gameplay reduction', 'DECIMATE')
                modifier.ratio = args.gameplay_ratio
                bpy.ops.object.modifier_apply(modifier=modifier.name)
    export_scene(
        args.destination, not args.no_animations, args.apply_modifiers, args.animation_mode, args.compact, objects
    )


if __name__ == "__main__":
    export_asset()
