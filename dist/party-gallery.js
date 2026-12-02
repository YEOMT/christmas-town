import {
  clamp,
  mix,
  rng,
  shade,
  grad,
  glow,
  polygon,
  line,
  ellipse,
  rect,
  text,
  star,
  pine,
  drawScenery,
} from './party-paint.js';

const F = 515,
  CY = 184,
  EYE = 1.82,
  GRAVITY = 6.8;
const rails = [
  { z: 11.8, sy: 134 },
  { z: 9.0, sy: 205 },
  { z: 6.8, sy: 278 },
];
const specs = {
  normal: { label: '일반', radius: 0.414, points: 160 },
  small: { label: '작은 과녁', radius: 0.278, points: 260 },
  gold: { label: '황금', radius: 0.331, points: 450 },
  ice: { label: '얼음', radius: 0.425, points: 320 },
  turn: { label: '회전', radius: 0.406, points: 290 },
  safe: { label: '보호', radius: 0.4, points: -220 },
};
const order = [
  'normal',
  'ice',
  'safe',
  'small',
  'turn',
  'normal',
  'gold',
  'safe',
  'turn',
  'ice',
  'small',
  'normal',
];
export const galleryScreen = ({ x, y, z }) => ({
  x: 400 + (F * x) / z,
  y: CY - ((y - EYE) * F) / z,
});
function anchor(kind, depth) {
  const lane = rails[depth];
  return EYE + ((CY - lane.sy) * lane.z) / F;
}
function targetPose(a, time, easy) {
  const age = Math.max(0, time - a.born);
  const speed = a.speed * (easy ? 0.72 : 1) * Math.min(1.5, 1 + Math.max(0, time - 30) * 0.016);
  // Custom designs traverse their own rail, rather than an aim cursor moving for the player.
  const path = a.home + Math.sin(a.phase + age * speed) * a.travel;
  const rise = clamp(age / 0.27, 0, 1),
    sink = clamp((age - a.duration) / 0.32, 0, 1);
  const sway = a.kind === 'small' ? 0.32 : a.kind === 'gold' ? 0.24 : 0.078;
  const y =
    a.y + Math.sin(age * speed * 2.1 + a.phase) * sway - (1 - rise * (1 - sink)) * a.r * 1.8;
  return {
    x: path,
    y,
    z: a.z + Math.sin(age * 0.52 + a.phase) * (a.kind === 'small' ? 0.24 : 0.095),
    face: a.kind === 'turn' ? Math.cos(age * (easy ? 1.8 : 2.5) + a.phase) : 1,
  };
}
export function createGalleryModel(seed = 1, eventMode = false) {
  const random = rng(seed),
    sparkle = rng((seed ^ 0xab4738) >>> 0),
    easy = Boolean(eventMode);
  let serial = 0,
    nextSpawn = 0.55,
    cooldown = 0;
  const m = {
    time: 0,
    total: 60,
    easy,
    targets: [],
    balls: [],
    dust: [],
    feedback: [],
    events: [],
    score: 0,
    combo: 0,
    best: 0,
    hits: 0,
    shots: 0,
    protectedHits: 0,
    finished: false,
    aim: { x: 400, y: 205 },
    step,
    shoot,
    spawn,
    pose: (a) => targetPose(a, m.time, easy),
  };
  function spawn(kind = order[serial % order.length], lane = serial % 3, screenX = null) {
    const rail = rails[lane],
      k = specs[kind],
      index = serial++;
    const home = (((screenX ?? 135 + random() * 530) - 400) * rail.z) / F;
    const a = {
      id: index,
      kind,
      born: m.time,
      expired: false,
      hp: kind === 'ice' ? 2 : 1,
      hitAt: -9,
      fallAt: null,
      phase: random() * Math.PI * 2,
      home,
      y: anchor(kind, lane),
      z: rail.z,
      lane,
      speed: (0.68 + random() * 0.35) * (kind === 'small' ? 1.7 : kind === 'gold' ? 1.22 : 1),
      travel: ((0.48 + random() * 0.66) * rail.z) / 8,
      r: k.radius * (easy ? (kind === 'small' ? 1.62 : 1.41) : 1),
      duration: (kind === 'gold' ? 2.5 : kind === 'safe' ? 5.6 : 6.7) * (easy ? 1.24 : 1),
      variant: index % 3,
    };
    m.targets.push(a);
    return a;
  }
  const positions = [214, 416, 568, 607, 244, 397];
  for (let i = 0; i < 6; i++) {
    const a = spawn(order[i], i % 3, positions[i]);
    a.born = -i * 0.26;
  }
  function shoot(sx, sy) {
    if (m.finished || cooldown > 0 || !Number.isFinite(sx) || !Number.isFinite(sy)) return false;
    sx = clamp(sx, 28, 772);
    sy = clamp(sy, 61, 351);
    m.aim = { x: sx, y: sy };
    cooldown = 0.19;
    m.shots++;
    // The aim point is a ray through a rail plane. Flight time, curvature and collision are resolved later.
    const lane = rails.reduce((a, b) => (Math.abs(a.sy - sy) < Math.abs(b.sy - sy) ? a : b));
    const sx0 = 0.12,
      sy0 = 0.97,
      z0 = 1.75,
      vz = 22.8,
      end = lane.z,
      dt = (end - z0) / vz;
    const x = ((sx - 400) * end) / F,
      y = EYE + ((CY - sy) * end) / F;
    m.balls.push({
      x: sx0,
      y: sy0,
      z: z0,
      vx: (x - sx0) / dt,
      vy: (y - sy0 + GRAVITY * dt * dt * 0.5) / dt,
      vz,
      r: easy ? 0.091 : 0.074,
      trail: [],
    });
    m.events.push({ kind: 'throw' });
    return true;
  }
  function burst(x, y, kind) {
    const palette =
      kind === 'gold'
        ? ['#ffeab4', '#eac26f', '#fff9da']
        : kind === 'ice'
          ? ['#caedf1', '#9ccad9', '#ecffff']
          : ['#edf7f3', '#bad8dd', '#fff3d3'];
    for (let i = 0; i < 17; i++) {
      const a = sparkle() * Math.PI * 2,
        s = 20 + sparkle() * 98;
      m.dust.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 24,
        r: 1.1 + sparkle() * 3.5,
        life: 0.42 + sparkle() * 0.22,
        color: palette[i % 3],
      });
    }
  }
  function impact(target, offset) {
    const pose = m.pose(target),
      s = galleryScreen(pose);
    target.hitAt = m.time;
    burst(s.x, s.y, target.kind);
    if (target.kind === 'safe') {
      target.fallAt = m.time;
      m.combo = 0;
      m.protectedHits++;
      m.score = Math.max(0, m.score - 220);
      m.feedback.push({ x: s.x, y: s.y - 16, text: '보호 −220', life: 1.0, color: '#ffc3ab' });
      m.events.push({ kind: 'protected' });
      return;
    }
    m.hits++;
    target.hp--;
    const center = offset < 0.31;
    if (target.hp > 0) {
      m.score += 35;
      m.feedback.push({
        x: s.x,
        y: s.y - 14,
        text: '금이 갔어요 +35',
        life: 0.8,
        color: '#b2f3ff',
      });
      m.events.push({ kind: 'ice' });
      return;
    }
    target.fallAt = m.time;
    m.combo++;
    m.best = Math.max(m.best, m.combo);
    const pts = Math.round(
      specs[target.kind].points * (center ? 1.5 : 1) * (1 + Math.min(10, m.combo - 1) * 0.065),
    );
    m.score += pts;
    m.feedback.push({
      x: s.x,
      y: s.y - 14,
      text: (center ? '한가운데 ' : '') + '+' + pts,
      life: 0.88,
      color: center ? '#ffeb9c' : '#e8fffa',
    });
    m.events.push({ kind: center ? 'center' : 'hit' });
  }
  function advance(dt) {
    const previous = m.time;
    m.time += dt;
    cooldown = Math.max(0, cooldown - dt);
    nextSpawn -= dt;
    for (const a of m.targets) {
      if ((a.fallAt != null && m.time - a.fallAt > 0.46) || m.time - a.born > a.duration + 0.35)
        a.expired = true;
    }
    m.targets = m.targets.filter((a) => !a.expired);
    if (nextSpawn <= 0) {
      spawn();
      nextSpawn += (1.0 - (0.36 * m.time) / 60) * (easy ? 1.13 : 1);
    }
    for (const b of m.balls) {
      const prev = { x: b.x, y: b.y, z: b.z },
        oldVY = b.vy;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y += b.vy * dt - (GRAVITY * dt * dt) / 2;
      b.vy -= GRAVITY * dt;
      const pix = galleryScreen(prev);
      b.trail.unshift(pix);
      if (b.trail.length > 4) b.trail.pop();
      const contacts = [];
      for (const a of m.targets) {
        if (a.fallAt != null || m.time - a.born > a.duration) continue;
        const p0 = targetPose(a, previous, easy),
          p1 = m.pose(a),
          origin = prev.z - p0.z,
          closing = b.z - prev.z - (p1.z - p0.z);
        if (closing <= 0 || origin > 0 || origin + closing < 0) continue;
        const f = clamp(-origin / closing, 0, 1),
          ts = dt * f,
          x = prev.x + b.vx * ts,
          y = prev.y + oldVY * ts - (GRAVITY * ts * ts) / 2;
        const angle = mix(p0.face, p1.face, f);
        if (a.kind === 'turn' && angle < 0.13) continue;
        const dx = x - mix(p0.x, p1.x, f),
          dy = y - mix(p0.y, p1.y, f),
          rx = a.r * Math.abs(angle) + b.r * 0.63,
          ry = a.r + b.r * 0.63;
        const distance = Math.hypot(dx / rx, dy / ry);
        if (distance <= 1) contacts.push({ a, f, distance });
      }
      contacts.sort((a, b) => a.f - b.f);
      if (contacts.length) {
        impact(contacts[0].a, contacts[0].distance);
        b.done = true;
      } else if (b.z >= 15 || b.y < -0.85) {
        b.done = true;
        m.combo = 0;
      }
    }
    m.balls = m.balls.filter((b) => !b.done);
    for (const p of m.dust) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
    }
    m.dust = m.dust.filter((p) => p.life > 0);
    for (const e of m.feedback) {
      e.life -= dt;
      e.y -= 19 * dt;
    }
    m.feedback = m.feedback.filter((e) => e.life > 0);
    if (m.time >= m.total) m.finished = true;
  }
  function step(delta) {
    let left = clamp(delta, 0, 0.25);
    while (left > 0.0000001 && !m.finished) {
      const d = Math.min(1 / 60, left);
      advance(d);
      left -= d;
    }
  }
  return m;
}
function cottage(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  polygon(
    g,
    [
      [-21, 0],
      [-21, -25],
      [4, -30],
      [23, -19],
      [23, -3],
      [0, 4],
    ],
    '#987d80',
  );
  polygon(
    g,
    [
      [-26, -22],
      [-10, -43],
      [9, -43],
      [27, -20],
      [3, -25],
      [-5, -23],
    ],
    '#c8d7d7',
  );
  polygon(
    g,
    [
      [4, -28],
      [9, -42],
      [27, -20],
    ],
    '#94b2bd',
  );
  for (const d of [-13, -5]) rect(g, d, -18, 5, 7, 1, '#f7d794');
  rect(g, 12, -17, 6, 7, 1, '#d8bd90');
  g.restore();
}
function booth(g, t) {
  const painted = drawScenery(g, 'gallery', 0, 0, 800, 420);
  if (!painted) {
    g.fillStyle = grad(g, 0, 0, 0, 420, ['#304359', '#657f90', '#ccb8a4']);
    g.fillRect(0, 0, 800, 420);
    glow(g, 588, 75, 105, '#ffe1a653', '#ffe5b200');
    ellipse(g, 589, 78, 21, 21, '#f1d7a0');
    ellipse(g, 596, 72, 17, 17, '#8ca0a6');
    for (let i = 0; i < 56; i++) {
      const x = (i * 137 + 17) % 800,
        y = (i * 47 + 9) % 173;
      star(g, x, y, i % 6 === 0 ? 2.8 : 1.4, '#f5e5c3a0');
    }
    polygon(
      g,
      [
        [-10, 157],
        [67, 95],
        [115, 125],
        [182, 88],
        [233, 127],
        [327, 91],
        [389, 118],
        [469, 76],
        [540, 115],
        [609, 89],
        [683, 137],
        [764, 91],
        [812, 109],
        [812, 190],
        [-10, 190],
      ],
      '#75909d',
    );
    polygon(
      g,
      [
        [427, 108],
        [469, 76],
        [498, 96],
        [478, 89],
        [474, 92],
        [461, 87],
        [454, 96],
        [448, 96],
      ],
      '#b1c4c7',
    );
    g.fillStyle = '#b3c8cb';
    g.beginPath();
    g.moveTo(0, 164);
    g.bezierCurveTo(208, 115, 335, 181, 515, 144);
    g.bezierCurveTo(640, 120, 709, 156, 800, 140);
    g.lineTo(800, 400);
    g.lineTo(0, 400);
    g.fill();
    for (let i = 0; i < 16; i++) {
      const x = i * 57 - 10,
        y = 150 + ((i * 13) % 24);
      if (i % 3 === 1) cottage(g, x, y, 0.56);
      else pine(g, x, y, 0.36 + (i % 3) * 0.1, true, '#58808b');
    }
    const wood = grad(g, 0, 348, 0, 420, ['#d6b88a', '#9b785d', '#795c53', '#5b4c4e']);
    rect(g, 0, 345, 800, 75, 0, wood);
    rect(g, 0, 342, 800, 12, 5, grad(g, 0, 342, 0, 354, ['#eaddba', '#e6c592', '#9f795e']));
    for (let i = 0; i < 32; i++) {
      const y = 360 + ((i * 19) % 58),
        x = (i * 83) % 783;
      line(
        g,
        [
          [x, y],
          [x + 19, y - 1],
          [x + 36, y + 1],
        ],
        '#806653',
        0.7,
      );
    }
    for (const side of [0, 1]) {
      const x = side ? 772 : 7;
      rect(
        g,
        x,
        0,
        22,
        345,
        3,
        grad(g, x, 0, x + 22, 0, ['#674e54', '#af8667', '#d4af7f', '#72595b']),
      );
      for (let j = 0; j < 7; j++) {
        const y = 59 + j * 42;
        ellipse(g, x + 11, y, 4.1, 4.1, '#b89b72');
        ellipse(g, x + 10, y - 1, 1.5, 1.5, '#ecd1a1');
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 52 - 12,
        even = i % 2 === 0,
        c = even ? '#a75560' : '#ecdbba',
        dark = even ? '#874953' : '#c9b697';
      polygon(
        g,
        [
          [x + 8, 0],
          [x + 59, 0],
          [x + 52, 27],
          [x - 1, 27],
        ],
        c,
      );
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(x - 1, 27);
      g.lineTo(x + 52, 27);
      g.quadraticCurveTo(x + 48, 52, x + 27, 53);
      g.quadraticCurveTo(x + 5, 52, x - 1, 27);
      g.fill();
      line(
        g,
        [
          [x + 1, 27],
          [x + 49, 27],
        ],
        shade(c, 1.07),
        2,
      );
    }
    for (let i = 0; i < 23; i++) {
      const x = 14 + i * 35,
        y = 52 + Math.sin(i * 0.61) * 3;
      ellipse(g, x, y, 2.5, 3.3, i % 3 ? '#fff0b3' : '#f8c9a3');
    }
  }
  for (const [i, r] of rails.entries()) {
    const base = r.sy + 36 + i * 4,
      left = 80 - i * 14,
      right = 720 + i * 14;
    polygon(
      g,
      [
        [left + 5, base - 2],
        [right - 6, base - 2],
        [right, base + 2],
        [left, base + 2],
      ],
      '#d4e4db',
    );
    rect(
      g,
      left,
      base + 2,
      right - left,
      8,
      3,
      grad(g, 0, base, 0, base + 10, ['#b49b78', '#856f57', '#615c53']),
    );
    line(
      g,
      [
        [left + 4, base + 4],
        [right - 4, base + 4],
      ],
      '#cfb38a',
      1,
    );
    for (let j = 0; j < 10; j++) {
      const pos = left + 12 + (j * (right - left - 28)) / 9;
      ellipse(g, pos, base + 6, 1.45, 1.2, '#cfb38c');
    }
  }
  for (let i = 0; i < 35; i++) {
    const x = (i * 113 + t * ((i % 3) + 1) * 4) % 800,
      y = 62 + ((i * 73 + t * 17) % 266);
    ellipse(g, x, y, 1.1, 1.1, '#fff9e97e');
  }
  // A basket of snowballs gives each throw a visible origin in the foreground.
  ellipse(g, 95, 394, 53, 10, '#624c4c');
  polygon(
    g,
    [
      [48, 368],
      [140, 368],
      [128, 397],
      [61, 397],
    ],
    '#966c51',
  );
  for (let i = 0; i < 6; i++)
    line(
      g,
      [
        [58 + i * 14, 373],
        [63 + i * 12, 394],
      ],
      '#bf936c',
      2,
    );
  for (const [x, y, r] of [
    [62, 370, 12],
    [82, 367, 15],
    [111, 367, 13],
    [95, 355, 12],
    [128, 372, 12],
  ]) {
    ellipse(g, x, y, r, r, '#cbdcde');
    ellipse(g, x - 2, y - 2, r * 0.83, r * 0.82, '#f1f2e5');
  }
  line(
    g,
    [
      [47, 374],
      [93, 380],
      [141, 374],
    ],
    '#caa27a',
    4,
  );
}
function bull(g, x, y, r, accent = '#a85c65') {
  ellipse(g, x, y, r, r, '#fff0cf');
  ellipse(g, x, y, r * 0.77, r * 0.77, accent);
  ellipse(g, x, y, r * 0.51, r * 0.51, '#f4dfb7');
  ellipse(g, x, y, r * 0.24, r * 0.24, accent);
}
function drawPlate(g, a, p, now) {
  const s = galleryScreen(p),
    r = (a.r * F) / p.z,
    age = now - a.born,
    fall = a.fallAt == null ? 0 : clamp((now - a.fallAt) / 0.46, 0, 1);
  const enter = clamp(age / 0.27, 0, 1),
    leave = clamp((age - a.duration) / 0.32, 0, 1),
    visible = enter * (1 - leave);
  if (!visible) return;
  const cy = s.y,
    sw = Math.abs(p.face),
    sx = a.kind === 'turn' ? Math.max(0.1, sw) : 1;
  g.save();
  g.translate(s.x, cy + r * 1.35);
  g.scale(1, Math.max(0.08, Math.cos(fall * Math.PI * 0.5)));
  g.translate(0, -r * 1.35);
  const recoil = Math.max(0, 1 - (now - a.hitAt) / 0.4);
  g.rotate(Math.sin((now - a.hitAt) * 38) * recoil * 0.09);
  const k = r / 25;
  g.scale(k, k);
  ellipse(g, 0, 34, 17, 3.3, '#324c5a42');
  rect(g, -3, -1, 6, 34, 2, '#92755b', '#705e5a');
  ellipse(g, 0, 33, 6, 3, '#695c5a');
  g.scale(sx, 1);
  if (a.kind === 'safe') {
    if (a.variant === 0) {
      rect(g, -24, -21, 48, 42, 2, '#b67e72', '#785a5a', 2);
      polygon(
        g,
        [
          [-27, -23],
          [11, -29],
          [27, -21],
          [-12, -15],
        ],
        '#dfa794',
      );
      rect(g, -28, -21, 55, 9, 2, '#e6ac94', '#94665e');
      rect(g, -3, -22, 8, 42, 1, '#dea969');
      ellipse(g, -6, -26, 9, 4, '#d7a560', -0.35);
      ellipse(g, 7, -26, 9, 4, '#e9b575', 0.36);
    } else if (a.variant === 1) {
      glow(g, 0, -4, 34, '#ffdd855e', '#ffd27100');
      polygon(
        g,
        [
          [-19, -19],
          [-8, -30],
          [8, -30],
          [19, -19],
          [14, 20],
          [-14, 20],
        ],
        '#8c715b',
        '#69575a',
        2,
      );
      polygon(
        g,
        [
          [-13, -16],
          [13, -16],
          [10, 13],
          [-10, 13],
        ],
        '#ffe0a1',
      );
      line(
        g,
        [
          [0, -18],
          [0, 16],
        ],
        '#9b785c',
        3,
      );
      rect(g, -18, 15, 36, 7, 3, '#b39474');
    } else {
      ellipse(g, 0, -1, 21, 22, grad(g, -20, -17, 13, 18, ['#a8cbc1', '#69a29e', '#518089']));
      rect(g, -7, -28, 14, 6, 1, '#dfbf83');
      star(g, 0, -1, 12, '#efcf90', 6);
    }
    rect(g, -21, 19, 42, 15, 5, '#764b48', '#ecb7a4');
    text(g, '보호', 0, 26, 11, '#ffebdb');
  } else if (a.kind === 'ice') {
    const shape = [
      [-23, -16],
      [-10, -27],
      [15, -23],
      [25, -9],
      [20, 17],
      [3, 26],
      [-18, 18],
    ];
    polygon(g, shape, grad(g, -24, -20, 25, 23, ['#d9f5f4', '#9bcbdf', '#6398ad']), '#e2fffb', 2);
    polygon(
      g,
      [
        [-23, -16],
        [-10, -27],
        [15, -23],
        [4, -12],
      ],
      '#c9ebee',
    );
    bull(g, 1, 0, 14, '#6799b4');
    if (a.hp === 1) {
      line(
        g,
        [
          [-13, -22],
          [-4, -10],
          [-10, -4],
          [1, 4],
          [-4, 12],
          [4, 21],
        ],
        '#ebffff',
        2.8,
      );
      line(
        g,
        [
          [1, 4],
          [11, 3],
          [17, 12],
        ],
        '#5e8ea2',
        2,
      );
    }
    for (const x of [-4, 4])
      ellipse(g, x, 17, 2.1, 2.1, x < 0 && a.hp === 1 ? '#6097a6' : '#f4fffb');
  } else if (a.kind === 'gold') {
    star(g, 0, -1, 29, '#9d744b', 5, 0.1);
    star(g, -1, -3, 27, '#e7ba5e', 5, 0.1);
    star(g, -2, -5, 20, '#f9dd87', 5, 0.1);
    bull(g, -1, -2, 11, '#be8650');
    star(g, 18, -18, 5.5, '#fff0b2');
  } else if (a.kind === 'small') {
    ellipse(g, 0, -2, 23, 22, '#435f70');
    ellipse(g, 0, 3, 15, 16, '#f1e8d4');
    ellipse(g, -8, -8, 2.1, 2.1, '#253747');
    ellipse(g, 8, -8, 2.1, 2.1, '#253747');
    polygon(
      g,
      [
        [-4, -6],
        [6, -6],
        [0, -2],
      ],
      '#d69a61',
    );
    bull(g, 0, 3, 9, '#ad6572');
  } else if (a.kind === 'turn' && p.face <= 0) {
    ellipse(g, 0, 0, 25, 25, '#967b69');
    ellipse(g, 0, 0, 21, 21, '#ab9075');
    line(
      g,
      [
        [-12, -14],
        [10, 13],
      ],
      '#8e7567',
      3,
    );
  } else if (a.kind === 'turn') {
    ellipse(g, 0, 0, 26, 26, '#9a7165');
    bull(g, 0, -1, 23, '#779b9c');
    star(g, 0, -1, 5, '#e9b973');
  } else {
    ellipse(g, 0, 3, 23, 22, '#c0d6d8');
    ellipse(g, -2, 0, 22, 21, '#f3f0df');
    ellipse(g, 0, -21, 15, 14, '#e8edde');
    rect(g, -14, -36, 27, 5, 2, '#627888');
    rect(g, -9, -47, 19, 13, 3, '#536a80');
    rect(g, -9, -38, 19, 4, 0, '#cd8c80');
    ellipse(g, -5, -23, 1.6, 1.6, '#415461');
    ellipse(g, 5, -23, 1.6, 1.6, '#415461');
    polygon(
      g,
      [
        [0, -20],
        [10, -19],
        [0, -16],
      ],
      '#ca8a57',
    );
    rect(g, -13, -11, 27, 5, 2, '#ae6c74');
    bull(g, 0, 4, 13);
  }
  g.restore();
}
export function drawGallery(g, m) {
  booth(g, m.time);
  m.targets
    .slice()
    .sort((a, b) => b.z - a.z)
    .forEach((a) => drawPlate(g, a, m.pose(a), m.time));
  for (const b of m.balls) {
    const p = galleryScreen(b),
      r = clamp((b.r * F) / b.z, 2.6, 20);
    if (b.trail.length > 1)
      line(g, [[p.x, p.y], ...b.trail.map((t) => [t.x, t.y])], '#e1f8fa6d', r * 0.7);
    ellipse(g, p.x, p.y, r, r, '#b4d4dc');
    ellipse(g, p.x - r * 0.16, p.y - r * 0.2, r * 0.81, r * 0.78, '#f9fbeb');
  }
  for (const p of m.dust) {
    g.globalAlpha = clamp(p.life * 3, 0, 1);
    ellipse(g, p.x, p.y, p.r, p.r, p.color);
  }
  g.globalAlpha = 1;
  for (const e of m.feedback) {
    g.globalAlpha = clamp(e.life * 3, 0, 1);
    rect(g, e.x - 52, e.y - 8, 104, 17, 8, '#304858d1');
    text(g, e.text, e.x, e.y, 12, e.color);
  }
  g.globalAlpha = 1;
  const a = m.aim;
  g.save();
  g.lineWidth = 1.5;
  g.strokeStyle = '#fff4d0cc';
  g.beginPath();
  g.arc(a.x, a.y, 10, 0, 2 * Math.PI);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const s = (i * Math.PI) / 2,
      x = Math.cos(s),
      y = Math.sin(s);
    line(
      g,
      [
        [a.x + x * 7, a.y + y * 7],
        [a.x + x * 15, a.y + y * 15],
      ],
      '#3a5e68cc',
      1.7,
    );
  }
  g.restore();
  rect(g, 233, 360, 334, 36, 14, '#3b5059', '#c0a376', 1.5);
  text(g, m.score.toLocaleString('ko-KR') + '점', 320, 378, 20, '#ffe5aa');
  text(g, m.combo > 1 ? m.combo + '연속 명중' : '눈덩이 사격장', 475, 378, 15, '#d3dfd8');
}
export function galleryStation(ui) {
  const m = createGalleryModel(ui.ctx.seed, ui.ctx.eventMode === true),
    held = new Set();
  let previous = -1,
    done = false;
  const fire = (x, y) => {
    if (m.shoot(x, y)) ui.tone(51, 0.08);
  };
  ui.listen(ui.canvas, 'pointermove', (e) => {
    if (e.pointerType !== 'touch') m.aim = ui.point(e);
  });
  ui.listen(ui.canvas, 'pointerdown', (e) => {
    e.preventDefault();
    const p = ui.point(e);
    fire(p.x, p.y);
  });
  const keyboard = ui.button('조준한 곳에 던지기', () => fire(m.aim.x, m.aim.y), 'party-primary');
  ui.footer.append(
    ui.ctx.element('span', 'party-help', '과녁을 바로 터치해요 · 키보드 방향키 + 스페이스'),
    keyboard,
  );
  ui.listen(
    window,
    'keydown',
    (e) => {
      if (e.target?.closest?.('input,textarea,select')) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
        held.add(e.code);
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        fire(m.aim.x, m.aim.y);
      }
    },
    true,
  );
  ui.listen(window, 'keyup', (e) => held.delete(e.code));
  ui.listen(window, 'blur', () => held.clear());
  ui.listen(document, 'visibilitychange', () => held.clear());
  function update(dt) {
    if (done) return;
    const dx = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')),
      dy = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
    if (dx || dy)
      m.aim = {
        x: clamp(m.aim.x + dx * 240 * dt, 30, 770),
        y: clamp(m.aim.y + dy * 240 * dt, 60, 340),
      };
    m.step(dt);
    for (const event of m.events.splice(0)) {
      if (event.kind === 'protected') {
        ui.tone(44, 0.21);
        ui.hint('보호 표적은 지나가게 두세요.');
      } else if (event.kind === 'ice') {
        ui.tone(84, 0.09);
        ui.hint('얼음에 금이 갔어요. 한 번 더!');
      } else if (event.kind === 'hit' || event.kind === 'center')
        ui.tone(event.kind === 'center' ? 81 : 73, 0.12);
    }
    const stat = m.hits + '/' + m.shots;
    if (previous !== stat) {
      previous = stat;
      ui.hud('명중', m.hits, Math.max(m.shots, 1));
    }
    ui.badge(Math.ceil(Math.max(0, 60 - m.time)) + '초');
    drawGallery(ui.g, m);
    if (m.finished) {
      done = true;
      ui.finish(
        m.score,
        '눈덩이 사격을 마쳤어요',
        [
          ['눈덩이 명중', m.hits + ' / ' + m.shots],
          ['최고 연속 명중', m.best + '회'],
          ['보호 표적 명중', m.protectedHits + '회'],
        ],
        m.time,
      );
    }
  }
  ui.hint(
    m.easy
      ? '행사 모드 · 조금 더 크고 느린 과녁을 맞혀요.'
      : '움직이는 과녁보다 살짝 앞을 조준해요. ‘보호’ 표시는 지켜 주세요.',
  );
  update(0);
  return update;
}
