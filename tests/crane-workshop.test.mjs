import test from 'node:test';
import assert from 'node:assert/strict';
import { createCraneModel, GIFT_NAMES, GIFT_SCALE } from '../dist/party-crane-model.js';
import { craneAim, craneProjection } from '../dist/party-crane.js';

test('the claw machine has a physical pile of toys, packages and rolling sweets', () => {
  const m = createCraneModel(37);
  const count = kinds => m.objects.filter(o => kinds.includes(o.spec.kind)).length;
  assert.equal(count(Object.keys(GIFT_NAMES)), 3);
  assert.ok(count(['bear', 'rabbit', 'penguin']) >= 6);
  assert.ok(count(['candy', 'mint', 'lemon']) >= 8);
  assert.equal(m.objects.length, 38);
  assert.ok(m.objects.filter(o => o.body.position.y > .7).length >= 4);
  assert.ok(m.objects.every(o => o.body.mass > 0 && m.world.bodies.includes(o.body)));
  assert.equal(new Set(m.objects.map(o => o.body)).size, m.objects.length);
  assert.equal(m.items.size, 0);
  assert.equal(m.total, 60);
});

test('all three smaller gifts use reduced collision radii and heights while the sweets keep their size', () => {
  const m = createCraneModel(37);
  assert.equal(GIFT_SCALE, .82);
  for (const id of Object.keys(GIFT_NAMES)) {
    const { body, spec } = m.objects.find(o => o.id === id);
    for (const [i, shape] of body.shapes.entries()) {
      const [lo, bottom] = spec.rings[i];
      const [hi, top] = spec.rings[i + 1];
      assert.equal(shape.radiusTop, top * GIFT_SCALE);
      assert.equal(shape.radiusBottom, bottom * GIFT_SCALE);
      assert.equal(shape.height, (hi - lo) * GIFT_SCALE);
      assert.equal(body.shapeOffsets[i].y, (hi + lo) * GIFT_SCALE / 2);
    }
  }
  assert.equal(m.objects.find(o => o.id === 'candy').body.shapes[0].radius, .213);
});

test('one tap aims at the touched part of the object and preserves errors near its edge', () => {
  const m = createCraneModel(8);
  for (const id of Object.keys(GIFT_NAMES)) {
    const item = m.objects.find(o => o.id === id);
    const p = item.body.position;
    const [x, y] = craneProjection(p.x, p.y, p.z);
    const middle = craneAim(m, { x, y }, 49);
    assert.equal(middle.obj, item);
    assert.equal(middle.x, p.x);
    assert.equal(middle.z, p.z);
    const edge = craneAim(m, { x: x + 24, y: y + 2 }, 49);
    assert.equal(edge.obj, item);
    assert.ok(edge.x > p.x + .19);
    assert.ok(edge.z > p.z);
  }
  assert.equal(craneAim(m, { x: 0, y: 0 }, 49), undefined);
});

test('off-centre grips open during transport while the same centred grip holds', () => {
  const opening = offset => {
    const m = createCraneModel(8);
    const p = m.objects.find(o => o.id === 'gold').body.position;
    m.aim(p.x + offset, p.z);
    m.step(.25);
    m.step(.25);
    m.step(.25);
    assert.equal(m.goal, null);
    assert.ok(m.drop());
    // Advance exactly one solver tick to observe the start of transport.
    while (m.phase !== 'carry' && !m.finished) m.step(.01);
    assert.equal(m.claw.opening, 0);
    for (const links of m.geometry) {
      const tip = links.at(-1);
      // Even fully closed, each tip must clear the old 0.253-unit stop.
      assert.ok(Math.hypot(tip.x - m.claw.x, tip.z - m.claw.z) > .27);
    }
    m.step(.24);
    assert.equal(m.phase, 'carry');
    assert.equal(m.items.size, 0);
    return m.claw.opening;
  };
  assert.equal(opening(0), 0);
  assert.ok(opening(.26) > .1);
});
