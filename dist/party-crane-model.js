import {
  World,
  Body,
  Box,
  Sphere,
  Cylinder,
  Vec3,
  Quaternion,
  Material,
  ContactMaterial,
  SAPBroadphase,
} from './vendor/cannon-es.js';

const v = (x = 0, y = 0, z = 0) => new Vec3(x, y, z);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const toward = (a, b, amount) => a + clamp(b - a, -amount, amount);
const STEP = 1 / 100,
  UP = v(0, 1, 0);
export const CHUTE = Object.freeze({ x: -2.64, z: 1.24, maxX: -1.99, minZ: 0.46 });
export const GIFT_NAMES = Object.freeze({ gold: '황금', incense: '유향', myrrh: '몰약' });
// Scale both the lathed collision surfaces and the matching prize artwork.
// The plush toys, packages, sweets and the width of the claw stay full size.
export const GIFT_SCALE = 0.82;
export const CLAW_STOP = 0.04;
const LOWER_LIMIT = 1.18;
// Ring dimensions describe the rigid silhouette from bottom to top, relative to the centre of mass.
// The narrowed bases give the three small hooked soles a physical purchase beneath the shoulder.
const definitions = {
  gold: {
    mass: 1.08,
    friction: 0.72,
    segments: 8,
    rings: [
      [-0.33, 0.25],
      [-0.22, 0.46],
      [0.1, 0.48],
      [0.24, 0.37],
      [0.31, 0.27],
    ],
    body: '#874629',
    edge: '#492b26',
    trim: '#ffca43',
    kind: 'gold',
  },
  incense: {
    mass: 0.74,
    friction: 0.71,
    segments: 12,
    rings: [
      [-0.34, 0.24],
      [-0.225, 0.45],
      [0.015, 0.47],
      [0.14, 0.41],
      [0.22, 0.42],
      [0.32, 0.22],
    ],
    body: '#b86843',
    edge: '#854334',
    trim: '#fff1ca',
    kind: 'incense',
  },
  myrrh: {
    mass: 0.81,
    friction: 0.73,
    segments: 10,
    rings: [
      [-0.345, 0.25],
      [-0.225, 0.455],
      [0.04, 0.465],
      [0.175, 0.32],
      [0.23, 0.27],
      [0.35, 0.315],
    ],
    body: '#b47743',
    edge: '#733821',
    trim: '#f1bd74',
    kind: 'myrrh',
  },
  parcel: {
    mass: 0.36,
    friction: 0.65,
    box: [0.31, 0.3, 0.3],
    body: '#c86869',
    edge: '#954e60',
    trim: '#f1ce87',
    kind: 'parcel',
  },
  crate: {
    mass: 0.82,
    friction: 0.7,
    box: [0.34, 0.28, 0.29],
    body: '#ac8265',
    edge: '#785c55',
    trim: '#e0b882',
    kind: 'crate',
  },
  bell: {
    mass: 0.54,
    friction: 0.38,
    segments: 12,
    rings: [
      [-0.3, 0.35],
      [-0.24, 0.37],
      [-0.11, 0.28],
      [0.17, 0.19],
      [0.24, 0.13],
      [0.29, 0.07],
    ],
    body: '#c59a55',
    edge: '#957149',
    trim: '#f7db8f',
    kind: 'bell',
  },
  gem: {
    mass: 0.33,
    friction: 0.35,
    segments: 7,
    rings: [
      [-0.26, 0.08],
      [-0.04, 0.34],
      [0.12, 0.34],
      [0.26, 0.18],
    ],
    body: '#7fadb9',
    edge: '#4b6d90',
    trim: '#c9eef3',
    kind: 'gem',
  },
  sack: {
    mass: 0.29,
    friction: 0.88,
    segments: 9,
    rings: [
      [-0.29, 0.18],
      [-0.18, 0.3],
      [0.01, 0.32],
      [0.19, 0.18],
      [0.3, 0.13],
    ],
    body: '#b9988d',
    edge: '#886a72',
    trim: '#ede0aa',
    kind: 'sack',
  },
  ornament: {
    mass: 0.23,
    friction: 0.29,
    segments: 10,
    rings: [
      [-0.26, 0.08],
      [-0.18, 0.22],
      [0, 0.27],
      [0.18, 0.2],
      [0.24, 0.09],
      [0.3, 0.07],
    ],
    body: '#79aba8',
    edge: '#507a83',
    trim: '#ffde9a',
    kind: 'ornament',
  },
  toy: {
    mass: 0.3,
    friction: 0.77,
    segments: 8,
    rings: [
      [-0.31, 0.23],
      [-0.12, 0.29],
      [0.04, 0.18],
      [0.11, 0.26],
      [0.29, 0.22],
      [0.34, 0.15],
    ],
    body: '#c3936e',
    edge: '#8b665d',
    trim: '#ffe0ae',
    kind: 'toy',
  },
  // The soft toys have flat soles to stack on box lids. Rolled sweets and
  // peppermint drops are loose bodies which can wedge between two tines.
  bear: {
    kind: 'bear',
    mass: 0.34,
    friction: 0.68,
    box: [0.29, 0.335, 0.26],
    body: '#dc8851',
    trim: '#f64a48',
  },
  rabbit: {
    kind: 'rabbit',
    mass: 0.24,
    friction: 0.74,
    box: [0.26, 0.34, 0.24],
    body: '#fff1d4',
    trim: '#eb6780',
  },
  penguin: {
    kind: 'penguin',
    mass: 0.41,
    friction: 0.61,
    box: [0.27, 0.316, 0.24],
    body: '#36567f',
    trim: '#54cebd',
  },
  candy: {
    kind: 'candy',
    mass: 0.14,
    friction: 0.32,
    radius: 0.213,
    body: '#d84053',
    trim: '#fff4d5',
  },
  mint: {
    kind: 'mint',
    mass: 0.15,
    friction: 0.37,
    radius: 0.226,
    body: '#31b983',
    trim: '#fff4d5',
  },
  lemon: {
    kind: 'lemon',
    mass: 0.12,
    friction: 0.29,
    radius: 0.189,
    body: '#f3be40',
    trim: '#fff2e0',
  },
  parcelBlue: {
    kind: 'parcelBlue',
    mass: 0.35,
    friction: 0.59,
    box: [0.315, 0.27, 0.28],
    body: '#3d78b0',
    trim: '#ff9dc5',
  },
  parcelPink: {
    kind: 'parcelPink',
    mass: 0.29,
    friction: 0.56,
    box: [0.272, 0.24, 0.27],
    body: '#d3487b',
    trim: '#ffdc77',
  },
  cat: {
    kind: 'cat',
    mass: 0.32,
    friction: 0.68,
    box: [0.27, 0.304, 0.23],
    body: '#eda63f',
    trim: '#339797',
  },
  sheep: {
    kind: 'sheep',
    mass: 0.31,
    friction: 0.72,
    box: [0.267, 0.301, 0.24],
    body: '#fff1d3',
    trim: '#c46254',
  },
  snowman: {
    kind: 'snowman',
    mass: 0.36,
    friction: 0.69,
    box: [0.26, 0.315, 0.24],
    body: '#e1f9fd',
    trim: '#3082a8',
  },
  deer: {
    kind: 'deer',
    mass: 0.38,
    friction: 0.7,
    box: [0.275, 0.325, 0.24],
    body: '#98502f',
    trim: '#c53042',
  },
};
const layout = [
  ['gold', -0.95, 0.73],
  ['incense', 1.18, -0.89],
  ['myrrh', 2.02, 0.64],
  ['parcel', -0.02, -1.36],
  ['crate', 2.34, -1.04],
  ['gem', -0.06, 0.42],
  ['bell', -2.35, -0.63],
  ['sack', 0.76, 1.22],
  ['ornament', -1.35, -1.29],
  ['toy', 2.53, 1.39],
  // The fourth value is the height of the shelf of boxes underneath.
  // Once released they settle and can be knocked off in either direction.
  ['parcelBlue', -2.92, -1.58],
  ['bear', -2.92, -1.58, 0.55],
  ['crate', -2.13, -1.56],
  ['rabbit', -2.13, -1.56, 0.57],
  ['penguin', -2.99, -0.68],
  ['parcelPink', -1.42, -0.46],
  ['bear', -1.42, -0.46, 0.49],
  ['rabbit', -0.04, -1.36, 0.61],
  ['parcelBlue', -0.67, -1.45],
  ['mint', -0.76, -1.945],
  ['candy', 0.54, -1.55],
  ['mint', 1.89, -1.66],
  ['penguin', 2.86, -1.53, 1.18],
  ['parcelPink', 3.02, -1.58],
  ['bear', 3.02, -1.58, 0.49],
  ['rabbit', 3.05, -0.54],
  ['candy', 2.98, 0.32],
  ['parcel', 1.25, 0.1],
  ['mint', 0.39, -0.33],
  ['lemon', -0.69, -0.42],
  ['penguin', 0.09, 1.52],
  ['parcelBlue', -1.6, 1.63],
  ['mint', -0.53, 1.65],
  ['lemon', 1.5, 1.73],
  ['candy', 2.94, 1.03],
  ['lemon', -2.74, 0.015],
  ['candy', -1.87, 0.037],
  ['rabbit', 3.075, 1.603],
  ['sheep', 1.25, 0.1, 0.61],
  ['snowman', -1.6, 1.63, 0.55],
  ['cat', 2.34, -1.04, 0.57],
  ['deer', -0.67, -1.45, 0.55],
  ['cat', -2.96, -0.68, 0.65],
  ['sheep', -1.42, -0.46, 1.17],
  ['deer', 0.09, 1.52, 0.65],
];
export function craneLayout(seed) {
  let n = seed >>> 0 || 1;
  const next = () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  const slots = layout.map((row) => [...row]);
  for (const group of [
    [0, 1, 2, 5, 7],
    [11, 13, 16, 17, 24, 38, 39, 40],
    [19, 20, 21, 26, 28, 29, 32, 33],
  ]) {
    for (let i = group.length - 1; i > 0; i--) {
      const a = group[i],
        b = group[Math.floor(next() * (i + 1))];
      [slots[a][0], slots[b][0]] = [slots[b][0], slots[a][0]];
    }
  }
  return slots;
}
export const giftModels = Object.fromEntries(
  Object.keys(GIFT_NAMES).map((id) => [id, definitions[id]]),
);
function addStatic(world, half, at, material) {
  const b = new Body({ mass: 0, material, shape: new Box(v(...half)), position: v(...at) });
  world.addBody(b);
  return b;
}
function bodyFromDefinition(spec, x, z, base, angle, world, mat) {
  const scale = GIFT_NAMES[spec.kind] ? GIFT_SCALE : 1;
  const y = spec.box ? spec.box[1] : spec.radius || -spec.rings[0][0] * scale;
  const b = new Body({
    mass: spec.mass,
    material: mat,
    position: v(x, y + 0.025 + base, z),
    linearDamping: spec.radius ? 0.56 : 0.08,
    angularDamping: spec.radius ? 0.65 : 0.18,
    allowSleep: true,
    sleepSpeedLimit: 0.055,
    sleepTimeLimit: 0.25,
  });
  if (spec.radius) b.addShape(new Sphere(spec.radius));
  else if (spec.box) b.addShape(new Box(v(...spec.box)));
  else
    for (let i = 1; i < spec.rings.length; i++) {
      const [lo, lr] = spec.rings[i - 1],
        [hi, hr] = spec.rings[i];
      b.addShape(
        new Cylinder(hr * scale, lr * scale, (hi - lo) * scale, spec.segments),
        v(0, ((hi + lo) * scale) / 2, 0),
      );
    }
  b.quaternion.setFromAxisAngle(UP, angle);
  world.addBody(b);
  return { id: spec.kind, spec, body: b, delivered: false };
}
function fingerSegment(world, length, width, material) {
  // Collision mask excludes the other two fingers and the static floor.
  const body = new Body({
    type: Body.KINEMATIC,
    mass: 0,
    material,
    collisionFilterGroup: 4,
    collisionFilterMask: 1,
    allowSleep: false,
  });
  body.addShape(new Box(v(width, length / 2, width)));
  world.addBody(body);
  return body;
}
function poseKinematic(body, point, orientation, instant) {
  if (instant) {
    body.position.copy(point);
    body.quaternion.copy(orientation);
    body.velocity.setZero();
    body.angularVelocity.setZero();
    return;
  }
  body.velocity.set(
    (point.x - body.position.x) / STEP,
    (point.y - body.position.y) / STEP,
    (point.z - body.position.z) / STEP,
  );
  const delta = orientation.mult(body.quaternion.conjugate());
  if (delta.w < 0) {
    delta.x *= -1;
    delta.y *= -1;
    delta.z *= -1;
    delta.w *= -1;
  }
  const length = Math.hypot(delta.x, delta.y, delta.z);
  if (length > 1e-8) {
    const rate = (2 * Math.atan2(length, clamp(delta.w, -1, 1))) / (STEP * length);
    body.angularVelocity.set(delta.x * rate, delta.y * rate, delta.z * rate);
  } else body.angularVelocity.setZero();
}
export function createCraneModel(seed = 1, { only } = {}) {
  const world = new World({ gravity: v(0, -10.2, 0), allowSleep: true });
  world.broadphase = new SAPBroadphase(world);
  world.solver.iterations = 20;
  world.solver.tolerance = 0.00001;
  const trayMaterial = new Material('felt'),
    fingerMaterial = new Material('silicone');
  world.defaultContactMaterial.friction = 0.55;
  world.defaultContactMaterial.restitution = 0.1;
  // Two floor slabs form an actual open corner. Scoring waits until a whole prize falls below it.
  const walls = [
    addStatic(world, [2.72, 0.14, 2.05], [0.73, -0.14, 0], trayMaterial),
    addStatic(world, [0.75, 0.14, 1.255], [-2.74, -0.14, -0.795], trayMaterial),
    addStatic(world, [0.11, 2.41, 2.14], [-3.54, 1.13, 0], trayMaterial),
    addStatic(world, [0.11, 2.41, 2.14], [3.54, 1.13, 0], trayMaterial),
    addStatic(world, [3.56, 2.41, 0.11], [0, 1.13, -2.16], trayMaterial),
    addStatic(world, [3.56, 2.41, 0.11], [0, 1.13, 2.16], trayMaterial),
    addStatic(world, [3.56, 0.09, 2.19], [0, 3.6, 0], trayMaterial),
  ];
  for (const b of walls) b.collisionFilterGroup = 2;
  const materials = new Map();
  const objects = craneLayout(seed)
    .filter(([id]) => !only || id === only)
    .map(([id, x, z, base = 0], i) => {
      const spec = definitions[id];
      if (!materials.has(id)) {
        const mat = new Material(id);
        materials.set(id, mat);
        world.addContactMaterial(
          new ContactMaterial(fingerMaterial, mat, {
            friction: spec.friction * (GIFT_NAMES[id] ? 1.05 : 1.25),
            restitution: 0.015,
            contactEquationStiffness: 4e6,
            frictionEquationStiffness: 2e6,
          }),
        );
        world.addContactMaterial(
          new ContactMaterial(trayMaterial, mat, { friction: spec.friction, restitution: 0.12 }),
        );
      }
      // All representatives playing a given round see the same small starting variations.
      const variation = Math.sin(((seed % 997) + 13) * (i + 2) * 0.73);
      const a = variation * 0.065;
      const angle = spec.box && id !== 'crate' ? variation * 0.22 - 0.12 : i * 0.77;
      return bodyFromDefinition(spec, x + a, z - a * 0.42, base, angle, world, materials.get(id));
    });
  const joints = Array.from({ length: 3 }, () => [
    fingerSegment(world, 0.75, 0.057, fingerMaterial),
    fingerSegment(world, 0.39, 0.061, fingerMaterial),
    fingerSegment(world, 0.27, 0.059, fingerMaterial),
  ]);
  const m = {
    world,
    objects,
    joints,
    claw: { x: -0.15, z: 0.06, y: 2.78, opening: 1 },
    phase: 'aim',

    elapsed: 0,
    phaseTime: 0,
    total: 60,
    items: new Set(),
    deliveries: [],
    tries: 0,
    contacts: 0,
    pressureLoss: 0,
    finished: false,
    events: [],
    motion: { x: 0, z: 0 },
    geometry: [],
    step,
    move,
    nudge(dx, dz, s) {
      if (m.phase !== 'aim' || m.finished) return;
      m.claw.x = clamp(m.claw.x + 2.75 * s * dx, -2.85, 2.85);
      m.claw.z = clamp(m.claw.z + 2.75 * s * dz, -1.58, 1.59);
    },
    drop,
  };
  let accumulated = 0;
  function move(dx, dz) {
    if (m.phase === 'aim') m.motion = { x: clamp(dx, -1, 1), z: clamp(dz, -1, 1) };
  }
  function drop() {
    if (m.phase !== 'aim' || m.finished || m.elapsed >= m.total) return false;
    // Off-axis weight works against the gripper once it moves sideways.
    // Model this with servo compliance, never by locking, ejecting a prize
    // or making a random win decision. The three contacts still do the work.
    let offset = Infinity;
    for (const obj of objects) {
      if (obj.delivered) continue;
      const p = obj.body.position;
      offset = Math.min(offset, Math.hypot(p.x - m.claw.x, p.z - m.claw.z));
    }
    m.pressureLoss = 0.59 * clamp((offset - 0.033) / 0.197, 0, 1);

    m.motion = { x: 0, z: 0 };
    m.tries++;
    phase('lower');
    return true;
  }
  function phase(next) {
    m.phase = next;
    m.phaseTime = 0;
    m.events.push({ kind: next });
  }
  function articulate(instant = false) {
    const c = m.claw;
    // A mechanical stop keeps a real gap between the hooked soles even at a
    // fully closed servo command. Rendered tips use these same joint vectors.
    const gap = CLAW_STOP + (1 - CLAW_STOP) * c.opening;
    m.geometry = [];
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3 - 0.23,
        ux = Math.cos(angle),
        uz = Math.sin(angle);
      // Three rigid links with servo angles; the last segment is a rubber-coated inward-facing foot.
      const a1 = 0.48 + gap * 0.46,
        a2 = -0.24 + gap * 0.24,
        a3 = -1.14 + gap * 0.43;
      let radius = 0.245,
        height = c.y;
      const points = [v(c.x + ux * radius, height, c.z + uz * radius)];
      for (const [angleFromVertical, length] of [
        [a1, 0.75],
        [a2, 0.39],
        [a3, 0.27],
      ]) {
        radius += length * Math.sin(angleFromVertical);
        height -= length * Math.cos(angleFromVertical);
        points.push(v(c.x + ux * radius, height, c.z + uz * radius));
      }
      for (let j = 0; j < 3; j++) {
        const a = points[j],
          b = points[j + 1],
          axis = a.vsub(b);
        axis.normalize();
        const q = new Quaternion().setFromVectors(UP, axis);
        poseKinematic(joints[i][j], a.vadd(b).scale(0.5), q, instant);
      }
      m.geometry.push(points);
    }
  }
  function deliver() {
    for (const obj of objects) {
      if (obj.delivered) continue;
      const p = obj.body.position;
      if (p.y < -0.64 && p.x < CHUTE.maxX && p.z > CHUTE.minZ) {
        obj.delivered = true;
        m.deliveries.push(obj.id);
        world.removeBody(obj.body);
        if (GIFT_NAMES[obj.id]) m.items.add(obj.id);
        m.events.push({ kind: 'prize', id: obj.id });
        if (m.items.size === 3) m.finished = true;
      }
    }
  }
  function advance() {
    const c = m.claw,
      d = STEP;
    m.elapsed += d;
    m.phaseTime += d;
    switch (m.phase) {
      case 'aim': {
        const mag = Math.max(1, Math.hypot(m.motion.x, m.motion.z));
        c.x = clamp(c.x + (d * 2.75 * m.motion.x) / mag, -2.85, 2.85);
        c.z = clamp(c.z + (d * 2.75 * m.motion.z) / mag, -1.58, 1.59);
        break;
      }
      case 'lower':
        c.y = toward(c.y, LOWER_LIMIT, 1.92 * d);
        if (c.y <= LOWER_LIMIT) phase('close');
        break;
      case 'close':
        c.opening = toward(c.opening, 0, 1.55 * d);
        if (c.opening === 0 && m.phaseTime > 0.88) phase('lift');
        break;
      case 'lift':
        c.y = toward(c.y, 2.78, 1.28 * d);
        if (c.y >= 2.78) phase('carry');
        break;
      case 'carry': {
        c.opening = toward(c.opening, m.pressureLoss, d * 0.79);
        const dx = CHUTE.x - c.x,
          dz = CHUTE.z - c.z,
          dist = Math.hypot(dx, dz);
        const speed = 2.55 * Math.min(1, 0.075 + m.phaseTime * 2.55, 0.18 + dist * 1.8),
          f = Math.min(1, (d * speed) / (dist || 1));
        c.x += dx * f;
        c.z += dz * f;
        if (dist < 0.01) phase('open');
        break;
      }
      case 'open':
        c.opening = toward(c.opening, 1, 2 * d);
        if (m.phaseTime > 1.02) phase('return');
        break;
      case 'return':
        {
          const u = clamp(m.phaseTime / 0.6, 0, 1),
            smooth = u * u * (3 - 2 * u);
          c.x = CHUTE.x + (-0.15 - CHUTE.x) * smooth;
          c.z = CHUTE.z + (0.06 - CHUTE.z) * smooth;
          if (u >= 1) phase('aim');
        }
        break;
    }
    articulate();
    world.step(d);
    if (
      world.contacts.some((e) => e.bi.collisionFilterGroup === 4 || e.bj.collisionFilterGroup === 4)
    )
      m.contacts++;
    deliver();
    if (m.elapsed >= m.total && m.phase === 'aim') m.finished = true;
  }
  function step(delta) {
    if (m.finished) return;
    accumulated += clamp(delta, 0, 0.25);
    while (accumulated + 1e-8 >= STEP && !m.finished) {
      advance();
      accumulated -= STEP;
    }
  }
  articulate(true);
  for (let i = 0; i < 110; i++) world.step(STEP);
  return m;
}
