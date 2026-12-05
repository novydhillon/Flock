"""Export a Blender asset scene as glTF Separate or GLB."""

import argparse
from pathlib import Path
import sys

import bpy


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
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    formats = {".gltf": "GLTF_SEPARATE", ".glb": "GLB"}
    if args.destination.suffix not in formats:
        parser.error("destination must end in .gltf or .glb")
    path = args.destination.resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    result = bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format=formats[path.suffix],
        export_yup=True,
        use_active_scene=True,
        export_apply=args.apply_modifiers,
        export_animations=not args.no_animations,
        export_extras=path.suffix == ".glb",
        export_armature_object_remove=False,
        export_force_sampling=False,
        export_animation_mode=args.animation_mode,
        export_cameras=False,
        export_lights=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"Blender could not export {path}")


if __name__ == "__main__":
    export_asset()
