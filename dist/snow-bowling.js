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
export const deck = 14.5,
  laneEnd = deck + 4.85,
  lane = 2.04,
  radius = 0.365,
  pinBase = 0.405;
export function beyondPit(p) {
  return p.z > laneEnd || p.y < -0.1 || Math.abs(p.x) > 2.66;
}
export function standing(pin) {
  const p = pin.position;
  return (
    Math.abs(p.x) < lane + 0.03 &&
    p.z > -0.5 &&
    p.z < laneEnd - 0.05 &&
    p.y > 0.3 &&
    pin.quaternion.vmult(UP).y > 0.73
  );
}
export function pinsScore(throws) {
  const [first = 0, second = 0] = throws[0] || [];
  return first === 10 ? 12 : first + second === 10 ? 11 : Math.min(10, first + second);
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
    shape: new Box(v(lane, 0.1, (laneEnd + 0.95) / 2)),
    position: v(0, -0.1, (laneEnd - 0.95) / 2),
    material: wood,
  });
  world.addBody(floor);
  const rack = () => {
    const pins = [];
    for (let row = 0; row < 4; row++)
      for (let i = 0; i <= row; i++) {
        const pin = new Body({
          mass: 0.9,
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
            if (force > 0.65) hit(force, body.material === marble ? 'ball' : 'chain');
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
  m.launch = (x, power, hook = 0) => {
    if (![x, power, hook].every(Number.isFinite)) return false;

    if (m.rolling || m.expired || m.done) return false;
    m.hook = Math.max(-1, Math.min(1, hook));
    const speed = 6.2 + Math.max(0, Math.min(1, power)) * 6.8;
    const ball = new Body({
      mass: 5.1,
      material: marble,
      shape: new Sphere(radius),
      position: v(0, radius, 0),
      linearDamping: 0.075,
      angularDamping: 0.08,
    });
    ball.velocity.set((Math.max(-2.45, Math.min(2.45, x)) * speed) / deck, 0, speed);
    ball.angularVelocity.set(speed / radius, m.hook * 17, -ball.velocity.x / radius);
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
    m.done = m.expired || !m.pins.length || result.length === 2;
  }
  m.end = () => {
    m.expired = true;
    if (!m.rolling) m.done = true;
  };
  m.step = (seconds) => {
    if (!m.rolling) return;
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    carry += seconds;
    for (let i = 0; i < 48 && carry + 1e-9 >= dt && m.rolling; i++) {
      carry -= dt;
      elapsed += dt;
      // Gyroscopic side spin grips progressively down-lane. The normal rolling
      // constraint converts lateral impulse into an actual change in rotation.
      const b = m.ball;
      if (!m.gutter && b.position.y <= radius + 0.04 && b.position.z < deck) {
        const spin = Math.max(-1, Math.min(1, b.angularVelocity.y / 17));
        const speed = Math.max(0, b.velocity.z);
        const accel =
          ((spin * speed * speed) / (deck * deck)) * (1.45 + (2.8 * b.position.z) / deck);
        b.applyImpulse(v(b.mass * accel * dt, 0, 0));
      }
      world.step(dt);
      // A pin or ball that has crossed the visible pit cannot strike the rack from outside.
      for (const pin of m.pins) if (beyondPit(pin.position)) pin.collisionFilterMask = 0;
      if (beyondPit(b.position)) b.collisionFilterMask = 0;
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
      const out =
        p.z > deck + 3.5 || p.y < -0.45 || (m.gutter && p.z > deck + 2.7) || elapsed > 4.15;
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
