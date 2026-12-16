// Small deterministic rigid-body solver for the star toss. World units are metres.
// The star uses a circular collision hull, slope normals, restitution and rolling drag.
export const STAR_STEP = 1 / 240;
export const STAR_WORLD_LENGTH = 18000;
export const STAR_START_X = 15;
export const STAR_FINISH_METRES = 1700;
export const STAR_OBSERVE_SECONDS = 1;
export const STAR_FLIGHT_SPEED = 1.4;
export const STAR_MAX_SPEED = 150;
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
export function createStarWorld(seed = 37, finishX = null) {
  const rnd = random(seed >>> 0);
  const objects = [];
  // Every circuit contains the ten party-course interactions, plus the original
  // friendly travellers and terrain. Each object has a readable, distinct silhouette.
  const types = [
    'spring',
    'ice',
    'stable',
    'bell',
    'tree',
    'windmill',
    'snowman',
    'cannon',
    'updraft',
    'giftpile',
    'camel',
    'river',
    'shepherd',
    'rock',
  ];
  // Keep a clear approach around the stable, even on a randomized practice course.
  const limit = finishX == null ? STAR_WORLD_LENGTH - 300 : finishX - 88;
  for (let i = 0, x = 115; x < limit; i++) {
    const type = types[i % types.length];
    const width = type === 'river' ? 34 + rnd() * 34 : type === 'ice' ? 70 + rnd() * 40 : 0;
    const o = { id: i, type, x, y: groundHeight(x), width, phase: rnd() * Math.PI * 2 };
    if (type === 'rock') Object.assign(o, { r: 4 + rnd() * 4, y: o.y + 2.2 });
    if (type === 'tree') Object.assign(o, { r: 9, y: o.y + 18 });
    if (type === 'camel') Object.assign(o, { r: 5.5, y: o.y + 5.4 });
    if (type === 'shepherd') Object.assign(o, { r: 8, y: o.y - 5.5 });
    if (type === 'spring') Object.assign(o, { r: 7, y: o.y + 1.3 });
    if (type === 'bell') Object.assign(o, { r: 5.8, y: o.y + 19 });
    if (type === 'windmill') Object.assign(o, { y: o.y + 24, arm: 15, omega: -1.7 });
    if (type === 'snowman') Object.assign(o, { r: 6.5, y: o.y + 6.2 });
    if (type === 'cannon') Object.assign(o, { r: 7, y: o.y + 5.5, angle: 32 + rnd() * 10 });
    if (type === 'updraft') Object.assign(o, { width: 40, height: 78 });
    if (type === 'giftpile') Object.assign(o, { r: 8.5, y: o.y + 6 });
    objects.push(o);
    if (i % 3 === 1 && (finishX == null || x + 42 < limit)) {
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
  return { seed, objects, buckets, length: finishX ?? STAR_WORLD_LENGTH, finishX };
}
export function createBethlehemCourse(seed = 37) {
  return createStarWorld(seed, STAR_START_X + STAR_FINISH_METRES);
}
// Round once in decimetres for both the live meter and the submitted raw score.
// A bounce back moves the meter back, even after a much longer outward flight.
export function starDistancePoints(body) {
  return Math.round(Math.max(0, body.x - body.startX) * 10);
}
export function nearStarObjects(world, x, radius = 200) {
  if (!Number.isFinite(x) || !Number.isFinite(radius) || radius < 0) return [];
  const found = [];
  const start = Math.max(-2, Math.floor((x - radius) / 160));
  const end = Math.min(Math.ceil(STAR_WORLD_LENGTH / 160), Math.floor((x + radius) / 160));
  for (let bucket = start; bucket <= end; bucket++)
    found.push(...(world.buckets.get(bucket) || []));
  return found;
}
export function objectPosition(o, time) {
  if (o.type === 'bell')
    return {
      x: o.x + Math.sin(time * 2 + (o.phase || 0)) * 2.2,
      y: o.y + Math.cos(time * 2 + (o.phase || 0)) * 0.5,
    };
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
  const x = options.x ?? STAR_START_X;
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
    arrived: false,
    distance: 0,
    maxX: x,
    maxHeight: 0,
    startX: x,
    power,
    overhit,
    bounces: 0,
    boosts: 0,
    usedBoosts: new Set(),
    objectStates: new Map(),
    capture: null,
    cooldown: new Map(),
    events: [],
    surface: 'snow',
    eventSerial: 0,
    supportedAt: -99,
  };
}
function event(body, kind, text, x = body.x, y = body.y, object = null) {
  body.events.push({
    id: ++body.eventSerial,
    kind,
    text,
    x,
    y,
    time: body.time,
    objectId: object?.id,
    objectType: object?.type,
  });
  if (body.events.length > 32) body.events.shift();
}
function markObject(body, o, extra = {}) {
  const state = { ...body.objectStates.get(o.id), hitAt: body.time, ...extra };
  body.objectStates.set(o.id, state);
  return state;
}
export function windmillBlades(o, time) {
  const angle = (o.phase || 0) + time * (o.omega ?? -1.7),
    arm = o.arm || 15;
  return Array.from({ length: 4 }, (_, i) => {
    const a = angle + (i * Math.PI) / 2;
    return {
      ax: o.x + Math.cos(a) * 2,
      ay: o.y + Math.sin(a) * 2,
      bx: o.x + Math.cos(a) * arm,
      by: o.y + Math.sin(a) * arm,
    };
  });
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
  if (body.objectStates.get(o.id)?.destroyed) return;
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
  if (o.type === 'cannon' && !body.usedBoosts.has(o.id) && body.time < 110) {
    body.usedBoosts.add(o.id);
    body.capture = { object: o, age: 0, fromX: body.x, fromY: body.y };
    body.vx = body.vy = 0;
    body.resting = 0;
    markObject(body, o);
    event(body, 'capture', '별 대포에 쏙! 하나, 둘…', pos.x, pos.y, o);
    return;
  }
  const boost = ['spring', 'camel', 'shepherd', 'bird', 'tree'].includes(o.type);
  const incomingVx = body.vx,
    incomingVy = body.vy;
  const hit = impulse(
    body,
    nx,
    ny,
    o.type === 'rock'
      ? 0.88
      : o.type === 'tree'
        ? 0.94
        : o.type === 'bell'
          ? 0.96
          : o.type === 'snowman' || o.type === 'giftpile'
            ? 0.12
            : 0.86,
    o.type === 'snowman' || o.type === 'giftpile' ? 0.24 : 0.04,
  );
  if (!active || hit < 1.5) return;
  body.cooldown.set(o.id, body.time);
  body.bounces++;
  markObject(body, o);
  if (o.type === 'snowman' || o.type === 'giftpile') {
    markObject(body, o, {
      destroyed: true,
      impact: clamp(hit, 2, 65),
      direction: Math.sign(incomingVx) || 1,
    });
    body.vx = incomingVx * (o.type === 'snowman' ? 0.54 : 0.72);
    body.vy = incomingVy * 0.42;
    event(
      body,
      'break',
      o.type === 'snowman' ? '눈사람이 사르르! 속도가 줄었어요' : '선물이 와르르! 길이 열렸어요',
      pos.x,
      pos.y,
      o,
    );
    return;
  }
  if (boost && !body.usedBoosts.has(o.id) && body.time < 110) {
    body.usedBoosts.add(o.id);
    body.boosts++;
    if (o.type === 'bird') {
      body.vx = Math.min(125, Math.max(body.vx, 28) + 19);
      body.vy = Math.max(body.vy, 16) + 12;
      event(body, 'boost', '새의 날갯바람 + 가속');
    } else if (o.type === 'tree') {
      body.vx = Math.max(body.vx, 19) + 10;
      body.vy = Math.max(body.vy, 31);
      event(body, 'boost', '전나무 가지가 퉁! 다시 날아요', pos.x, pos.y, o);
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
            : '트램펄린! 훨씬 높이',
        pos.x,
        pos.y,
        o,
      );
    }
  } else if (o.type === 'bell') event(body, 'bell', '댕—! 대형 종에서 반짝 반동', pos.x, pos.y, o);
  else if (o.type === 'tree') event(body, 'bounce', '전나무 가지에서 통통!', pos.x, pos.y, o);
  else if (o.type === 'rock') event(body, 'bounce', '바위에 튕겼어요!');
}
function hitSegment(body, ax, ay, bx, by, restitution, object, text, surface = null) {
  const dx = bx - ax,
    dy = by - ay,
    len2 = dx * dx + dy * dy;
  if (!Number.isFinite(len2) || len2 < 1e-12) return null;
  const t = clamp(((body.x - ax) * dx + (body.y - ay) * dy) / len2, 0, 1);
  const px = ax + dx * t,
    py = ay + dy * t;
  let nx = body.x - px,
    ny = body.y - py;
  const dist = Math.hypot(nx, ny);
  if (dist >= body.r) return null;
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
  if (surface) {
    body.vx -= surface.vx;
    body.vy -= surface.vy;
  }
  const hit = impulse(body, nx, ny, restitution, 0.07);
  if (surface) {
    body.vx += surface.vx;
    body.vy += surface.vy;
  }
  if (hit > 2.5 && body.time - (body.cooldown.get(object.id) ?? -99) > 0.7) {
    body.cooldown.set(object.id, body.time);
    body.bounces++;
    markObject(body, object);
    event(body, 'bounce', text, px, py, object);
  }
  return { hit, x: px, y: py };
}
function simulate(body, world, h) {
  body.contact = false;
  body.time += h;
  if (body.capture) {
    const c = body.capture,
      o = c.object,
      angle = ((o.angle || 36) * Math.PI) / 180;
    c.age += h;
    const t = clamp(c.age / 0.32, 0, 1);
    body.x = c.fromX + (o.x + Math.cos(angle) * 12 - c.fromX) * t;
    body.y = c.fromY + (o.y + Math.sin(angle) * 12 - c.fromY) * t;
    if (t >= 1) {
      body.vx = Math.cos(angle) * 91;
      body.vy = Math.sin(angle) * 91;
      body.spin = -24;
      body.boosts++;
      body.capture = null;
      markObject(body, o, { firedAt: body.time });
      event(body, 'boost', '펑! 별 대포가 다시 멀리 쏴요', o.x, o.y, o);
    }
    body.distance = Math.max(0, body.x - body.startX);
    body.maxX = Math.max(body.maxX, body.x);
    body.maxHeight = Math.max(body.maxHeight, body.y - groundHeight(body.x));
    return;
  }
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
  // The light over the manger catches horizontal travel. Gravity keeps
  // working, so even an airborne arrival must land and settle on the snow.
  // Resolve the finish at the same 0.1 m precision as the scoreboard.
  if (world.finishX != null && (body.arrived || body.x >= world.finishX - 0.05)) {
    if (!body.arrived) {
      body.arrived = true;
      body.vy *= 0.28;
      body.spin *= 0.22;
      body.resting = 0;
      event(body, 'arrival', '베들레헴에 도착했어요!', world.finishX, body.y);
    }
    body.x = world.finishX;
    body.vx = 0;
  }
  let material = 'snow';
  const nearby = nearStarObjects(world, body.x, 95);
  for (const o of nearby) {
    if ((o.type === 'river' || o.type === 'ice') && Math.abs(body.x - o.x) < o.width / 2)
      material = o.type;
    if (o.type === 'snowman') hitCircle(body, { ...o, y: o.y + 8, r: 4.7 }, body.time);
    if (o.r && !(o.type === 'snowman' && body.objectStates.get(o.id)?.destroyed))
      hitCircle(body, o, body.time);
    if (body.capture) break;
    if (o.type === 'updraft') {
      const inside =
        Math.abs(body.x - o.x) < o.width / 2 && body.y > o.y && body.y < o.y + o.height;
      if (inside && !body.usedBoosts.has(o.id) && body.time < 110) {
        body.usedBoosts.add(o.id);
        body.boosts++;
        markObject(body, o, { until: body.time + 1.5 });
        event(body, 'boost', '상승기류! 별이 둥실 떠올라요', o.x, body.y, o);
      }
      if (inside && body.time < (body.objectStates.get(o.id)?.until || 0)) {
        body.vy = Math.min(58, body.vy + 53 * h);
        body.vx += 9 * h;
      }
    }
    if (o.type === 'windmill' && body.time < 110) {
      for (const blade of windmillBlades(o, body.time)) {
        const surface = {
          vx: -(o.omega ?? -1.7) * (body.y - o.y),
          vy: (o.omega ?? -1.7) * (body.x - o.x),
        };
        const contact = hitSegment(
          body,
          blade.ax,
          blade.ay,
          blade.bx,
          blade.by,
          0.86,
          o,
          '풍차 날개에 탁!',
          surface,
        );
        if (contact?.hit > 1 && !body.usedBoosts.has(o.id) && body.time < 110) {
          body.usedBoosts.add(o.id);
          body.boosts++;
          body.vx = Math.max(35, body.vx + 18);
          body.vy = Math.max(30, body.vy + 14);
          markObject(body, o);
          event(body, 'boost', '회전 풍차! 날개를 타고 재발사', contact.x, contact.y, o);
        }
      }
    }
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
    const restitution = body.arrived
      ? 0.19
      : material === 'river'
        ? 0.28
        : material === 'ice'
          ? 0.78
          : 0.81;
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
  // All energy transfers are bounded, even when a rotating blade and another
  // spring are struck during the same fixed step.
  const speed = Math.hypot(body.vx, body.vy);
  if (speed > STAR_MAX_SPEED) {
    body.vx *= STAR_MAX_SPEED / speed;
    body.vy *= STAR_MAX_SPEED / speed;
  }
  if (body.x < body.startX) {
    body.x = body.startX;
    body.vx = Math.max(0, body.vx);
  }
  // The distant course boundary acts as a soft snow bank instead of ending mid-flight.
  if (body.arrived) body.vx = 0;
  if (world.finishX == null && body.x > world.length - 30) {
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
// A corrupt shot must never reach either the spatial index or the score table.
function validateStar(b) {
  if (
    ![b.x, b.y, b.vx, b.vy, b.rotation, b.spin, b.time, b.accumulator, b.startX, b.r].every(
      Number.isFinite,
    ) ||
    Math.abs(b.x) > STAR_WORLD_LENGTH * 2 ||
    Math.abs(b.y) > 100000 ||
    b.r <= 0 ||
    Math.abs(b.vx) > 1e5 ||
    Math.abs(b.vy) > 1e5 ||
    Math.abs(b.rotation) > 1e8 ||
    b.accumulator > 0.51 ||
    b.accumulator < -1e-6 ||
    b.time > 240
  )
    throw new RangeError('star: invalid trajectory');
}
export function stepStar(body, world, dt, { speed = 1 } = {}) {
  validateStar(body);
  if (!Number.isFinite(dt) || !Number.isFinite(speed)) throw new RangeError('star: invalid clock');
  if (body.stopped) return body;
  body.accumulator += clamp(dt, 0, 0.25) * clamp(speed, 0.25, 2);
  for (let i = 0; i < 121 && body.accumulator + 1e-10 >= STAR_STEP && !body.stopped; i++) {
    simulate(body, world, STAR_STEP);
    body.accumulator -= STAR_STEP;
    validateStar(body);
  }
  return body;
}

// Trajectory diagnostics only. The result and HUD use starDistancePoints.
export function bestStarDistance(body) {
  return Math.max(0, body.maxX - body.startX);
}

// Only change playback time. Every collision still runs at STAR_STEP, including
// fast-forward through rolls, backward motion and unusually long flights.
export function advanceStarView(body, world, dt, age, settling = false) {
  const slow = body.vx <= 5 || (body.time - body.supportedAt < 0.12 && Math.abs(body.vy) < 3);
  const nearManger = world.finishX != null && world.finishX - body.x < 100;
  const speed =
    nearManger && !settling
      ? 2.2
      : age > 20
        ? 16
        : age > 14
          ? 8
          : slow && age > 1.5
            ? 5
            : age > 2.5
              ? 2.6
              : STAR_FLIGHT_SPEED;
  validateStar(body);
  if (!Number.isFinite(dt + age)) throw new RangeError('star: clock');
  // Cap work per animation frame and carry pending simulated time forward.
  let remaining = (body.pendingTime ?? 0) + clamp(dt, 0, 0.25) * speed;
  if (!Number.isFinite(remaining) || remaining > 240) throw new RangeError('star: backlog');
  const deadline = performance.now() + 5;
  for (let i = 0; i < 8 && remaining > 1e-10 && !body.stopped; i++) {
    const step = Math.min(0.2, remaining);
    stepStar(body, world, step);
    remaining -= step;
    if (performance.now() >= deadline) break;
  }
  body.pendingTime = body.stopped ? 0 : remaining;
  return body;
}
