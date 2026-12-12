import assert from 'node:assert/strict';
import test from 'node:test';
import { CHUTE, createCraneModel } from '../dist/party-crane-model.js';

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

import { raceCourse, jumpHeight, judgeJump, JUMP_HEIGHT } from '../dist/camel-physics.js';
import { GAMES, courseSeed } from '../dist/games.js';

test('only the four festival games are registered in display order', () => {
  assert.deepEqual(
    GAMES.map(({ id, title }) => [id, title]),
    [
      ['starlight', '별빛 날리기'],
      ['race', '낙타 레이스'],
      ['tower', '선물탑 쌓기'],
      ['gifts', '예물 뽑기'],
    ],
  );
  assert.equal(
    courseSeed('starlight', 'challenge', 'r1', 77),
    courseSeed('starlight', 'official', 'r2', 55),
  );
  assert.notEqual(
    courseSeed('starlight', 'practice', null, 29),
    courseSeed('starlight', 'practice', null, 34),
  );
});
test('all race obstacles are reachable and use the same trajectory as the artwork', () => {
  for (let seed = 0; seed < 7; seed++) {
    const course = raceCourse(seed);
    assert.equal(course.length, 18);
    let landed = 0;
    for (const w of course) {
      assert.ok(w.start + w.centre - w.wide > landed);
      assert.ok(w.impact + w.half / w.speed < w.duration);
      assert.ok(w.great > 0 && w.great < w.wide);
      assert.equal(jumpHeight(w.jump / 2, w.jump), JUMP_HEIGHT);
      assert.equal(judgeJump(w, null), 'miss');
      assert.equal(judgeJump(w, w.centre), 'perfect');
      for (const sign of [-1, 1]) {
        assert.equal(judgeJump(w, w.centre + sign * w.wide * 0.99), 'good');
        assert.equal(judgeJump(w, w.centre + sign * w.wide * 1.01), 'miss');
      }
      landed = w.start + w.centre + w.wide + w.jump;
    }
  }
});
