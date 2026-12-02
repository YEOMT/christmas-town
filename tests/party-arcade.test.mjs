import assert from 'node:assert/strict';
import test from 'node:test';
import { CHUTE, createCraneModel } from '../dist/party-crane-model.js';
import { createGalleryModel, galleryScreen } from '../dist/party-gallery.js';
import { createSneakModel } from '../dist/party-sneak.js';

function advance(m, seconds, each = () => {}) {
  const dt = 1 / 60;
  for (let i = 0; i < Math.ceil(seconds / dt); i++) {
    m.step(dt);
    each();
  }
}
function holdOver(m, obj, offset = 0) {
  const p = obj.body.position;
  m.aim(p.x + offset, p.z);
  advance(m, 2.5);
  assert.equal(m.drop(), true);
  assert.equal(m.drop(), false, 'only one drop command per cycle');
}
test('all three dissimilarly shaped rigid prizes are lifted by actual contacts and fall down the chute within sixty seconds', () => {
  const m = createCraneModel(8);
  assert.equal(m.joints.length, 3);
  assert.equal(m.world.constraints.length, 0);
  for (const id of ['gold', 'incense', 'myrrh']) {
    const o = m.objects.find((it) => it.id === id);
    holdOver(m, o);
    let top = 0,
      carryHeight = 0;
    advance(m, 7, () => {
      top = Math.max(top, o.body.position.y);
      if (m.phase === 'carry') carryHeight = Math.max(carryHeight, o.body.position.y);
    });
    assert.ok(top > 1.55 && carryHeight > 1.55, 'lifted and transported ' + id);
    assert.ok(o.delivered);
    assert.ok(o.body.position.y < -0.64);
    assert.ok(m.items.has(id));
  }
  assert.ok(m.finished);
  assert.ok(m.contacts > 30);
  assert.ok(m.elapsed < 60);
  assert.deepEqual([...m.items], ['gold', 'incense', 'myrrh']);
});
test('an off-centre capture tilts, lifts and slips back onto the tray without a prize', () => {
  const m = createCraneModel(7),
    o = m.objects.find((p) => p.id === 'incense');
  holdOver(m, o, 0.43);
  let top = 0,
    tilt = 0;
  advance(m, 7, () => {
    top = Math.max(top, o.body.position.y);
    tilt = Math.max(tilt, Math.hypot(o.body.quaternion.x, o.body.quaternion.z));
  });
  assert.ok(top > 1.2);
  assert.ok(tilt > 0.35);
  assert.equal(o.delivered, false);
  assert.ok(o.body.position.y < 0.8);
  assert.equal(m.items.size, 0);
});
test('empty drop and hover above delivery chute never award an item', () => {
  const m = createCraneModel(8),
    o = m.objects.find((p) => p.id === 'gold');
  m.aim(CHUTE.x, CHUTE.z);
  advance(m, 2);
  m.drop();
  advance(m, 6);
  assert.equal(m.deliveries.length, 0);
  o.body.position.set(CHUTE.x, 1.9, CHUTE.z);
  o.body.wakeUp();
  advance(m, 0.1);
  assert.equal(o.delivered, false);
  advance(m, 1);
  assert.ok(o.delivered);
  m.elapsed = 59.999;
  m.step(0.04);
  assert.ok(m.finished);
  assert.equal(m.items.size, 1);
});
function target(kind, mode = false, lane = 2) {
  const m = createGalleryModel(97, mode);
  m.targets = [];
  const a = m.spawn(kind, lane, 400);
  a.phase = 0;
  a.born = -0.34;
  a.speed = 0;
  a.travel = 0;
  return { m, a };
}
const shootAt = (m, a) => {
  const p = galleryScreen(m.pose(a));
  assert.ok(m.shoot(p.x, p.y));
};
test('a direct throw earns nothing until its airborne trajectory reaches the target plane', () => {
  const { m, a } = target('normal');
  shootAt(m, a);
  assert.equal(m.score, 0);
  assert.equal(m.balls.length, 1);
  advance(m, 0.1);
  assert.equal(m.score, 0);
  assert.equal(a.fallAt, null);
  advance(m, 0.19);
  assert.ok(m.score > 160, 'bullseye bonus');
  assert.ok(a.fallAt != null);
  assert.equal(m.best, 1);
  const miss = target('normal');
  miss.m.shoot(110, 278);
  advance(miss.m, 0.64);
  assert.equal(miss.m.score, 0);
  assert.equal(miss.m.hits, 0);
});
test('ice cracks before its second hit, and protected front targets intercept a shot', () => {
  const { m, a } = target('ice');
  shootAt(m, a);
  advance(m, 0.3);
  assert.equal(a.hp, 1);
  assert.equal(a.fallAt, null);
  assert.equal(m.combo, 0);
  shootAt(m, a);
  advance(m, 0.3);
  assert.equal(a.hp, 0);
  assert.equal(m.combo, 1);
  const safe = target('safe');
  safe.m.score = 500;
  safe.m.combo = 3;
  shootAt(safe.m, safe.a);
  advance(safe.m, 0.29);
  assert.equal(safe.m.score, 280);
  assert.equal(safe.m.combo, 0);
  assert.equal(safe.m.protectedHits, 1);
});
test('edge-on/rear rotating target rejects a throw; easier event targets have a larger collision face', () => {
  const { m, a } = target('turn');
  a.phase = Math.PI - 0.4;
  shootAt(m, a);
  advance(m, 0.32);
  assert.equal(a.fallAt, null);
  const easy = target('small', true);
  assert.ok(easy.a.r > target('small').a.r);
});
test('a shared seed keeps subsequent target appearance, position and speed identical even after hits', () => {
  const one = target('normal'),
    two = target('normal');
  shootAt(one.m, one.a);
  advance(one.m, 4.2);
  advance(two.m, 4.2);
  const future = (m) =>
    m.targets
      .filter((a) => a.id > one.a.id)
      .map((a) => [a.id, a.kind, a.lane, a.born, a.home, a.speed, a.phase]);
  assert.deepEqual(future(one.m), future(two.m));
});
test('escape movement requires continuous hold, releasing stops immediately, cover protects and detection costs a short retreat', () => {
  const m = createSneakModel(32);
  m.setHeld(true);
  advance(m, 0.5);
  assert.ok(m.x > 3 && m.x < 4);
  m.setHeld(false);
  const stopped = m.x;
  advance(m, 0.5);
  assert.equal(m.x, stopped);
  while (m.phase !== 'look' || m.watch < 0.84) m.step(0.02);
  m.x = 17;
  m.setHeld(true);
  advance(m, 0.15);
  assert.equal(m.caught, 0);
  assert.ok(m.x > 17 && m.covered);
  m.x = 29;
  m.step(0.016);
  m.setHeld(false);
  advance(m, 0.69);
  assert.equal(m.caught, 1);
  assert.ok(m.x > 23 && m.x < 26);
});
test('natural guard feints appear and a player who observes the guard can reach Egypt', () => {
  const m = createSneakModel(5),
    seen = new Set();
  for (let i = 0; i < 1800 && !m.finished; i++) {
    seen.add(m.phase);
    m.setHeld(m.phase === 'away' || m.phase === 'feint' || m.covered);
    m.step(0.05);
  }
  assert.ok(seen.has('prepare') && seen.has('look') && seen.has('feint'));
  assert.ok(m.finished);
  assert.equal(m.caught, 0);
  assert.equal(m.x, m.length);
});
