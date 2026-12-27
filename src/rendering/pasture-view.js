import { getModelAsset, getModelNode } from './model-assets.js';
import asset from '../assets/environment/pasture.json' with { type: 'json' };
import * as THREE from 'three';

/** Broad folded leaves form a low, folded, three-dimensional grass rosette.
 * Folded cross-sections catch light from every camera direction;
 * the bent tips and layered root/tip colors avoid thin black needle silhouettes.
 */
export function pastureClumpGeometry(blades = 7) {
  if (!Number.isInteger(blades) || blades < 3 || blades > 11 || blades % 2 === 0) {
    throw new RangeError('Pasture clumps require 3, 5, 7, 9 or 11 blades');
  }
  const { clump } = asset;
  const positions = [],
    colors = [],
    indices = [];
  const root = new THREE.Color(clump.rootColor),
    tip = new THREE.Color(clump.tipColor);
  for (let leaf = 0; leaf < blades; leaf++) {
    const angle = leaf * clump.angleStep,
      sx = Math.cos(angle),
      sz = Math.sin(angle);
    const height = clump.height + (leaf % 4) * clump.heightJitter,
      reach = clump.reach + (leaf % 3) * clump.reachJitter;
    const start = positions.length / 3;
    for (let station = 0; station < 3; station++) {
      const t = station / 2,
        y = height * Math.sin(t * Math.PI * clump.bend);
      const outward = clump.rootOffset + reach * t * t;
      const width = clump.widths[station];
      const color = root.clone().lerp(tip, t * clump.colorBlend);
      for (const [side, ridge] of [
        [-1, 0],
        [1, 0],
        [0, width * clump.ridgeHeight],
      ]) {
        positions.push(sx * outward - sz * width * side, y + ridge, sz * outward + sx * width * side);
        colors.push(color.r, color.g, color.b);
      }
    }
    for (let station = 0; station < 2; station++)
      for (const [first, second] of [
        [0, 2],
        [2, 1],
      ]) {
        const a = start + station * 3 + first,
          b = start + station * 3 + second;
        if (station === 1) indices.push(a, b, start + 6);
        else indices.push(a, b, b + 3, a, b + 3, a + 3);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData.bladesPerClump = blades;
  return geometry;
}

/** A flattened irregular clay outcrop; the horizontal unit disk is a hard bound. */
export function pastureRockGeometry() {
  const model = getModelAsset('pasture-rock');
  if (model) {
    model.scene.updateMatrixWorld(true);
    const rock = getModelNode(model, 'PastureRock');
    return rock.geometry.clone().applyMatrix4(rock.matrixWorld);
  }
  const { rock } = asset;
  const geometry = new THREE.IcosahedronGeometry(...rock.geometry),
    p = geometry.attributes.position;
  const colors = [],
    dark = new THREE.Color(rock.darkColor),
    light = new THREE.Color(rock.lightColor);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const grain =
      Math.sin(x * rock.grainFrequency[0] + z * rock.grainFrequency[2] + y * rock.grainFrequency[1]) * 0.5 + 0.5;
    const pinch = rock.pinch + grain * rock.pinchVariation;
    p.setXYZ(i, x * pinch, (y + 1) * rock.height, z * pinch);
    const color = dark.clone().lerp(light, rock.baseTint + rock.grainTint * grain + rock.heightTint * Math.max(0, y));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Preserve the existing vertex-colour look until a textured export replaces it.
export function pastureRockMaterial() {
  const model = getModelAsset('pasture-rock');
  const material = model && getModelNode(model, 'PastureRock').material;
  return material?.map || material?.normalMap || material?.roughnessMap
    ? material.clone()
    : new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1 });
}
