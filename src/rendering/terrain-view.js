import {
  visibleGroundHeight,
  outerLift,
  outerCorridorDistance,
  outerCliffSurface,
  outerHillSections,
  nearOuterCliff,
  alignToCliff,
  cliffFacePieces,
  cliffWobble,
  earthFacePoints,
  rockEdgePoints,
  earthBand,
  smooth,
  OUTER,
} from '../world/outer-landscape.js';
import meadowAsset from '../assets/environment/meadow.json' with { type: 'json' };
import * as THREE from 'three';
import { groundHeight, terrainHeight, GROUND_SURFACE_OFFSET } from '../world/world.js';
import { TERRAIN, groundSample } from '../world/terrain.js';
import settings from '../config/presentation.json' with { type: 'json' };
import { CONFIG_CONTRACTS } from '../config/contracts.js';
import { resolveConfig } from '../config/resolve.js';
import { addMaterialPatch, registerShared } from './tsl/patch-registry.js';

const PRESENTATION = resolveConfig(settings, 'presentation', CONFIG_CONTRACTS.presentation);
const SETTINGS = PRESENTATION.terrain;
const SUN_DIR = (() => {
  const [sx, sy, sz] = PRESENTATION.lighting.sunOffset;
  const len = Math.hypot(sx, sy, sz) || 1;
  return [sx / len, sy / len, sz / len];
})();

/** Blend painted grass and granular soil using the unperturbed support normal.
 * Sampling before bump lighting keeps the soil mask stable as the camera moves.
 * Both textures share the meadow UV transform and its existing weather tint.
 */
export function installSlopeSoil(material, soilMap, soilBumpMap, cliffEnabled = { value: 1 }) {
  const key = material.customProgramCacheKey();
  // Distinct keys keep patched and plain materials from sharing a compiled program.
  material.customProgramCacheKey = () => key + ':slope-soil-v1';
  registerShared('meadowSoilMap', soilMap);
  registerShared('meadowSoilBumpMap', soilBumpMap);
  registerShared('cliffShadingEnabled', cliffEnabled);
  addMaterialPatch(material, {
    name: 'slopeSoil',
    soil: 'meadowSoilMap',
    soilBump: 'meadowSoilBumpMap',
    cliffEnabled: 'cliffShadingEnabled',
    cosFull: Math.cos((TERRAIN.soilFullDegrees * Math.PI) / 180),
    cosStart: Math.cos((TERRAIN.soilStartDegrees * Math.PI) / 180),
  });
  material.needsUpdate = true;
  return material;
}

/** Height shading uses the same world elevation on grass and roads. The
 * rolling-level uniform is shared across material clones, including weather
 * wrappers, so replacing a level cannot leave a flat meadow shaded as a valley.
 */
export function installTerrainRelief(material, enabled) {
  const cacheKey = material.customProgramCacheKey;
  material.customProgramCacheKey = function () {
    return cacheKey.call(this) + ':terrain-relief-v1';
  };
  registerShared('terrainReliefEnabled', enabled);
  addMaterialPatch(material, {
    name: 'terrainRelief',
    enabled: 'terrainReliefEnabled',
    floor: -TERRAIN.channelDepth - TERRAIN.downstreamDrop,
    range: TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop,
    low: SETTINGS.reliefLowBrightness,
    high: SETTINGS.reliefHighBrightness,
  });
  material.needsUpdate = true;
  return material;
}

const NORMAL_STEP = 0.025;

/** Analytic support normals also work for water and gently graded decks. conformSurface inlines this formula. */
export function surfaceNormal(height, x, z) {
  const step = NORMAL_STEP;
  return new THREE.Vector3(
    (height(x - step, z) - height(x + step, z)) / (2 * step),
    1,
    (height(x, z - step) - height(x, z + step)) / (2 * step),
  ).normalize();
}

/** Subdivide on shared grid lines; long triangles must never cut through a hill.
 * Interpolate every attribute, including road fade, then replace face normals
 * with the shared smooth surface gradient so triangle boundaries stay invisible.
 */
export function conformSurface(source, height, { spacing = SETTINGS.surfaceSpacing, offset = 0 } = {}) {
  // Pack vertices into a flat Float64Array pool and deduplicate quantized (x, z)
  // points with an open-addressed table to avoid per-edge string keys and GC.
  const attributes = [];
  let stride = 0,
    positionOffset = 0;
  for (const [name, attribute] of Object.entries(source.attributes)) {
    if (name === 'normal') continue;
    if (name === 'position') positionOffset = stride;
    attributes.push({ name, attribute, offset: stride, itemSize: attribute.itemSize });
    stride += attribute.itemSize;
  }
  const index = source.index;
  const srcCount = source.attributes.position.count;
  const xOff = positionOffset,
    yOff = positionOffset + 1,
    zOff = positionOffset + 2;

  let vertCap = Math.max(256, srcCount * 4);
  let verts = new Float64Array(vertCap * stride);
  let vertQid = new Int32Array(vertCap).fill(-1);
  let vertCount = srcCount;
  for (const entry of attributes) {
    const size = entry.itemSize,
      input = entry.attribute.array,
      off = entry.offset;
    for (let i = 0; i < srcCount; i++) {
      const dst = i * stride + off,
        src = i * size;
      for (let c = 0; c < size; c++) verts[dst + c] = input[src + c];
    }
  }
  const growVerts = () => {
    vertCap *= 2;
    const nextV = new Float64Array(vertCap * stride);
    nextV.set(verts);
    verts = nextV;
    const nextQ = new Int32Array(vertCap).fill(-1);
    nextQ.set(vertQid);
    vertQid = nextQ;
  };
  const addMidpoint = (a, b) => {
    if (vertCount === vertCap) growVerts();
    const id = vertCount++,
      ao = a * stride,
      bo = b * stride,
      doff = id * stride;
    for (let c = 0; c < stride; c++) verts[doff + c] = (verts[ao + c] + verts[bo + c]) / 2;
    return id;
  };

  // Quantized (x, z) -> dense qId via open-addressed table. Quantization
  // matches toFixed(7) (1e-7) so shared edges and cached heights align identically.
  let ptMask = 1023;
  let ptQx = new Float64Array(1024);
  let ptQz = new Float64Array(1024);
  let ptId = new Int32Array(1024).fill(-1);
  let qCap = 1024;
  let qCount = 0;
  let qSupport = new Float64Array(qCap).fill(NaN);
  // Per point: the emitted normal and height. Both come from the first vertex emitted there, not from the
  // refinement probe that may have filled qSupport a hair to one side.
  let qNormal = new Float64Array(qCap * 3);
  let qHeight = new Float64Array(qCap);
  let qHasNormal = new Uint8Array(qCap);

  const growPoints = () => {
    const oldSize = ptMask + 1,
      newSize = oldSize * 2;
    ptMask = newSize - 1;
    const nQx = new Float64Array(newSize),
      nQz = new Float64Array(newSize),
      nId = new Int32Array(newSize).fill(-1);
    for (let i = 0; i < oldSize; i++) {
      const id = ptId[i];
      if (id === -1) continue;
      const qx = ptQx[i],
        qz = ptQz[i];
      let slot = (Math.imul(qx | 0, 73856093) ^ Math.imul(qz | 0, 19349663)) & ptMask;
      while (nId[slot] !== -1) slot = (slot + 1) & ptMask;
      nQx[slot] = qx;
      nQz[slot] = qz;
      nId[slot] = id;
    }
    ptQx = nQx;
    ptQz = nQz;
    ptId = nId;
  };
  const growQ = () => {
    qCap *= 2;
    const nS = new Float64Array(qCap).fill(NaN);
    nS.set(qSupport);
    qSupport = nS;
    const nN = new Float64Array(qCap * 3);
    nN.set(qNormal);
    qNormal = nN;
    const nY = new Float64Array(qCap);
    nY.set(qHeight);
    qHeight = nY;
    const nH = new Uint8Array(qCap);
    nH.set(qHasNormal);
    qHasNormal = nH;
  };
  const quantize7 = (v) => {
    // Match Number.prototype.toFixed(7) half-away-from-zero rounding (and keep -0 distinct from +0).
    if (v < 0) {
      const r = -Math.floor(-v * 1e7 + 0.5);
      return r === 0 ? -0.5 : r;
    }
    return Math.floor(v * 1e7 + 0.5);
  };
  const getQidXY = (x, z) => {
    const qx = quantize7(x),
      qz = quantize7(z);
    if (qCount * 2 >= ptMask) growPoints();
    let slot = (Math.imul(qx | 0, 73856093) ^ Math.imul(qz | 0, 19349663)) & ptMask;
    while (true) {
      const existing = ptId[slot];
      if (existing === -1) {
        if (qCount === qCap) growQ();
        const id = qCount++;
        ptQx[slot] = qx;
        ptQz[slot] = qz;
        ptId[slot] = id;
        return id;
      }
      if (ptQx[slot] === qx && ptQz[slot] === qz) return existing;
      slot = (slot + 1) & ptMask;
    }
  };
  const getQid = (vId) => {
    let q = vertQid[vId];
    if (q === -1) {
      const o = vId * stride;
      q = getQidXY(verts[o + xOff], verts[o + zOff]);
      vertQid[vId] = q;
    }
    return q;
  };
  const getSupportXY = (x, z) => {
    const q = getQidXY(x, z);
    let s = qSupport[q];
    if (s !== s) {
      s = height(x, z);
      qSupport[q] = s;
    }
    return s;
  };
  const getSupport = (vId, q) => {
    let s = qSupport[q];
    if (s !== s) {
      const o = vId * stride;
      s = height(verts[o + xOff], verts[o + zOff]);
      qSupport[q] = s;
    }
    return s;
  };

  // Match the indexed merge tolerance: a face thinner than one micrometre
  // has no stable topology after quantization. Use altitude, not absolute
  // area, so small but well-shaped legitimate faces remain represented.
  const numericalSliver = (a, b, c) => {
    const ao = a * stride,
      bo = b * stride,
      co = c * stride;
    const ax = verts[ao + xOff],
      az = verts[ao + zOff],
      bx = verts[bo + xOff],
      bz = verts[bo + zOff],
      cx = verts[co + xOff],
      cz = verts[co + zOff];
    const area = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
    const longest = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz), Math.hypot(ax - cx, az - cz));
    return area < longest * 1e-6;
  };

  // Common world-grid cuts preserve the original shared-edge topology. Sweep
  // only the unsliced remainder, rather than visiting completed strips again.
  const cell = spacing / Math.SQRT2;
  const splitPoly = (polygon, axisOff, line) => {
    const low = [],
      high = [];
    const len = polygon.length;
    for (let i = 0; i < len; i++) {
      const a = polygon[i],
        b = polygon[i + 1 === len ? 0 : i + 1];
      const ao = a * stride,
        bo = b * stride;
      const first = verts[ao + axisOff] - line,
        last = verts[bo + axisOff] - line;
      if (first <= 1e-9) low.push(a);
      if (first >= -1e-9) high.push(a);
      if (first * last < -1e-18) {
        const fraction = first / (first - last);
        if (vertCount === vertCap) growVerts();
        const mid = vertCount++,
          mo = mid * stride;
        for (let c = 0; c < stride; c++) verts[mo + c] = verts[ao + c] + (verts[bo + c] - verts[ao + c]) * fraction;
        low.push(mid);
        high.push(mid);
      }
    }
    return [low, high];
  };
  const slice = (polygons, axisOff) => {
    const result = [];
    for (let p = 0; p < polygons.length; p++) {
      const polygon = polygons[p];
      let minimum = Infinity,
        maximum = -Infinity;
      for (let i = 0; i < polygon.length; i++) {
        const value = verts[polygon[i] * stride + axisOff];
        if (value < minimum) minimum = value;
        if (value > maximum) maximum = value;
      }
      let active = polygon;
      for (let line = (Math.floor(minimum / cell) + 1) * cell; line < maximum - 1e-9; line += cell) {
        const [low, high] = splitPoly(active, axisOff, line);
        if (low.length >= 3) result.push(low);
        active = high;
        if (active.length < 3) break;
      }
      if (active.length >= 3) result.push(active);
    }
    return result;
  };

  let triCap = Math.max(256, (index?.count ?? srcCount) * 2);
  let tris = new Int32Array(triCap * 3);
  let triCount = 0;
  const pushTri = (a, b, c) => {
    if (triCount === triCap) {
      triCap *= 2;
      const next = new Int32Array(triCap * 3);
      next.set(tris);
      tris = next;
    }
    const o = triCount++ * 3;
    tris[o] = a;
    tris[o + 1] = b;
    tris[o + 2] = c;
  };

  const count = index?.count ?? srcCount;
  for (let i = 0; i < count; i += 3) {
    const t0 = index ? index.getX(i) : i,
      t1 = index ? index.getX(i + 1) : i + 1,
      t2 = index ? index.getX(i + 2) : i + 2;
    const polys = slice(slice([[t0, t1, t2]], xOff), zOff);
    for (let p = 0; p < polys.length; p++) {
      const polygon = polys[p],
        a = polygon[0];
      for (let j = 1; j < polygon.length - 1; j++) {
        const b = polygon[j],
          c = polygon[j + 1];
        if (numericalSliver(a, b, c)) continue;
        pushTri(a, b, c);
      }
    }
  }

  // Red/green refinement shares every new edge sample with its neighbour.
  // This keeps narrow roads conforming to compact banks without raising the
  // uniform tessellation cost across the entire route network.
  const edgeKey = (qa, qb) => (qa < qb ? qa * 67108864 + qb : qb * 67108864 + qa);
  let triConv = new Uint8Array(triCap);
  const splits = new Set();
  for (let pass = 0; pass < 10; pass++) {
    splits.clear();
    for (let t = 0; t < triCount; t++) {
      if (triConv[t]) continue;
      const to = t * 3;
      const a = tris[to],
        b = tris[to + 1],
        c = tris[to + 2];
      const ao = a * stride,
        bo = b * stride,
        co = c * stride;
      const ax = verts[ao + xOff],
        az = verts[ao + zOff],
        bx = verts[bo + xOff],
        bz = verts[bo + zOff],
        cx = verts[co + xOff],
        cz = verts[co + zOff];
      const qa = getQid(a),
        qb = getQid(b),
        qc = getQid(c);
      const sa = getSupport(a, qa),
        sb = getSupport(b, qb),
        sc = getSupport(c, qc);
      let split = false;
      if (Math.abs(getSupportXY((ax + bx) / 2, (az + bz) / 2) - (sa + sb) / 2) > 0.012) {
        splits.add(edgeKey(qa, qb));
        split = true;
      }
      if (Math.abs(getSupportXY((bx + cx) / 2, (bz + cz) / 2) - (sb + sc) / 2) > 0.012) {
        splits.add(edgeKey(qb, qc));
        split = true;
      }
      if (Math.abs(getSupportXY((cx + ax) / 2, (cz + az) / 2) - (sc + sa) / 2) > 0.012) {
        splits.add(edgeKey(qc, qa));
        split = true;
      }
      if (split) {
        splits.add(edgeKey(qa, qb));
        splits.add(edgeKey(qb, qc));
        splits.add(edgeKey(qc, qa));
      } else {
        // Interior probes use exact same weights and accumulation order as the original.
        const i0 =
          Math.abs(
            height(ax * (1 / 3) + bx * (1 / 3) + cx * (1 / 3), az * (1 / 3) + bz * (1 / 3) + cz * (1 / 3)) -
              (sa * (1 / 3) + sb * (1 / 3) + sc * (1 / 3)),
          ) > 0.012;
        const interiorError =
          i0 ||
          Math.abs(
            height(ax * 0.6 + bx * 0.2 + cx * 0.2, az * 0.6 + bz * 0.2 + cz * 0.2) - (sa * 0.6 + sb * 0.2 + sc * 0.2),
          ) > 0.012 ||
          Math.abs(
            height(ax * 0.2 + bx * 0.6 + cx * 0.2, az * 0.2 + bz * 0.6 + cz * 0.2) - (sa * 0.2 + sb * 0.6 + sc * 0.2),
          ) > 0.012 ||
          Math.abs(
            height(ax * 0.2 + bx * 0.2 + cx * 0.6, az * 0.2 + bz * 0.2 + cz * 0.6) - (sa * 0.2 + sb * 0.2 + sc * 0.6),
          ) > 0.012;
        if (interiorError) {
          splits.add(edgeKey(qa, qb));
          splits.add(edgeKey(qb, qc));
          splits.add(edgeKey(qc, qa));
        } else triConv[t] = 1;
      }
    }
    if (!splits.size) break;
    let nextCap = Math.max(triCap, triCount * 2);
    let nextTris = new Int32Array(nextCap * 3);
    let nextConv = new Uint8Array(nextCap);
    let nextCount = 0;
    const pushNext = (a, b, c, conv) => {
      if (nextCount === nextCap) {
        nextCap *= 2;
        const nt = new Int32Array(nextCap * 3);
        nt.set(nextTris);
        nextTris = nt;
        const nc = new Uint8Array(nextCap);
        nc.set(nextConv);
        nextConv = nc;
      }
      const o = nextCount * 3;
      nextTris[o] = a;
      nextTris[o + 1] = b;
      nextTris[o + 2] = c;
      nextConv[nextCount++] = conv;
    };
    for (let t = 0; t < triCount; t++) {
      const to = t * 3;
      const a = tris[to],
        b = tris[to + 1],
        c = tris[to + 2];
      const qa = getQid(a),
        qb = getQid(b),
        qc = getQid(c);
      const s0 = splits.has(edgeKey(qa, qb)) ? 1 : 0;
      const s1 = splits.has(edgeKey(qb, qc)) ? 1 : 0;
      const s2 = splits.has(edgeKey(qc, qa)) ? 1 : 0;
      const splitCount = s0 + s1 + s2;
      if (!splitCount) pushNext(a, b, c, triConv[t]);
      else if (splitCount === 3) {
        const ab = addMidpoint(a, b),
          bc = addMidpoint(b, c),
          ca = addMidpoint(c, a);
        pushNext(a, ab, ca, 0);
        pushNext(ab, b, bc, 0);
        pushNext(ca, bc, c, 0);
        pushNext(ab, bc, ca, 0);
      } else {
        const m0 = s0 ? addMidpoint(a, b) : -1;
        const m1 = s1 ? addMidpoint(b, c) : -1;
        const m2 = s2 ? addMidpoint(c, a) : -1;
        const start = splitCount === 1 ? (s0 ? 0 : s1 ? 1 : 2) : !s0 ? 1 : !s1 ? 2 : 0;
        const va = start === 0 ? a : start === 1 ? b : c;
        const vb = start === 0 ? b : start === 1 ? c : a;
        const vc = start === 0 ? c : start === 1 ? a : b;
        const ab = start === 0 ? m0 : start === 1 ? m1 : m2;
        const bc = start === 0 ? m1 : start === 1 ? m2 : m0;
        if (splitCount === 1) {
          pushNext(va, ab, vc, 0);
          pushNext(ab, vb, vc, 0);
        } else {
          pushNext(ab, vb, bc, 0);
          pushNext(va, ab, vc, 0);
          pushNext(ab, bc, vc, 0);
        }
      }
    }
    tris = nextTris;
    triConv = nextConv;
    triCap = nextCap;
    triCount = nextCount;
  }

  // Emit directly into indexed Float32 buffers with the exact mergeVertices(1e-6)
  // quantization (Math.trunc(f32 * 1e6 + 0.5)) and first-seen vertex ordering.
  const outStride = stride + 3;
  const f32Row = new Float32Array(outStride);
  const qRow = new Float64Array(outStride);
  let outCap = Math.max(256, triCount);
  let outVertCount = 0;
  const outArrays = attributes.map((e) => new Float32Array(outCap * e.itemSize));
  let outNormals = new Float32Array(outCap * 3);
  let outQuant = new Float64Array(outCap * outStride);
  const growOut = () => {
    outCap *= 2;
    for (let i = 0; i < attributes.length; i++) {
      const next = new Float32Array(outCap * attributes[i].itemSize);
      next.set(outArrays[i]);
      outArrays[i] = next;
    }
    const nn = new Float32Array(outCap * 3);
    nn.set(outNormals);
    outNormals = nn;
    const nq = new Float64Array(outCap * outStride);
    nq.set(outQuant);
    outQuant = nq;
  };
  let hashSize = 1024;
  while (hashSize < triCount * 2) hashSize *= 2;
  let hashMask = hashSize - 1;
  let hashTable = new Int32Array(hashSize).fill(-1);
  const hashRow = (buf, off) => {
    let h = 2166136261;
    for (let k = 0; k < outStride; k++) {
      h = Math.imul(h ^ (buf[off + k] | 0), 16777619);
    }
    return h;
  };
  const growHash = () => {
    hashSize *= 2;
    hashMask = hashSize - 1;
    const next = new Int32Array(hashSize).fill(-1);
    for (let id = 0; id < outVertCount; id++) {
      let slot = hashRow(outQuant, id * outStride) & hashMask;
      while (next[slot] !== -1) slot = (slot + 1) & hashMask;
      next[slot] = id;
    }
    hashTable = next;
  };

  const outIndices = new Uint32Array(triCount * 3);
  let outIdxCount = 0;
  // surfaceNormal without its Vector3; props aligned with surfaceNormal must meet these surfaces exactly.
  const step = NORMAL_STEP;
  const emitVertex = (vId) => {
    const o = vId * stride;
    const x = verts[o + xOff],
      originalY = verts[o + yOff],
      z = verts[o + zOff];
    const q = getQid(vId);
    if (!qHasNormal[q]) {
      const dx = (height(x - step, z) - height(x + step, z)) / (2 * step);
      const dz = (height(x, z - step) - height(x, z + step)) / (2 * step);
      const inv = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      const no = q * 3;
      qNormal[no] = dx * inv;
      qNormal[no + 1] = inv;
      qNormal[no + 2] = dz * inv;
      qHeight[q] = height(x, z);
      qHasNormal[q] = 1;
    }
    const no = q * 3;
    for (let c = 0; c < stride; c++) f32Row[c] = verts[o + c];
    f32Row[yOff] = qHeight[q] + originalY + offset;
    f32Row[stride] = qNormal[no];
    f32Row[stride + 1] = qNormal[no + 1];
    f32Row[stride + 2] = qNormal[no + 2];
    for (let k = 0; k < outStride; k++) qRow[k] = Math.trunc(f32Row[k] * 1e6 + 0.5);

    if (outVertCount * 2 >= hashMask) growHash();
    let slot = hashRow(qRow, 0) & hashMask;
    while (true) {
      const existing = hashTable[slot];
      if (existing === -1) {
        if (outVertCount === outCap) growOut();
        const id = outVertCount++;
        for (let ai = 0; ai < attributes.length; ai++) {
          const size = attributes[ai].itemSize,
            off = attributes[ai].offset,
            dst = id * size,
            arr = outArrays[ai];
          for (let c = 0; c < size; c++) arr[dst + c] = f32Row[off + c];
        }
        const nd = id * 3;
        outNormals[nd] = f32Row[stride];
        outNormals[nd + 1] = f32Row[stride + 1];
        outNormals[nd + 2] = f32Row[stride + 2];
        const qo = id * outStride;
        for (let k = 0; k < outStride; k++) outQuant[qo + k] = qRow[k];
        hashTable[slot] = id;
        outIndices[outIdxCount++] = id;
        return;
      }
      const eo = existing * outStride;
      let match = true;
      for (let k = 0; k < outStride; k++) {
        if (outQuant[eo + k] !== qRow[k]) {
          match = false;
          break;
        }
      }
      if (match) {
        outIndices[outIdxCount++] = existing;
        return;
      }
      slot = (slot + 1) & hashMask;
    }
  };

  for (let t = 0; t < triCount; t++) {
    const to = t * 3;
    const a = tris[to],
      b = tris[to + 1],
      c = tris[to + 2];
    if (numericalSliver(a, b, c)) continue;
    emitVertex(a);
    emitVertex(b);
    emitVertex(c);
  }

  const indexed = new THREE.BufferGeometry();
  for (let i = 0; i < attributes.length; i++) {
    const size = attributes[i].itemSize;
    indexed.setAttribute(
      attributes[i].name,
      new THREE.Float32BufferAttribute(outArrays[i].slice(0, outVertCount * size), size),
    );
  }
  indexed.setAttribute('normal', new THREE.Float32BufferAttribute(outNormals.slice(0, outVertCount * 3), 3));
  const usedIndices = outIndices.subarray(0, outIdxCount);
  indexed.setIndex(
    new THREE.BufferAttribute(outVertCount <= 65535 ? new Uint16Array(usedIndices) : usedIndices.slice(), 1),
  );
  source.dispose();
  return indexed;
}

// Refine cells only where smooth support curves too far from a linear face.
// Coarse cells share their fine neighbours' edge cuts; center fans stitch those
// cuts without cracks or the whole-axis growth of the original prototype.
const meadowGrids = new WeakMap();
const terrainAsset = meadowAsset.terrain;
const signedArea = (p, q, r) => (q.z - p.z) * (r.x - p.x) - (q.x - p.x) * (r.z - p.z);
/** The smaller (signed) area of the two triangles a ground square is cut into, from b to d or from a to c. Below zero,
 * one of them folds over.
 */
function smallestHalves([a, b, c, d]) {
  return {
    bd: Math.min(signedArea(a, b, d), signedArea(b, c, d)),
    ac: Math.min(signedArea(a, b, c), signedArea(a, c, d)),
  };
}

function cliffEdgePieces(piecesAt, i, j, pieces, u, v) {
  return [
    u === 0 ? piecesAt(i - 1, j) : pieces,
    v === pieces - 1 ? piecesAt(i, j + 1) : pieces,
    u === pieces - 1 ? piecesAt(i + 1, j) : pieces,
    v === 0 ? piecesAt(i, j - 1) : pieces,
  ].map((n) => Math.max(1, n / pieces));
}

// Three points of one curved line always turn over by a hair; twice this area (m2) is far too small to see.
const FOLD_LIMIT = 0.001;

/** Places the vertices of the squares on earth cliffs on the cliffs' lines (see alignToCliff). Where that would fold a
 * square over, its corners go back towards their grid place, those on the cliff's two edges last. Returns the new
 * places by grid position, "x,z".
 */
function alignCliffSquares(level, cells, xs, zs, piecesAt) {
  const places = new Map(),
    squares = [],
    triangles = [];
  const nx = xs.length - 1;
  const corner = (x, z) => {
    x = Math.fround(x);
    z = Math.fround(z);
    const key = x + ',' + z;
    let place = places.get(key);
    if (!place) {
      // Cropped ground must retain its full rectangular boundary when a cliff crosses it.
      const border = x === xs[0] || x === xs.at(-1) || z === zs[0] || z === zs.at(-1);
      const target = border ? null : alignToCliff(level, x, z);
      place = { x: target?.x ?? x, z: target?.z ?? z, grid: { x, z }, edge: Boolean(target?.edge) };
      places.set(key, place);
    }
    return place;
  };
  cells.forEach(({ cliff, pieces }, index) => {
    if (!cliff) return;
    const i = index % nx,
      j = (index - i) / nx;
    const at = (u, v) => ({
      x: xs[i] + ((xs[i + 1] - xs[i]) * u) / pieces,
      z: zs[j] + ((zs[j + 1] - zs[j]) * v) / pieces,
    });
    for (let v = 0; v < pieces; v++)
      for (let u = 0; u < pieces; u++) {
        const square = [at(u, v), at(u, v + 1), at(u + 1, v + 1), at(u + 1, v)];
        const edgePieces = cliffEdgePieces(piecesAt, i, j, pieces, u, v);
        if (edgePieces.every((n) => n === 1)) squares.push(square.map(({ x, z }) => corner(x, z)));
        else {
          // Match the emitted fan's grid coordinates, including Float32 key rounding.
          const rim = [];
          for (let e = 0; e < 4; e++)
            for (let k = 0; k < edgePieces[e]; k++) {
              const a = square[e],
                b = square[(e + 1) % 4],
                t = k / edgePieces[e];
              rim.push(corner(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t));
            }
          const center = corner((square[0].x + square[2].x) / 2, (square[0].z + square[2].z) / 2);
          for (let k = 0; k < rim.length; k++) triangles.push([center, rim[k], rim[(k + 1) % rim.length]]);
        }
      }
  });
  for (let round = 0; round < 12; round++) {
    const folded = squares.filter((square) => {
      const { bd, ac } = smallestHalves(square);
      return Math.max(bd, ac) < -FOLD_LIMIT;
    });
    folded.push(...triangles.filter(([a, b, c]) => signedArea(a, b, c) < -FOLD_LIMIT));
    if (!folded.length) break;
    const moving = new Set(folded.flat().filter((place) => !place.edge || round >= 6));
    for (const place of moving) {
      place.x = (place.x + place.grid.x) / 2;
      place.z = (place.z + place.grid.z) / 2;
    }
  }
  return places;
}

/** Whether a ground square on a cliff is better cut from a to c than, as elsewhere, from b to d: along the slope, or a
 * face that runs the other way gets saw teeth, but never so that a triangle visibly folds over.
 */
function cutsAcross(positions, square) {
  const [a, b, c, d] = square.map((v) => ({ x: positions[v * 3], y: positions[v * 3 + 1], z: positions[v * 3 + 2] }));
  const { bd, ac } = smallestHalves([a, b, c, d]);
  if (Math.min(bd, ac) < -FOLD_LIMIT) return ac > bd;
  return Math.abs(a.y - c.y) < Math.abs(b.y - d.y);
}

function meadowGrid(level, width, depth, centerX, centerZ) {
  const key = [width, depth, centerX, centerZ].join(',');
  let cache = meadowGrids.get(level);
  if (!cache) meadowGrids.set(level, (cache = new Map()));
  if (cache.has(key)) return cache.get(key);
  // Keep dense support through the play area and its immediate verge. The
  // distant decorative apron has no actors and can use a coarser base mesh.
  const axis = (extent, center, low, high) => {
    const start = center - extent / 2,
      end = center + extent / 2;
    const clamp = (v) => Math.max(start, Math.min(end, v));
    // Align grid cuts directly with bounds so no cell straddles the fence join
    // and triggers play-area curvature subdivision on exterior hills.
    const cuts = [
      start,
      clamp(low - OUTER.nearOuterReach),
      clamp(low),
      clamp(high),
      clamp(high + OUTER.nearOuterReach),
      end,
    ];
    const spacings = [
      OUTER.exteriorSpacing,
      OUTER.nearExteriorSpacing,
      level.terrain?.enabled ? SETTINGS.groundSpacing : OUTER.exteriorSpacing,
      OUTER.nearExteriorSpacing,
      OUTER.exteriorSpacing,
    ];
    const values = [Math.fround(start)];
    for (let section = 0; section < 5; section++) {
      const a = cuts[section],
        b = cuts[section + 1];
      if (b <= a) continue;
      const count = Math.ceil((b - a) / spacings[section]);
      for (let i = 1; i <= count; i++) values.push(Math.fround(a + ((b - a) * i) / count));
    }
    return values;
  };
  const xs = axis(width, centerX, level.bounds.minX, level.bounds.maxX);
  const zs = axis(depth, centerZ, level.bounds.minZ, level.bounds.maxZ);
  const nx = xs.length - 1,
    nz = zs.length - 1;
  const height = (x, z) => visibleGroundHeight(level, x, z) + GROUND_SURFACE_OFFSET;
  const cells = Array.from({ length: nx * nz }, () => ({ pieces: 1, triangles: [] }));
  // Measure actual triangular interpolation, including the diagonal: a
  // bilinear estimate misses mixed-axis curvature on the steepest bank faces.
  const errorLimit = terrainAsset.errorMetres;
  const w0 = [1 / 3, 0.6, 0.2, 0.2, 0.5, 0.5, 0];
  const w1 = [1 / 3, 0.2, 0.6, 0.2, 0.5, 0, 0.5];
  const w2 = [1 / 3, 0.2, 0.2, 0.6, 0, 0.5, 0.5];
  const exceedsError = (ax, az, ha, bx, bz, hb, cx, cz, hc) => {
    for (let k = 0; k < 7; k++) {
      const a = w0[k],
        b = w1[k],
        c = w2[k];
      const x = ax * a + bx * b + cx * c;
      const z = az * a + bz * b + cz * c;
      const interp = ha * a + hb * b + hc * c;
      if (Math.abs(interp - height(x, z)) >= errorLimit) return true;
    }
    return false;
  };
  const maxSub = terrainAsset.maxCellSubdivisions;
  const gridHeights = new Float64Array((maxSub + 1) * (maxSub + 1));
  const bounds = level.bounds;
  for (let j = 0; j < nz; j++) {
    const z0 = zs[j],
      z1 = zs[j + 1];

    for (let i = 0; i < nx; i++) {
      const x0 = xs[i],
        x1 = xs[i + 1];
      // Small epsilon absorbs Math.fround rounding on bounds cuts.
      const exterior =
        z1 <= bounds.minZ + 1e-4 || z0 >= bounds.maxZ - 1e-4 || x1 <= bounds.minX + 1e-4 || x0 >= bounds.maxX - 1e-4;
      if (exterior) {
        const cx = (x0 + x1) / 2,
          cz = (z0 + z1) / 2,
          pad = Math.hypot(x1 - x0, z1 - z0) * 0.6;
        if (nearOuterCliff(level, cx, cz, pad)) {
          cells[j * nx + i].pieces = Math.min(4, maxSub);
          cells[j * nx + i].alignLip = true;
          continue;
        }
        if (outerCorridorDistance(level, cx, cz) > 1) continue;
      }
      // Outside the play area only route edges need a single split; keep play refinement intact.
      const cellMaxSub = exterior ? Math.min(2, maxSub) : maxSub;
      let pieces = 1;
      while (pieces < cellMaxSub) {
        const stride = pieces + 1;
        for (let v = 0; v <= pieces; v++) {
          const z = z0 + ((z1 - z0) * v) / pieces;
          for (let u = 0; u <= pieces; u++) {
            gridHeights[v * stride + u] = height(x0 + ((x1 - x0) * u) / pieces, z);
          }
        }
        let needsSplit = false;
        for (let v = 0; v < pieces && !needsSplit; v++) {
          const za = z0 + ((z1 - z0) * v) / pieces,
            zb = z0 + ((z1 - z0) * (v + 1)) / pieces;
          const rowA = v * stride,
            rowB = (v + 1) * stride;
          for (let u = 0; u < pieces; u++) {
            const xa = x0 + ((x1 - x0) * u) / pieces,
              xb = x0 + ((x1 - x0) * (u + 1)) / pieces;
            const h00 = gridHeights[rowA + u],
              h10 = gridHeights[rowA + u + 1],
              h01 = gridHeights[rowB + u],
              h11 = gridHeights[rowB + u + 1];
            if (
              exceedsError(xa, za, h00, xa, zb, h01, xb, za, h10) ||
              exceedsError(xa, zb, h01, xb, zb, h11, xb, za, h10)
            ) {
              needsSplit = true;
              break;
            }
          }
        }
        if (!needsSplit) break;
        pieces *= 2;
      }
      cells[j * nx + i].pieces = pieces;
    }
  }
  // The cells an earth face runs through get the finest squares so both dirt edges stay clean.
  for (const [x, z] of earthFacePoints(level)) {
    const i = xs.findIndex((value) => value > x) - 1,
      j = zs.findIndex((value) => value > z) - 1;
    if (i < 0 || i >= nx || j < 0 || j >= nz) continue;
    const cell = cells[j * nx + i];
    if (cell.cliff) continue;
    cell.cliff = true;
    cell.pieces = Math.max(
      cell.pieces,
      Math.min(maxSub, Math.max(4, cliffFacePieces(Math.max(xs[i + 1] - xs[i], zs[j + 1] - zs[j])))),
    );
  }
  // Rock cliff foot and sharp lip align cleanly at half the dirt subdivision (max 8), keeping triangle count low.
  for (const [x, z] of rockEdgePoints(level)) {
    const i = xs.findIndex((value) => value > x) - 1,
      j = zs.findIndex((value) => value > z) - 1;
    if (i < 0 || i >= nx || j < 0 || j >= nz) continue;
    const cell = cells[j * nx + i];
    cell.cliff = true;
    cell.pieces = Math.max(cell.pieces, Math.min(8, maxSub));
  }
  // Rock rims use existing near-cliff squares; keep the finer dirt refinement above.
  for (const cell of cells) if (cell.alignLip) cell.cliff = true;
  const piecesAt = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 1 : cells[j * nx + i].pieces);
  const aligned = alignCliffSquares(level, cells, xs, zs, piecesAt);
  const positions = [],
    normals = [],
    uvs = [],
    colors = [],
    outerSoils = [],
    dirtCliffsMasks = [],
    cliffLayers = [],
    cliffRocks = [],
    indices = [];
  // Open-addressed (fround(x), fround(z)) -> vertex index table avoids string keys.
  let vMask = 4095,
    vCount = 0;
  let vX = new Float32Array(4096),
    vZ = new Float32Array(4096),
    vId = new Int32Array(4096).fill(-1);
  const f32View = new Float32Array(2);
  const i32View = new Int32Array(f32View.buffer);
  const hashF32Pair = (x, z) => {
    f32View[0] = x === 0 ? 0 : x;
    f32View[1] = z === 0 ? 0 : z;
    return Math.imul(i32View[0], 73856093) ^ Math.imul(i32View[1], 19349663);
  };
  const growVTable = () => {
    const oldSize = vMask + 1,
      newSize = oldSize * 2;
    vMask = newSize - 1;
    const nX = new Float32Array(newSize),
      nZ = new Float32Array(newSize),
      nId = new Int32Array(newSize).fill(-1);
    for (let i = 0; i < oldSize; i++) {
      const id = vId[i];
      if (id === -1) continue;
      let slot = hashF32Pair(vX[i], vZ[i]) & vMask;
      while (nId[slot] !== -1) slot = (slot + 1) & vMask;
      nX[slot] = vX[i];
      nZ[slot] = vZ[i];
      nId[slot] = id;
    }
    vX = nX;
    vZ = nZ;
    vId = nId;
  };
  const reliefSpan = TERRAIN.valleyLift + TERRAIN.waveAmplitude + 2 * TERRAIN.downstreamDrop;
  const lowColor = terrainAsset.lowColor,
    riseColor = terrainAsset.riseColor;
  const allCliffs = outerHillSections(level).bareSections;
  const dirtCliffs = allCliffs.filter((c) => c.material === 'dirt');
  const dirtCliffAt = (x, z) => {
    let best = null;
    for (const c of dirtCliffs) {
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      const rx = x - c.cx,
        rz = z - c.cz,
        along = rx * c.tx + rz * c.tz;
      if (Math.abs(along) >= c.halfLength) continue;
      const { foot, lip } = earthBand(c, along);
      if (lip - foot < 0.05) continue;
      const across = rx * c.nx + rz * c.nz + cliffWobble(c, along);
      const up = -across / c.run;
      const pad = 1.6 / c.run;
      if (up < foot - pad || up > lip + pad) continue;
      const share = (up - foot) / (lip - foot);
      const dist = share < 0 ? (foot - up) * c.run : share > 1 ? (up - lip) * c.run : 0;
      if (!best || dist < best.dist) {
        best = {
          share,
          dist,
          up,
          foot,
          lip,
          run: c.run,
          strength: smooth((lip - foot - 0.05) / 0.4),
        };
      }
    }
    return best;
  };
  const vertex = (x, z) => {
    x = Math.fround(x);
    z = Math.fround(z);
    if (vCount * 2 >= vMask) growVTable();
    let slot = hashF32Pair(x, z) & vMask;
    while (true) {
      const existing = vId[slot];
      if (existing === -1) break;
      if (vX[slot] === x && vZ[slot] === z) return existing;
      slot = (slot + 1) & vMask;
    }
    const index = vCount++;
    vX[slot] = x;
    vZ[slot] = z;
    vId[slot] = index;
    // The table keeps the grid position; only the vertex itself moves onto the cliff's lines.
    const place = aligned.get(x + ',' + z);
    if (place) ({ x, z } = place);
    const sample = groundSample(level, x, z);
    const lift = outerLift(level, x, z, sample.height);
    if (lift) {
      sample.height += lift;
      sample.dx +=
        (outerLift(level, x + 0.025, z, sample.height - lift + sample.dx * 0.025) -
          outerLift(level, x - 0.025, z, sample.height - lift - sample.dx * 0.025)) /
        0.05;
      sample.dz +=
        (outerLift(level, x, z + 0.025, sample.height - lift + sample.dz * 0.025) -
          outerLift(level, x, z - 0.025, sample.height - lift - sample.dz * 0.025)) /
        0.05;
    }
    const y = sample.height + GROUND_SURFACE_OFFSET;
    const length = Math.hypot(sample.dx, 1, sample.dz);
    const nx = -sample.dx / length,
      ny = 1 / length,
      nz = -sample.dz / length;
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    // Outside, the texture climbs with the hill, so a steep face the camera sees is not smeared from top to bottom.
    uvs.push((x - centerX + width / 2) / width, 1 - (z - lift - centerZ + depth / 2) / depth);
    const high = Math.max(
      0,
      Math.min(1, (y - GROUND_SURFACE_OFFSET + TERRAIN.channelDepth + TERRAIN.downstreamDrop) / reliefSpan),
    );
    let cr = !level.terrain?.enabled ? 1 : lowColor[0] + high * riseColor[0];
    let cg = !level.terrain?.enabled ? 1 : lowColor[1] + high * riseColor[1];
    let cb = !level.terrain?.enabled ? 1 : lowColor[2] + high * riseColor[2];
    const outDist = Math.hypot(
      Math.max(bounds.minX - x, x - bounds.maxX, 0),
      Math.max(bounds.minZ - z, z - bounds.maxZ, 0),
    );
    const outerMask = outDist > 0 ? 1 : 0;
    const cliff = outDist > 0 ? outerCliffSurface(level, x, z) : { bare: -1 };
    const dirt = outDist > 0 && dirtCliffs.length ? dirtCliffAt(x, z) : null;
    const cliffUp = dirt ? Math.max(0, Math.min(1, dirt.share)) : 0;
    outerSoils.push(outerMask + cliffUp, cliff.bare);
    dirtCliffsMasks.push(dirt?.strength ?? 0);
    // A world-elevation coordinate, not the hill-following texture UV or foot/lip share.
    const cliffLayer = y + 0.025 * Math.sin(x * 0.1 + z * 0.13);
    const rockMask = cliff.rock ?? -1;
    let coordinate = 0,
      closest = Infinity;
    for (const c of allCliffs) {
      const rx = x - c.cx,
        rz = z - c.cz,
        along = rx * c.tx + rz * c.tz;
      const distance =
        Math.abs(rx * c.nx + rz * c.nz + cliffWobble(c, along) + c.run / 2) +
        Math.max(0, Math.abs(along) - c.halfLength) * 4;
      if (distance < closest) {
        closest = distance;
        coordinate = along;
      }
    }
    cliffLayers.push(cliffLayer);
    cliffRocks.push(
      Math.round(Math.max(-1, Math.min(1, coordinate / 16)) * 32767),
      Math.round(Math.max(-1, Math.min(1, rockMask)) * 32767),
    );
    // Give outer hills clear 3D form via vertex color: darker feet/folds, brighter
    // convex crests and ridge lines, and stronger sun-side vs shade-side contrast.
    // Skip form darkening on the low south foreground so no dark ditch parallels the south fence.
    if (outDist > 0) {
      const southOnly = z > bounds.maxZ && x >= bounds.minX && x <= bounds.maxX;
      const ft = Math.max(0, Math.min(1, outDist / 3.5));
      const formBlend = southOnly ? 0 : ft * ft * (3 - 2 * ft);
      const step = 3.0;
      const lap =
        (outerLift(level, x + step, z) +
          outerLift(level, x - step, z) +
          outerLift(level, x, z + step) +
          outerLift(level, x, z - step) -
          4 * lift) /
        (step * step);
      // Negative Laplacian = convex crest/ridge (brighten); positive = concave fold/foot (darken).
      const ridgeCrest = Math.max(-0.26, Math.min(0.26, -lap * 1.35));
      const elevFactor = Math.max(0, Math.min(1, lift / (OUTER.heightMultiplier * TERRAIN.maximumRelief)));
      const slopeMag = Math.hypot(sample.dx, sample.dz);
      const footDark = southOnly ? 0 : -0.18 * Math.min(1, slopeMag * 0.85) * (1 - Math.min(1, lift / 7));
      const sunDot = nx * SUN_DIR[0] + ny * SUN_DIR[1] + nz * SUN_DIR[2];
      const aspect = sunDot - SUN_DIR[1];
      // Smoothly damp synthetic vertex-color contrast across steep cliff faces and their tapered
      // green flanks so unaligned end triangles never show a jagged dark-green saw-tooth fringe.
      const onDirt = dirt ? smooth((cliff.bare + 0.35) / 0.55) * dirt.strength : 0;
      const steepDamp = allCliffs.length ? smooth((slopeMag - 0.9) / 1.0) : 0;
      const onCliffFace = Math.max(onDirt, steepDamp);
      const lightShift =
        aspect >= 0
          ? aspect * (0.26 * (1 - onCliffFace) + 0.02 * onCliffFace)
          : aspect * (0.65 * (1 - onCliffFace) + 0.12 * onCliffFace);
      const crestTerm = ridgeCrest * (1 - onCliffFace * 0.82);
      const footTerm = footDark * (1 - onCliffFace * 0.65);
      let shade = 1 + formBlend * (crestTerm + footTerm + (elevFactor - 0.14) * 0.22 + lightShift);
      // Broad gentle turf roll above dirt, with the grounded trough retained below its foot.
      if (dirt) {
        const grassSide = 1 - smooth((cliff.bare + 0.08) / 0.16);
        if (dirt.share >= 1) {
          const brow = Math.exp(-Math.pow(((dirt.up - dirt.lip) * dirt.run) / 1.4, 2));
          shade += 0.04 * brow * dirt.strength * grassSide;
        } else if (dirt.share <= 0) {
          const trough = Math.exp(-Math.pow(((dirt.foot - dirt.up) * dirt.run) / 0.7, 2));
          shade -= 0.14 * trough * dirt.strength * grassSide;
        }
      }
      // Subtle cool shadow tint in folds/shade-side and warm sunlit tint on crests.
      const cool = formBlend * Math.max(0, -aspect * 0.5 + Math.max(0, lap * 0.9));
      const warm = formBlend * Math.max(0, aspect * 0.35 + Math.max(0, -lap * 0.7));
      cr *= Math.max(0.52, Math.min(1.26, shade * (1 - cool * 0.13 + warm * 0.06)));
      cg *= Math.max(0.56, Math.min(1.24, shade * (1 - cool * 0.03 + warm * 0.03)));
      cb *= Math.max(0.56, Math.min(1.22, shade * (1 + cool * 0.1 - warm * 0.06)));
    }
    colors.push(cr, cg, cb);
    return index;
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const cell = cells[j * nx + i],
        pieces = cell.pieces;
      const triangle = (a, b, c) => {
        indices.push(a, b, c);
        cell.triangles.push([a, b, c]);
      };
      for (let v = 0; v < pieces; v++)
        for (let u = 0; u < pieces; u++) {
          const x0 = xs[i] + ((xs[i + 1] - xs[i]) * u) / pieces,
            x1 = xs[i] + ((xs[i + 1] - xs[i]) * (u + 1)) / pieces;
          const z0 = zs[j] + ((zs[j + 1] - zs[j]) * v) / pieces,
            z1 = zs[j] + ((zs[j + 1] - zs[j]) * (v + 1)) / pieces;
          // Clockwise from above gives upward normals in the x/z ground plane.
          const corners = [
            [x0, z0],
            [x0, z1],
            [x1, z1],
            [x1, z0],
          ];
          const edgePieces = cliffEdgePieces(piecesAt, i, j, pieces, u, v);
          if (edgePieces.every((n) => n === 1)) {
            const [a, b, c, d] = corners.map(([x, z]) => vertex(x, z));
            if (cell.cliff && cutsAcross(positions, [a, b, c, d])) {
              triangle(a, b, c);
              triangle(a, c, d);
            } else {
              triangle(a, b, d);
              triangle(b, c, d);
            }
          } else {
            const rim = [];
            for (let e = 0; e < 4; e++)
              for (let k = 0; k < edgePieces[e]; k++) {
                const a = corners[e],
                  b = corners[(e + 1) % 4],
                  t = k / edgePieces[e];
                rim.push(vertex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
              }
            const center = vertex((x0 + x1) / 2, (z0 + z1) / 2);
            for (let k = 0; k < rim.length; k++) triangle(center, rim[k], rim[(k + 1) % rim.length]);
          }
        }
    }
  const grid = {
    xs,
    zs,
    nx,
    nz,
    cells,
    positions: new Float32Array(positions),
    normals,
    uvs,
    colors,
    outerSoils: new Float32Array(outerSoils),
    dirtCliffsMasks: new Float32Array(dirtCliffsMasks),
    cliffLayers: new Float32Array(cliffLayers),
    cliffRocks: new Int16Array(cliffRocks),
    indices,
  };
  cache.set(key, grid);
  return grid;
}

export function meadowGeometry(level, width, depth, centerX, centerZ) {
  const grid = meadowGrid(level, width, depth, centerX, centerZ),
    geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(grid.positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(grid.normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(grid.uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(grid.colors, 3));
  geometry.setAttribute('outerSoil', new THREE.Float32BufferAttribute(grid.outerSoils, 2));
  geometry.setAttribute('dirtCliff', new THREE.Float32BufferAttribute(grid.dirtCliffsMasks, 1));
  geometry.setAttribute('cliffLayer', new THREE.Float32BufferAttribute(grid.cliffLayers, 1));
  // Pack rock tangent coordinate and rock mask into one normalized vec2 (snorm16x2):
  // WebGPU has no 1-component int16 vertex format, and packing keeps total vertex buffers <= 8.
  geometry.setAttribute('cliffRock', new THREE.Int16BufferAttribute(grid.cliffRocks, 2, true));
  geometry.setIndex(grid.indices);
  return geometry;
}

/** Pool clipping reads the same stitched triangles as the receiving mesh. */
export function meadowSurfaceHeight(level, x, z) {
  if (!level.terrain?.enabled) return GROUND_SURFACE_OFFSET;
  const b = level.bounds,
    width = b.maxX - b.minX + OUTER.apronSize,
    depth = b.maxZ - b.minZ + OUTER.apronSize;
  const g = meadowGrid(level, width, depth, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
  const interval = (values, value) => {
    let low = 0,
      high = values.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (values[middle] <= value) low = middle;
      else high = middle;
    }
    return Math.min(values.length - 2, low);
  };
  const ix = interval(g.xs, x),
    iz = interval(g.zs, z);
  for (const triangle of g.cells[iz * g.nx + ix].triangles) {
    const [a, b, c] = triangle.map((index) => index * 3),
      p = g.positions;
    const denominator = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
    const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / denominator;
    const v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / denominator;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1 + 1e-5) return u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1];
  }
  return groundHeight(level, x, z) + GROUND_SURFACE_OFFSET;
}

export { roughPastureEnabled } from '../world/pasture.js';

/** Support plane follows the actual hoof span, including each cow's size. */
export function alignAnimalToTerrain(pose, animal, level) {
  if (!level.terrain?.enabled) return;
  const scale = Math.abs(pose.scale.x),
    cow = animal.type === 'cow';
  const side = (cow ? 0.3225 : 0.22) * scale;
  const front = (cow ? 0.4125 : 0.22) * scale;
  const back = (cow ? -0.440625 : -0.24) * scale;
  const heading = pose.rotation.y,
    sine = Math.sin(heading),
    cosine = Math.cos(heading);
  const sample = (x, z) => terrainHeight(level, animal.x + cosine * x + sine * z, animal.z - sine * x + cosine * z);
  const left = (sample(-side, front) + sample(-side, back)) / 2;
  const right = (sample(side, front) + sample(side, back)) / 2;
  const ahead = (sample(-side, front) + sample(side, front)) / 2;
  const behind = (sample(-side, back) + sample(side, back)) / 2;
  pose.rotation.order = 'YXZ';
  pose.rotation.x += -Math.atan2(ahead - behind, front - back);
  pose.rotation.z += Math.atan2(right - left, side * 2);
  // Keep the hoof plane planted; leg articulation supplies the walking motion.
  pose.position.y = (left + right) / 2;
}

/** Keep small moving guidance decals on the receiving surface without moving
 * their actor root, authored rotation, scale or world-space clearance. */
export function drapeGroundGuide(mesh, level, rootHeight) {
  if (!level.terrain?.enabled) return;
  const position = mesh.geometry.attributes.position;
  const state = (mesh.userData.groundGuide ||= {
    authored: position.array.slice(),
    point: new THREE.Vector3(),
  });
  mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < position.count; i++) {
    state.point.fromArray(state.authored, i * 3).applyMatrix4(mesh.matrixWorld);
    const clearance = state.point.y - rootHeight;
    state.point.y = terrainHeight(level, state.point.x, state.point.z) + clearance;
    mesh.worldToLocal(state.point);
    position.setXYZ(i, state.point.x, state.point.y, state.point.z);
  }
  position.needsUpdate = true;
}

/** Small cached flower patches follow the local tangent without rebuilding
 * their sphere geometry or changing the upright trunks of larger scenery. */
export function alignGroundProp(group, height, x, z) {
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), surfaceNormal(height, x, z));
}
