import { frameBudget } from '../dist/frame-budget.js';
import { stickVector, heading, orbit } from '../dist/orbit.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('dead zone, proportional stick, normalized diagonals and camera-relative motion', () => {
  assert.deepEqual(stickVector(0.14, 0), { x: 0, y: 0 });
  assert.ok(Math.abs(stickVector(0.57, 0).x - 0.5) < 1e-6);
  for (let n = 0; n < 8; n++) {
    const yaw = (n * Math.PI) / 4;
    const v = stickVector(2 * Math.cos(yaw), 2 * Math.sin(yaw)),
      u = heading(v.x, v.y, yaw);
    assert.ok(Math.abs(u.x - 1) < 1e-6 && Math.abs(u.y) < 1e-6);
  }
  assert.equal(heading(0, -1, Math.PI).y, 1);
  assert.ok(Math.hypot(...Object.values(heading(1, 1, 0))) <= 1);
});
test('outdoors turns continuously while rooms constrain the view', () => {
  for (const [area, deg] of [
    ['plaza', 0],
    ['church', 30],
    ['cafe', 22],
  ]) {
    const p = { yaw: 0, tilt: 0 };
    orbit(area, p, -2300, 400);
    if (deg) assert.ok(Math.abs((p.yaw * 180) / Math.PI - deg) < 0.001);
    else assert.ok(p.yaw > Math.PI * 4);
    assert.ok(p.tilt < 20);
  }
});

test('WebGL scaling resists transient stalls, recovers and resets on orientation change', () => {
  const scale = frameBudget();
  const run = (fps, count, w = 1366, h = 768) => {
    let v;
    for (let i = 0; i < count; i++) v = scale(1 / fps, w, h);
    return v;
  };
  assert.equal(run(2, 80), 1);
  assert.equal(run(40, 35), 1);
  assert.equal(run(40, 73), 0.84);
  assert.equal(run(24, 144), 0.68);
  assert.equal(run(60, 9 * 36), 0.76);
  assert.equal(run(36, 150, 390, 844), 1);
});
