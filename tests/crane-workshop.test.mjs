import { align } from './crane-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCraneModel, GIFT_NAMES, GIFT_SCALE } from '../dist/party-crane-model.js';
import { craneLayout } from '../dist/party-crane-model.js';

test('the claw machine has a physical pile of toys, packages and rolling sweets', () => {
  const m = createCraneModel(37);
  const count = (kinds) => m.objects.filter((o) => kinds.includes(o.spec.kind)).length;
  assert.equal(count(Object.keys(GIFT_NAMES)), 3);
  assert.equal(count(['bear', 'cat', 'deer', 'sheep', 'snowman', 'rabbit', 'penguin']), 17);
  assert.ok(count(['candy', 'mint', 'lemon']) >= 8);
  assert.equal(m.objects.length, 45);
  assert.ok(m.objects.filter((o) => o.body.position.y > 0.7).length >= 4);
  assert.ok(m.objects.every((o) => o.body.mass > 0 && m.world.bodies.includes(o.body)));
  assert.equal(new Set(m.objects.map((o) => o.body)).size, m.objects.length);
  assert.equal(m.items.size, 0);
  assert.equal(m.total, 60);
});

test('all three smaller gifts use reduced collision radii and heights while the sweets keep their size', () => {
  const m = createCraneModel(37);
  assert.equal(GIFT_SCALE, 0.82);
  for (const id of Object.keys(GIFT_NAMES)) {
    const { body, spec } = m.objects.find((o) => o.id === id);
    for (const [i, shape] of body.shapes.entries()) {
      const [lo, bottom] = spec.rings[i];
      const [hi, top] = spec.rings[i + 1];
      assert.equal(shape.radiusTop, top * GIFT_SCALE);
      assert.equal(shape.radiusBottom, bottom * GIFT_SCALE);
      assert.equal(shape.height, (hi - lo) * GIFT_SCALE);
      assert.equal(body.shapeOffsets[i].y, ((hi + lo) * GIFT_SCALE) / 2);
    }
  }
  assert.equal(m.objects.find((o) => o.id === 'candy').body.shapes[0].radius, 0.213);
});

test('a round uses a reproducible tray, manual steering and a locked final drop', () => {
  assert.deepEqual(craneLayout(125738), craneLayout(125738));
  assert.notDeepEqual(craneLayout(512), craneLayout(125738));
  const a = createCraneModel(2),
    b = createCraneModel(2);
  assert.deepEqual(
    a.objects.map((o) => o.body.position),
    b.objects.map((o) => o.body.position),
  );
  a.move(1, 0);
  b.move(1, 0);
  a.step(0.2);
  for (let i = 0; i < 20; i++) b.step(0.01);
  assert.equal(a.claw.x, b.claw.x);
  a.elapsed = 59.99;
  assert.ok(a.drop());
  a.step(0.2);
  assert.ok(!a.finished);
  assert.equal(a.drop(), false);
  a.move(-1, 1);
  assert.equal(a.motion.x, 0);
  while (!a.finished) a.step(0.25);
  assert.equal(a.tries, 1);
});

test('off-centre grips open during transport while the same centred grip holds', () => {
  const opening = (offset) => {
    const m = createCraneModel(8);
    const p = m.objects.find((o) => o.id === 'gold').body.position;
    align(m, p.x + offset, p.z);
    assert.ok(Math.abs(m.claw.x - p.x - offset) < 0.01);
    assert.ok(m.drop());
    // Advance exactly one solver tick to observe the start of transport.
    while (m.phase !== 'carry' && !m.finished) m.step(0.01);
    assert.equal(m.claw.opening, 0);
    for (const links of m.geometry) {
      const tip = links.at(-1);
      // Even fully closed, each tip must clear the old 0.253-unit stop.
      assert.ok(Math.hypot(tip.x - m.claw.x, tip.z - m.claw.z) > 0.27);
    }
    m.step(0.24);
    assert.equal(m.phase, 'carry');
    assert.equal(m.items.size, 0);
    return m.claw.opening;
  };
  assert.equal(opening(0), 0);
  assert.ok(opening(0.26) > 0.1);
});
