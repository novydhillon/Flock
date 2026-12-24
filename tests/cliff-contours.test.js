import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createLevel } from '../src/world/world.js';
import { OUTER, outerHillSections, cliffWobble, earthBand } from '../src/world/outer-landscape.js';
import { meadowGeometry } from '../src/rendering/terrain-view.js';
import settings from '../src/config/presentation.json' with { type: 'json' };
function sample(g, x, z) {
  const p = g.attributes.position,
    ids = g.index.array;
  for (let t = 0; t < ids.length; t += 3) {
    const a = new T.Vector3().fromBufferAttribute(p, ids[t]),
      b = new T.Vector3().fromBufferAttribute(p, ids[t + 1]),
      c = new T.Vector3().fromBufferAttribute(p, ids[t + 2]);
    const den = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(den) < 1e-10) continue;
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / den,
      v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / den;
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
    return {
      point: new T.Vector3(x, u * a.y + v * b.y + (1 - u - v) * c.y, z),
      normal: b.sub(a).cross(c.sub(a)).normalize(),
    };
  }
  throw new Error('missing mesh sample');
}
test('W-4 real mesh contour direction projects parallel to lip and foot', (t) => {
  const l = createLevel(6),
    b = l.bounds,
    c = outerHillSections(l).bareSections.find((c) => c.id === 'W-4');
  const g = meadowGeometry(
    l,
    b.maxX - b.minX + OUTER.apronSize,
    b.maxZ - b.minZ + OUTER.apronSize,
    (b.minX + b.maxX) / 2,
    (b.minZ + b.maxZ) / 2,
  );
  const cam = new T.OrthographicCamera(-30, 30, 20, -20, -50, 200);
  cam.position.set(0, settings.camera.positionY.value, settings.camera.positionOffsetZ.value);
  cam.lookAt(0, 0, settings.camera.lookOffsetZ.value);
  cam.updateMatrixWorld();
  const at = (along, up) => {
    const d = -up * c.run - cliffWobble(c, along);
    return sample(g, c.cx + c.tx * along + c.nx * d, c.cz + c.tz * along + c.nz * d);
  };
  const dir = (a, b) => {
    a = a.clone().project(cam);
    b = b.clone().project(cam);
    return new T.Vector2((b.x - a.x) * 30, (b.y - a.y) * 20).normalize();
  };
  const stone = outerHillSections(l).bareSections.find((c) => c.id === 'W-2');
  let stoneSamples = 0;
  for (let i = 0; i < g.attributes.position.count; i++) {
    const x = g.attributes.position.getX(i) - stone.cx,
      z = g.attributes.position.getZ(i) - stone.cz;
    const along = x * stone.tx + z * stone.tz;
    const up = -(x * stone.nx + z * stone.nz + cliffWobble(stone, along)) / stone.run;
    if (Math.abs(along) < stone.halfLength * 0.4 && up > 0.1 && up < 0.9) {
      assert.ok(
        Math.abs(g.attributes.cliffRock.getX(i) * 16 - along) < 0.001,
        'stone cells use face tangent metres on the actual mesh',
      );
      stoneSamples++;
    }
  }
  assert.ok(stoneSamples > 10);
  let maximum = 0;
  try {
    for (const f of [-0.3, -0.15, 0, 0.15, 0.3]) {
      const along = f * c.halfLength,
        face = at(along, 0.45),
        tangent = new T.Vector3(face.normal.z, 0, -face.normal.x).normalize(),
        d = dir(face.point, face.point.clone().add(tangent));
      for (const edge of ['lip', 'foot']) {
        const a = along - 0.12,
          b = along + 0.12,
          e = dir(at(a, earthBand(c, a)[edge]).point, at(b, earthBand(c, b)[edge]).point);
        const angle = (Math.acos(Math.min(1, Math.abs(d.dot(e)))) * 180) / Math.PI;
        maximum = Math.max(maximum, angle);
        assert.ok(angle < 12, `${edge} at ${f}: constant elevation differs ${angle.toFixed(1)} degrees`);
      }
    }
    t.diagnostic(`maximum projected contour/edge difference: ${maximum.toFixed(2)} degrees`);
  } finally {
    g.dispose();
  }
});
