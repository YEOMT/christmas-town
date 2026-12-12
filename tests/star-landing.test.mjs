import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAR_FINISH_METRES,
  STAR_START_X,
  advanceStarView,
  bestStarDistance,
  createBethlehemCourse,
  groundHeight,
  launchStar,
  starDistancePoints,
} from '../dist/star-physics.js';

function shoot(angle, power = 1, fps = 30, seed = 37) {
  const world = createBethlehemCourse(seed);
  const star = launchStar(angle, power);
  const arrivals = new Set();
  for (let frame = 0; frame < 90 * fps && !star.stopped; frame++) {
    advanceStarView(star, world, 1 / fps, (frame + 1) / fps);
    assert.ok(star.x >= star.startX && star.x <= world.finishX);
    assert.equal(starDistancePoints(star), Math.round((star.x - star.startX) * 10));
    for (const event of star.events) if (event.kind === 'arrival') arrivals.add(event.id);
  }
  assert.equal(star.stopped, true);
  assert.ok(star.resting >= 1.1 && star.time - star.supportedAt < 0.08);
  assert.equal(arrivals.size, Number(star.arrived));
  return star;
}

test('rebound before landing reduces the record, including a bounce all the way back to the start', () => {
  const star = shoot(34);
  assert.ok(bestStarDistance(star) > 1300);
  assert.equal(starDistancePoints(star), 6434);
  assert.equal(star.arrived, false);
  const start = shoot(42);
  assert.ok(bestStarDistance(start) > 600);
  assert.equal(starDistancePoints(start), 0);
  assert.equal(start.arrived, false);
});

test('the farthest point is a reachable landing in the snow for a range of power timings', () => {
  const world = createBethlehemCourse();
  assert.equal(world.finishX, STAR_START_X + STAR_FINISH_METRES);
  assert.ok(world.objects.every((o) => o.x < world.finishX - 80));
  assert.equal(new Set(world.objects.map((o) => o.type)).size, 15);
  for (const fps of [10, 30, 60, 120]) {
    for (const power of [1, 1.023, 1.04]) {
      const star = shoot(41, power, fps);
      assert.equal(star.arrived, true);
      assert.equal(star.x, world.finishX);
      assert.equal(star.maxX, world.finishX);
      assert.equal(starDistancePoints(star), STAR_FINISH_METRES * 10);
      assert.ok(Math.abs(star.y - groundHeight(star.x) - star.r) < 0.01);
      assert.equal(Math.hypot(star.vx, star.vy), 0);
    }
  }
});

test('practice courses also end within the map and never award a goal during flight', () => {
  for (const seed of [1, 37, 2026])
    for (const angle of [12, 28, 41, 57, 78]) {
      for (const power of [0.28, 0.92, 1, 1.21]) {
        const star = shoot(angle, power, 10, seed);
        assert.equal(star.arrived, star.x === STAR_START_X + STAR_FINISH_METRES);
      }
    }
});
