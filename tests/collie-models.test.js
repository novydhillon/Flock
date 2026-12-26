import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after, before } from 'node:test';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLSLNodeBuilder, WGSLNodeBuilder } from 'three/webgpu';
import motionValues from '../src/assets/actors/dog-motion.json' with { type: 'json' };
import rig from '../src/assets/actors/dog-rig.json' with { type: 'json' };
import { applyDogPose, updatePipPose } from '../src/rendering/animation/pip-motion.js';
import { applyClaySurface, createDogModel } from '../src/rendering/border-collie.js';
import { loadModelAssets } from '../src/rendering/model-assets.js';
import { materialPatches } from '../src/rendering/tsl/patch-registry.js';
import { POSES } from '../scripts/lib/dog-views.mjs';
import { loadBakedDogs } from './helpers/dog-models.js';
import { buildNodeGraph } from './helpers/node-builder.js';

before(loadBakedDogs);
after(() => loadModelAssets({}, { loadAsync() {} }));

const COLLIES = ['pip', 'buddy'].flatMap((catalogId) =>
  ['gameplay', 'preview'].map((variant) => ({ catalogId, variant, name: `${catalogId} ${variant}` })),
);

function posed({ catalogId, variant, coat }, pose = 'stand') {
  const dog = createDogModel({ catalogId, coat }, { variant });
  const { weights = [], ...motion } = POSES[pose];
  Object.assign(dog.userData.motion, motion);
  dog.userData.motion.poseWeights.forEach((_, i, all) => (all[i] = weights[i] ?? 0));
  applyDogPose(dog);
  dog.updateMatrixWorld(true);
  return dog;
}

function skinnedVertices(dog) {
  const { skin } = dog.userData;
  const { count } = skin.geometry.attributes.position;
  return Array.from({ length: count }, (_, i) =>
    skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld),
  );
}

/** Vertices that share a place are one point of the sculpt; UV seams split them in the export. */
function pieces({ geometry }) {
  const { position } = geometry.attributes;
  const places = new Map();
  const place = Array.from({ length: position.count }, (_, i) => {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    if (!places.has(key)) places.set(key, places.size);
    return places.get(key);
  });
  const parent = Array.from({ length: places.size }, (_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) {
    parent[find(place[index[i]])] = find(place[index[i + 1]]);
    parent[find(place[index[i]])] = find(place[index[i + 2]]);
  }
  return new Set(parent.map((_, i) => find(i))).size;
}

const worldOf = (bone) => bone.getWorldPosition(new THREE.Vector3());
const boneEnd = (bone) => bone.localToWorld(new THREE.Vector3(...bone.userData.flockBoneEnd));

/** Distances from a point to the skin along each axis, and whether the point is inside it. */
function clearance(dog, point, vertices = skinnedVertices(dog)) {
  const index = dog.userData.skin.geometry.index.array;
  const hit = new THREE.Vector3();
  const distances = {};
  let inside = true;
  for (const [name, direction] of Object.entries({
    right: [1, 0, 0],
    left: [-1, 0, 0],
    front: [0, 0, 1],
    back: [0, 0, -1],
  })) {
    const ray = new THREE.Ray(point, new THREE.Vector3(...direction));
    const hits = [];
    for (let i = 0; i < index.length; i += 3) {
      const corners = [0, 1, 2].map((k) => vertices[index[i + k]]);
      if (ray.intersectTriangle(...corners, false, hit)) hits.push(hit.distanceTo(point));
    }
    inside &&= hits.length % 2 === 1;
    distances[name] = Math.min(...hits);
  }
  return { inside, ...distances };
}

/** Vertices that the named bones hold by more than `least`. */
function verticesOn({ geometry, skeleton }, bones, least = 0.25) {
  const { skinIndex, skinWeight } = geometry.attributes;
  const on = skeleton.bones.map(({ name }) => bones.test(name));
  return Array.from({ length: skinIndex.count }, (_, i) => i).filter((i) => {
    let held = 0;
    for (let slot = 0; slot < 4; slot++)
      if (on[skinIndex.getComponent(i, slot)]) held += skinWeight.getComponent(i, slot);
    return held > least;
  });
}
// The rest of the vertices near the tail belong to the rump.
const tailVertices = (skin) => verticesOn(skin, /^Tail/);

/** The share of these vertices whose outer side lies inside the dog, from how often its skin winds round them. */
function buried(dog, vertices) {
  dog.updateMatrixWorld(true);
  const points = skinnedVertices(dog);
  const index = dog.userData.skin.geometry.index.array;
  const [a, b, c, cross] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const normals = points.map(() => new THREE.Vector3());
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => points[index[i + k]]);
    cross.crossVectors(a.subVectors(q, p), b.subVectors(r, p));
    for (let k = 0; k < 3; k++) normals[index[i + k]].add(cross);
  }
  const inside = vertices.filter((vertex) => {
    const at = points[vertex].clone().addScaledVector(normals[vertex].normalize(), 0.006);
    let angle = 0;
    for (let i = 0; i < index.length; i += 3) {
      a.subVectors(points[index[i]], at);
      b.subVectors(points[index[i + 1]], at);
      c.subVectors(points[index[i + 2]], at);
      const [la, lb, lc] = [a.length(), b.length(), c.length()];
      const around = la * lb * lc + a.dot(b) * lc + b.dot(c) * la + c.dot(a) * lb;
      angle += Math.atan2(a.dot(cross.crossVectors(b, c)), around);
    }
    return angle > Math.PI;
  });
  return inside.length / vertices.length;
}

function lowest(dog, vertices, point = new THREE.Vector3()) {
  const { skin } = dog.userData;
  dog.updateMatrixWorld(true);
  return vertices.reduce(
    (low, i) => Math.min(low, skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).y),
    Infinity,
  );
}

/** The fastest changes and accelerations of the body height, knees and leg bends along a straight line. */
function jolts(dog, speedAt, hz) {
  const { rig: hips, legs } = dog.userData.parts;
  const frames = [];
  let z = 0;
  for (let frame = 1; frame <= 4 * hz; frame++) {
    const speed = speedAt(frame / hz);
    z += speed / hz;
    updatePipPose(dog, { ...still, z, vz: speed, suppressIdlePoses: true }, 1 / hz);
    dog.updateMatrixWorld(true);
    frames.push({
      body: [hips.position.y],
      knee: legs.flatMap(({ lower }) => worldOf(lower).toArray()),
      bend: legs.flatMap(({ upper, lower }) => [upper.rotation.x, lower.rotation.x]),
    });
  }
  const peaks = {};
  for (const part of ['body', 'knee', 'bend']) {
    peaks[part] = peaks[`${part}Jolt`] = 0;
    // The first second only brings the dog up to the speed that it starts with.
    for (let frame = hz - 1; frame < frames.length; frame++) {
      const [now, last, before] = [0, 1, 2].map((back) => frames[frame - back][part]);
      now.forEach((value, i) => {
        peaks[part] = Math.max(peaks[part], Math.abs(value - last[i]) * hz);
        peaks[`${part}Jolt`] = Math.max(peaks[`${part}Jolt`], Math.abs(value - 2 * last[i] + before[i]) * hz * hz);
      });
    }
  }
  return peaks;
}

const still = { x: 0, z: 0, vx: 0, vz: 0, heading: 0 };

/** Where each ear ends, measured from its base in the frame of the head. */
function earEnds(dog) {
  const { ears, earTips } = dog.userData.parts;
  return ears.map((ear, side) => {
    const tip = earTips[side];
    const end = tip
      ? new THREE.Vector3(...tip.userData.flockBoneEnd).applyQuaternion(tip.quaternion).add(tip.position)
      : new THREE.Vector3(0, 0.25, 0);
    return end.applyQuaternion(ear.quaternion);
  });
}

/** Rolls the dog over from each pose and back into it, and calls `look` after every frame of that. */
function rollovers(collie, hz, look) {
  for (const [name, pose] of Object.entries({ stand: -1, sit: 0, bow: 1, lie: 2, scratch: 3 })) {
    const dog = posed(collie);
    const { motion } = dog.userData;
    const play = (index, seconds, way) => {
      // The long hold and the late idle keep the dog from choosing a pose of its own.
      Object.assign(motion, { poseIndex: index, blendTime: 0, poseTime: 0, poseDuration: 99, idle: -99 });
      motion.blendFrom = [...motion.poseWeights];
      for (let frame = 1; frame <= seconds * hz; frame++) {
        updatePipPose(dog, { ...still, nearAnimal: name === 'bow' }, 1 / hz);
        assert.equal(motion.poseIndex, index);
        look(dog, `${way ? `${name}, ${way}` : `settling into ${name}`}, frame ${frame} at ${hz} Hz`, way);
      }
    };
    play(pose, 1.5);
    play(4, 1.5, 'over');
    play(pose, 1, 'back');
  }
}

for (const collie of COLLIES) {
  test(`${collie.name}: shoulders, elbows, knees and paws sit in the middle of the legs`, () => {
    const dog = posed(collie);
    const vertices = skinnedVertices(dog);
    for (const { upper, lower, paw, side } of dog.userData.parts.legs) {
      const at = (bone) => clearance(dog, worldOf(bone), vertices);
      const label = (bone) => `${bone.name} ${JSON.stringify(at(bone))}`;
      for (const bone of [lower, paw]) {
        const { inside, right, left, front, back } = at(bone);
        assert.ok(inside && Math.min(right, left, front, back) > 0.08, label(bone));
        assert.ok(Math.abs(front - back) < 0.2 * (front + back), label(bone));
        // An elbow close to the chest has no inner skin of its own, so only its outer side is a measure.
        const [outer, inner] = side < 0 ? [left, right] : [right, left];
        assert.ok(inner > 0.2 || Math.abs(outer - inner) < 0.2 * (outer + inner), label(bone));
      }
      const { inside, right, left, front, back } = at(upper);
      assert.ok(inside && Math.min(right, left, front, back) > 0.07, label(upper));
    }
  });

  test(`${collie.name}: the tail and ear bones run inside the tail and ears to their tips`, () => {
    const dog = posed(collie);
    const vertices = skinnedVertices(dog);
    const { tail, tailTip, ears, earTips } = dog.userData.parts;
    for (const [root, tip] of [[tail, tailTip], ...ears.map((ear, i) => [ear, earTips[i]])]) {
      const end = boneEnd(tip);
      for (const [name, point] of [
        [root.name, worldOf(root)],
        [tip.name, worldOf(tip)],
        [`${tip.name} end`, end],
      ])
        assert.ok(clearance(dog, point, vertices).inside, `${name} is outside the skin`);
      const away = Math.min(...vertices.map((vertex) => vertex.distanceTo(end)));
      assert.ok(away < 0.05, `${tip.name} stops ${away} m inside its tip`);
    }
  });

  test(`${collie.name}: the tail stays above the floor in every pose and between them`, () => {
    const dog = posed(collie);
    const { motion, skin } = dog.userData;
    const tail = tailVertices(skin);
    const poses = [-1, 0, 1, 2, 3, 4];
    const wag = motion.puppy ? Math.PI / 4.9 : Math.PI / 2.8;
    const steps = collie.variant === 'gameplay' ? 10 : 4;
    for (const from of poses)
      for (const to of poses.filter((pose) => pose >= from))
        for (let step = 0; step <= steps; step++)
          for (let beat = 0; beat < 4; beat++) {
            motion.poseWeights.fill(0);
            if (from >= 0) motion.poseWeights[from] += 1 - step / steps;
            if (to >= 0) motion.poseWeights[to] += step / steps;
            motion.idleWeight = motion.poseWeights.reduce((sum, weight) => sum + weight, 0);
            motion.time = 10 + (beat * wag) / 4;
            applyDogPose(dog);
            const height = lowest(dog, tail);
            assert.ok(height > -1e-4, `${from} to ${to} at ${step}/${steps}: tail at ${height}`);
          }
  });

  test(`${collie.name}: the standing sculpt keeps its size and puts four paws on the ground`, () => {
    const dog = posed(collie);
    const box = new THREE.Box3().setFromPoints(skinnedVertices(dog));
    const [height, length] = collie.catalogId === 'pip' ? [1.62, 2.28] : [1.5, 2.12];
    const size = box.getSize(new THREE.Vector3());
    assert.ok(Math.abs(size.y - height) < 0.05, `height ${size.y}`);
    assert.ok(Math.abs(size.z - length) < 0.06, `length ${size.z}`);
    assert.ok(Math.abs(box.min.y) < 0.03, `sole height ${box.min.y}`);
    const vertices = skinnedVertices(dog);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const low = Math.min(...vertices.filter((v) => v.x * x > 0.05 && v.z * z > 0.1).map((v) => v.y));
        assert.ok(low < 0.03, `paw ${x},${z} hangs at ${low}`);
      }
  });

  test(`${collie.name}: one closed sculpt, so no joint can open a gap`, () => {
    assert.equal(pieces(posed(collie).userData.skin), 1);
  });

  test(`${collie.name}: on its back the head, the whole back and the tail lie on the floor, wagging or not`, () => {
    const dog = posed(collie);
    const { skin, parts, motion } = dog.userData;
    const standing = skinnedVertices(dog).map((point) => parts.rig.worldToLocal(point));
    // The top of the trunk between two places along it, measured from the middle of the standing dog.
    const back = (from, to) =>
      verticesOn(skin, /^(Body|Chest)$/, 0.5).filter((i) => {
        const { y, z } = standing[i];
        return y > 0 && z >= from && z < to;
      });
    const regions = {
      head: verticesOn(skin, /^Head$/, 0.5),
      shoulders: back(0.15, 0.42),
      loins: back(-0.25, 0.15),
      rump: back(-0.55, -0.25),
      'tail base': verticesOn(skin, /^Tail$/, 0.5),
      'tail tip': verticesOn(skin, /^TailTip$/, 0.5),
    };
    Object.assign(motion, { poseIndex: 4, blendTime: 0, poseDuration: 99 });
    // The slowest movement, the sway of the head, takes 3.7 seconds.
    for (let frame = 0; frame < 300; frame++) {
      updatePipPose(dog, still, 1 / 60);
      if (frame < 60 || frame % 5) continue;
      dog.updateMatrixWorld(true);
      for (const [region, vertices] of Object.entries(regions)) {
        const height = lowest(dog, vertices);
        assert.ok(height > -0.01 && height < 0.02, `the ${region} is at ${height} in frame ${frame}`);
      }
    }
  });

  test(`${collie.name}: a rollover rests on its lowest skinned point`, () => {
    for (const weight of [0.2, 0.5, 1]) {
      const dog = posed(collie);
      dog.userData.motion.poseWeights[4] = dog.userData.motion.idleWeight = weight;
      applyDogPose(dog);
      dog.updateMatrixWorld(true);
      const lowest = Math.min(...skinnedVertices(dog).map(({ y }) => y));
      // On its back an ear lies on the ground too, within a millimetre or two.
      assert.ok(Math.abs(lowest) < 2e-3, `at ${weight} the lowest point is ${lowest}`);
    }
  });

  test(`${collie.name}: the jaw and the head share no skin ahead of the mouth corners`, () => {
    const { geometry, skeleton } = posed(collie).userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const heldBy = (vertex, name) =>
      [0, 1, 2, 3].some(
        (slot) =>
          skeleton.bones[skinIndex.getComponent(vertex, slot)].name === name &&
          skinWeight.getComponent(vertex, slot) > 0.9,
      );
    const index = geometry.index.array;
    const bridges = index.filter(
      (from, i) => heldBy(from, 'Jaw') && heldBy(index[i % 3 === 2 ? i - 2 : i + 1], 'Head'),
    ).length;
    // Only the coarse gameplay mesh may join them, in the few edges at the two corners.
    assert.ok(bridges <= (collie.variant === 'gameplay' ? 10 : 0), `${bridges} edges would tear in a bark`);
  });

  test(`${collie.name}: no pose stretches the skin into spikes`, () => {
    const standing = posed(collie);
    const { skeleton, geometry } = standing.userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const jaw = skeleton.bones.findIndex(({ name }) => name === 'Jaw');
    // The lips are meant to part, so edges held by the jaw are left out.
    const onJaw = (vertex) =>
      [0, 1, 2, 3].some(
        (slot) => skinIndex.getComponent(vertex, slot) === jaw && skinWeight.getComponent(vertex, slot) > 0.02,
      );
    const index = geometry.index.array;
    const edges = Array.from(index, (from, i) => [from, index[i % 3 === 2 ? i - 2 : i + 1]]);
    const checked = edges.filter((edge) => !edge.some(onJaw));
    const lengths = (dog) => {
      const points = skinnedVertices(dog);
      return checked.map(([from, to]) => points[from].distanceTo(points[to]));
    };
    const rest = lengths(standing);
    for (const pose of Object.keys(POSES)) {
      // Shoulders and neck do stretch; a vertex on the wrong bone pulls its short edges out many times over.
      const torn = lengths(posed(collie, pose)).filter((length, i) => !(length < 3 * rest[i] + 0.08));
      assert.deepEqual(torn, [], pose);
    }
  });

  test(`${collie.name}: the ears grow out of the head and belong to their own bones from the second joint on`, () => {
    const dog = posed(collie);
    const { skin, parts } = dog.userData;
    const { skinIndex, skinWeight } = skin.geometry.attributes;
    const names = skin.skeleton.bones.map(({ name }) => name);
    const vertices = skinnedVertices(dog);
    parts.ears.forEach((ear, side) => {
      const tip = parts.earTips[side];
      const [root, joint, end] = [worldOf(ear), worldOf(tip), boneEnd(tip)];
      const place = (point, from, to) => point.clone().sub(from).dot(to.clone().sub(from)) / from.distanceToSquared(to);
      const seen = { ramp: 0, tip: 0 };
      vertices.forEach((point, i) => {
        const held = {};
        for (let slot = 0; slot < 4; slot++)
          if (skinWeight.getComponent(i, slot) > 0)
            held[names[skinIndex.getComponent(i, slot)]] = skinWeight.getComponent(i, slot);
        const [whole, far, head] = [(held[ear.name] ?? 0) + (held[tip.name] ?? 0), held[tip.name] ?? 0, held.Head ?? 0];
        if (whole < 0.01) return;
        const at = `${ear.name} ${point.toArray().map((v) => v.toFixed(3))}: ${JSON.stringify(held)}`;
        assert.ok(Math.abs(whole + head - 1) < 0.01, `only the head shares the ear, ${at}`);
        assert.ok(far < 0.01 || head < 0.01, `the head reaches the tip bone, ${at}`);
        // The base belongs to the head. The width of the ear leans a little against its bone.
        const along = place(point, root, joint);
        assert.ok(along > -0.15, `the ear bone reaches below its root, ${at}`);
        if (along < 0.15) assert.ok(head > 0.5, `the base leaves the head at once, ${at}`);
        if (far > 0.99) seen.tip++;
        else if (head > 0.01) seen.ramp++;
        // The tipped ear folds back down past its first bone, so judge its far part by the nearer bone.
        const beyond = place(point, joint, end);
        if (beyond > 0.1 && beyond < 1 && point.distanceTo(joint.clone().lerp(end, beyond)) < 0.07)
          assert.ok(along < 0.9 || far > 0.99, `the tip bone shares its part of the ear, ${at}`);
      });
      assert.ok(seen.ramp > 8 && seen.tip > 8, `${ear.name}: ${JSON.stringify(seen)}`);
    });
  });

  test(`${collie.name}: alternate coats recolour fur and leave eyes, nose and ears alone`, () => {
    const { geometry, userData } = posed(collie).userData.skin;
    assert.equal(userData.flockCoatMask, true);
    const [first, second] = [geometry.attributes.uv1, geometry.attributes.uv2];
    let fur = 0;
    let bare = 0;
    for (let i = 0; i < first.count; i++) {
      const weights = [first.getX(i), first.getY(i), second.getX(i)];
      const total = weights[0] + weights[1] + weights[2];
      assert.ok(weights.every((weight) => weight >= 0) && total < 1.01, `vertex ${i}: ${weights}`);
      if (total > 0.9) fur++;
      if (total < 0.1) bare++;
    }
    assert.ok(fur > 0.7 * first.count && bare > 0.01 * first.count, `${fur} fur and ${bare} bare of ${first.count}`);
  });
}

for (const catalogId of ['pip', 'buddy']) {
  const collie = { catalogId, variant: 'gameplay' };

  test(`${catalogId}: the tail stays above the floor through a long idle, a bark, a walk and a gallop`, () => {
    const dog = posed(collie);
    const tail = tailVertices(dog.userData.skin);
    const seen = new Set();
    let heading = 0;
    for (let frame = 0; frame < 100 * 30; frame++) {
      const time = frame / 30;
      const moving = time % 50 > 44;
      const speed = moving ? (time > 50 ? 7 : 1.2) : 0;
      if (moving) heading += 1 / 30;
      const nearbyAnimals = Math.floor(time / 9) % 2 ? [1] : [];
      updatePipPose(dog, { ...still, heading, vz: speed, barking: time % 50 > 43 && !moving, nearbyAnimals }, 1 / 30);
      seen.add(dog.userData.motion.poseIndex);
      const height = lowest(dog, tail);
      assert.ok(height > -1e-4, `tail at ${height} after ${time} s`);
    }
    assert.ok(seen.size >= 5, `poses seen: ${[...seen]}`);
  });

  test(`${catalogId}: the tail stays above the floor when the dog turns and sprints off from a sit or a lie`, () => {
    for (const pose of ['sit', 'lie'])
      for (let wag = 0; wag < 1; wag += 0.125) {
        const dog = posed(collie, pose);
        const { motion, skin } = dog.userData;
        const tail = tailVertices(skin);
        motion.time = 1 + wag;
        motion.poseIndex = { sit: 0, lie: 2 }[pose];
        for (let frame = 1; frame <= 24; frame++) {
          updatePipPose(dog, { ...still, heading: frame / 27, vz: 7 }, 1 / 30);
          const height = lowest(dog, tail);
          assert.ok(height > -1e-4, `${pose}, ${wag} s: tail at ${height} after ${frame} frames`);
        }
      }
  });

  test(`${catalogId}: the tail tip swishes after the root by the same time at any frame rate`, () => {
    const swing = (hz) => {
      const dog = posed(collie);
      const { tail, tailTip } = dog.userData.parts;
      const track = [];
      for (let frame = 1; frame <= 0.7 * hz; frame++) {
        updatePipPose(dog, still, 1 / hz);
        track.push({ time: frame / hz, root: tail.rotation.y, tip: tail.rotation.y + tailTip.rotation.y });
      }
      return track;
    };
    const fine = swing(240);
    const peak = (track, part) => track.reduce((best, now) => (now[part] > best[part] ? now : best));
    const delay = peak(fine, 'tip').time - peak(fine, 'root').time;
    assert.ok(delay > 0.11 && delay < 0.17, `the tip follows after ${delay} s`);
    assert.ok(peak(fine, 'tip').tip > peak(fine, 'root').root, 'the tip swings wider than the root');
    const coarse = swing(30);
    for (const { time, tip } of coarse) {
      const match = fine.find((now) => Math.abs(now.time - time) < 1e-6);
      assert.ok(Math.abs(match.tip - tip) < 1e-6, `${time} s: ${tip} at 30 Hz, ${match.tip} at 240 Hz`);
    }
  });

  // Every ear angle (pitches, then rolls, of the two roots and the two tips) while the dog does as told.
  const earTrack = (hz, seconds, sampleAt) => {
    const dog = posed(collie);
    const { ears, earTips } = dog.userData.parts;
    const bones = [...ears, ...earTips];
    const track = [];
    let heading = 0;
    for (let frame = 1; frame <= seconds * hz; frame++) {
      const time = frame / hz;
      const { speed = 0, turn = 0, stride, ...sample } = sampleAt(time);
      heading += turn / hz;
      if (stride !== undefined) dog.userData.motion.stride = stride;
      updatePipPose(dog, { ...still, heading, vz: speed, suppressIdlePoses: true, ...sample }, 1 / hz);
      const angles = [...bones.map(({ rotation }) => rotation.x), ...bones.map(({ rotation }) => rotation.z)];
      track.push({ time, angles });
    }
    const within = (from, to) => track.filter(({ time }) => time >= from && time < to).map(({ angles }) => angles);
    return {
      size: (from, to) => Math.max(...within(from, to).flat().map(Math.abs)),
      highest: (from, to) => [...Array(8).keys()].map((k) => Math.max(...within(from, to).map((now) => now[k]))),
      lowest: (from, to) => [...Array(8).keys()].map((k) => Math.min(...within(from, to).map((now) => now[k]))),
    };
  };
  const moves = {
    start: (time) => ({ speed: time < 2 ? 0 : 8 }),
    halt: (time) => ({ speed: time < 2 ? 8 : 0 }),
    turn: (time) => ({ turn: time >= 2 && time < 2.4 ? 4 : 0 }),
    bark: (time) => ({ barking: time >= 2 && time < 2.4 }),
  };

  test(`${catalogId}: the ears of a dog that stands still are still`, () => {
    // The idle head sways by 4 degrees and the tail wags all the while.
    assert.ok(earTrack(60, 8, () => ({})).size(0, 8) < 0.01);
  });

  test(`${catalogId}: the ears swing past their rest after a jolt and settle within a second and a half`, () => {
    for (const [name, move] of Object.entries(moves)) {
      const ears = earTrack(60, 5, move);
      const [high, low] = [ears.highest(2, 3.5), ears.lowest(2, 3.5)];
      // Both tips swing both ways by several degrees: that is a spring, not a lag.
      for (const tip of [2, 3]) {
        assert.ok(high[tip] > 0.1 && low[tip] < -0.05, `${name}: tip ${tip} swings from ${low[tip]} to ${high[tip]}`);
      }
      assert.ok(ears.size(2, 3.5) < 1, `${name}: an ear swings ${ears.size(2, 3.5)} rad`);
      if (name !== 'start') assert.ok(ears.size(4, 5) < 0.01, `${name}: still ${ears.size(4, 5)} rad`);
    }
    // A sprint leaves both roots behind and a halt throws them forwards.
    const first = (move) => earTrack(120, 2.12, move);
    for (const root of [0, 1]) {
      assert.ok(first(moves.start).lowest(2, 2.12)[root] < -0.05);
      assert.ok(first(moves.halt).highest(2, 2.12)[root] > 0.05);
    }
  });

  test(`${catalogId}: the bounce of a gallop shakes the ears more than a walk does`, () => {
    const [walk, gallop] = [1.2, 7.5].map((speed) => earTrack(60, 5, () => ({ speed })).size(3, 5));
    assert.ok(walk > 0.05 && walk < 0.35, `walk ${walk}`);
    assert.ok(gallop > walk && gallop > 0.25 && gallop < 0.7, `gallop ${gallop}`);
  });

  test(`${catalogId}: the ears swing alike at 30, 60 and 120 Hz`, () => {
    // The gallop reaches a halt in another part of its stride at another rate, so give it the same one.
    const paced = (move) => (time) => ({ ...move(time), ...(time < 2 && { stride: (time * 3.2) % 1 }) });
    for (const [name, move] of Object.entries({ ...moves, halt: paced(moves.halt) })) {
      const swings = [30, 60, 120].map((hz) => {
        const ears = earTrack(hz, 4, move);
        // The last swing of the gallop before a halt is no part of the answer.
        return [...ears.highest(2.1, 4), ...ears.lowest(2.1, 4)];
      });
      swings[2].forEach((fine, i) => {
        for (const [k, hz] of [30, 60].entries())
          assert.ok(Math.abs(swings[k][i] - fine) < 0.14, `${name} ${i}: ${swings[k][i]} at ${hz} Hz, ${fine} at 120`);
      });
    }
  });

  test(`${catalogId}: the ears stay out of the skull in sharp turns both ways, a halt and a bark`, () => {
    const spin = (rate) => (time) => ({ speed: 7, turn: time >= 2 && time < 2.35 ? rate : 0 });
    for (const [name, move] of Object.entries({ ...moves, left: spin(8), right: spin(-8) })) {
      const dog = posed(collie);
      const tips = [/^EarLeftTip$/, /^EarRightTip$/].map((tip) => verticesOn(dog.userData.skin, tip, 0.9));
      let heading = 0;
      for (let frame = 1; frame <= 170; frame++) {
        const { speed = 0, turn = 0, ...sample } = move(frame / 60);
        heading += turn / 60;
        updatePipPose(dog, { ...still, heading, vz: speed, suppressIdlePoses: true, ...sample }, 1 / 60);
        if (frame < 118 || frame % 4) continue;
        const [folded, upright] = tips.map((tip) => buried(dog, tip));
        assert.ok(folded < 0.03, `${name}: ${folded} of the folded tip is in the skull after ${frame} frames`);
        // A few points low on Buddy's broad upright ear brush its own root for a frame.
        assert.ok(upright < 0.08, `${name}: ${upright} of the upright tip is in the skull after ${frame} frames`);
      }
    }
  });

  test(`${catalogId}: a stalled frame, a jump and reduced motion can't throw the ears about`, () => {
    const dog = posed(collie);
    const { ears, earTips } = dog.userData.parts;
    const size = () =>
      Math.max(...[...ears, ...earTips].map(({ quaternion }) => 2 * Math.acos(Math.min(1, quaternion.w))));
    const { motion } = dog.userData;
    for (const dt of [1 / 60, 0.5, 3, 1 / 60, 1e-4, 1 / 60, 20, 1 / 60]) {
      updatePipPose(dog, { ...still, heading: motion.time * 2, vz: motion.time % 1 > 0.5 ? 8 : 0 }, dt);
      assert.ok(size() < 1.05, `${size()} rad after a frame of ${dt} s`);
    }
    const calm = earTrack(60, 5, (time) => ({ ...moves.turn(time), speed: time < 3 ? 0 : 8, calm: true }));
    assert.ok(calm.size(0, 5) < 0.03, `reduced motion: ${calm.size(0, 5)} rad`);
  });

  test(`${catalogId}: on its back the ears fall open and lie still by the head, clear of the skull and the floor`, () => {
    for (const calm of [false, true]) {
      const dog = posed(collie);
      const { motion, parts, skin } = dog.userData;
      const upright = earEnds(dog);
      Object.assign(motion, { poseIndex: 4, blendTime: 0, poseDuration: 99 });
      const tips = verticesOn(skin, /^Ear.*Tip$/, 0.9);
      for (let frame = 1; frame <= 180; frame++) {
        updatePipPose(dog, { ...still, calm }, 1 / 60);
        dog.updateMatrixWorld(true);
        if (frame % 5 === 0) assert.ok(lowest(dog, tips) > -0.02, `ear at ${lowest(dog, tips)} in frame ${frame}`);
      }
      earEnds(dog).forEach((end, side) => {
        const { name } = parts.ears[side];
        const from = upright[side];
        const where = `${name} ends at ${end.toArray()} from ${from.toArray()}`;
        // The owner accepted this pose: the folded ear falls partly back, the upright one out to the side.
        assert.ok(Math.abs(end.x) > Math.abs(from.x) + 0.02, where);
        if (side === 0) assert.ok(end.z < from.z - 0.1 && end.y < 0, where);
        else assert.ok(Math.abs(end.x) > 1.5 * end.y && end.y < from.y / 2 && end.z < from.z + 0.04, where);
        const ear = lowest(dog, verticesOn(skin, new RegExp(`^${name}`), 0.5));
        assert.ok(ear > -2e-3 && ear < 0.1, `${name} is at ${ear}`);
      });
      assert.ok(buried(dog, tips) < 0.03, `${buried(dog, tips)} of the ear tips are in the skull`);
      const height = parts.rig.position.y;
      const settled = earEnds(dog);
      updatePipPose(dog, { ...still, calm }, 1 / 60);
      assert.ok(Math.abs(parts.rig.position.y - height) < 1e-3, 'the dog lies still');
      earEnds(dog).forEach((end, side) => assert.ok(end.distanceTo(settled[side]) < 1e-3, 'the ears lie still'));
    }
  });

  test(`${catalogId}: on its back the head lies near the floor and the neck keeps its length`, () => {
    const dog = posed(collie);
    const { skin, motion } = dog.userData;
    const { skinIndex, skinWeight } = skin.geometry.attributes;
    const bones = skin.skeleton.bones.map(({ name }) => name);
    const heldBy = (vertex, names) =>
      [0, 1, 2, 3].some(
        (slot) =>
          names.test(bones[skinIndex.getComponent(vertex, slot)]) && skinWeight.getComponent(vertex, slot) > 0.02,
      );
    // The skin that the head shares with the trunk.
    const neck = (vertex) => heldBy(vertex, /^Head$/) && heldBy(vertex, /^(Body|Chest)$/);
    const index = skin.geometry.index.array;
    const edges = [];
    for (let i = 0; i < index.length; i++) {
      const [from, to] = [index[i], index[i % 3 === 2 ? i - 2 : i + 1]];
      if (neck(from) && neck(to)) edges.push([from, to]);
    }
    const lengths = () => {
      dog.updateMatrixWorld(true);
      const points = skinnedVertices(dog);
      return edges.map(([from, to]) => points[from].distanceTo(points[to]));
    };
    const standing = lengths();
    Object.assign(motion, { poseIndex: 4, blendTime: 0, poseDuration: 99 });
    for (let frame = 0; frame < 120; frame++) updatePipPose(dog, still, 1 / 60);
    const stretch = lengths()
      .map((length, i) => length / standing[i])
      .sort((a, b) => a - b);
    const most = stretch[Math.floor(stretch.length * 0.95)];
    assert.ok(edges.length > 50 && most < 1.7, `the neck stretches to ${most} times its length`);
    const height = lowest(dog, verticesOn(skin, /^Head$/, 0.9));
    assert.ok(height < 0.1, `the head hangs at ${height}`);
  });

  test(`${catalogId}: the body never hops on the way into or out of a rollover, from any pose`, () => {
    for (const hz of [30, 60, 120]) {
      let height;
      rollovers(collie, hz, (dog, when, way) => {
        const before = height;
        height = dog.userData.parts.rig.position.y;
        // Without ears that swing, the turn itself moves the body at up to 3.7 m/s, and at up to 5.6 m/s when
        // the unfolding legs push it up into a stand.
        const speed = Math.abs(height - before) * hz;
        const limit = when.startsWith('stand') ? 6 : 4;
        if (way) assert.ok(speed < limit, `${when}: the body moves at ${speed} m/s`);
      });
    }
  });

  test(`${catalogId}: a rollover rests on the body, and the ears keep clear of the floor and the skull`, () => {
    const { skin } = posed(collie).userData;
    const ears = verticesOn(skin, /^Ear/, 0.5);
    const held = new Set(ears);
    const body = verticesOn(skin, /./, 0).filter((vertex) => !held.has(vertex));
    const tips = [/^EarLeftTip$/, /^EarRightTip$/].map((tip) => verticesOn(skin, tip, 0.9));
    let frame = 0;
    rollovers(collie, 30, (dog, when) => {
      if (dog.userData.motion.poseWeights[4] === 0) return;
      const [support, ear] = [lowest(dog, body), lowest(dog, ears)];
      assert.ok(Math.abs(support) < 0.01, `${when}: the body is at ${support}`);
      assert.ok(ear > -0.02, `${when}: an ear is at ${ear}`);
      if (frame++ % 3) return;
      for (const tip of tips)
        assert.ok(buried(dog, tip) < 0.1, `${when}: ${buried(dog, tip)} of a tip is in the skull`);
    });
  });

  test(`${catalogId}: a pause holds the tips and a jump to a new place resets them`, () => {
    const dog = posed(collie);
    const angles = () =>
      [dog.userData.parts.tailTip, ...dog.userData.parts.earTips].map(({ rotation }) => rotation.toArray());
    const fresh = angles();
    for (let frame = 0; frame < 90; frame++)
      updatePipPose(dog, { ...still, z: frame / 10, vz: 6, heading: frame / 60 }, 1 / 60);
    const running = angles();
    assert.notDeepEqual(running, fresh);
    updatePipPose(dog, { ...still, z: 50 }, 0);
    assert.deepEqual(angles(), running);
    updatePipPose(dog, { ...still, z: 50 }, 1 / 60);
    assert.deepEqual(angles(), fresh);
  });

  test(`${catalogId}: planted paws hold their place and the body keeps its height with the shorter leg links`, () => {
    const run = (catalogId, speed, rate) => {
      const dog = posed({ catalogId, variant: 'gameplay' });
      const { legs, rig: hips } = dog.userData.parts;
      const planted = new Map();
      let [low, drift, contacts] = [Infinity, 0, 0];
      for (let frame = 0; frame < 360; frame++) {
        const heading = (dog.rotation.y += rate / 120);
        const [vx, vz] = [speed * Math.sin(heading), speed * Math.cos(heading)];
        dog.position.x += vx / 120;
        dog.position.z += vz / 120;
        updatePipPose(dog, { x: dog.position.x, z: dog.position.z, heading, vx, vz }, 1 / 120);
        if (frame > 120) low = Math.min(low, hips.position.y);
        for (const leg of legs) {
          const paw = worldOf(leg.paw);
          if (frame > 120 && leg.planted && planted.has(leg)) {
            drift = Math.max(drift, paw.distanceTo(planted.get(leg)) * 120);
            contacts++;
          }
          if (leg.planted) planted.set(leg, paw);
          else planted.delete(leg);
        }
      }
      return { low, drift, contacts };
    };
    for (const [speed, rate] of [
      [1.2, 0],
      [4, 0],
      [7.8, 0],
      [4, 1.2],
    ]) {
      const { low, drift, contacts } = run(catalogId, speed, rate);
      assert.ok(contacts > 150 && drift < 0.015, `${speed} m/s, ${rate} rad/s: a planted paw slides ${drift} m/s`);
      const usual = run('dog-3', speed, rate).low;
      assert.ok(low > usual - 0.065, `${speed} m/s, ${rate} rad/s: the body drops to ${low}, usually ${usual}`);
    }
  });

  for (const hz of [30, 60]) {
    test(`${catalogId}: the legs walk, start and stop without a jolt at ${hz} Hz`, () => {
      const dog = () => posed(collie);
      for (const speed of [0.6, 1.2, 2]) {
        const { body, bodyJolt, knee, kneeJolt, bend, bendJolt } = jolts(dog(), () => speed, hz);
        // A stride takes less time at a higher speed: rates grow with speed, accelerations with its square.
        const at = `${speed} m/s`;
        assert.ok(body < 0.3 * speed && bodyJolt < 5 * speed ** 2, `${at}: body ${body} m/s, ${bodyJolt} m/s2`);
        assert.ok(knee < 3 * speed && kneeJolt < 100 * speed ** 2, `${at}: knee ${knee} m/s, ${kneeJolt} m/s2`);
        assert.ok(bend < 13 * speed && bendJolt < 650 * speed ** 2, `${at}: bend ${bend} rad/s, ${bendJolt} rad/s2`);
      }
      // In the game a dog reaches its speed, and loses it, in one step.
      for (const [name, speedAt] of [
        ['start', (time) => (time < 1 ? 0 : 1.2)],
        ['stop', (time) => (time < 1 ? 1.2 : 0)],
      ]) {
        const { body, bodyJolt, knee, kneeJolt, bend, bendJolt } = jolts(dog(), speedAt, hz);
        assert.ok(body < 1.3 && bodyJolt < 80, `${name}: body ${body} m/s, ${bodyJolt} m/s2`);
        assert.ok(knee < 5 && kneeJolt < 240, `${name}: knee ${knee} m/s, ${kneeJolt} m/s2`);
        assert.ok(bend < 24 && bendJolt < 1300, `${name}: bend ${bend} rad/s, ${bendJolt} rad/s2`);
      }
    });
  }

  test(`${catalogId}: without bones for the tips the same motion drives the rest of the dog`, () => {
    const [whole, plain] = [posed(collie), posed(collie)];
    delete plain.userData.parts.tailTip;
    delete plain.userData.parts.earTips;
    const draws = [0, 0];
    [whole, plain].forEach((dog, i) => (dog.userData.motion.random = () => ((draws[i] += 1) * 0.37) % 1));
    for (let frame = 0; frame < 20 * 60; frame++) for (const dog of [whole, plain]) updatePipPose(dog, still, 1 / 60);
    assert.ok(draws[0] > 1);
    assert.equal(draws[0], draws[1], 'the tips take no random numbers');
    const joints = ({ userData: { parts } }) =>
      [parts.head, parts.jaw, ...parts.legs.flatMap(({ upper, lower, paw }) => [upper, lower, paw])].map((joint) => [
        ...joint.position.toArray(),
        ...joint.quaternion.toArray(),
      ]);
    assert.deepEqual(joints(plain), joints(whole));
  });
}

const EVERY_DOG = [...COLLIES, ...[3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ catalogId: `dog-${n}`, name: `dog-${n}` }))];
for (const collie of EVERY_DOG)
  test(`${collie.name}: a rollover never folds an ear over or whips it across the head`, () => {
    const limits = [motionValues.ears.root.limit, motionValues.ears.tip.limit];
    for (const hz of [30, 60, 120]) {
      let before;
      rollovers(collie, hz, (dog, when, way) => {
        const { ears, earTips } = dog.userData.parts;
        [ears, earTips].forEach((bones, link) =>
          bones.filter(Boolean).forEach((bone) => {
            const bend = 2 * Math.acos(Math.min(1, Math.abs(bone.quaternion.w)));
            assert.ok(bend <= limits[link] + 0.01, `${when}: ${bone.name} bends ${bend} rad from rest`);
          }),
        );
        const ends = earEnds(dog);
        const speed = way ? Math.max(...ends.map((end, side) => end.distanceTo(before[side]))) * hz : 0;
        before = ends;
        // A sharp turn swings them at up to 3.9 m/s.
        assert.ok(speed < 7, `${when}: an ear moves at ${speed} m/s over the head`);
      });
    }
  });

test('a dog whose tail and ears are one bone each still poses, walks and idles', () => {
  const dog = posed({ catalogId: 'dog-3', variant: 'gameplay' });
  assert.equal(dog.userData.parts.tailTip, undefined);
  for (let frame = 0; frame < 600; frame++) updatePipPose(dog, { ...still, vz: frame > 480 ? 5 : 0 }, 1 / 60);
  dog.updateMatrixWorld(true);
  assert.ok(skinnedVertices(dog).every(({ x, y, z }) => Number.isFinite(x + y + z)));
});

test('Pip and Buddy draw only the outside of their closed sculpts', () => {
  for (const collie of COLLIES) assert.equal(posed(collie).userData.skin.material.side, THREE.FrontSide, collie.name);
});

test('the clay surface belongs to the Pip and Buddy previews only', () => {
  const patches = (catalogId, variant, coat) =>
    materialPatches(createDogModel({ catalogId, coat }, { variant }).userData.skin.material).map(({ name }) => name);
  for (const { catalogId, variant, name } of COLLIES) {
    assert.deepEqual(patches(catalogId, variant), variant === 'preview' ? ['clay'] : [], name);
  }
  assert.deepEqual(patches('dog-3', 'preview'), []);
  assert.deepEqual(patches('pip', 'preview', 'auburn-white'), ['dogCoat', 'clay']);
});

test('no two triangles of a dog share texels', () => {
  for (const catalogId of ['pip', 'buddy']) {
    for (const [variant, size] of [
      ['gameplay', 512],
      ['preview', 1024],
    ]) {
      const { geometry } = posed({ catalogId, variant }).userData.skin;
      const { uv } = geometry.attributes;
      const index = geometry.index.array;
      const taken = new Uint8Array(size * size);
      let shared = 0;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [
          uv.getX(index[i + k]) * size - 0.5,
          uv.getY(index[i + k]) * size - 0.5,
        ]);
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) < 1e-6) continue;
        for (let y = Math.ceil(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++) {
          for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
            const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area;
            const w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
            // The margin skips texels on an edge that two neighbours share.
            if (v < 0.02 || w < 0.02 || v + w > 0.98) continue;
            shared += taken[y * size + x];
            taken[y * size + x] = 1;
          }
        }
      }
      assert.equal(shared, 0, `${catalogId} ${variant}: ${shared} texels are painted twice`);
    }
  }
});

test('Buddy has a younger build than Pip: a larger head for his height and body', () => {
  const share = (catalogId, variant) => {
    const dog = posed({ catalogId, variant });
    const { skeleton, geometry } = dog.userData.skin;
    const { skinIndex, skinWeight } = geometry.attributes;
    const head = new THREE.Box3();
    const whole = new THREE.Box3();
    skinnedVertices(dog).forEach((point, i) => {
      whole.expandByPoint(point);
      const strongest = [0, 1, 2, 3].reduce((best, slot) =>
        skinWeight.getComponent(i, slot) > skinWeight.getComponent(i, best) ? slot : best,
      );
      if (skeleton.bones[skinIndex.getComponent(i, strongest)].name === 'Head') head.expandByPoint(point);
    });
    return (head.max.y - head.min.y) / (whole.max.y - whole.min.y);
  };
  for (const variant of ['gameplay', 'preview']) {
    const [pip, buddy] = [share('pip', variant), share('buddy', variant)];
    assert.ok(buddy > pip * 1.1, `${variant}: head is ${buddy} of Buddy's height and ${pip} of Pip's`);
  }
});

/** The front of a standing dog between the legs, from their tops to the throat. */
const chestVertices = (vertices) =>
  new Set(
    vertices.keys().filter((i) => {
      const { x, y, z } = vertices[i];
      return Math.abs(x) < 0.17 && y > 0.42 && y < 0.78 && z > 0.3;
    }),
  );

/** The angle in degrees across the edges between chest triangles that nine in ten edges stay under. */
function chestCrease(dog) {
  const vertices = skinnedVertices(dog);
  const chest = chestVertices(vertices);
  const index = dog.userData.skin.geometry.index.array;
  const facing = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const corners = [0, 1, 2].map((k) => index[i + k]);
    if (!corners.every((corner) => chest.has(corner))) continue;
    const normal = new THREE.Triangle(...corners.map((corner) => vertices[corner])).getNormal(new THREE.Vector3());
    const places = corners.map((corner) => vertices[corner].toArray().map((v) => Math.round(v * 1e5)));
    places.forEach((place, k) => {
      const edge = [place.join(), places[(k + 1) % 3].join()].sort().join('|');
      facing.set(edge, [...(facing.get(edge) ?? []), normal]);
    });
  }
  const angles = [...facing.values()].filter((pair) => pair.length === 2).map(([a, b]) => a.angleTo(b));
  assert.ok(angles.length > 20, `only ${angles.length} edges on the chest`);
  return THREE.MathUtils.radToDeg(angles.sort((a, b) => a - b)[Math.floor(angles.length * 0.9)]);
}

for (const variant of ['gameplay', 'preview']) {
  test(`buddy ${variant}: the chest is smooth, unlike Pip's tufted ruff, and clears the ground when he lies down`, () => {
    const [pip, buddy] = ['pip', 'buddy'].map((catalogId) => chestCrease(posed({ catalogId, variant })));
    assert.ok(buddy < pip / 2, `creases of ${buddy} degrees on Buddy's chest and ${pip} on Pip's`);
    const standing = posed({ catalogId: 'buddy', variant });
    const chest = chestVertices(skinnedVertices(standing));
    const lying = skinnedVertices(posed({ catalogId: 'buddy', variant }, 'lie'));
    const lowest = Math.min(...[...chest].map((i) => lying[i].y));
    assert.ok(lowest > 0, `the chest lies ${lowest} m from the ground`);
  });
}

/** Reads the albedo of a dog's export: the brightest channel, 0 to 255, at a texture coordinate. */
function albedoOf({ catalogId, variant }) {
  const glb = readFileSync(new URL(`../art/models/actors/dogs/${catalogId}/${variant}.glb`, import.meta.url));
  const jsonLength = glb.readUInt32LE(12);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength));
  const { index: texture } = model.materials[0].pbrMetallicRoughness.baseColorTexture;
  const view = model.bufferViews[model.images[model.textures[texture].source].bufferView];
  const start = 28 + jsonLength + (view.byteOffset ?? 0);
  const png = glb.subarray(start, start + view.byteLength);
  const chunks = {};
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    chunks[png.toString('latin1', at + 4, at + 8)] = png.subarray(at + 8, at + 8 + png.readUInt32BE(at));
  }
  const [width, height] = [chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4)];
  const rows = inflateSync(chunks.IDAT);
  // The build writes indexed 8-bit rows without a filter.
  assert.equal(rows.length, (width + 1) * height);
  return (u, v) => {
    const row = Math.min(height - 1, Math.floor(v * height)) * (width + 1);
    assert.equal(rows[row], 0);
    const color = 3 * rows[row + 1 + Math.min(width - 1, Math.floor(u * width))];
    return Math.max(...chunks.PLTE.subarray(color, color + 3));
  };
}

for (const variant of ['gameplay', 'preview']) {
  test(`buddy ${variant}: the front of the chest is nearly straight from the throat to between the front legs`, () => {
    const dog = posed({ catalogId: 'buddy', variant });
    const vertices = skinnedVertices(dog);
    const heights = [0.74, 0.7, 0.66, 0.62, 0.58, 0.54, 0.5, 0.46];
    const middle = worldOf(dog.userData.parts.body);
    const front = heights.map((y) => {
      const { front: ahead } = clearance(dog, middle.clone().setY(y), vertices);
      return middle.z + ahead;
    });
    const [top, bottom] = [front[0], front.at(-1)];
    assert.ok(top < 0.6 && bottom < top, `the chest reaches ${top} m ahead at the throat and ${bottom} at the legs`);
    front.forEach((at, i) => {
      const straight = top + ((bottom - top) * i) / (front.length - 1);
      assert.ok(Math.abs(at - straight) < 0.02, `${at} m at height ${heights[i]}, ${straight} on a straight line`);
    });
  });

  test(`buddy ${variant}: the chest, neck and back are all black, in the texture and for alternate coats`, () => {
    const light = (catalogId) => {
      const dog = posed({ catalogId, variant });
      const { uv, uv2 } = dog.userData.skin.geometry.attributes;
      const albedo = albedoOf({ catalogId, variant });
      const vertices = skinnedVertices(dog);
      // Above the pale belly.
      const trunk = verticesOn(dog.userData.skin, /^(Body|Chest)$/, 0.6).filter((i) => vertices[i].y > 0.5);
      return {
        texture: Math.max(...trunk.map((i) => albedo(uv.getX(i), uv.getY(i)))),
        cream: Math.max(...trunk.map((i) => uv2.getX(i))),
      };
    };
    const [pip, buddy] = ['pip', 'buddy'].map(light);
    assert.ok(pip.texture > 200 && pip.cream > 0.9, `Pip keeps his white ruff: ${JSON.stringify(pip)}`);
    assert.ok(buddy.texture < 90 && buddy.cream < 0.05, JSON.stringify(buddy));
  });
}

test('alternate coats read colour edges from the texture on Pip and Buddy only', () => {
  const painted = (catalogId, variant) => {
    const { material } = createDogModel({ catalogId, coat: 'blonde-auburn' }, { variant }).userData.skin;
    return materialPatches(material).find(({ name }) => name === 'dogCoat').paintedBorders;
  };
  for (const { catalogId, variant, name } of COLLIES) assert.equal(painted(catalogId, variant), true, name);
  assert.equal(painted('dog-3', 'gameplay'), false);
});

test('clay and plain materials never share a compiled program, and two clay materials do', () => {
  const clay = () => {
    const material = new THREE.MeshStandardMaterial();
    applyClaySurface(material);
    return material;
  };
  const material = clay();
  assert.notEqual(material.customProgramCacheKey(), new THREE.MeshStandardMaterial().customProgramCacheKey());
  assert.equal(material.customProgramCacheKey(), clay().customProgramCacheKey());
  assert.deepEqual(materialPatches(material), [{ name: 'clay', ...rig.material.clay }]);
});

for (const Builder of [WGSLNodeBuilder, GLSLNodeBuilder]) {
  test(`${Builder.name}: the clay graph builds alone and over an alternate coat`, () => {
    for (const coat of [undefined, 'auburn-white', 'blonde-auburn']) {
      const { skin } = createDogModel({ catalogId: 'buddy', coat }, { variant: 'preview' }).userData;
      const { fragmentShader } = buildNodeGraph(Builder, skin, undefined, { lit: true });
      const { layers, rim } = rig.material.clay;
      for (const [frequency] of layers) assert.ok(fragmentShader.includes(`${frequency}.0`), `relief at ${frequency}`);
      assert.ok(fragmentShader.includes(String(rim[2])), 'edge light');
    }
  });
}
