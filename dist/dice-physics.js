import {
  World,
  Body,
  Box,
  Plane,
  Vec3,
  Material,
  ContactMaterial,
  Quaternion,
} from './vendor/cannon-es.js';

export const DICE_STEP = 1 / 120;
export const DICE_HALF = 0.58;
// Standard opposite faces sum to seven. The renderer uses this exact face map.
export const DICE_FACES = Object.freeze([
  { value: 1, normal: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { value: 6, normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { value: 2, normal: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { value: 5, normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { value: 3, normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { value: 4, normal: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
]);
export function seededRandom(seed) {
  let value =
    typeof seed === 'number'
      ? seed >>> 0
      : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>>
        0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function readTopFace(quaternion) {
  const q =
    quaternion instanceof Quaternion
      ? quaternion
      : new Quaternion(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
  let result = { value: 0, alignment: -1 };
  for (const face of DICE_FACES) {
    const normal = q.vmult(new Vec3(...face.normal));
    if (normal.y > result.alignment) result = { value: face.value, alignment: normal.y };
  }
  return result;
}
export function createDiceRoll({ seed = Date.now(), count = 1, id = '' } = {}) {
  const random = seededRandom(seed);
  const world = new World({ gravity: new Vec3(0, -25, 0), allowSleep: true });
  world.solver.iterations = 16;
  world.solver.tolerance = 1e-7;
  const wood = new Material('dice-tray'),
    ivory = new Material('ivory-dice');
  world.addContactMaterial(
    new ContactMaterial(wood, ivory, {
      friction: 0.43,
      restitution: 0.42,
      contactEquationStiffness: 1e7,
    }),
  );
  world.addContactMaterial(
    new ContactMaterial(ivory, ivory, { friction: 0.35, restitution: 0.38 }),
  );
  const floor = new Body({ mass: 0, material: wood, shape: new Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  // Invisible above the lip, but physically bounded even during a vigorous toss.
  for (const [x, z, hx, hz] of [
    [-5.5, 0, 0.3, 3.8],
    [5.5, 0, 0.3, 3.8],
    [0, -3.8, 5.8, 0.3],
    [0, 3.8, 5.8, 0.3],
  ]) {
    const wall = new Body({
      mass: 0,
      material: wood,
      shape: new Box(new Vec3(hx, 8, hz)),
      position: new Vec3(x, 7.8, z),
    });
    world.addBody(wall);
  }
  const bodies = [],
    hits = [];
  const safeCount = count === 2 ? 2 : 1;
  for (let i = 0; i < safeCount; i++) {
    const body = new Body({
      mass: 1,
      material: ivory,
      shape: new Box(new Vec3(DICE_HALF, DICE_HALF, DICE_HALF)),
      position: new Vec3((i - (safeCount - 1) / 2) * 2.3, 4.6 + i * 0.8, (random() - 0.5) * 1.5),
      linearDamping: 0.12,
      angularDamping: 0.16,
      allowSleep: true,
      sleepSpeedLimit: 0.12,
      sleepTimeLimit: 0.65,
    });
    const a = random(),
      b = random() * Math.PI * 2,
      c = random() * Math.PI * 2;
    body.quaternion.set(
      Math.sqrt(1 - a) * Math.sin(b),
      Math.sqrt(1 - a) * Math.cos(b),
      Math.sqrt(a) * Math.sin(c),
      Math.sqrt(a) * Math.cos(c),
    );
    body.velocity.set((random() - 0.5) * 8, 2.5 + random() * 3, (random() - 0.5) * 5);
    body.angularVelocity.set((random() - 0.5) * 24, (random() - 0.5) * 26, (random() - 0.5) * 24);
    body.addEventListener('collide', (event) => {
      const speed = Math.abs(event.contact.getImpactVelocityAlongNormal());
      if (speed > 0.7) {
        hits.push({ die: i, speed, time: world.time });
        if (hits.length > 32) hits.shift();
      }
    });
    bodies.push(body);
    world.addBody(body);
  }
  return {
    id,
    world,
    bodies,
    hits,
    elapsed: 0,
    accumulator: 0,
    settledFor: 0,
    settled: false,
    values: [],
    total: 0,
    rerolls: 0,
    lastReroll: 0,
    random,
  };
}
export function stepDiceRoll(roll, dt) {
  if (roll.settled || !Number.isFinite(dt) || dt <= 0) return roll;
  roll.accumulator += Math.min(dt, 0.25);
  while (roll.accumulator + 1e-10 >= DICE_STEP && !roll.settled) {
    roll.world.step(DICE_STEP);
    roll.accumulator -= DICE_STEP;
    roll.elapsed += DICE_STEP;
    const stable = roll.bodies.every(
      (body) =>
        readTopFace(body.quaternion).alignment > 0.985 &&
        body.velocity.length() < 0.12 &&
        body.angularVelocity.length() < 0.16 &&
        body.position.y < 1.25,
    );
    roll.settledFor = stable ? roll.settledFor + DICE_STEP : 0;
    if (roll.settledFor >= 0.55 && roll.elapsed > 1.0) {
      roll.values = roll.bodies.map((body) => readTopFace(body.quaternion).value);
      roll.total = roll.values.reduce((sum, value) => sum + value, 0);
      roll.settled = true;
      break;
    }
    // An edge/stacked die receives a fresh physical nudge, never a chosen face.
    if (roll.elapsed - roll.lastReroll > 10 && !stable) {
      roll.lastReroll = roll.elapsed;
      roll.rerolls++;
      for (const body of roll.bodies) {
        body.wakeUp();
        body.velocity.set(
          (roll.random() - 0.5) * 4,
          4 + roll.random() * 2,
          (roll.random() - 0.5) * 4,
        );
        body.angularVelocity.set(
          4 + roll.random() * 6,
          (roll.random() - 0.5) * 15,
          -4 - roll.random() * 6,
        );
      }
    }
  }
  return roll;
}
