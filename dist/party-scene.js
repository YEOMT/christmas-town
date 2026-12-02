import { createDiceRoll, stepDiceRoll, DICE_FACES, DICE_HALF } from './dice-physics.js';
import { Vec3 } from './vendor/cannon-es.js';
import { drawAvatar } from './avatar.js';

export const PARTY_WORLD = Object.freeze({ width: 1536, height: 1024 });
// Clockwise route follows the actual cobbled road, including its wooden lake bridge.
export const BOARD_PATH = Object.freeze(
  [
    [768, 824],
    [586, 846],
    [405, 824],
    [220, 762],
    [60, 667],
    [42, 531],
    [99, 426],
    [231, 356],
    [338, 289],
    [395, 221],
    [553, 239],
    [710, 251],
    [862, 199],
    [1012, 244],
    [1172, 269],
    [1328, 306],
    [1422, 389],
    [1469, 483],
    [1490, 584],
    [1455, 680],
    [1313, 749],
    [1164, 790],
    [1005, 816],
    [883, 833],
  ].map(([x, y], index) => Object.freeze({ x, y, index })),
);
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mod = (v, n) => ((v % n) + n) % n;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const DEFAULT_TYPES = [
  'start',
  'name3',
  'event',
  'name3',
  'item',
  'normal',
  'name3',
  'event',
  'choice',
  'name3',
  'item',
  'name3',
  'normal',
  'event',
  'name3',
  'choice',
  'name3',
  'item',
  'event',
  'name3',
  'normal',
  'name3',
  'event',
  'name3',
];
const TYPE = {
  start: { color: '#edc776', ink: '#4f3931', label: '출발 · 완주' },
  name3: { color: '#a0d7c5', ink: '#244943', label: 'Name 3' },
  event: { color: '#d6a9d8', ink: '#50395f', label: '뜻밖의 사건' },
  item: { color: '#f0c486', ink: '#6f4832', label: '아이템' },
  normal: { color: '#d5e1ed', ink: '#465b72', label: '눈길' },
  choice: { color: '#a8caed', ink: '#2c4f78', label: '갈림길' },
};
export function boardPoint(position) {
  const lower = Math.floor(position),
    t = position - lower;
  const before = BOARD_PATH[mod(lower - 1, 24)],
    a = BOARD_PATH[mod(lower, 24)],
    b = BOARD_PATH[mod(lower + 1, 24)],
    after = BOARD_PATH[mod(lower + 2, 24)];
  const curve = (key, u) =>
    0.5 *
    (2 * a[key] +
      (-before[key] + b[key]) * u +
      (2 * before[key] - 5 * a[key] + 4 * b[key] - after[key]) * u * u +
      (-before[key] + 3 * a[key] - 3 * b[key] + after[key]) * u * u * u);
  const tangent = (key) =>
    0.5 *
    (-before[key] +
      b[key] +
      2 * (2 * before[key] - 5 * a[key] + 4 * b[key] - after[key]) * t +
      3 * (-before[key] + 3 * a[key] - 3 * b[key] + after[key]) * t * t);
  return { x: curve('x', t), y: curve('y', t), angle: Math.atan2(tangent('y'), tangent('x')) };
}
function polygon(g, pts, fill, stroke, width = 1) {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.stroke();
  }
}
function ellipse(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  g.fill();
}
function round(g, x, y, w, h, r, color, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = color;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1.5;
    g.stroke();
  }
}
function line(g, pts, color, width = 2) {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}
function star(g, x, y, r, color) {
  polygon(
    g,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        rad = i % 2 ? r * 0.43 : r;
      return [x + Math.cos(a) * rad, y + Math.sin(a) * rad];
    }),
    color,
  );
}
function text(g, words, x, y, size = 16, color = '#fff2d0', align = 'center') {
  g.font = `800 ${size}px Pretendard, system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(String(words), x, y);
}
function colorShade(color, delta = 0) {
  const n = /^#[0-9a-f]{6}$/i.test(color || '') ? parseInt(color.slice(1), 16) : 0x99c9cf;
  return `rgb(${[16, 8, 0].map((s) => clamp(((n >> s) & 255) + delta, 0, 255)).join(',')})`;
}
function tileGlyph(g, type, x, y, color) {
  g.save();
  g.translate(x, y);
  if (type === 'name3') {
    round(g, -11, -7, 22, 17, 3, color);
    line(
      g,
      [
        [-12, -3],
        [12, -3],
      ],
      '#fff4d4',
      2.5,
    );
    line(
      g,
      [
        [0, -9],
        [0, 11],
      ],
      '#fff4d4',
      3,
    );
    line(
      g,
      [
        [0, -8],
        [-7, -14],
        [-10, -9],
        [0, -8],
        [7, -14],
        [10, -9],
        [0, -8],
      ],
      '#fff4d4',
      2.3,
    );
  } else if (type === 'event') {
    line(
      g,
      [
        [-7, -7],
        [-1, -12],
        [7, -8],
        [7, -2],
        [0, 3],
        [0, 6],
      ],
      color,
      3.5,
    );
    ellipse(g, 0, 12, 2, 2, color);
  } else if (type === 'item') {
    polygon(
      g,
      [
        [0, -13],
        [11, -8],
        [9, 4],
        [0, 13],
        [-9, 4],
        [-11, -8],
      ],
      color,
      '#fff4d4',
      1.5,
    );
    star(g, 0, -1, 6, '#fff2ce');
  } else if (type === 'choice') {
    line(
      g,
      [
        [0, 13],
        [0, 1],
        [-10, -9],
        [-10, -1],
        [-10, -9],
        [-3, -9],
      ],
      color,
      3,
    );
    line(
      g,
      [
        [0, 1],
        [10, -9],
        [10, -1],
        [10, -9],
        [3, -9],
      ],
      color,
      3,
    );
  } else if (type === 'start') star(g, 0, -1, 13, color);
  else {
    ellipse(g, -5, -4, 3, 6, color);
    ellipse(g, 5, 5, 3, 6, color);
  }
  g.restore();
}
function drawSled(g, team, x, y, angle, time, moving, scale = 1) {
  const color = /^#[0-9a-f]{6}$/i.test(team.color || '') ? team.color : '#c56c78';
  const back = Math.sin(angle) < -0.2,
    facing = Math.cos(angle) < 0 ? -1 : 1;
  const bounce = moving
    ? Math.sin(time * 18) * 1.5
    : Math.sin(time * 2 + (team.id?.length || 0)) * 0.35;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  ellipse(g, 0, 10, 38, 12, '#26314455');
  g.translate(0, bounce);
  const yaw = Math.sin(angle) * 0.13;
  g.transform(1, yaw, 0, 1, 0, 0);
  // Curled twin brass runners and timber bed, with lit edges rather than flat tokens.
  for (const yy of [0, 15]) {
    line(
      g,
      [
        [-35, yy],
        [23, yy],
        [33, yy - 2],
        [38, yy - 10],
        [34, yy - 16],
      ],
      '#654533',
      5,
    );
    line(
      g,
      [
        [-35, yy - 2],
        [23, yy - 2],
        [33, yy - 4],
        [37, yy - 11],
        [33, yy - 15],
      ],
      '#f1ce86',
      2.3,
    );
  }
  polygon(
    g,
    [
      [-29, -10],
      [20, -10],
      [31, 0],
      [-20, 0],
    ],
    '#986643',
    '#e5bc76',
    1.5,
  );
  polygon(
    g,
    [
      [-29, -10],
      [-20, 0],
      [-20, 12],
      [-29, 2],
    ],
    '#684637',
  );
  polygon(
    g,
    [
      [-20, 0],
      [31, 0],
      [31, 12],
      [-20, 12],
    ],
    colorShade(color, -20),
    '#e6bc79',
    1.5,
  );
  line(
    g,
    [
      [-15, 5],
      [25, 5],
    ],
    '#e8ca88',
    1.3,
  );
  // Two cozy riders use the same avatar language as the town.
  const profile = {
    species: team.species || 'rabbit',
    fur: '#ecd9bb',
    hat: 'beanie',
    coat: 'duffle',
    color,
    trim: '#fff0c9',
    accessory: 'scarf',
    name: team.name || '우리 팀',
  };
  drawAvatar(g, profile, -8, -4, 0.48, {
    direction: back ? 'back' : facing < 0 ? 'left' : 'right',
    seated: true,
    time: time * 0.2,
  });
  drawAvatar(
    g,
    { ...profile, species: 'bear', fur: '#bd916b', hat: 'earmuffs', color: team.color },
    11,
    -7,
    0.44,
    { direction: back ? 'back' : 'front', seated: true, time: time * 0.2 },
  );
  polygon(
    g,
    [
      [-29, -12],
      [-19, -4],
      [-19, 8],
      [-29, 0],
    ],
    colorShade(color, 12),
    '#eed2a2',
    1.2,
  );
  polygon(
    g,
    [
      [-19, -4],
      [30, -4],
      [31, 7],
      [-19, 8],
    ],
    color,
    '#f1d59c',
    1.3,
  );
  star(g, 6, 1, 5, '#ffe6ac');
  if (team.sled === 'royal' || team.sled === 'star' || team.sled === 'moon') {
    line(
      g,
      [
        [-25, -13],
        [-25, -28],
      ],
      '#d8ad61',
      2,
    );
    if (team.sled === 'moon') {
      g.beginPath();
      g.moveTo(-22, -39);
      g.bezierCurveTo(-35, -38, -35, -24, -22, -25);
      g.quadraticCurveTo(-31, -31, -22, -39);
      g.fillStyle = '#ffe4a1';
      g.fill();
    } else star(g, -25, -32, 7, '#ffe4a1');
  } else if (team.sled === 'forest' || team.sled === 'wood' || team.sled === 'reindeer') {
    line(
      g,
      [
        [-32, -8],
        [-35, -21],
        [-30, -17],
        [-29, -24],
      ],
      '#d6b079',
      3,
    );
  }
  if (moving) {
    const dir = facing * -1;
    for (let i = 0; i < 5; i++) {
      const a = (time * 4 + i / 5) % 1;
      ellipse(
        g,
        dir * (22 + a * 35),
        12 + Math.sin(i * 2) * 4 - a * 8,
        2.3 * (1 - a),
        1.4 * (1 - a),
        '#f3f5f4ba',
      );
    }
  }
  g.restore();
}
const PIPS = {
  1: [[0, 0]],
  2: [
    [-0.31, -0.31],
    [0.31, 0.31],
  ],
  3: [
    [-0.31, -0.31],
    [0, 0],
    [0.31, 0.31],
  ],
  4: [
    [-0.31, -0.31],
    [0.31, -0.31],
    [-0.31, 0.31],
    [0.31, 0.31],
  ],
  5: [
    [-0.31, -0.31],
    [0.31, -0.31],
    [0, 0],
    [-0.31, 0.31],
    [0.31, 0.31],
  ],
  6: [
    [-0.31, -0.34],
    [-0.31, 0],
    [-0.31, 0.34],
    [0.31, -0.34],
    [0.31, 0],
    [0.31, 0.34],
  ],
};
const DICE_VIEW = [0.329, 0.819, 0.47];
function diceProject(v, cx, cy, scale) {
  return [
    cx + (0.819 * v.x - 0.574 * v.z) * scale,
    cy + (0.47 * v.x - 0.574 * v.y + 0.671 * v.z) * scale,
  ];
}
export function drawPhysicalDice(g, roll, width, height, age = 0) {
  const scale = Math.min(width / 13.8, height / 12),
    cx = width / 2,
    cy = height * 0.51;
  const proj = (v) => diceProject(v, cx, cy, scale);
  g.save();
  g.fillStyle = '#102039bc';
  g.fillRect(0, 0, width, height);
  const tray = [
    [-5.5, 0, -3.8],
    [5.5, 0, -3.8],
    [5.5, 0, 3.8],
    [-5.5, 0, 3.8],
  ].map((v) => proj(new Vec3(...v)));
  polygon(
    g,
    tray.map(([x, y]) => [x, y + 10]),
    '#3b2522',
    '#c79355',
    3,
  );
  polygon(g, tray, '#31584f', '#d4ac6e', 7);
  const inner = [
    [-5.15, 0.01, -3.45],
    [5.15, 0.01, -3.45],
    [5.15, 0.01, 3.45],
    [-5.15, 0.01, 3.45],
  ].map((v) => proj(new Vec3(...v)));
  polygon(g, inner, '#38685e', '#e8ce98', 1);
  for (let row = -16; row <= 16; row++)
    for (let col = -24; col <= 24; col++) {
      const p = proj(new Vec3(col * 0.2 + (row % 2) * 0.05, 0.015, row * 0.2));
      ellipse(g, p[0], p[1], 0.5, 0.35, '#d6e3bb16');
    }
  for (const body of roll.bodies) {
    const [sx, sy] = proj(new Vec3(body.position.x, 0.02, body.position.z));
    ellipse(
      g,
      sx,
      sy,
      scale * (0.64 + body.position.y * 0.03),
      scale * 0.32,
      `rgba(8,22,22,${Math.max(0.1, 0.38 - body.position.y * 0.04)})`,
    );
  }
  const faces = [];
  for (const [index, body] of roll.bodies.entries()) {
    for (const face of DICE_FACES) {
      const n = body.quaternion.vmult(new Vec3(...face.normal));
      const visible = n.x * DICE_VIEW[0] + n.y * DICE_VIEW[1] + n.z * DICE_VIEW[2];
      if (visible <= 0) continue;
      const world = (u, v, inset = 0) => {
        const local = new Vec3(...face.normal).scale(DICE_HALF + inset);
        local.vadd(new Vec3(...face.u).scale(u), local);
        local.vadd(new Vec3(...face.v).scale(v), local);
        return body.quaternion.vmult(local).vadd(body.position);
      };
      const center = world(0, 0);
      faces.push({
        face,
        n,
        index,
        world,
        depth: center.x * DICE_VIEW[0] + center.y * DICE_VIEW[1] + center.z * DICE_VIEW[2],
      });
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  for (const { face, n, index, world } of faces) {
    const light = 0.64 + Math.max(0, n.y) * 0.23 + Math.max(0, -n.x) * 0.12;
    const ivory = `rgb(${Math.round(255 * light)},${Math.round(245 * light)},${Math.round(216 * light)})`;
    polygon(
      g,
      [
        [-0.58, -0.58],
        [0.58, -0.58],
        [0.58, 0.58],
        [-0.58, 0.58],
      ].map(([u, v]) => proj(world(u, v))),
      ivory,
      '#7c5c45',
      Math.max(0.7, scale * 0.022),
    );
    for (const [u, v] of PIPS[face.value]) {
      const outline = Array.from({ length: 20 }, (_, i) => {
        const angle = (i / 20) * TAU;
        return proj(world(u + Math.cos(angle) * 0.084, v + Math.sin(angle) * 0.084, 0.004));
      });
      polygon(g, outline, index === 0 ? '#80503f' : '#355d73');
      const shine = proj(world(u - 0.018, v - 0.027, 0.006));
      ellipse(g, shine[0], shine[1], scale * 0.015, scale * 0.012, '#fff2c377');
    }
  }
  const title = roll.settled
    ? `${roll.values.join(' + ')}${roll.values.length > 1 ? ' = ' + roll.total : ''}칸!`
    : roll.rerolls
      ? '기울어진 주사위, 한 번 더 통통!'
      : '데굴데굴…';
  const size = width < 500 ? 29 : 40;
  text(g, title, width / 2, Math.max(40, height * 0.11), size, '#ffe5a9');
  if (roll.settled && roll.total >= (roll.values.length === 2 ? 10 : 5)) {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * TAU,
        radius = 35 + mod(age * 70 + i * 17, 140);
      star(
        g,
        cx + Math.cos(angle) * radius,
        height * 0.3 + Math.sin(angle) * radius * 0.5,
        3 + (i % 3),
        '#ffe0a8',
      );
    }
  }
  g.restore();
}

export function createPartyScene(canvas, options = {}) {
  const g = canvas.getContext('2d');
  const image = new Image();
  image.src = new URL('./art/party-village.webp', import.meta.url).href;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  let state = { teams: [], turnIndex: 0 },
    width = 960,
    height = 640,
    dpr = 1;
  let frame = 0,
    last = 0,
    time = 0,
    paused = false,
    disposed = false;
  let overview = true,
    camera = { x: 768, y: 512, zoom: 1 },
    dice = null,
    diceDone = false,
    diceAge = 0;
  let motion = null,
    eventEffect = null,
    audio = null,
    lastHit = -99;
  const positions = new Map(),
    trails = [],
    sparkles = [];
  const seenRolls = new Set(),
    seenMotions = new Set();
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    '성탄 광장, 선물 공방, 눈꽃 숲, 얼음 호수, 별빛 언덕과 예배당을 잇는 24칸 썰매 길',
  );
  const typeOf = (i) => state.tiles?.[i]?.type || state.board?.[i]?.type || DEFAULT_TYPES[i];
  const activeId = () =>
    state.activeTeamId ||
    state.teams?.[state.turnIndex ?? state.currentTeamIndex ?? state.turn ?? 0]?.id;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width || 960;
    height = rect.height || 640;
    dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  function tone(freq = 170, duration = 0.08, volume = 0.025) {
    if (options.effectsEnabled?.() === false || document.hidden) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio ||= new AC();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const o = audio.createOscillator(),
        gain = audio.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, audio.currentTime);
      o.frequency.exponentialRampToValueAtTime(freq * 0.55, audio.currentTime + duration);
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
      o.connect(gain).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + duration + 0.01);
      o.onended = () => {
        o.disconnect();
        gain.disconnect();
      };
    } catch {}
  }
  function worldTransform() {
    const fit = Math.min(width / 1536, height / 1024);
    return {
      scale: fit * camera.zoom,
      ox: width / 2 - camera.x * fit * camera.zoom,
      oy: height / 2 - camera.y * fit * camera.zoom,
    };
  }
  function tile(i) {
    const p = BOARD_PATH[i],
      next = BOARD_PATH[(i + 1) % 24],
      prev = BOARD_PATH[(i + 23) % 24];
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    const kind = TYPE[typeOf(i)] || TYPE.normal;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(angle * 0.2);
    const active = state.teams?.find((t) => t.id === activeId());
    const current =
      active &&
      mod(Math.floor(positions.get(active.id) ?? active.position ?? active.distance ?? 0), 24) ===
        i;
    if (current) {
      const glow = g.createRadialGradient(0, 0, 10, 0, 0, 62);
      glow.addColorStop(0, '#fff0b575');
      glow.addColorStop(1, '#ffe4a000');
      g.fillStyle = glow;
      g.fillRect(-64, -60, 128, 120);
    }
    polygon(
      g,
      [
        [-29, -15],
        [24, -20],
        [31, 12],
        [-24, 18],
      ],
      '#5e4e4a99',
    );
    polygon(
      g,
      [
        [-29, -20],
        [24, -25],
        [31, 7],
        [-24, 13],
      ],
      kind.color,
      '#fff5d8',
      2,
    );
    polygon(
      g,
      [
        [-24, 13],
        [31, 7],
        [31, 12],
        [-24, 18],
      ],
      colorShade(kind.color, -45),
    );
    line(
      g,
      [
        [-25, -18],
        [20, -22],
      ],
      '#ffffff88',
      1.3,
    );
    tileGlyph(g, typeOf(i), 0, -6, kind.ink);
    round(g, 16, 7, 20, 18, 4, '#273b50e8');
    text(g, i === 0 ? '★' : i, 26, 16, 12, '#fff2d3');
    g.restore();
  }
  function environment() {
    if (image.complete && image.naturalWidth) g.drawImage(image, 0, 0, 1536, 1024);
    else {
      g.fillStyle = '#1a354c';
      g.fillRect(0, 0, 1536, 1024);
      text(g, '성탄 마을을 불러오고 있어요', 768, 512, 26);
    }
    // Warm animated windows and lamps sit exactly over their illustrated counterparts.
    for (const [x, y, r] of [
      [627, 369, 19],
      [868, 397, 20],
      [1001, 438, 13],
      [1230, 544, 24],
      [565, 601, 13],
      [129, 612, 15],
      [728, 203, 11],
    ]) {
      const glow = g.createRadialGradient(x, y, 1, x, y, r * 2.5);
      glow.addColorStop(0, `rgba(255,201,104,${0.09 + Math.sin(time * 2.3 + x) * 0.035})`);
      glow.addColorStop(1, '#ffd08000');
      g.fillStyle = glow;
      g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    if (!reduced) {
      for (const [x, y] of [
        [87, 435],
        [332, 393],
        [559, 321],
      ])
        for (let i = 0; i < 6; i++) {
          const a = mod(time * 0.22 + i / 6 + x * 0.001, 1);
          ellipse(
            g,
            x + Math.sin(a * 4 + x) * a * 24 + a * 28,
            y - a * 82,
            5 + a * 13,
            8 + a * 12,
            `rgba(234,229,226,${(1 - a) * 0.15})`,
          );
        }
      // Tiny living creatures on the snowy verge, away from the sled lane.
      const rx = 224 + Math.sin(time * 0.5) * 13,
        ry = 244 - Math.abs(Math.sin(time * 3)) * 2;
      ellipse(g, rx, ry, 6, 4, '#ecede4');
      ellipse(g, rx + 4, ry - 5, 3.5, 4, '#f8efe1');
      ellipse(g, rx + 2, ry - 11, 1.2, 5, '#f8efe1');
      ellipse(g, rx + 6, ry - 11, 1.2, 5, '#f8efe1');
      ellipse(g, rx + 6, ry - 5, 0.8, 0.8, '#55505c');
      // Moving parcels on the workshop's external conveyor.
      for (let i = 0; i < 3; i++) {
        const p = mod(time * 0.09 + i / 3, 1),
          x = 244 + p * 160,
          y = 657 + p * 42;
        polygon(
          g,
          [
            [x - 10, y - 16],
            [x + 5, y - 20],
            [x + 12, y - 14],
            [x - 3, y - 10],
          ],
          '#e5b46f',
        );
        polygon(
          g,
          [
            [x - 10, y - 16],
            [x - 3, y - 10],
            [x - 3, y + 2],
            [x - 10, y - 4],
          ],
          '#ab665b',
        );
        polygon(
          g,
          [
            [x - 3, y - 10],
            [x + 12, y - 14],
            [x + 12, y - 2],
            [x - 3, y + 2],
          ],
          '#bf7769',
        );
        line(
          g,
          [
            [x + 2, y - 16],
            [x + 2, y - 1],
          ],
          '#f8dfa3',
          2,
        );
      }
    }
  }
  function drawEvent() {
    if (!eventEffect || eventEffect.age > eventEffect.duration) return;
    const team = state.teams?.find((t) => t.id === eventEffect.teamId);
    const position = positions.get(eventEffect.teamId) ?? team?.position ?? 0;
    const p = boardPoint(position),
      a = eventEffect.age,
      name = String(eventEffect.kind || '');
    if (/snowball|눈덩/.test(name)) {
      const x = p.x + Math.cos(a * 3) * 48,
        y = p.y - 12;
      ellipse(g, x + 4, y + 19, 29, 9, '#29385344');
      const grad = g.createRadialGradient(x - 9, y - 11, 2, x, y, 28);
      grad.addColorStop(0, '#fffdf0');
      grad.addColorStop(1, '#b8cfe3');
      ellipse(g, x, y, 27, 27, grad);
      line(
        g,
        [
          [x - 14, y - 3],
          [x - 4, y - 11],
          [x + 9, y + 3],
        ],
        '#c6d9e4',
        2,
      );
    } else if (/reindeer|순록/.test(name)) {
      const x = p.x + 60,
        y = p.y - 20 - Math.abs(Math.sin(a * 13)) * 4;
      line(
        g,
        [
          [p.x + 26, p.y],
          [x - 10, y],
        ],
        '#edcf93',
        2,
      );
      ellipse(g, x, y - 5, 20, 10, '#c29b73');
      ellipse(g, x + 20, y - 20, 7, 10, '#d8b48a');
      for (const n of [-12, 10])
        line(
          g,
          [
            [x + n, y],
            [x + n + Math.sin(a * 13 + n) * 7, y + 16],
          ],
          '#86634d',
          3,
        );
      line(
        g,
        [
          [x + 17, y - 25],
          [x + 12, y - 38],
          [x + 7, y - 36],
          [x + 12, y - 38],
          [x + 14, y - 43],
        ],
        '#e0c59a',
        2.5,
      );
      ellipse(g, x + 25, y - 20, 1.5, 1.5, '#55434a');
    } else if (/penguin|펭귄/.test(name)) {
      const x = p.x + 49,
        y = p.y - 12;
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(a * 10) * 0.1);
      ellipse(g, 0, 0, 12, 17, '#344957');
      ellipse(g, 2, 3, 8, 13, '#f1eee0');
      ellipse(g, 0, -13, 9, 9, '#344957');
      polygon(
        g,
        [
          [5, -15],
          [16, -11],
          [6, -9],
        ],
        '#e4b36d',
      );
      ellipse(g, 3, -16, 1.4, 1.4, '#fff4cf');
      g.restore();
    } else if (/snowdrift|풍덩/.test(name)) {
      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * TAU;
        ellipse(
          g,
          p.x + Math.cos(angle) * a * 32,
          p.y + Math.sin(angle) * a * 16,
          12 * Math.max(0, 1 - a / 4),
          7,
          '#f3f5f1',
        );
      }
    } else if (/bell|종/.test(name)) {
      g.save();
      g.translate(p.x, p.y - 73);
      g.rotate(Math.sin(a * 9) * 0.23);
      polygon(
        g,
        [
          [-14, 12],
          [-10, 5],
          [-8, -11],
          [-3, -18],
          [3, -18],
          [8, -11],
          [10, 5],
          [14, 12],
        ],
        '#f3cc77',
        '#805b3f',
        2,
      );
      ellipse(g, 0, 12, 14, 4, '#a77a44');
      ellipse(g, 0, 14, 4, 4, '#ffdfa2');
      line(
        g,
        [
          [-5, -11],
          [-7, 3],
        ],
        '#fff0bb',
        2,
      );
      g.restore();
      for (let i = 0; i < 8; i++)
        star(
          g,
          p.x + Math.cos((i * TAU) / 8 + a) * 50,
          p.y - 40 + Math.sin((i * TAU) / 8 + a) * 20,
          5,
          '#ffe3a0',
        );
    } else if (/shield|cocoa|방패|코코아/.test(name)) {
      const pulse = 1 + Math.sin(a * 4) * 0.05;
      g.save();
      g.translate(p.x, p.y - 35);
      g.scale(pulse, pulse);
      polygon(
        g,
        [
          [0, -64],
          [47, -41],
          [43, 16],
          [0, 42],
          [-43, 16],
          [-47, -41],
        ],
        '#8fdbdf33',
        '#d4fbef',
        3,
      );
      if (/cocoa|코코아/.test(name)) {
        round(g, -14, -30, 28, 25, 5, '#e9c7ad', '#c89376');
        line(
          g,
          [
            [14, -27],
            [23, -27],
            [24, -15],
            [15, -13],
          ],
          '#e9c7ad',
          4,
        );
        ellipse(g, 0, -29, 12, 3.5, '#754d40');
        for (let i = 0; i < 3; i++)
          line(
            g,
            [
              [-7 + i * 7, -37],
              [-9 + i * 7 + Math.sin(a * 3) * 3, -46],
            ],
            '#fff1c799',
            2,
          );
      } else tileGlyph(g, 'item', 0, -16, '#bce9e6');
      g.restore();
    } else if (/gift|present|item|quiz|선물/.test(name)) {
      const x = p.x,
        y = p.y - 52,
        open = Math.min(1, a / 0.75);
      polygon(
        g,
        [
          [x - 24, y - 3],
          [x, y + 8],
          [x, y + 38],
          [x - 24, y + 26],
        ],
        '#a45762',
        '#e2ba85',
        1.5,
      );
      polygon(
        g,
        [
          [x, y + 8],
          [x + 25, y - 3],
          [x + 25, y + 26],
          [x, y + 38],
        ],
        '#c67974',
        '#edc395',
        1.5,
      );
      line(
        g,
        [
          [x - 11, y + 3],
          [x - 11, y + 31],
        ],
        '#f8d59a',
        4,
      );
      line(
        g,
        [
          [x + 12, y + 3],
          [x + 12, y + 32],
        ],
        '#f8d59a',
        4,
      );
      const lidY = y - open * 37;
      polygon(
        g,
        [
          [x - 27, lidY],
          [x - 2, lidY - 12],
          [x + 27, lidY],
          [x + 1, lidY + 12],
        ],
        '#e8b585',
        '#fff0be',
        1.5,
      );
      for (let i = 0; i < 6; i++)
        star(
          g,
          x + Math.cos((i / 6) * TAU + a) * (13 + open * 29),
          y - 7 - Math.sin((i / 6) * TAU + a) * 22,
          4,
          '#ffe3a1',
        );
    } else if (/ice|downhill|shortcut/.test(name)) {
      for (let i = 0; i < 8; i++) {
        const q = mod(a * 2 + i / 8, 1),
          x = p.x - 65 - q * 45,
          y = p.y - 22 + i * 6;
        line(
          g,
          [
            [x, y],
            [x + 25 * (1 - q), y],
          ],
          '#dff4f0aa',
          2,
        );
      }
    }
  }
  function paint() {
    if (!g || disposed) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    g.fillStyle = '#11273c';
    g.fillRect(0, 0, width, height);
    const tr = worldTransform();
    g.save();
    g.translate(tr.ox, tr.oy);
    g.scale(tr.scale, tr.scale);
    environment();
    for (const trail of trails) {
      g.globalAlpha = trail.life * 0.32;
      line(
        g,
        [
          [trail.x - Math.cos(trail.angle) * 8, trail.y - 3],
          [trail.x + Math.cos(trail.angle) * 8, trail.y + 3],
        ],
        '#b6c9d7',
        2.2,
      );
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 24; i++) tile(i);
    const occupied = new Map();
    const riders = (state.teams || [])
      .map((team, index) => {
        const position = positions.get(team.id) ?? team.position ?? team.distance ?? 0;
        const p = boardPoint(position),
          key = Math.round(position * 10) / 10;
        const slot = occupied.get(key) || 0;
        occupied.set(key, slot + 1);
        const group = (state.teams || []).filter(
          (t) => Math.abs((positions.get(t.id) ?? t.position ?? t.distance ?? 0) - position) < 0.1,
        ).length;
        const columns = group > 4 ? 3 : group > 1 ? 2 : 1;
        const rows = Math.ceil(group / columns);
        const dx = group > 1 ? ((slot % columns) - (columns - 1) / 2) * 94 : 0;
        const dy = group > 2 ? (Math.floor(slot / columns) - (rows - 1) / 2) * 92 : 0;
        return { team, index, position, ...p, x: p.x + dx, y: p.y + dy };
      })
      .sort((a, b) => a.y - b.y);
    for (const rider of riders) {
      const moving = motion?.teamId === rider.team.id;
      g.save();
      const sliding = eventEffect?.teamId === rider.team.id && /ice/.test(eventEffect.kind || '');
      if (sliding) {
        g.translate(rider.x, rider.y - 12);
        g.rotate(Math.sin(eventEffect.age * 8) * 0.27);
        g.translate(-rider.x, -rider.y + 12);
      }
      drawSled(g, rider.team, rider.x, rider.y - 12, rider.angle, time, moving, 1);
      g.restore();
      const current = rider.team.id === activeId();
      if (current) {
        const y = rider.y - 92 - Math.sin(time * 3) * 3;
        polygon(
          g,
          [
            [rider.x, y + 12],
            [rider.x - 8, y],
            [rider.x + 8, y],
          ],
          '#ffe4a0',
        );
      }
      const label = String(rider.team.name || rider.index + 1 + '팀').slice(0, 15);
      const labelW = Math.max(58, label.length * 13 + 20);
      round(
        g,
        rider.x - labelW / 2,
        rider.y + 18,
        labelW,
        25,
        8,
        current ? '#294959f0' : '#223447d8',
        current ? '#f1d28d' : '#c4d7df66',
      );
      text(g, label, rider.x, rider.y + 31, 14, '#fff0cf');
    }
    drawEvent();
    for (const p of sparkles) {
      g.globalAlpha = Math.min(1, p.life);
      star(g, p.x, p.y, p.size, p.color);
    }
    g.globalAlpha = 1;
    if (!reduced)
      for (let i = 0; i < 95; i++) {
        const x = mod(i * 137.32 + Math.sin(time * 0.4 + i) * 20 + time * 11, 1580) - 20;
        const y = mod(i * 83.17 + time * (12 + (i % 4) * 4), 1080) - 20;
        ellipse(g, x, y, i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2, '#f6f4ed99');
      }
    g.restore();
    // A discreet scene label helps orientation on a projector or a phone.
    const active = state.teams?.find((t) => t.id === activeId());
    const pos = Math.floor(positions.get(active?.id) ?? active?.position ?? 0),
      region = ['성탄 광장', '선물 공방', '눈꽃 숲', '얼어붙은 호수', '별빛 언덕', '성탄 예배당'][
        Math.floor(mod(pos, 24) / 4)
      ];
    round(g, 12, 12, 150, 32, 9, '#102c42d9');
    text(g, overview ? '성탄 마을 · 전체 지도' : region, 87, 28, 13);
    if (dice) drawPhysicalDice(g, dice, width, height, diceAge);
  }
  function tick(stamp) {
    if (disposed) return;
    const dt = last ? Math.min(0.1, (stamp - last) / 1000) : 0;
    last = stamp;
    if (!paused && !document.hidden) {
      time += dt;
      if (dice) {
        stepDiceRoll(dice, dt);
        if (dice.hits.length && dice.hits.at(-1).time > lastHit) {
          lastHit = dice.hits.at(-1).time;
          tone(
            120 + dice.hits.at(-1).speed * 8,
            0.055,
            Math.min(0.055, dice.hits.at(-1).speed * 0.003),
          );
        }
        if (dice.settled) {
          diceAge += dt;
          if (!diceDone && diceAge > 0.8) {
            diceDone = true;
            const result = { values: [...dice.values], total: dice.total, rollId: dice.id };
            canvas.setAttribute(
              'aria-label',
              '주사위 결과 ' + result.values.join(' 더하기 ') + ', ' + result.total + '칸 이동',
            );
            options.onDiceResult?.(result);
          }
          if (diceAge > 1.35) {
            dice = null;
            diceAge = 0;
          }
        }
      }
      if (motion) {
        motion.age += dt;
        const u = clamp(motion.age / motion.duration, 0, 1);
        const t = reduced ? u : smooth(u);
        const position = mix(motion.from, motion.to, t);
        positions.set(motion.teamId, position);
        const p = boardPoint(position);
        if (!reduced && Math.floor(time * 15) !== motion.lastTrail) {
          motion.lastTrail = Math.floor(time * 15);
          trails.push({ ...p, life: 1.5 });
        }
        if (u >= 1) {
          const done = motion;
          motion = null;
          for (let i = 0; i < 12; i++)
            sparkles.push({
              x: p.x,
              y: p.y - 35,
              vx: Math.cos((i / 12) * TAU) * 48,
              vy: Math.sin((i / 12) * TAU) * 35 - 20,
              size: 3 + (i % 3),
              color: '#ffe4ab',
              life: 1.1,
            });
          tone(560, 0.14, 0.025);
          options.onMotionDone?.({ teamId: done.teamId, to: done.to, motionId: done.id });
        }
      }
      if (eventEffect) {
        eventEffect.age += dt;
        if (eventEffect.age > eventEffect.duration) eventEffect = null;
      }
      for (const trail of trails) trail.life -= dt * 0.2;
      while (trails[0]?.life <= 0) trails.shift();
      if (trails.length > 180) trails.splice(0, trails.length - 180);
      for (const p of sparkles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
      }
      for (let i = sparkles.length - 1; i >= 0; i--)
        if (sparkles[i].life <= 0) sparkles.splice(i, 1);
      const active = state.teams?.find((t) => t.id === (motion?.teamId || activeId()));
      const p = boardPoint(positions.get(active?.id) ?? active?.position ?? active?.distance ?? 0);
      const zoom = overview ? 1 : width < 600 ? 2.3 : 1.55;
      const fit = Math.min(width / 1536, height / 1024),
        halfW = width / fit / zoom / 2,
        halfH = height / fit / zoom / 2;
      const targetX = overview
        ? 768
        : clamp(p.x, Math.min(halfW, 768), Math.max(1536 - halfW, 768));
      const targetY = overview
        ? 512
        : clamp(p.y - 50, Math.min(halfH, 512), Math.max(1024 - halfH, 512));
      const ease = 1 - Math.exp(-dt * 3.5);
      camera.x = mix(camera.x, targetX, ease);
      camera.y = mix(camera.y, targetY, ease);
      camera.zoom = mix(camera.zoom, zoom, ease);
    }
    paint();
    frame = requestAnimationFrame(tick);
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  resize();
  frame = requestAnimationFrame(tick);
  const visibility = () => {
    last = 0;
  };
  document.addEventListener('visibilitychange', visibility);
  return {
    updateState(next) {
      state = next || { teams: [] };
      for (const team of state.teams || []) {
        if (motion?.teamId !== team.id)
          positions.set(team.id, Number(team.position ?? team.distance ?? 0));
      }
      const ids = new Set((state.teams || []).map((t) => t.id));
      for (const id of positions.keys()) if (!ids.has(id)) positions.delete(id);
    },
    rollDice({ seed = Date.now(), count = 1, id = '' } = {}) {
      if (dice || motion || disposed || (id && seenRolls.has(id))) return false;
      if (id) seenRolls.add(id);
      dice = createDiceRoll({ seed, count, id });
      diceDone = false;
      diceAge = 0;
      lastHit = -99;
      canvas.setAttribute('aria-label', '실제 주사위를 굴리는 중입니다.');
      tone(280, 0.1, 0.02);
      return true;
    },
    move({ teamId, from, to, event, id = '' }) {
      if (
        disposed ||
        motion ||
        !Number.isFinite(from) ||
        !Number.isFinite(to) ||
        (id && seenMotions.has(id))
      )
        return false;
      if (id) seenMotions.add(id);
      if (dice?.settled) {
        dice = null;
        diceAge = 0;
      }
      overview = false;
      const distance = Math.abs(to - from),
        fast = /downhill|boost|내리막|순록/.test(String(event));
      motion = {
        teamId,
        from,
        to,
        id,
        age: 0,
        duration: Math.max(0.5, Math.min(7, distance * (fast ? 0.38 : 0.6) + 0.4)),
        lastTrail: -1,
      };
      positions.set(teamId, from);
      if (event) eventEffect = { kind: event, teamId, age: 0, duration: motion.duration + 0.7 };
      return true;
    },
    showEvent({ kind, teamId, duration = 3 } = {}) {
      eventEffect = { kind, teamId: teamId || activeId(), age: 0, duration };
      overview = false;
    },
    playEvent({ kind, teamId, duration = 3 } = {}) {
      eventEffect = { kind, teamId: teamId || activeId(), age: 0, duration };
      overview = false;
    },
    setOverview(value) {
      overview = !!value;
    },
    setPaused(value) {
      paused = !!value;
      last = 0;
    },
    resize,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      audio?.close().catch(() => {});
      trails.length = 0;
      sparkles.length = 0;
      dice = null;
      motion = null;
      image.onload = null;
    },
  };
}
