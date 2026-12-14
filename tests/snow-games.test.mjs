import test from 'node:test';
import { strict as assert } from 'node:assert';
import { createSlalom } from '../dist/snow-ski.js';
import { createAlley, standing, pinsScore } from '../dist/snow-bowling.js';
import { reactionTrial } from '../dist/snow-games.js';

function ride(seed, hz, control = () => false) {
  const m = createSlalom(seed);
  let recovered = false;
  for (let i = 0; i < hz * 40; i++) {
    if (control(m, i)) m.tap();
    m.step(1 / hz);
    if (m.crashes && m.slow <= 0 && Math.abs(m.x) < 8) recovered = true;
  }
  assert.ok(m.done);
  return [m.gates, m.crashes, m.score, Math.round(m.z * 100), recovered];
}
test('slalom replays 30/60/120Hz with a safe recovery and a meaningful skill gap', () => {
  const replay = (hz) => ride(14, hz, (_, i) => i % (hz * 2) === 0);
  assert.deepEqual(replay(30), replay(60));
  assert.deepEqual(replay(60), replay(120));
  const idle = ride(1, 60),
    spam = ride(1, 60, (_, i) => i % 5 === 0),
    careful = ride(1, 60, (m) => m.x * m.dir > 5);
  assert.ok(idle[1] > 0 && idle[4]);
  assert.ok(careful[0] > idle[0] && careful[2] > spam[2] + 400);
  for (const seed of [1, 2, 3, 4, 5]) {
    let z = 12;
    const guided = ride(seed, 60, (m) => {
      if (m.z < z) return false;
      z += 26;
      return true;
    });
    assert.deepEqual(guided.slice(0, 2), [25, 0]);
    assert.ok(guided[2] >= 2000);
  }
  const first = createSlalom(0, true);
  first.step(0.5);
  first.tap();
  first.step(0.05);
  assert.ok(first.lean > 0);
  first.step(0.2);
  assert.ok(first.lean < 0);
  first.step(16);
  assert.ok(first.done);
});
function throwBall(m, x, p, hz = 60) {
  assert.ok(m.launch(x, p));
  assert.equal(m.launch(x, p), false);
  let i = 0;
  while (m.rolling) {
    m.step(1 / hz);
    assert.ok(++i <= hz * 5.3);
  }
  return m.last.count;
}
test('real pin contacts, gutter, split, one standing, spare, strikes and fast-ball settlement', () => {
  const sweep = (hz) => {
    const m = createAlley();
    const split = throwBall(m, 0, 0.8, hz);
    const left = m.pins.map((p) => p.position.x);
    assert.ok(left.some((x) => x < 0) && left.some((x) => x > 0));
    assert.ok(m.pins.every(standing));
    const second = throwBall(m, 0.2, 0.87, hz);
    const fast = throwBall(m, 0, 1, hz);
    assert.ok(fast > 0 && fast < 10);
    const last = throwBall(m, 2.4, 1, hz);
    assert.equal(last, 0);
    assert.ok(m.last.gutter);
    assert.equal(m.score, pinsScore(m.frames));
    return [split, second, fast, last];
  };
  assert.deepEqual(sweep(30), sweep(60));
  assert.deepEqual(sweep(60), sweep(120));
  const m = createAlley();
  assert.equal(throwBall(m, 0.5, 0.8), 9);
  const p = m.pins[0];
  p.quaternion.setFromAxisAngle({ x: 1, y: 0, z: 0 }, 0.14);
  assert.ok(standing(p));
  p.quaternion.set(0, 0, 0, 1);
  assert.equal(throwBall(m, (p.position.x * 10) / p.position.z, 0.8), 1);
  assert.equal(m.score, 11);
  assert.equal(m.last.bonus, '스페어');
  const s = createAlley();
  assert.equal(throwBall(s, 0.4, 0.8), 10);
  assert.equal(throwBall(s, 0.4, 0.8), 10);
  assert.equal(s.score, 24);
  assert.ok(s.done);
  assert.equal(s.launch(0.4, 0.8), false);
});
test('bowling does not cut off a throw at the deadline', () => {
  const m = createAlley();
  m.launch(0.4, 0.8);
  m.step(0.1);
  m.end();
  assert.equal(m.done, false);
  m.step(6);
  assert.ok(m.done);
  assert.equal(m.score, 12);
});
test('one reaction exposure uses monotonic display time and locks on first input', () => {
  const early = reactionTrial(2000);
  assert.equal(early.strike(2003).status, 'early');
  early.show(2020, 2020);
  assert.equal(early.strike(2200).status, 'early');
  const m = reactionTrial(3000);
  m.show(45011, 2999);
  assert.ok(!m.visible);
  m.show(45031, 3019);
  m.show(45111, 3099);
  assert.equal(m.strike(45281).rawScore, 250);
  assert.equal(m.strike(45351).rawScore, 250);
  assert.equal(m.invalidate().rawScore, 250);
  const late = reactionTrial(2000);
  late.show(5000, 2077);
  assert.equal(late.strike(6500).status, 'miss');
  assert.equal(reactionTrial(2100).invalidate().status, 'technical');
});
