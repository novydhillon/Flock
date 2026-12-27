"""Render exported world-space triangles; Blender is only the presentation boundary."""
import bpy
import json
import math
import sys
from mathutils import Vector

job = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf8'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = True
scene.render.resolution_x = 900
scene.render.resolution_y = 340
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 100
scene.world.color = (0.65, 0.65, 0.65)
scene.view_settings.view_transform = 'Standard'

def material(color):
    m = bpy.data.materials.new('base')
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (*color, 1)
    m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = 0.8
    return m

def text(body, x, y, size):
    curve = bpy.data.curves.new('caption', 'FONT')
    curve.body = body
    curve.size = size
    obj = bpy.data.objects.new('caption', curve)
    scene.collection.objects.link(obj)
    obj.location = (x, y, 0)
    obj.data.materials.append(material((0.12, 0.12, 0.12)))
    return obj

for item in job['jobs']:
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for collection in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
        for block in list(collection):
            if block.users == 0:
                collection.remove(block)
    data = json.load(open(item['path'], encoding='utf8'))
    dims = data['dimensions']
    span = max(dims.values()) * 1.7 + 1.4
    center = [(a+b)/2 for a,b in zip(data['min'],data['max'])]
    # Lay three views in the camera XY plane; map Three Y to screen up.
    for column, angle in enumerate((0, -math.pi/2, -math.pi/4)):
        offset = (column-1)*span
        for piece in data['pieces']:
            vertices = []
            for x,y,z in piece['vertices']:
                x,y,z = x-center[0], y-center[1], z-center[2]
                vertices.append((offset+x*math.cos(angle)+z*math.sin(angle), y, -x*math.sin(angle)+z*math.cos(angle)))
            indices = piece['indices']
            mesh = bpy.data.meshes.new('triangles')
            mesh.from_pydata(vertices, [], [indices[i:i+3] for i in range(0,len(indices),3)])
            obj = bpy.data.objects.new('model',mesh)
            scene.collection.objects.link(obj)
            for m in piece['materials']:
                mat = material(m['color'])
                if m.get('albedo'):
                    texture = mat.node_tree.nodes.new('ShaderNodeTexImage')
                    texture.image = bpy.data.images.load(m['albedo'], check_existing=True)
                    multiply = mat.node_tree.nodes.new('ShaderNodeMixRGB')
                    multiply.blend_type = 'MULTIPLY'
                    multiply.inputs[0].default_value = 1
                    multiply.inputs[2].default_value = mat.diffuse_color
                    mat.node_tree.links.new(texture.outputs['Color'],multiply.inputs[1])
                    mat.node_tree.links.new(multiply.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
                mesh.materials.append(mat)
            if piece.get('uv'):
                uv = mesh.uv_layers.new(name='UVMap')
                for loop in mesh.loops:
                    u,v = piece['uv'][loop.vertex_index]
                    uv.data[loop.index].uv = (u,1-v)
            for group in piece['groups']:
                for p in mesh.polygons[group['start']//3:(group['start']+group['count'])//3]:
                    p.material_index = group.get('materialIndex',0)
            if piece['colors']:
                attr = mesh.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
                for c, rgb in zip(attr.data,piece['colors']):
                    c.color = (*rgb,1)
                for m in mesh.materials:
                    m.use_nodes = True
                    nodes = m.node_tree.nodes
                    color = nodes.new('ShaderNodeVertexColor')
                    color.layer_name = 'Col'
                    multiply = nodes.new('ShaderNodeMixRGB')
                    multiply.blend_type = 'MULTIPLY'
                    multiply.inputs[0].default_value = 1
                    multiply.inputs[2].default_value = m.diffuse_color
                    m.node_tree.links.new(color.outputs['Color'], multiply.inputs[1])
                    m.node_tree.links.new(multiply.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
        text(('Front (+Z)','Side (+X)','Three-quarter (+X/+Z)')[column],offset-span*.42,-span*.49,span*.055)
    text(item['id'], -span*1.42,span*.48,span*.065)
    # A true one-metre bar in the same orthographic projection as the objects.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-span*1.32,-span*.39,0))
    bar = bpy.context.object
    bar.scale = (1,span*.008,span*.008)
    bar.data.materials.append(material((0.1,0.1,0.1)))
    text('1 m',-span*1.32-.5,-span*.36,span*.05)
    bpy.ops.object.camera_add(location=(0,0,span*5))
    camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = span*3.1
    scene.camera = camera
    bpy.ops.object.light_add(type='AREA', location=(-span,span*2,span*3))
    bpy.context.object.data.energy = 65*span*span
    bpy.context.object.data.shape = 'DISK'
    bpy.context.object.data.size = span*3
    # Uniform world background and ambient fill.
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (0.82,0.85,0.87,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value = 0.7
    scene.render.filepath = job['out']+'/'+item['id']+'.png'
    bpy.ops.render.render(write_still=True)


