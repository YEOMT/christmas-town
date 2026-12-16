import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAR_STEP,
  STAR_WORLD_LENGTH,
  STAR_FLIGHT_SPEED,
  STAR_MAX_SPEED,
  createStarWorld,
  groundHeight,
  groundSlope,
  launchStar,
  stepStar,
  advanceStarView,
  bestStarDistance,
  objectPosition,
  windmillBlades,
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
    new Set([
      'spring',
      'rock',
      'ice',
      'camel',
      'river',
      'stable',
      'shepherd',
      'tree',
      'bird',
      'bell',
      'windmill',
      'snowman',
      'cannon',
      'updraft',
      'giftpile',
    ]),
  );
  assert.ok(a.objects.at(-1).x > 17000);
  const bird = a.objects.find((o) => o.type === 'bird');
  assert.notDeepEqual(objectPosition(bird, 0), objectPosition(bird, 1));
});

test('fixed-step launch gives the same resting distance at 10, 30, 60 and 120 fps', () => {
  const results = [10, 30, 60, 120].map((fps) =>
    untilStop(launchStar(36, 1), createStarWorld(37), fps),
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

test('1.4x presentation advances the same fixed-step physics without changing launch energy or distance', () => {
  const normal = launchStar(36, 1),
    fast = launchStar(36, 1);
  assert.equal(STAR_FLIGHT_SPEED, 1.4);
  const world = createStarWorld(37);
  for (let i = 0; i < 10; i++) stepStar(fast, world, 0.1, { speed: STAR_FLIGHT_SPEED });
  for (let i = 0; i < 14; i++) stepStar(normal, world, 0.1);
  for (const key of ['time', 'x', 'y', 'vx', 'vy']) assert.equal(fast[key], normal[key], key);
  untilStop(normal, world);
  for (let i = 0; i < 1800 && !fast.stopped; i++)
    stepStar(fast, world, 0.1, { speed: STAR_FLIGHT_SPEED });
  assert.equal(fast.distance, normal.distance);
  assert.equal(fast.time, normal.time);
  for (const fps of [10, 30, 60, 120]) {
    const shot = launchStar(36, 1);
    for (let i = 0; i < 180 * fps && !shot.stopped; i++)
      stepStar(shot, world, 1 / fps, { speed: STAR_FLIGHT_SPEED });
    assert.equal(shot.distance, fast.distance, 'accelerated simulation is frame-rate independent');
  }
});

test('bell rebounds audibly while elastic fir adds one bounded upward impulse', () => {
  const bell = { id: 'bell', type: 'bell', x: 60, y: 18, r: 5.8, phase: 0 };
  const b = launchStar(45, 0.5, { x: 60, y: 26.11 });
  b.vx = 0;
  b.vy = -22;
  stepStar(b, worldWith([bell]), 0.02);
  assert.ok(b.vy > 15);
  assert.ok(b.events.some((e) => e.kind === 'bell' && e.objectId === 'bell'));
  const tree = { id: 'fir', type: 'tree', x: 60, y: 18, r: 9 };
  const t = launchStar(45, 0.5, { x: 60, y: 28.81 });
  t.vx = 0;
  t.vy = -20;
  stepStar(t, worldWith([tree]), 0.02);
  assert.equal(t.boosts, 1);
  assert.ok(t.vx >= 28 && t.vy > 30);
  assert.ok(t.events.some((e) => e.objectType === 'tree'));
});

test('rotating windmill collision uses its visible blade geometry and launches at most once', () => {
  const windmill = { id: 'mill', type: 'windmill', x: 60, y: 24, arm: 15, phase: 0, omega: -1.7 };
  assert.notDeepEqual(windmillBlades(windmill, 0), windmillBlades(windmill, 0.25));
  const b = launchStar(45, 0.5, { x: 69, y: 25.65 });
  b.startX = 15;
  b.vx = 0;
  b.vy = -30;
  stepStar(b, worldWith([windmill]), 0.02);
  assert.equal(b.boosts, 1);
  assert.ok(b.vx >= 34 && b.vy > 29);
  assert.ok(b.events.some((e) => e.objectType === 'windmill' && e.kind === 'boost'));
  untilStop(b, worldWith([windmill]));
  assert.equal(b.boosts, 1);
});

test('snowman and gift piles scatter once, lose momentum, and leave a passable course', () => {
  for (const [type, r] of [
    ['snowman', 6.5],
    ['giftpile', 8.5],
  ]) {
    const o = { id: type, type, x: 60, y: 6.2, r };
    const x = o.x - r - 1.81;
    const b = launchStar(12, 0.4, { x, y: 6.2 });
    b.startX = 15;
    b.vx = 25;
    b.vy = 0;
    const world = worldWith([o]);
    stepStar(b, world, 0.02);
    assert.equal(b.objectStates.get(o.id)?.destroyed, true, type);
    assert.ok(b.vx > 0 && b.vx < 20, 'a breakable object slows the star rather than reversing it');
    assert.equal(b.events.filter((e) => e.kind === 'break').length, 1);
    b.x = x;
    b.y = 6.2;
    b.vx = 25;
    b.vy = 0;
    stepStar(b, world, 0.02);
    assert.ok(b.vx > 24, 'the scattered pile is no longer a solid collider');
    assert.equal(b.events.filter((e) => e.kind === 'break').length, 1);
  }
});

test('cannon captures briefly, follows the barrel, then releases a real forward trajectory', () => {
  const cannon = { id: 'cannon', type: 'cannon', x: 60, y: 5.5, r: 7, angle: 36 };
  const b = launchStar(45, 0.5, { x: 60, y: 14.31 });
  b.startX = 15;
  b.vx = 0;
  b.vy = -20;
  const world = worldWith([cannon]);
  stepStar(b, world, 0.02);
  assert.equal(b.capture?.object.id, cannon.id);
  assert.equal(b.stopped, false);
  stepStar(b, world, 0.25);
  stepStar(b, world, 0.1);
  assert.equal(b.capture, null);
  assert.equal(b.boosts, 1);
  assert.ok(b.x > cannon.x + 8 && b.vx > 70 && b.vy > 50);
  assert.ok(b.objectStates.get(cannon.id).firedAt > 0.3);
  untilStop(b, world);
  assert.equal(b.boosts, 1);
});

test('updraft revives a nearly stopped star, expires, and every sampled trajectory stays bounded', () => {
  const wind = { id: 'wind', type: 'updraft', x: 60, y: 0, width: 40, height: 78 };
  const b = launchStar(45, 0.2, { x: 60, y: 2 });
  b.startX = 15;
  b.vx = 0.1;
  b.vy = 0;
  const world = worldWith([wind]);
  for (let i = 0; i < 12; i++) stepStar(b, world, 0.1);
  assert.equal(b.boosts, 1);
  assert.ok(b.y > 15 && b.vy > 25);
  untilStop(b, world);
  assert.equal(b.boosts, 1);
  for (const seed of [4, 29, 73])
    for (const angle of [16, 36, 58, 76]) {
      const body = launchStar(angle, 1),
        course = createStarWorld(seed);
      for (let i = 0; i < 1600 && !body.stopped; i++) {
        stepStar(body, course, 0.1, { speed: STAR_FLIGHT_SPEED });
        assert.ok(Number.isFinite(body.x + body.y + body.vx + body.vy));
        assert.ok(Math.hypot(body.vx, body.vy) <= STAR_MAX_SPEED + 0.001);
        assert.ok(body.y >= groundHeight(body.x) + body.r - 0.05, 'no terrain tunnelling');
      }
      assert.ok(body.stopped, 'every course eventually settles');
    }
});

test('backward motion does not erase the longest distance', () => {
  const body = launchStar(45, 1);
  body.maxX = body.startX + 576.25;
  body.x = body.startX + 418;
  assert.equal(bestStarDistance(body), 576.25);
});
test('accelerated flight preserves the original collision path and score', () => {
  for (const angle of [19, 42, 64]) {
    const a = launchStar(angle, 1),
      b = launchStar(angle, 1);
    const wa = createStarWorld(37),
      wb = createStarWorld(37);
    for (let i = 0; i < 4000 && !a.stopped; i++) stepStar(a, wa, 0.125);
    for (let i = 0; i < 300 && !b.stopped; i++) advanceStarView(b, wb, 0.1, i * 0.1);
    assert.ok(a.stopped && b.stopped);
    assert.equal(bestStarDistance(a), bestStarDistance(b));
    assert.equal(a.x, b.x);
    assert.equal(a.bounces, b.bounces);
  }
});

test('bad coordinates reject the shot without indexing or awarding an invalid record', async () => {
  const { nearStarObjects } = await import('../dist/star-physics.js'),
    w = createStarWorld();
  assert.deepEqual(nearStarObjects(w, Infinity), []);
  assert.deepEqual(nearStarObjects(w, 2e25), []);
  for (const k of ['vx', 'vy', 'rotation', 'x', 'y', 'spin', 'accumulator'])
    for (const v of [NaN, Infinity, 1e28]) {
      const b = launchStar(35, 1);
      b[k] = v;
      assert.throws(() => advanceStarView(b, w, 0.01, 0), RangeError);
      assert.equal(b.stopped, false);
    }
});
test('gift debris at impact is renderable at all playback rates', async () => {
  const { drawStarCourseObject } = await import('../dist/star-flight.js');
  const { createBethlehemCourse, starDistancePoints } = await import('../dist/star-physics.js');
  const g = new Proxy({}, { get: () => () => {} });
  for (const [seed, a, p] of [
    [37, 38, 0.96],
    [1, 14, 0.7],
    [2026, 14, 1],
  ])
    for (const fps of [10, 30, 60, 120]) {
      const w = createBethlehemCourse(seed),
        b = launchStar(a, p),
        obj = w.objects.find((o) => o.type === 'giftpile');
      for (let i = 0; i < 100 * fps && !b.stopped; i++) advanceStarView(b, w, 1 / fps, i / fps);
      assert.ok(b.objectStates.get(obj.id)?.destroyed && b.stopped);
      drawStarCourseObject(g, obj, 0, 0, 1, b.time, b.objectStates.get(obj.id));
      if (seed === 37) assert.equal(starDistancePoints(b), 9961);
    }
});
