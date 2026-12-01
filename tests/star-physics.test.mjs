import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAR_STEP,
  STAR_WORLD_LENGTH,
  createStarWorld,
  groundHeight,
  groundSlope,
  launchStar,
  stepStar,
  objectPosition,
} from '../dist/star-physics.js';

function worldWith(objects = [], length = STAR_WORLD_LENGTH) {
  const buckets = new Map();
  for (const o of objects) {
    const index = Math.floor(o.x / 160);
    if (!buckets.has(index)) buckets.set(index, []);
    buckets.get(index).push(o);
  }
  return { length, objects, buckets };
}
function untilStop(body, world, fps = 60, limit = 180) {
  for (let i = 0; i < limit * fps && !body.stopped; i++) stepStar(body, world, 1 / fps);
  assert.ok(body.stopped, `shot must settle: x=${body.x}, y=${body.y}, v=${body.vx}/${body.vy}`);
  assert.ok(body.resting >= 1.1, 'a result requires sustained physical rest');
  assert.ok(body.time - body.supportedAt < 0.08, 'a settled star is supported');
  return body;
}

test('seeded wide course is reproducible and contains every physical interaction', () => {
  const a = createStarWorld(37),
    b = createStarWorld(37),
    c = createStarWorld(38);
  assert.deepEqual(a.objects, b.objects);
  assert.notDeepEqual(a.objects, c.objects);
  assert.equal(a.length, 18000);
  assert.deepEqual(
    new Set(a.objects.map((o) => o.type)),
    new Set(['spring', 'rock', 'ice', 'camel', 'river', 'stable', 'shepherd', 'tree', 'bird']),
  );
  assert.ok(a.objects.at(-1).x > 17000);
  const bird = a.objects.find((o) => o.type === 'bird');
  assert.notDeepEqual(objectPosition(bird, 0), objectPosition(bird, 1));
});

test('fixed-step launch gives the same resting distance at 10, 30, 60 and 120 fps', () => {
  const results = [10, 30, 60, 120].map((fps) =>
    untilStop(launchStar(34, 1), createStarWorld(37), fps),
  );
  for (const actual of results.slice(1)) {
    for (const key of ['x', 'y', 'time', 'distance', 'bounces', 'boosts'])
      assert.equal(actual[key], results[0][key], key);
  }
  assert.ok(results[0].distance > 1200, 'careful aiming can earn the mastery distance');
});

test('red-zone overshoot loses launch energy and range without resetting to perfect', () => {
  const perfect = launchStar(45, 1),
    weak = launchStar(45, 0.25),
    over = launchStar(45, 1.22);
  assert.equal(over.overhit, true);
  assert.equal(launchStar(45, 1.04).overhit, false);
  assert.equal(launchStar(45, 1.041).overhit, true);
  assert.ok(Math.hypot(over.vx, over.vy) < Math.hypot(perfect.vx, perfect.vy) * 0.45);
  assert.ok(Math.hypot(weak.vx, weak.vy) < Math.hypot(perfect.vx, perfect.vy));
  const empty = worldWith();
  untilStop(perfect, empty);
  untilStop(over, empty);
  assert.ok(over.distance < perfect.distance * 0.4);
});

test('snow collision reflects against a slope normal and repeated rebounds dissipate energy', () => {
  const x = 430,
    b = launchStar(40, 0.5, { x, y: groundHeight(x) + 1.805 });
  b.vx = 12;
  b.vy = -22;
  const energy = Math.hypot(b.vx, b.vy);
  stepStar(b, worldWith(), STAR_STEP);
  const slope = groundSlope(b.x),
    outward = -b.vx * slope + b.vy;
  assert.ok(outward > 0, 'star leaves sloped snow with outward velocity');
  assert.ok(Math.hypot(b.vx, b.vy) < energy, 'normal restitution dissipates energy');
  const landed = untilStop(b, worldWith());
  assert.ok(landed.bounces >= 2);
  assert.equal(landed.vx, 0);
  assert.equal(landed.vy, 0);
  assert.ok(Math.abs(landed.y - groundHeight(landed.x) - landed.r) < 0.01);
});

test('spring collision boosts only once; water dissipates more energy than ice', () => {
  const spring = { id: 1, type: 'spring', x: 100, y: 1, r: 7 };
  const world = worldWith([spring]);
  const b = launchStar(40, 0.5, { x: 100, y: 9.81 });
  b.vx = 0;
  b.vy = -20;
  stepStar(b, world, 0.02);
  assert.equal(b.boosts, 1);
  assert.ok(b.vy > 40);
  b.time += 1;
  b.x = 100;
  b.y = 9.81;
  b.vx = 0;
  b.vy = -20;
  stepStar(b, world, 0.02);
  assert.equal(b.boosts, 1, 'the same pad cannot generate an infinite boost loop');
  const shoot = (type) => {
    const body = launchStar(12, 0.3, { x: 15, y: 1.805 });
    body.vx = 15;
    body.vy = -8;
    stepStar(body, worldWith([{ id: 2, type, x: 15, y: 0, width: 150 }]), 0.04);
    return body;
  };
  const ice = shoot('ice'),
    water = shoot('river');
  assert.ok(Math.hypot(water.vx, water.vy) < Math.hypot(ice.vx, ice.vy) * 0.8);
  assert.equal(water.surface, 'river');
});

test('stable roof segments deflect a falling star along the visible roof angle', () => {
  const stable = { id: 9, type: 'stable', x: 500, y: groundHeight(500) };
  const normal = Math.hypot(11, 13);
  const b = launchStar(45, 0.5, {
    x: 494 - (11 / normal) * 1.799,
    y: stable.y + 12 + (7 / 13) * 11 + (13 / normal) * 1.799,
  });
  b.startX = 15;
  b.vx = 0;
  b.vy = -20;
  stepStar(b, worldWith([stable]), STAR_STEP);
  assert.ok(b.vx < -10, 'the pitched roof redirects the star to the left');
  assert.ok(b.vy > 0, 'the roof bounces upward');
  assert.ok(b.events.some((e) => e.text.includes('지붕')));
});

test('long-flight headwind and world boundary never stop a star in midair', () => {
  const b = launchStar(45, 1, { x: 15, y: 280 });
  b.time = 109.95;
  stepStar(b, worldWith([], 100), 0.1);
  assert.equal(b.stopped, false);
  for (let i = 0; i < 60; i++) stepStar(b, worldWith([], 100), 1 / 60);
  assert.ok(b.x <= 70, 'soft snow bank retains the star inside the course');
  assert.equal(b.stopped, false);
  untilStop(b, worldWith([], 100));
  assert.ok(Math.abs(b.y - groundHeight(b.x) - b.r) < 0.01);
});

test('sampled shots across angles, powers and layouts settle finitely with distinct scores', () => {
  const distances = new Set();
  for (const seed of [1, 37, 2026])
    for (const angle of [18, 34, 52, 74])
      for (const power of [0.3, 0.7, 1, 1.2]) {
        const b = untilStop(launchStar(angle, power), createStarWorld(seed), 10);
        assert.ok(Number.isFinite(b.distance) && b.distance >= 0);
        assert.ok(b.maxHeight >= 0 && b.maxX <= STAR_WORLD_LENGTH);
        distances.add(Math.round(b.distance));
      }
  assert.ok(distances.size > 15, 'angle, energy and terrain produce meaningful score differences');
});
