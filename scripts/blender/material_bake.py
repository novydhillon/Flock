"""Image-map baking for arbitrary Blender shader materials."""

def bake_materials(objects, directory, size=1024):
    """Bake shader graphs with Cycles CPU and native UV island padding."""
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
