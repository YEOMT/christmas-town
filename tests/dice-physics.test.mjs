import test from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vec3 } from '../dist/vendor/cannon-es.js';
import {
  createDiceRoll,
  stepDiceRoll,
  readTopFace,
  DICE_FACES,
  DICE_HALF,
} from '../dist/dice-physics.js';
import { BOARD_PATH, boardPoint } from '../dist/party-scene.js';

function settle(seed, count = 1, fps = 60) {
  const roll = createDiceRoll({ seed, count, id: 'test-roll' });
  for (let frame = 0; frame < fps * 35 && !roll.settled; frame++) stepDiceRoll(roll, 1 / fps);
  assert.ok(roll.settled, 'roll must physically settle');
  return roll;
}
test('physical top-face detection shares the exact face map used by the 3D renderer', () => {
  for (const face of DICE_FACES) {
    const q = new Quaternion();
    q.setFromVectors(new Vec3(...face.normal), new Vec3(0, 1, 0));
    const top = readTopFace(q);
    assert.equal(top.value, face.value);
    assert.ok(top.alignment > 0.99999);
  }
  assert.equal(readTopFace(new Quaternion()).value, 1);
});
test('toss starts in the air, contacts the tray, and derives result only after natural rest', () => {
  const roll = createDiceRoll({ seed: 10 });
  assert.ok(roll.bodies[0].position.y > 4);
  assert.deepEqual(roll.values, []);
  assert.ok(roll.bodies[0].angularVelocity.length() > 1);
  for (let i = 0; i < 600 && !roll.settled; i++) stepDiceRoll(roll, 1 / 60);
  assert.ok(roll.hits.length > 0, 'physical collisions occurred');
  assert.ok(roll.elapsed > 1);
  assert.ok(Math.abs(roll.bodies[0].position.y - DICE_HALF) < 0.03);
  assert.equal(roll.total, readTopFace(roll.bodies[0].quaternion).value);
  assert.ok(roll.bodies[0].angularVelocity.length() < 0.17);
});
test('same seed and physical launch settle to identical faces at 10, 30, 60 and 120 fps', () => {
  for (const count of [1, 2])
    for (const seed of [9, 17, 47]) {
      const ref = settle(seed, count, 120);
      for (const fps of [10, 30, 60]) {
        const roll = settle(seed, count, fps);
        assert.deepEqual(roll.values, ref.values);
        assert.equal(roll.elapsed, ref.elapsed);
        roll.bodies.forEach((body, i) =>
          assert.ok(body.position.distanceTo(ref.bodies[i].position) < 1e-10),
        );
      }
    }
});
test('double dice collide independently and total equals their two actual upper faces', () => {
  const roll = settle(18, 2);
  assert.equal(roll.values.length, 2);
  assert.equal(
    roll.total,
    roll.bodies.reduce((sum, body) => sum + readTopFace(body.quaternion).value, 0),
  );
  assert.ok(roll.total >= 2 && roll.total <= 12);
  const before = JSON.stringify(roll.values);
  stepDiceRoll(roll, 100);
  assert.equal(JSON.stringify(roll.values), before, 'settled result cannot mutate');
});
test('an edge-resting die gets a new physical nudge rather than a selected number', () => {
  const roll = createDiceRoll({ seed: 93 });
  const die = roll.bodies[0];
  die.position.set(0, DICE_HALF * Math.sqrt(2), 0);
  die.quaternion.setFromAxisAngle(new Vec3(1, 0, 0), Math.PI / 4);
  die.velocity.setZero();
  die.angularVelocity.setZero();
  die.sleep();
  assert.ok(readTopFace(die.quaternion).alignment < 0.8);
  for (let i = 0; i < 350 && !roll.settled; i++) stepDiceRoll(roll, 0.1);
  assert.ok(roll.rerolls >= 1);
  assert.ok(roll.settled);
  assert.equal(roll.total, readTopFace(die.quaternion).value);
});
test('sampled random launches produce all six faces and remain inside the tray', () => {
  const counts = Array(7).fill(0);
  for (let seed = 1; seed <= 96; seed++) {
    const roll = settle(seed, seed % 2 ? 1 : 2);
    for (const [i, body] of roll.bodies.entries()) {
      counts[roll.values[i]]++;
      assert.ok(Math.abs(body.position.x) < 5.3 && Math.abs(body.position.z) < 3.6);
      assert.ok(Number.isFinite(body.quaternion.w));
    }
  }
  assert.ok(
    counts.slice(1).every((n) => n > 8),
    'no face is excluded by launch or renderer',
  );
});
test('24-space road closes smoothly and interpolates every exact tile and overshoot', () => {
  assert.equal(BOARD_PATH.length, 24);
  for (let i = 0; i < 24; i++) {
    assert.equal(boardPoint(i).x, BOARD_PATH[i].x);
    assert.equal(boardPoint(i).y, BOARD_PATH[i].y);
    const left = boardPoint(i - 1e-6),
      right = boardPoint(i + 1e-6);
    assert.ok(Math.hypot(left.x - right.x, left.y - right.y) < 0.001);
    assert.ok(
      Math.abs(Math.atan2(Math.sin(left.angle - right.angle), Math.cos(left.angle - right.angle))) <
        0.001,
    );
  }
  assert.deepEqual(boardPoint(25), boardPoint(1));
});
