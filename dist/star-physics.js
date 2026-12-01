// Small deterministic rigid-body solver for the star toss. World units are metres.
// The star uses a circular collision hull, slope normals, restitution and rolling drag.
export const STAR_STEP = 1 / 240;
export const STAR_WORLD_LENGTH = 18000;
const GRAVITY = 18;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const random = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
};
export function groundHeight(x) {
  const fade = clamp((x - 90) / 180, 0, 1);
  return fade * (8 * Math.sin(x / 67) + 11 * Math.sin(x / 181 + 0.4) + 3 * Math.sin(x / 29));
}
export function groundSlope(x) {
  return (groundHeight(x + 0.15) - groundHeight(x - 0.15)) / 0.3;
}
export function createStarWorld(seed = 37) {
  const rnd = random(seed >>> 0);
  const objects = [];
  const types = ['spring', 'rock', 'ice', 'camel', 'river', 'stable', 'shepherd', 'tree'];
  for (let i = 0, x = 115; x < STAR_WORLD_LENGTH - 300; i++) {
    const type = types[i % types.length];
    const width = type === 'river' ? 34 + rnd() * 34 : type === 'ice' ? 70 + rnd() * 40 : 0;
    const o = { id: i, type, x, y: groundHeight(x), width, phase: rnd() * Math.PI * 2 };
    if (type === 'rock') Object.assign(o, { r: 4 + rnd() * 4, y: o.y + 2.2 });
    if (type === 'tree') Object.assign(o, { r: 9, y: o.y + 18 });
    if (type === 'camel') Object.assign(o, { r: 5.5, y: o.y + 5.4 });
    if (type === 'shepherd') Object.assign(o, { r: 8, y: o.y - 5.5 });
    if (type === 'spring') Object.assign(o, { r: 7, y: o.y + 1.3 });
    objects.push(o);
    if (i % 3 === 1) {
      const bx = x + 42;
      objects.push({
        id: 'bird-' + i,
        type: 'bird',
        x: bx,
        y: groundHeight(bx) + 43 + rnd() * 28,
        r: 5.5,
        phase: rnd() * 6.28,
      });
    }
    x += 72 + rnd() * 62;
  }
  const buckets = new Map();
  for (const o of objects) {
    const index = Math.floor(o.x / 160);
    if (!buckets.has(index)) buckets.set(index, []);
    buckets.get(index).push(o);
  }
  return { seed, objects, buckets, length: STAR_WORLD_LENGTH };
}
export function nearStarObjects(world, x, radius = 200) {
  const found = [];
  for (
    let bucket = Math.floor((x - radius) / 160);
    bucket <= Math.floor((x + radius) / 160);
    bucket++
  )
    found.push(...(world.buckets.get(bucket) || []));
  return found;
}
export function objectPosition(o, time) {
  if (o.type !== 'bird') return { x: o.x, y: o.y };
  return {
    x: o.x + Math.sin(time * 1.15 + o.phase) * 12,
    y: o.y + Math.sin(time * 1.9 + o.phase) * 4,
  };
}
export function launchStar(angleDegrees, meterPower, options = {}) {
  const power = clamp(meterPower, 0, 1.22);
  const overhit = power > 1.04;
  // Crossing the red zone costs both speed and height. Waiting cannot loop to a free perfect hit.
  const effective = overhit
    ? Math.max(0.18, 0.52 - (power - 1.04) * 1.7)
    : Math.max(0.06, Math.min(1, power));
  const angle = (clamp(angleDegrees, 12, 78) * Math.PI) / 180;
  const speed = 18 + effective * 67;
  const x = options.x ?? 15;
  return {
    x,
    y: options.y ?? groundHeight(x) + 8,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed * (overhit ? 0.55 : 1),
    r: 1.8,
    rotation: -0.3,
    spin: -speed / 10,
    time: 0,
    accumulator: 0,
    grounded: false,
    resting: 0,
    stopped: false,
    distance: 0,
    maxX: x,
    maxHeight: 0,
    startX: x,
    power,
    overhit,
    bounces: 0,
    boosts: 0,
    usedBoosts: new Set(),
    cooldown: new Map(),
    events: [],
    surface: 'snow',
    eventSerial: 0,
    supportedAt: -99,
  };
}
function event(body, kind, text, x = body.x, y = body.y) {
  body.events.push({ id: ++body.eventSerial, kind, text, x, y, time: body.time });
  if (body.events.length > 32) body.events.shift();
}
function impulse(body, nx, ny, restitution, tangentLoss = 0.02) {
  const normalSpeed = body.vx * nx + body.vy * ny;
  if (normalSpeed >= 0) return 0;
  body.vx -= (1 + restitution) * normalSpeed * nx;
  body.vy -= (1 + restitution) * normalSpeed * ny;
  const tangent = -body.vx * ny + body.vy * nx;
  body.vx += tangent * tangentLoss * ny;
  body.vy -= tangent * tangentLoss * nx;
  body.spin = clamp(body.spin * 0.45 - (tangent / body.r) * 0.55, -45, 45);
  return -normalSpeed;
}
function hitCircle(body, o, worldTime) {
  const pos = objectPosition(o, worldTime);
  const dx = body.x - pos.x,
    dy = body.y - pos.y;
  const radius = body.r + o.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= radius * radius) return;
  body.contact = true;
  const d = Math.sqrt(d2) || 0.001;
  const nx = d2 ? dx / d : 0,
    ny = d2 ? dy / d : 1;
  if (ny > 0.25) body.supportedAt = body.time;
  body.x = pos.x + nx * radius;
  body.y = pos.y + ny * radius;
  const active = body.time - (body.cooldown.get(o.id) ?? -99) > 0.6;
  const boost = ['spring', 'camel', 'shepherd', 'bird'].includes(o.type);
  const hit = impulse(
    body,
    nx,
    ny,
    o.type === 'rock' ? 0.88 : o.type === 'tree' ? 0.24 : 0.86,
    o.type === 'tree' ? 0.3 : 0.04,
  );
  if (!active || hit < 1.5) return;
  body.cooldown.set(o.id, body.time);
  body.bounces++;
  if (boost && !body.usedBoosts.has(o.id) && body.time < 110) {
    body.usedBoosts.add(o.id);
    body.boosts++;
    if (o.type === 'bird') {
      body.vx = Math.min(125, Math.max(body.vx, 28) + 19);
      body.vy = Math.max(body.vy, 16) + 12;
      event(body, 'boost', '새의 날갯바람 + 가속');
    } else {
      body.vx = Math.min(125, Math.max(body.vx, 16) + (o.type === 'spring' ? 16 : 9));
      body.vy = Math.min(75, Math.max(body.vy, o.type === 'spring' ? 35 : 26) + 10);
      event(
        body,
        'boost',
        o.type === 'camel'
          ? '낙타의 포근한 담요! 통통'
          : o.type === 'shepherd'
            ? '목자의 탄성 돗자리!'
            : '별빛 스프링! 훨씬 높이',
      );
    }
  } else if (o.type === 'tree') event(body, 'slow', '폭신한 가지가 속도를 줄였어요');
  else if (o.type === 'rock') event(body, 'bounce', '바위에 튕겼어요!');
}
function hitSegment(body, ax, ay, bx, by, restitution, object, text) {
  const dx = bx - ax,
    dy = by - ay,
    len2 = dx * dx + dy * dy;
  const t = clamp(((body.x - ax) * dx + (body.y - ay) * dy) / len2, 0, 1);
  const px = ax + dx * t,
    py = ay + dy * t;
  let nx = body.x - px,
    ny = body.y - py;
  const dist = Math.hypot(nx, ny);
  if (dist >= body.r) return;
  body.contact = true;
  if (dist < 0.00001) {
    nx = -dy / Math.sqrt(len2);
    ny = dx / Math.sqrt(len2);
  } else {
    nx /= dist;
    ny /= dist;
  }
  if (ny > 0.25) body.supportedAt = body.time;
  body.x = px + nx * (body.r + 0.01);
  body.y = py + ny * (body.r + 0.01);
  const hit = impulse(body, nx, ny, restitution, 0.07);
  if (hit > 2.5 && body.time - (body.cooldown.get(object.id) ?? -99) > 0.7) {
    body.cooldown.set(object.id, body.time);
    body.bounces++;
    event(body, 'bounce', text);
  }
}
function simulate(body, world, h) {
  body.contact = false;
  body.time += h;
  body.vy -= GRAVITY * h;
  // An exceptionally long journey enters a headwind. It still lands and rolls naturally;
  // no timer may freeze a star in the air or teleport it onto the ground.
  const headwind = body.time > 110 ? 0.28 : 0;
  body.vx *= Math.exp(-(0.009 + headwind) * h);
  body.vy *= Math.exp(-(0.004 + headwind) * h);
  body.x += body.vx * h;
  body.y += body.vy * h;
  body.rotation += body.spin * h;
  body.spin *= Math.exp(-0.05 * h);
  let material = 'snow';
  const nearby = nearStarObjects(world, body.x, 95);
  for (const o of nearby) {
    if ((o.type === 'river' || o.type === 'ice') && Math.abs(body.x - o.x) < o.width / 2)
      material = o.type;
    if (o.r) hitCircle(body, o, body.time);
    if (o.type === 'stable') {
      hitSegment(body, o.x - 13, o.y + 12, o.x, o.y + 23, 0.92, o, '마굿간 지붕에서 통통!');
      hitSegment(body, o.x, o.y + 23, o.x + 13, o.y + 12, 0.92, o, '마굿간 지붕에서 통통!');
      hitSegment(body, o.x - 12, o.y, o.x - 12, o.y + 12, 0.32, o, '마굿간 벽에 톡!');
      hitSegment(body, o.x + 12, o.y, o.x + 12, o.y + 12, 0.32, o, '마굿간 벽에 톡!');
    }
    if (o.type === 'tree')
      hitSegment(body, o.x, o.y - 18, o.x, o.y - 4, 0.28, o, '나무 줄기에 톡!');
  }
  body.grounded = false;
  const ground = groundHeight(body.x),
    slope = groundSlope(body.x);
  if (body.y - body.r <= ground) {
    const inv = 1 / Math.hypot(slope, 1),
      nx = -slope * inv,
      ny = inv;
    body.y = ground + body.r;
    body.grounded = true;
    body.supportedAt = body.time;
    const incoming = -(body.vx * nx + body.vy * ny);
    const hardBounce = incoming > 2.8;
    const restitution = material === 'river' ? 0.28 : material === 'ice' ? 0.78 : 0.81;
    impulse(
      body,
      nx,
      ny,
      hardBounce ? restitution : 0,
      material === 'river' ? 0.28 : material === 'ice' ? 0.005 : 0.045,
    );
    if (hardBounce) {
      body.bounces++;
      if (body.time - (body.cooldown.get('ground') ?? -99) > 0.22) {
        body.cooldown.set('ground', body.time);
        event(
          body,
          material === 'river' ? 'splash' : 'bounce',
          material === 'river'
            ? '물수제비! 물은 속도를 줄여요'
            : material === 'ice'
              ? '반짝 얼음! 더 멀리 미끄러져요'
              : '통! 눈 언덕에 튕겼어요',
        );
      }
    } else {
      const drag = body.time > 110 ? 8 : material === 'river' ? 6 : material === 'ice' ? 0.35 : 2.9;
      const tangent = (body.vx + body.vy * slope) * inv;
      const next = Math.sign(tangent) * Math.max(0, Math.abs(tangent) - drag * h);
      body.vx = next * inv;
      body.vy = next * slope * inv;
      body.spin = -next / body.r;
    }
    if (material === 'river') body.vx *= Math.exp(-2.0 * h);
  }
  body.surface = material;
  if (body.x < body.startX) {
    body.x = body.startX;
    body.vx = Math.max(0, body.vx);
  }
  // The distant course boundary acts as a soft snow bank instead of ending mid-flight.
  if (body.x > world.length - 30) {
    body.x = world.length - 30;
    body.vx = -Math.abs(body.vx) * 0.25;
  }
  body.distance = Math.max(0, body.x - body.startX);
  body.maxX = Math.max(body.maxX, body.x);
  body.maxHeight = Math.max(body.maxHeight, body.y - ground);
  const calm = body.time - body.supportedAt < 0.08 && Math.hypot(body.vx, body.vy) < 0.75;
  body.resting = calm ? body.resting + h : 0;
  if (body.resting > 1.1) {
    body.stopped = true;
    body.vx = 0;
    body.vy = 0;
    event(body, 'rest', '별이 포근하게 멈췄어요');
  }
}
export function stepStar(body, world, dt) {
  if (body.stopped) return body;
  body.accumulator += clamp(dt, 0, 0.25);
  while (body.accumulator + 1e-10 >= STAR_STEP && !body.stopped) {
    simulate(body, world, STAR_STEP);
    body.accumulator -= STAR_STEP;
  }
  return body;
}
