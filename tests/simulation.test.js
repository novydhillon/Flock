import { gateButtons } from '../src/simulation/gates.js';
import { animalRadius } from '../src/simulation/animal-size.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLevel,
  stepSimulation,
  stepSavedRoaming,
  canOccupy,
  defaultProfile,
  purchaseUpgrade,
  applyLevelReward,
  validateProfile,
  loadProfile,
  saveProfile,
} from '../src/simulation/simulation.js';
import {
  distance,
  targetFootprint,
  targetLocalPoint,
  targetWorldPoint,
  containsTarget,
  navigationTarget,
  destinationApproach,
  hasClearGroundPath,
  hasClearPlayerSignal,
  moveBody,
} from '../src/world/world.js';

test('every destination entrance captures unsaved livestock against outward carry at every step', () => {
  for (const index of [0, 1, 2])
    for (const seed of [200, 201, 202, 203]) {
      const level = createLevel(index, seed),
        a = level.animals[0],
        shape = targetFootprint(level.target);
      level.animals = [a];
      const r = animalRadius(a),
        f = shape.forward;
      Object.assign(a, targetWorldPoint(level.target, -shape.halfLength + r + 0.01, 0), {
        vx: -f.x * 5,
        vz: -f.z * 5,
        initialStanding: false,
        nextWanderCheck: 1e9,
        herdCarry: { x: -f.x, z: -f.z, speed: 1.5, duration: 12, until: 12 },
      });
      Object.assign(level.dog, { x: level.bounds.minX + 2, z: level.bounds.minZ + 2 });
      for (const dt of [1 / 60, 0.05])
        for (let i = 0; i < 120; i++) {
          const before = { x: a.x, z: a.z };
          stepSimulation(level, level.dog, {}, dt);
          assert.ok(containsTarget(level.target, a, r), `${level.target.type}/${seed} cannot escape at ${i}`);
          assert.ok(distance(a, before) < 0.1, 'no capture position jump');
          assert.equal(a.saved, false, 'capture does not grant unattended delivery');
        }
    }
});

test('the physical valve permits entry but rejects every outward displacement without trapping Pip', () => {
  for (const index of [0, 1, 2])
    for (const seed of [200, 201, 202, 203]) {
      const level = createLevel(index, seed),
        a = level.animals[0],
        shape = targetFootprint(level.target);
      level.animals = [a];
      const r = animalRadius(a),
        f = shape.forward;
      Object.assign(a, targetWorldPoint(level.target, -shape.halfLength - r - 0.1, 0));
      moveBody(level, a, f.x * (2 * r + 0.3), f.z * (2 * r + 0.3), r);
      assert.ok(containsTarget(level.target, a, r), 'incoming body passes the entrance');
      for (const angle of [0, 0.3, -0.3]) {
        moveBody(level, a, -f.x * 10 + Math.cos(shape.heading) * angle, -f.z * 10 - Math.sin(shape.heading) * angle, r);
        assert.ok(containsTarget(level.target, a, r), 'physical forces and separation cannot reverse the valve');
      }
      const dog = { ...targetWorldPoint(level.target, -shape.halfLength + 1, 0) };
      moveBody(level, dog, -f.x * 4, -f.z * 4, 0.62);
      assert.ok(!containsTarget(level.target, dog), 'Pip can still leave');
    }
});

test('captured mixed livestock remain inside under every control mode and clear room for later arrivals', () => {
  for (const index of [0, 1, 2]) {
    const level = createLevel(index, 203),
      shape = targetFootprint(level.target),
      f = shape.forward;
    const outsideAnimal = structuredClone(level.animals[3]);
    Object.assign(outsideAnimal, { vx: 0, vz: 0, initialStanding: false, nextWanderCheck: 1e9 });
    level.animals = level.animals.slice(0, 3);
    level.animals.forEach((a, i) => {
      a.type = i ? 'cow' : 'sheep';
      a.scale = i === 2 ? 1.25 : 1;
      Object.assign(a, targetWorldPoint(level.target, -shape.halfLength - animalRadius(a) - 0.2 - i * 4, 0), {
        vx: 0,
        vz: 0,
        initialStanding: false,
        nextWanderCheck: 1e9,
      });
    });
    Object.assign(level.dog, { x: level.bounds.minX + 2, z: level.bounds.minZ + 2 });
    const captured = new Set();
    for (let frame = 0; frame < 60 * 60; frame++) {
      for (const a of level.animals) {
        if (!captured.has(a.id)) a.herdCarry = { x: f.x, z: f.z, speed: 1.5, duration: 12, until: level.time + 12 };
      }
      const before = level.animals.map((a) => ({ x: a.x, z: a.z }));
      stepSimulation(level, level.dog, {}, 1 / 60);
      level.animals.forEach((a, i) => {
        if (containsTarget(level.target, a, animalRadius(a))) captured.add(a.id);
        if (captured.has(a.id)) assert.ok(containsTarget(level.target, a, animalRadius(a)), 'no reversal after entry');
        assert.ok(distance(a, before[i]) < 0.1, 'entry and settling never jump');
      });
    }
    assert.equal(captured.size, 3, `${level.target.type} permits successive arrivals`);
    assert.ok(
      level.animals.every((a) => targetLocalPoint(level.target, a).forward > -shape.halfLength + animalRadius(a) + 1),
      'doorway clears',
    );
    for (const a of level.animals)
      for (const b of level.animals)
        if (a !== b)
          assert.ok(
            distance(a, b) > animalRadius(a) + animalRadius(b) + 0.2,
            'uses available room for comfortable gaps',
          );
    const paused = structuredClone(level);
    stepSimulation(level, level.dog, {}, 0);
    assert.deepEqual(level, paused, 'pause freezes containment too');
    level.index = 99; // Enable the drone while preserving each destination's geometry.
    for (const mode of ['carry', 'wander', 'graze', 'held', 'herded', 'bark']) {
      const scene = structuredClone(level);
      const enclosed = scene.animals;
      // Keep an undelivered animal outside so herding/barking inside never finishes the level on frame 0.
      scene.animals = [...enclosed, structuredClone(outsideAnimal)];
      enclosed.forEach((a, i) => {
        const r = animalRadius(a);
        // Place captured livestock just inside the entrance so every outward force immediately challenges the valve.
        Object.assign(a, targetWorldPoint(scene.target, -shape.halfLength + r + 0.15, (i - 1) * 2.1), {
          vx: -f.x * 5,
          vz: -f.z * 5,
        });
        a.herdCarry = { x: -f.x, z: -f.z, speed: 1.5, duration: 12, until: scene.time + 12 };
        if (mode === 'wander') a.wanderHome = targetWorldPoint(scene.target, -shape.halfLength - 5, 0);
        if (mode === 'graze') a.relaxation = 1;
      });
      if (mode === 'herded' || mode === 'bark') {
        // Position Pip deeper inside than the captured animals to drive them straight toward the entrance.
        const deeper = Math.max(...enclosed.map((a) => targetLocalPoint(scene.target, a).forward)) + 2.4;
        Object.assign(scene.dog, targetWorldPoint(scene.target, deeper, 0));
        assert.ok(
          enclosed.every((a) => hasClearPlayerSignal(scene, a, scene.dog)),
          `${mode}: Pip has clear herding signal from behind the captured trio`,
        );
      }
      for (let frame = 0; frame < 120; frame++) {
        stepSimulation(scene, scene.dog, { bark: mode === 'bark' }, 0.05, { drone: mode === 'held' ? 3 : 0 });
        assert.ok(!scene.completed, `${mode} keeps level active while testing containment`);
        if (mode === 'held') assert.equal(scene.companionHerd?.mode, 'hold', 'real drone containment is active');
        for (const a of enclosed)
          assert.ok(containsTarget(scene.target, a, animalRadius(a)), `${mode} cannot release an animal`);
      }
    }
    // Over a wood pen/field fence, Pip's herding/bark signal reaches inside while solid walls block admission.
    if (level.target.type !== 'barn') {
      for (const bark of [false, true]) {
        const fenceScene = createLevel(index, 203),
          fShape = targetFootprint(fenceScene.target);
        const a = fenceScene.animals[0],
          outside = fenceScene.animals[1],
          r = animalRadius(a);
        fenceScene.animals = [a, outside];
        Object.assign(a, targetWorldPoint(fenceScene.target, -fShape.halfLength + r + 0.15, 1.5), {
          vx: 0,
          vz: 0,
          initialStanding: false,
          nextWanderCheck: 1e9,
        });
        Object.assign(outside, { initialStanding: false, nextWanderCheck: 1e9 });
        Object.assign(
          fenceScene.dog,
          targetWorldPoint(fenceScene.target, -fShape.halfLength + r + 2.4, fShape.halfWidth + 0.9),
        );
        assert.ok(canOccupy(fenceScene, fenceScene.dog.x, fenceScene.dog.z, 0.62), 'Pip stands clear behind fence');
        assert.ok(
          targetLocalPoint(fenceScene.target, fenceScene.dog).forward > targetLocalPoint(fenceScene.target, a).forward,
          'Pip drives toward the entrance',
        );
        assert.ok(hasClearPlayerSignal(fenceScene, a, fenceScene.dog), 'Pip signal crosses wood fence');
        assert.equal(hasClearGroundPath(fenceScene, fenceScene.dog, a, 0.15), false, 'fence blocks direct path');
        assert.equal(
          hasClearGroundPath(fenceScene, fenceScene.dog, fShape.entrance, 0.15),
          false,
          'fence blocks doorway path',
        );
        for (let frame = 0; frame < 120; frame++) {
          const before = { x: a.x, z: a.z };
          stepSimulation(fenceScene, fenceScene.dog, { bark }, 0.05);
          assert.ok(!fenceScene.completed, 'level remains active');
          assert.equal(a.saved, false, 'fence-blocked Pip cannot credit delivery');
          assert.ok(
            containsTarget(fenceScene.target, a, r),
            `${fenceScene.target.type} (bark=${bark}): unsaved animal cannot be driven out over fence`,
          );
          assert.ok(distance(a, before) < 0.1, 'no position jump under fence signal');
        }
      }
    }
  }
});

test('destination valve resists positional separation, inward barking, bolting wander, Buddy hold and admits on return', () => {
  for (const index of [0, 1, 2]) {
    const level = createLevel(index, 203),
      shape = targetFootprint(level.target),
      f = shape.forward;
    level.index = 20;
    const trio = level.animals.slice(0, 3);
    level.animals = trio;
    trio.forEach((a, i) => {
      a.type = i ? 'cow' : 'sheep';
      a.scale = i === 2 ? 1.25 : 1;
      const r = animalRadius(a);
      Object.assign(a, targetWorldPoint(level.target, -shape.halfLength + r + 0.02 + i * 0.2, (i - 1) * 0.15), {
        vx: -f.x * 5,
        vz: -f.z * 5,
        pushed: true,
        browseMoving: true,
        initialStanding: false,
        wanderHome: targetWorldPoint(level.target, -shape.halfLength - 8, 0),
        wander: {
          ...targetWorldPoint(level.target, -shape.halfLength - 12, 0),
          until: 20,
          bolting: true,
        },
      });
    });
    Object.assign(level.dog, { x: level.bounds.minX + 2, z: level.bounds.minZ + 2 });
    for (const dt of [1 / 120, 1 / 60, 0.05, 0.2]) {
      for (let frame = 0; frame < 30; frame++) {
        const before = trio.map((a) => ({ x: a.x, z: a.z }));
        stepSimulation(level, level.dog, {}, dt);
        trio.forEach((a, i) => {
          assert.ok(
            containsTarget(level.target, a, animalRadius(a)),
            `${level.target.type} resists separation/bolt at dt=${dt}`,
          );
          assert.ok(distance(a, before[i]) < 0.1, 'no jump during separation');
          assert.ok(!a.pushed && !a.wander && !a.wanderHome && !a.browseMoving, 'capture clears outdoor motion flags');
        });
      }
    }
    // Pip standing deeper inside pushing/barking straight out the entrance cannot eject livestock, yet Pip can walk out.
    const barkScene = createLevel(index, 203),
      bShape = targetFootprint(barkScene.target),
      bf = bShape.forward;
    const targetAnimal = barkScene.animals[0],
      outsideAnimal = barkScene.animals[1],
      tr = animalRadius(targetAnimal);
    barkScene.animals = [targetAnimal, outsideAnimal];
    Object.assign(targetAnimal, targetWorldPoint(barkScene.target, -bShape.halfLength + tr + 0.02, 0), {
      vx: -bf.x * 5,
      vz: -bf.z * 5,
      initialStanding: false,
      nextWanderCheck: 1e9,
    });
    Object.assign(outsideAnimal, { initialStanding: false, nextWanderCheck: 1e9 });
    Object.assign(barkScene.dog, targetWorldPoint(barkScene.target, -bShape.halfLength + tr + 1.8, 0));
    for (let frame = 0; frame < 60; frame++) {
      const before = { x: targetAnimal.x, z: targetAnimal.z };
      stepSimulation(barkScene, barkScene.dog, { bark: true }, 0.05);
      assert.ok(containsTarget(barkScene.target, targetAnimal, tr), 'inward barking cannot push animal out');
      assert.ok(distance(targetAnimal, before) < 0.1, 'no jump under inward bark');
    }
    for (let frame = 0; frame < 40; frame++) {
      stepSimulation(barkScene, barkScene.dog, { x: -bf.x, z: -bf.z }, 0.05);
    }
    assert.ok(!containsTarget(barkScene.target, barkScene.dog), 'Pip walks freely out of the entrance');

    // Buddy holds captured livestock deep inside a destination; returning Pip to the entrance releases Buddy and admits them.
    const buddyScene = createLevel(index === 0 ? 99 : index, 203),
      uShape = targetFootprint(buddyScene.target),
      uf = uShape.forward;
    buddyScene.index = 99;
    buddyScene.animals = buddyScene.animals.slice(0, 3);
    buddyScene.animals.forEach((a, i) => {
      const r = animalRadius(a);
      Object.assign(a, targetWorldPoint(buddyScene.target, uShape.halfLength - r - 1, (i - 1) * 2), {
        vx: 0,
        vz: 0,
        initialStanding: false,
        nextWanderCheck: 1e9,
      });
    });
    Object.assign(buddyScene.dog, { x: buddyScene.bounds.minX + 2, z: buddyScene.bounds.minZ + 2 });
    buddyScene.helpers = [{ type: 'helper', ...targetWorldPoint(buddyScene.target, uShape.halfLength - 4, 0) }];
    for (let frame = 0; frame < 60; frame++) {
      stepSimulation(buddyScene, buddyScene.dog, {}, 0.05, { helper: 3 });
      for (const a of buddyScene.animals) {
        assert.ok(containsTarget(buddyScene.target, a, animalRadius(a)), 'Buddy hold keeps captured animals inside');
        assert.equal(a.saved, false, 'captured animals wait for Pip attendance');
      }
    }
    assert.equal(buddyScene.helpers[0].mode, 'contain', 'Buddy actively holds unattended captured flock');
    const buddyExitProbe = {
      ...buddyScene.helpers[0],
      ...targetWorldPoint(buddyScene.target, -uShape.halfLength + 1, 0),
    };
    moveBody(buddyScene, buddyExitProbe, -uf.x * 4, -uf.z * 4, 0.6);
    assert.ok(!containsTarget(buddyScene.target, buddyExitProbe), 'Buddy can still leave the destination');
    Object.assign(buddyScene.dog, targetWorldPoint(buddyScene.target, -uShape.halfLength - 1.5, 0));
    for (let frame = 0; frame < 20; frame++) stepSimulation(buddyScene, buddyScene.dog, {}, 0.05, { helper: 3 });
    assert.ok(
      buddyScene.animals.every((a) => a.saved),
      `${buddyScene.target.type}: Pip returning to the entrance releases Buddy containment and admits captured animals`,
    );
  }
});

test('full unmodified herds enter every destination type without jamming or escaping', () => {
  for (const [index, seed] of [
    [0, 200],
    [1, 201],
    [2, 202],
  ]) {
    const level = createLevel(index, seed),
      shape = targetFootprint(level.target),
      f = shape.forward;
    assert.equal(level.target.restingPlaces?.length, level.animals.length, 'exercises packed destination layout');
    level.animals.forEach((a, i) => {
      const col = (i % 3) - 1;
      const row = Math.floor(i / 3);
      Object.assign(
        a,
        targetWorldPoint(level.target, -shape.halfLength - animalRadius(a) - 0.35 - row * 2.4, col * 2.4),
        { vx: 0, vz: 0, initialStanding: false, nextWanderCheck: 1e9 },
      );
      assert.ok(
        canOccupy(level, a.x, a.z, animalRadius(a)),
        `${level.target.type}: animal ${i} starts on clear ground`,
      );
    });
    Object.assign(level.dog, { x: level.bounds.minX + 2, z: level.bounds.minZ + 2 });
    const captured = new Set();
    for (let frame = 0; frame < 90 * 60; frame++) {
      for (const a of level.animals) {
        if (!captured.has(a.id)) a.herdCarry = { x: f.x, z: f.z, speed: 1.5, duration: 12, until: level.time + 12 };
      }
      const before = level.animals.map((a) => ({ x: a.x, z: a.z }));
      stepSimulation(level, level.dog, {}, 1 / 60);
      level.animals.forEach((a, i) => {
        if (containsTarget(level.target, a, animalRadius(a))) captured.add(a.id);
        if (captured.has(a.id))
          assert.ok(containsTarget(level.target, a, animalRadius(a)), `${level.target.type}: no escape after entry`);
        assert.ok(distance(a, before[i]) < 0.1, `${level.target.type}: no position jump`);
      });
      if (captured.size === level.animals.length && frame > 1800) break;
    }
    assert.equal(captured.size, level.animals.length, `${level.target.type}: entire full herd enters without jamming`);
    for (let frame = 0; frame < 30 * 60; frame++) stepSimulation(level, level.dog, {}, 1 / 60);
    for (const a of level.animals)
      for (const b of level.animals)
        if (a !== b)
          assert.ok(
            distance(a, b) >= animalRadius(a) + animalRadius(b) - 0.02,
            `${level.target.type}: settled full herd stays spaced without overlap`,
          );
    Object.assign(level.dog, targetWorldPoint(level.target, -shape.halfLength - 1.5, 0));
    stepSimulation(level, level.dog, {}, 1 / 60);
    assert.ok(
      level.animals.every((a) => a.saved),
      `${level.target.type}: Pip arriving at entrance admits full captured herd`,
    );
  }
});

test('livestock hold their distance from resting Pip and respond immediately when the player moves', () => {
  const level = createLevel(0, 201);
  const dog = level.dog;
  const animal = level.animals[0];
  level.animals = [animal];
  Object.assign(animal, { id: 1, x: dog.x + 7.8, z: dog.z, vx: 0, vz: 0 });
  assert.ok(hasClearGroundPath(level, animal, dog, animalRadius(animal)));
  for (let frame = 0; frame < 400; frame++) stepSimulation(level, dog, { allowIdleWander: true }, 0.05);
  assert.ok(distance(animal, dog) >= 7.7, 'resting Pip must not attract livestock');
  const resting = { x: animal.x, z: animal.z };
  for (let frame = 0; frame < 1600; frame++) stepSimulation(level, dog, { allowIdleWander: true }, 0.05);
  assert.ok(distance(animal, resting) < 0.1);
  assert.equal(animal.alert, 0);
  assert.equal(animal.saved, false);
  Object.assign(dog, { x: animal.x - 2, z: animal.z });
  stepSimulation(level, dog, { allowIdleWander: true, x: 0.1 }, 0.05);
  assert.ok(animal.alert > 0 && animal.pushed);
});

test('livestock already crowding an idle dog back out and keep a visible gap', () => {
  const level = createLevel(0, 201);
  const { dog } = level;
  const animal = level.animals[0];
  level.animals = [animal];
  Object.assign(animal, { id: 1, x: dog.x + 1, z: dog.z, vx: 0, vz: 0 });
  for (let frame = 0; frame < 400; frame++) stepSimulation(level, dog, { allowIdleWander: true }, 0.05);
  assert.ok(distance(animal, dog) > 4 && distance(animal, dog) < 5);
  assert.equal(animal.alert, 0);
});

test('livestock keep distance from Pip while retaining social bands around resting Buddy', () => {
  for (const buddy of [false, true]) {
    for (let id = 0; id < 4; id++) {
      // A separate approach for each ID isolates its assigned band from crowd forces.
      const level = createLevel(0, 201);
      const { dog } = level;
      const resting = buddy ? { type: 'helper', x: dog.x + 5, z: dog.z } : dog;
      if (buddy) {
        level.index = 19; // Unlock Buddy in the otherwise flat test meadow.
        level.helpers = [resting];
        level.buddyHerd = { standby: { x: resting.x, z: resting.z } };
      }
      const animal = { ...level.animals[0], id, x: resting.x + 7.5, z: resting.z, vx: 0, vz: 0 };
      assert.ok(hasClearGroundPath(level, animal, resting, animalRadius(animal)));
      level.animals = [animal];
      for (let frame = 0; frame < 360; frame++) {
        stepSimulation(level, dog, { allowIdleWander: true }, 0.05, { helper: buddy ? 1 : 0 });
      }
      const base = 4 + animalRadius(animal);
      const expected = Math.max(
        buddy ? base * 0.82 * [2 / 3, 1, 1, 1 / 3][id] : 7.5,
        0.62 * (buddy ? 0.82 : 1) + animalRadius(animal),
      );
      assert.ok(
        Math.abs(distance(animal, resting) - expected) < 0.025,
        `id ${id}, Buddy ${buddy}: ${distance(animal, resting)}`,
      );
    }
  }
});

test('approach momentum cannot carry livestock across its assigned band edge', () => {
  const level = createLevel(0, 201);
  const { dog } = level;
  const animal = { ...level.animals[0], type: 'cow', scale: 1.25, id: 3 };
  level.animals = [animal];
  const boundary = Math.max((4 + animalRadius(animal)) / 3, 0.62 + animalRadius(animal));
  Object.assign(animal, { x: dog.x + boundary + 0.01, z: dog.z, vx: -3, vz: 0 });
  for (let frame = 0; frame < 90; frame++) {
    stepSimulation(level, dog, { allowIdleWander: true }, 1 / 60);
    assert.ok(distance(animal, dog) >= boundary - 1e-8);
  }
});

test('Pip wanders only after 60 released seconds and yields immediately to the player', () => {
  const level = createLevel(0, 201);
  const dog = level.dog;
  const start = { x: dog.x, z: dog.z };
  const released = { allowIdleWander: true };
  for (let frame = 0; frame < 610; frame++) stepSimulation(level, dog, {}, 0.1);
  assert.equal(distance(start, dog), 0);
  for (let frame = 0; frame < 600; frame++) stepSimulation(level, dog, released, 0.1);
  assert.equal(distance(start, dog), 0);
  stepSimulation(level, dog, released, 0);
  assert.equal(distance(start, dog), 0);
  for (let frame = 0; frame < 750; frame++) {
    const previous = { x: dog.x, z: dog.z };
    stepSimulation(level, dog, released, 0.1);
    assert.ok(distance(previous, dog) <= 0.08 + 1e-8);
    assert.ok(distance(start, dog) <= 3 + 1e-8);
    assert.ok(canOccupy(level, dog.x, dog.z, 0.62));
  }
  assert.ok(distance(start, dog) > 1);
  const heading = dog.heading;
  const previous = { x: dog.x, z: dog.z };
  stepSimulation(level, dog, { ...released, x: Math.sin(heading), z: Math.cos(heading) }, 0.1);
  assert.ok(distance(previous, dog) > 0.8);
  const returned = { x: dog.x, z: dog.z };
  for (let frame = 0; frame < 600; frame++) stepSimulation(level, dog, released, 0.1);
  assert.equal(distance(returned, dog), 0);
  assert.equal(level.animals.filter((animal) => animal.saved).length, 0);
});

test('Pip can stroll near a gate without activating its switch', () => {
  const level = createLevel(19, 200);
  const { dog } = level;
  const gate = level.gates.find((candidate) => candidate.operable);
  const button = gateButtons(gate)[0];
  const angle = (18 * Math.PI) / 15;
  Object.assign(dog, { x: button.x + 2.7 * Math.sin(angle), z: button.z + 2.7 * Math.cos(angle) });
  assert.ok(canOccupy(level, dog.x, dog.z, 0.62));
  const initialOpen = gate.open;
  let traveled = 0;
  for (let frame = 0; frame < 1500; frame++) {
    const previous = { x: dog.x, z: dog.z };
    const result = stepSimulation(level, dog, { allowIdleWander: true }, 0.1);
    assert.ok(result.events.every((event) => event.type !== 'gateToggled'));
    traveled += distance(previous, dog);
  }
  assert.ok(traveled > 1);
  assert.equal(gate.open, initialOpen);
});

test('idle waiting cannot finish the tutorial, but player herding can', () => {
  const idle = createLevel(0);
  for (let i = 0; i < 2400; i++) stepSimulation(idle, idle.dog, {}, 1 / 60);
  assert.equal(idle.animals.filter((a) => a.saved).length, 0);
  const level = createLevel(0),
    start = { ...level.animals[0] };
  let chosen, wanted;
  for (let i = 0; i < 3600 && !level.completed; i++) {
    // The looser flock no longer promises to regroup around its centroid.
    // Collect the furthest robot using normal dog input, at the same 60s limit.
    if (i % 18 === 0 || chosen?.saved) {
      chosen = level.animals
        .filter((a) => !a.saved)
        .sort((a, b) => distance(b, level.target) - distance(a, level.target))[0];
      const aim = destinationApproach(level, chosen),
        dx = aim.x - chosen.x,
        dz = aim.z - chosen.z,
        length = Math.hypot(dx, dz) || 1;
      wanted = { x: chosen.x - (dx / length) * 3.3, z: chosen.z - (dz / length) * 3.3 };
      if (distance(chosen, level.target) < level.target.radius - 0.55)
        wanted = { x: level.target.x, z: level.target.z };
      wanted = navigationTarget(level, level.dog, wanted);
    }
    const x = wanted.x - level.dog.x,
      z = wanted.z - level.dog.z,
      d = Math.max(1, Math.hypot(x, z));
    stepSimulation(level, level.dog, { x: x / d, z: z / d }, 1 / 60);
  }
  assert.equal(level.completed, true);
  assert.ok(distance(level.animals[0], start) > 15);
});

test('curved banks block movement and rotated bridge decks permit it', () => {
  for (const seed of [200, 201, 202, 203]) {
    const level = createLevel(23, seed);
    level.animals = [];
    const river = level.rivers[0],
      bridge = river.bridges[0],
      f = { x: Math.sin(bridge.heading), z: Math.cos(bridge.heading) },
      s = { x: f.z, z: -f.x };
    const dog = { x: bridge.x - f.x * (bridge.length / 2 + 1), z: bridge.z - f.z * (bridge.length / 2 + 1) };
    for (let i = 0; i < 180; i++) stepSimulation(level, dog, { x: f.x, z: f.z }, 1 / 60);
    assert.ok((dog.x - bridge.x) * f.x + (dog.z - bridge.z) * f.z > river.width / 2);
    const blocked = {
      x: bridge.x - f.x * (bridge.length / 2 + 1) + s.x * (bridge.width / 2 + 3),
      z: bridge.z - f.z * (bridge.length / 2 + 1) + s.z * (bridge.width / 2 + 3),
    };
    for (let i = 0; i < 150; i++) stepSimulation(level, blocked, { x: f.x, z: f.z }, 1 / 60);
    assert.ok((blocked.x - bridge.x) * f.x + (blocked.z - bridge.z) * f.z < 0);
    assert.ok(canOccupy(level, blocked.x, blocked.z, 0.62));
  }
});

test('visible destination walls stop bodies while their oriented entrance permits entry', () => {
  for (const seed of [200, 201, 202, 203]) {
    const level = createLevel(23, seed),
      t = level.target,
      extent = t.radius + 1.4,
      f = { x: Math.sin(t.heading), z: Math.cos(t.heading) },
      side = { x: f.z, z: -f.x };
    level.animals = [];
    const blocked = { x: t.x - f.x * (extent + 1) + side.x * 4.5, z: t.z - f.z * (extent + 1) + side.z * 4.5 };
    for (let i = 0; i < 120; i++) stepSimulation(level, blocked, { x: f.x, z: f.z }, 1 / 60);
    assert.ok((blocked.x - t.x) * f.x + (blocked.z - t.z) * f.z < -extent);
    const dog = { x: t.x - f.x * (extent + 1), z: t.z - f.z * (extent + 1) };
    for (let i = 0; i < 240; i++) stepSimulation(level, dog, { x: f.x, z: f.z }, 1 / 60);
    const position = (dog.x - t.x) * f.x + (dog.z - t.z) * f.z;
    assert.ok(position > 0 && position < extent, 'Pip enters through gap and stops at rear wall');
  }
});

test('saved animals roam gently inside rotated goal footprints without changing a finished result', () => {
  for (const [index, seed] of [
    [0, 201],
    [3, 202],
    [23, 203],
    [70, 204],
  ]) {
    const level = createLevel(index, seed),
      shape = targetFootprint(level.target);
    const saved = level.animals[0],
      radius = animalRadius(saved);
    const nearEntrance = targetWorldPoint(level.target, -shape.halfLength + radius + 0.01, 0);
    Object.assign(saved, nearEntrance, { saved: true, vx: 0, vz: 0 });
    level.animals[1].x += 2;
    const unsavedBefore = { ...level.animals[1] },
      dogBefore = { ...level.dog };
    level.completed = true;
    level.result = { saved: 1, total: level.animals.length, score: 16, possibleScore: 80, reason: 'timeout' };
    const resultBefore = JSON.stringify(level.result),
      start = { x: saved.x, z: saved.z };
    stepSavedRoaming(level, 0);
    assert.deepEqual({ x: saved.x, z: saved.z }, start, 'zero dt is a pause');
    for (let i = 0; i < 3000; i++) {
      stepSavedRoaming(level, 0.1);
      assert.ok(containsTarget(level.target, saved, radius), `saved body never escapes at step ${i}, level ${index}`);
    }
    assert.ok(distance(saved, start) > 1, `saved animal mills in the rotated goal for level ${index}`);
    assert.ok(canOccupy(level, saved.x, saved.z, radius), `correct body radius remains clear for level ${index}`);
    assert.ok(containsTarget(level.target, saved, radius), `entire body stays inside for level ${index}`);
    const local = targetLocalPoint(level.target, saved);
    assert.ok(
      local.forward > targetLocalPoint(level.target, start).forward,
      'a newly admitted animal at the entrance moves inward',
    );
    assert.equal(JSON.stringify(level.result), resultBefore, 'the frozen score and result remain unchanged');
    assert.deepEqual(level.animals[1], unsavedBefore, 'unsaved QA positions are preserved');
    assert.deepEqual(level.dog, dogBefore, 'Pip is not moved');
  }
});

test('fenced level edges stop movement even during long frames', () => {
  const level = createLevel(5);
  level.animals = [];
  const dog = { x: level.bounds.minX + 2, z: level.bounds.minZ + 3 };
  for (let i = 0; i < 30; i++) stepSimulation(level, dog, { x: -1 }, 10);
  assert.ok(dog.x > level.bounds.minX + 0.6);
  assert.ok(canOccupy(level, dog.x, dog.z, 0.62));
});

test('rewards are single-award and locked purchases preserve points and saves', () => {
  const level = createLevel(0),
    dog = { ...level.target };
  level.animals.forEach((a) => Object.assign(a, { x: level.target.x, z: level.target.z }));
  const first = stepSimulation(level, dog, {}, 1 / 60);
  assert.equal(first.justCompleted, true);
  assert.equal(first.reward, 80);
  assert.equal(stepSimulation(level, dog, {}, 1 / 60).reward, 0);
  const profile = defaultProfile();
  assert.equal(purchaseUpgrade(profile, 'drone').reason, 'locked');
  assert.equal(applyLevelReward(profile, level), 80);
  assert.equal(applyLevelReward(profile, level), 0);
  assert.equal(purchaseUpgrade(profile, 'speed').ok, true);
  assert.equal(profile.points, 0);
  let data;
  const storage = { setItem: (_k, v) => (data = v), getItem: () => data };
  assert.ok(saveProfile(profile, storage));
  assert.deepEqual(loadProfile(storage), profile);
  assert.equal(loadProfile({ getItem: () => 'broken JSON' }).points, 0);
});

test('the final campaign reward remains within the supported level range', () => {
  const profile = defaultProfile(),
    level = createLevel(99);
  level.completed = true;
  level.animals.forEach((animal) => (animal.saved = true));
  applyLevelReward(profile, level);
  assert.equal(profile.highestLevel, 99);
});

test('blocked storage getters preserve a playable in-memory profile', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('denied');
      },
    });
    assert.deepEqual(loadProfile(), defaultProfile());
    assert.equal(saveProfile(defaultProfile()), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
  assert.deepEqual(
    validateProfile({ points: -100, upgrades: { bogus: true }, completedLevels: [-1, 0, 0] }).completedLevels,
    [0],
  );
});

test('flock size progresses while comparable seeded route journeys grow through later chapters', () => {
  let previous = createLevel(0);
  for (let i = 1; i < 100; i++) {
    const level = createLevel(i);
    assert.ok(level.animals.length >= previous.animals.length);
    assert.ok(level.routes.every((route) => route.length >= distance(level.spawn, level.target) - 0.001));
    assert.ok(level.animals.length <= 65);
    previous = level;
  }
  // Straight-line displacement does not measure a U-shaped journey. Hold the
  // layout seed fixed so changing chapter size is not confused with a random
  // switch to a different topology or a different compass direction.
  for (const seed of [0, 200, 201, 203]) {
    let previousLength = 0,
      kind;
    for (const index of [19, 39, 59, 79, 99]) {
      const level = createLevel(index, seed),
        journey = Math.min(...level.routes.map((route) => route.length));
      if (index >= 39) {
        if (kind) assert.equal(level.layoutKind, kind);
        kind = level.layoutKind;
      }
      assert.ok(journey > previousLength, `seed ${seed}, level ${index + 1}: actual route journey grows`);
      previousLength = journey;
    }
  }
});

test('crowded delivered sheep and cows never leave rotated goal entrances at any step', () => {
  for (const index of [6, 7, 8])
    for (const seed of [200, 201, 202, 203]) {
      const level = createLevel(index, seed),
        shape = targetFootprint(level.target);
      level.animals = level.animals.slice(0, 9);
      level.animals.forEach((animal, i) => {
        animal.type = i % 2 ? 'cow' : 'sheep';
        const radius = animalRadius(animal);
        Object.assign(animal, targetWorldPoint(level.target, -shape.halfLength + radius + 0.005, (i - 4) * 0.35), {
          saved: true,
          vx: 0,
          vz: 0,
        });
        assert.ok(canOccupy(level, animal.x, animal.z, radius), 'entrance fixture is physically valid');
      });
      level.completed = true;
      level.result = { saved: 9, total: 9, score: level.reward, possibleScore: level.reward, reason: 'all-arrived' };
      const result = JSON.stringify(level.result);
      for (let frame = 0; frame < 300; frame++) {
        stepSavedRoaming(level, 0.1);
        for (const animal of level.animals) {
          const radius = animalRadius(animal);
          assert.ok(
            containsTarget(level.target, animal, radius),
            `no escape: level ${index + 1}, seed ${seed}, frame ${frame}`,
          );
          assert.equal(animal.saved, true);
        }
      }
      assert.equal(JSON.stringify(level.result), result);
    }
});
