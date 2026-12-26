const capKeys = {
  triangles: 'maxTriangles',
  bytes: 'maxBytes',
  textureSize: 'maxTextureSize',
  textureCount: 'maxTextureCount',
  materials: 'maxMaterials',
  drawCalls: 'maxDrawCalls',
};
function within(id, key, value, limit) {
  if (!Number.isSafeInteger(limit) || limit < 0) throw Error(`${id}: invalid ${key} limit ${limit}`);
  if (!Number.isFinite(value) || value > limit) throw Error(`${id}: ${key} ${value} exceeds limit ${limit}`);
}
function dimensions(bytes, mime) {
  if (
    mime === 'image/png' &&
    bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (mime === 'image/jpeg' && bytes.length >= 2 && bytes.readUInt16BE(0) === 0xffd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      const marker = bytes.readUInt16BE(offset);
      const length = bytes.readUInt16BE(offset + 2);
      if ([0xffc0, 0xffc1, 0xffc2].includes(marker))
        return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
      if (length < 2) break;
      offset += length + 2;
    }
  }
  throw Error('unsupported or invalid texture dimensions (PNG/JPEG required)');
}
export function measureModelBudget(model, payload, sceneNodes) {
  if (!sceneNodes) {
    sceneNodes = [];
    const visit = (index) => {
      const node = model.nodes[index];
      sceneNodes.push(node);
      for (const child of node.children ?? []) visit(child);
    };
    for (const index of model.scenes?.[model.scene ?? 0]?.nodes ?? []) visit(index);
  }
  const binStart = 28 + payload.readUInt32LE(12);
  let textureSize = 0,
    textureBytes = 0;
  for (const [imageIndex, image] of (model.images ?? []).entries()) {
    const copies = Math.max(1, (model.textures ?? []).filter((texture) => texture.source === imageIndex).length);
    const view = model.bufferViews[image.bufferView];
    const start = binStart + (view.byteOffset ?? 0);
    const [w, h] = dimensions(payload.subarray(start, start + view.byteLength), image.mimeType);
    if (!w || !h) throw Error('invalid zero texture dimensions');
    textureSize = Math.max(textureSize, w, h);
    // RGBA8 with a full mip chain, regardless of source compression.
    let x = w,
      y = h;
    while (true) {
      textureBytes += x * y * 4 * copies;
      if (x === 1 && y === 1) break;
      x = Math.max(1, Math.floor(x / 2));
      y = Math.max(1, Math.floor(y / 2));
    }
  }
  let triangles = 0,
    drawCalls = 0;
  for (const node of sceneNodes)
    for (const p of model.meshes?.[node.mesh]?.primitives ?? []) {
      triangles += model.accessors[p.indices ?? p.attributes.POSITION].count / 3;
      drawCalls++;
    }
  return {
    triangles,
    bytes: payload.length,
    textureSize,
    textureCount: Math.max(model.images?.length ?? 0, model.textures?.length ?? 0),
    materials: model.materials?.length ?? 0,
    drawCalls,
    gpuBytes: (model.buffers ?? []).reduce((n, b) => n + b.byteLength, 0) + textureBytes,
    jointCount: (model.skins ?? []).reduce((n, s) => n + s.joints.length, 0),
  };
}
export function checkModelBudget(entry, metrics, families) {
  const limits =
    Object.hasOwn(families ?? {}, entry.family) &&
    families[entry.family]?.[entry.variant ?? entry.dogVariant ?? 'gameplay'];
  if (!limits)
    throw Error(
      `${entry.id}: unknown family or variant ${entry.family}/${entry.variant ?? entry.dogVariant ?? 'gameplay'}`,
    );
  for (const [metric, key] of Object.entries(capKeys)) within(entry.id, key, metrics[metric], limits[key]);
}
export function checkSetBudget(models, budget) {
  const totals = { downloadBytes: 0, gpuBytes: 0, sceneTriangles: 0 };
  for (const model of models) {
    const count = model.instanceCount;
    if (!Number.isSafeInteger(count) || count < 1) throw Error(`${model.id}: invalid instanceCount ${count}`);
    totals.downloadBytes += model.bytes;
    totals.gpuBytes += model.gpuBytes + count * (64 + (model.jointCount ?? 0) * 64);
    totals.sceneTriangles += model.triangles * count;
  }
  for (const [metric, key] of Object.entries({
    downloadBytes: 'maxDownloadBytes',
    gpuBytes: 'maxGpuBytes',
    sceneTriangles: 'maxSceneTriangles',
  }))
    within('whole asset set', key, totals[metric], budget?.[key]);
  return totals;
}
