import {
  Body,
  Box,
  Cylinder,
  Sphere,
  Vec3,
  World,
  Material,
  ContactMaterial,
} from './vendor/cannon-es.js';

const v = (x, y, z) => new Vec3(x, y, z);
const UP = v(0, 1, 0);
const dt = 1 / 180;
export const deck = 10,
  lane = 2.04,
  radius = 0.365,
  pinBase = 0.405;
export function standing(pin) {
  const p = pin.position;
  return (
    Math.abs(p.x) < lane + 0.03 &&
    p.z > -0.5 &&
    p.z < 14.8 &&
    p.y > 0.3 &&
    pin.quaternion.vmult(UP).y > 0.73
  );
}
export function pinsScore(throws) {
  return throws.reduce(
    (total, frame) =>
      total +
      frame.reduce((sum, n) => sum + n, 0) +
      (frame[0] === 10 ? 2 : frame[0] + frame[1] === 10 ? 1 : 0),
    0,
  );
}
export function createAlley({ practice = false, hit = () => {} } = {}) {
  const world = new World({ gravity: v(0, -9.81, 0), allowSleep: true });
  world.solver.iterations = 12;
  const wood = new Material('lane'),
    ivory = new Material('pin'),
    marble = new Material('ball');
  for (const [a, b, friction, restitution] of [
    [wood, ivory, 0.28, 0.09],
    [wood, marble, 0.18, 0.12],
    [ivory, marble, 0.18, 0.36],
    [ivory, ivory, 0.27, 0.54],
  ])
    world.addContactMaterial(new ContactMaterial(a, b, { friction, restitution }));
  const floor = new Body({
    shape: new Box(v(lane, 0.1, 7.9)),
    position: v(0, -0.1, 6.95),
    material: wood,
  });
  world.addBody(floor);
  const rack = () => {
    const pins = [];
    for (let row = 0; row < 4; row++)
      for (let i = 0; i <= row; i++) {
        const pin = new Body({
          mass: 1,
          material: ivory,
          position: v((i - row / 2) * 0.705, pinBase, deck + row * 0.62),
          angularDamping: 0.22,
          linearDamping: 0.09,
          sleepSpeedLimit: 0.07,
          sleepTimeLimit: 0.32,
        });
        pin.addShape(new Cylinder(0.192, 0.116, 0.295, 10), v(0, -pinBase + 0.1475, 0));
        pin.addShape(new Sphere(0.196), v(0, -0.071, 0));
        pin.addShape(new Cylinder(0.082, 0.181, 0.343, 10), v(0, 0.174, 0));
        pin.addShape(new Sphere(0.09), v(0, 0.383, 0));
        pin.addShape(new Sphere(0.119), v(0, 0.555, 0));
        pin.addEventListener('collide', ({ contact, body }) => {
          if (body !== floor) {
            const force = Math.abs(contact.getImpactVelocityAlongNormal());
            if (force > 0.65) hit(force);
          }
        });
        world.addBody(pin);
        pin.sleep();
        pins.push(pin);
      }
    return pins;
  };
  let elapsed = 0,
    settled = 0,
    carry = 0;
  const m = {
    pins: rack(),
    frames: [[]],
    ball: null,
    done: false,
    expired: false,
    rolling: false,
    gutter: false,
    score: 0,
    last: null,
  };
  m.launch = (x, power) => {
    if (m.rolling || m.expired || m.done) return false;
    const speed = 6.2 + Math.max(0, Math.min(1, power)) * 6.8;
    const ball = new Body({
      mass: 4.15,
      material: marble,
      shape: new Sphere(radius),
      position: v(0, radius, 0),
      linearDamping: 0.075,
      angularDamping: 0.08,
    });
    ball.velocity.set((Math.max(-2.45, Math.min(2.45, x)) * speed) / deck, 0, speed);
    ball.angularVelocity.set(speed / radius, 0, -ball.velocity.x / radius);
    world.addBody(ball);
    Object.assign(m, { ball, rolling: true, gutter: false, last: null });
    elapsed = settled = carry = 0;
    return true;
  };
  function resolve() {
    const before = m.pins.length;
    m.pins = m.pins.filter((pin) => {
      if (standing(pin)) return true;
      world.removeBody(pin);
      return false;
    });
    if (m.ball) world.removeBody(m.ball);
    m.rolling = false;
    m.ball = null;
    const result = m.frames.at(-1),
      count = before - m.pins.length;
    result.push(count);
    m.score = pinsScore(m.frames);
    m.last = {
      count,
      gutter: m.gutter && count === 0,
      bonus: count === 10 && result.length === 1 ? '스트라이크' : !m.pins.length ? '스페어' : '',
    };
    if (m.expired || practice) {
      m.done = true;
      return;
    }
    if (!m.pins.length || result.length === 2) {
      if (m.frames.length === 2) {
        m.done = true;
        return;
      }
      for (const p of m.pins) world.removeBody(p);
      m.pins = rack();
      m.frames.push([]);
    }
  }
  m.end = () => {
    m.expired = true;
    if (!m.rolling) m.done = true;
  };
  m.step = (seconds) => {
    if (!m.rolling) return;
    carry += seconds;
    while (carry + 1e-9 >= dt && m.rolling) {
      carry -= dt;
      elapsed += dt;
      world.step(dt);
      const ball = m.ball,
        p = ball.position;
      if (!m.gutter && Math.abs(p.x) > lane) {
        m.gutter = true;
        ball.collisionFilterMask = 0;
      }
      if (m.gutter) {
        p.x = Math.sign(p.x) * (lane + 0.21);
        p.y = Math.max(radius - 0.22, p.y);
        ball.velocity.x = 0;
      }
      const out = p.z > 13.5 || p.y < -0.45 || (m.gutter && p.z > 12.7) || elapsed > 3.35;
      // Require a quiet interval. An airborne pin out of bounds cannot delay the next throw.
      const quiet =
        out &&
        m.pins.every(
          (pin) =>
            pin.position.y < 0 ||
            (pin.velocity.lengthSquared() < 0.0049 && pin.angularVelocity.lengthSquared() < 0.025),
        );
      settled = quiet ? settled + dt : 0;
      if (settled > 0.36 || elapsed >= 5.2) resolve();
    }
  };
  return m;
}
