import { drawAvatar } from './avatar.js';
import { collectRibbon, createRibbonTrail } from './scene-ribbons.js';
import { arrivalSpot } from './arrival.js';
import { SANCTUARY_ENTRY, SANCTUARY_PEWS, SANCTUARY_SEATS } from './sanctuary-layout.js';
export { SANCTUARY_ENTRY, SANCTUARY_PEWS, SANCTUARY_SEATS } from './sanctuary-layout.js';

const ART = new URL('./art/sanctuary-evening.jpg', import.meta.url);
const W = 1000;
const H = (1000 * 866) / 1816;
const ASPECT = W / H;
const TAU = Math.PI * 2;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const dist = (a, b) => Math.hypot((a.x - b.x) * ASPECT, a.y - b.y);
const seatFor = (id) => (Number.isInteger(id) ? SANCTUARY_SEATS[id] : undefined);
const seatSize = (seat) => 0.82 + seat.row * 0.085;
const actorScale = (y) => 0.49 + (y - 0.63) * 0.94;

const stations = [
  {
    type: 'pulpit',
    title: '설교 강단',
    x: 0.5,
    y: 0.4,
    at: { x: 0.5, y: 0.635 },
    bounds: [0.442, 0.27, 0.558, 0.54],
  },
  {
    type: 'instrument',
    title: '드럼',
    x: 0.244,
    y: 0.425,
    at: { x: 0.245, y: 0.637 },
    bounds: [0.17, 0.309, 0.304, 0.515],
  },
  {
    type: 'instrument',
    title: '통기타',
    x: 0.325,
    y: 0.41,
    at: { x: 0.325, y: 0.637 },
    bounds: [0.305, 0.31, 0.344, 0.508],
  },
  {
    type: 'instrument',
    title: '베이스',
    x: 0.362,
    y: 0.409,
    at: { x: 0.362, y: 0.637 },
    bounds: [0.344, 0.294, 0.38, 0.508],
  },
  {
    type: 'instrument',
    title: '건반',
    x: 0.692,
    y: 0.397,
    at: { x: 0.697, y: 0.638 },
    bounds: [0.637, 0.354, 0.739, 0.511],
  },
];
const door = { type: 'exit', title: '마을 광장', x: 0.503, y: 0.989, at: SANCTUARY_ENTRY };
const pewFootprints = SANCTUARY_PEWS.map((pew) => {
  const size = seatSize(pew);
  return {
    left: pew.left - 0.003 * size,
    right: pew.right + 0.003 * size,
    top: pew.y - 0.022 * size,
    bottom: pew.y + 0.005 * size,
  };
});

function onFloor(x, y) {
  if (x < 0.035 || x > 0.965 || y > 0.995) return false;
  const wall = 0.624 + Math.max(0, Math.abs(x - 0.5) - 0.37) * 0.92;
  if (y < wall) return false;
  return !pewFootprints.some((p) => x > p.left && x < p.right && y > p.top && y < p.bottom);
}

function clearLine(a, b) {
  if (!onFloor(b.x, b.y)) return false;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  for (const p of pewFootprints) {
    if (
      Math.max(a.x, b.x) <= p.left ||
      Math.min(a.x, b.x) >= p.right ||
      Math.max(a.y, b.y) <= p.top ||
      Math.min(a.y, b.y) >= p.bottom
    )
      continue;
    // Exact segment/rectangle overlap also blocks shortcuts through an endpost.
    const tx0 = dx === 0 ? 0 : (p.left - a.x) / dx;
    const tx1 = dx === 0 ? 1 : (p.right - a.x) / dx;
    const ty0 = dy === 0 ? 0 : (p.top - a.y) / dy;
    const ty1 = dy === 0 ? 1 : (p.bottom - a.y) / dy;
    const enter = Math.max(0, Math.min(tx0, tx1), Math.min(ty0, ty1));
    const leave = Math.min(1, Math.max(tx0, tx1), Math.max(ty0, ty1));
    if (enter < leave) return false;
  }
  return true;
}

// Walk between seat rows and along the central aisle. The graph is shared
// across clicks and never rebuilt on animation frames.
const columns = 71,
  rows = 28,
  nodes = [];
function ensureNavigation() {
  if (nodes.length) return;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = 0.038 + (0.924 * col) / (columns - 1),
        y = 0.63 + (0.362 * row) / (rows - 1);
      nodes.push({ id: row * columns + col, x, y, open: onFloor(x, y), edges: [] });
    }
  }
  for (const node of nodes) {
    if (!node.open) continue;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const col = (node.id % columns) + dx,
          row = Math.floor(node.id / columns) + dy;
        if (col < 0 || col >= columns || row < 0 || row >= rows) continue;
        const next = nodes[row * columns + col];
        if (next.open && clearLine(node, next)) node.edges.push(next.id);
      }
    }
  }
}
function nearestNode(p) {
  ensureNavigation();
  let best,
    nearest = Infinity;
  for (const n of nodes) {
    if (!n.open) continue;
    const d = dist(n, p);
    if (d < nearest) {
      nearest = d;
      best = n;
    }
  }
  return best;
}
function pathTo(start, requested) {
  const last = onFloor(requested.x, requested.y) ? requested : nearestNode(requested);
  if (clearLine(start, last)) return [last];
  const begin = nearestNode(start),
    end = nearestNode(last),
    queue = [begin.id];
  const parent = new Int32Array(nodes.length).fill(-1);
  parent[begin.id] = begin.id;
  for (let at = 0; at < queue.length && parent[end.id] === -1; at++) {
    for (const id of nodes[queue[at]].edges) {
      if (parent[id] !== -1) continue;
      parent[id] = queue[at];
      queue.push(id);
    }
  }
  if (parent[end.id] === -1) return [];
  const raw = [last];
  for (let i = end.id; i !== begin.id; i = parent[i]) raw.push(nodes[i]);
  raw.push(begin);
  raw.reverse();
  const waypoints = [];
  let previous = start,
    index = 0;
  while (index < raw.length) {
    let far = index;
    while (far + 1 < raw.length && clearLine(previous, raw[far + 1])) far++;
    waypoints.push(raw[far]);
    previous = raw[far];
    index = far + 1;
  }
  return waypoints;
}

function shape(c, pts, paint, stroke, lineWidth = 1) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = paint;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}
function grad(c, x1, y1, x2, y2, colors) {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function oval(c, x, y, rx, ry, col) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = col;
  c.fill();
}
function stroke(c, x1, y1, x2, y2, color, width = 1) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function lamplight(c, x, y, radius, strength = 0.45) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, 'rgba(255,225,157,' + strength + ')');
  g.addColorStop(0.36, 'rgba(255,189,94,' + strength * 0.5 + ')');
  g.addColorStop(1, 'rgba(255,162,58,0)');
  oval(c, x, y, radius, radius, g);
}
function bethlehemStar(c, x, y, r) {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 8;
    const radius = i % 2 ? r * 0.21 : i % 4 ? r * 0.53 : r;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 1.17];
  });
  shape(c, pts, '#ffe4a0', '#b78949', 0.55);
  oval(c, x, y, r * 0.16, r * 0.16, '#fff4ce');
}
function firSprig(c, x, y, angle, length) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  stroke(c, 0, 0, length, 0, '#685932', 1.1);
  for (let i = 0; i < 7; i++) {
    const start = (length * i) / 8,
      tip = length * (1 - i / 10) * 0.27;
    stroke(c, start, 0, start + tip, -tip * 0.84, i % 2 ? '#526a46' : '#355642', 1.05);
    stroke(c, start, 0, start + tip, tip * 0.86, i % 2 ? '#698057' : '#42634c', 1);
  }
  c.restore();
}
function evergreenBow(c, x, y, mirror, size) {
  c.save();
  c.translate(x, y);
  c.scale(mirror * size, size);
  for (const [angle, length] of [
    [2.67, 9],
    [1.66, 10],
    [1.21, 8],
    [-2.67, 7],
  ])
    firSprig(c, 0, 0, angle, length);
  shape(
    c,
    [
      [-1, 0],
      [-3.2, 8],
      [-1.6, 7.2],
      [-0.7, 9.2],
      [0.8, 0.5],
    ],
    '#96414b',
  );
  shape(
    c,
    [
      [0.4, 0.2],
      [2.6, 7.4],
      [3.4, 5.8],
      [4.7, 6.3],
      [1.8, 0],
    ],
    '#bf6861',
  );
  shape(
    c,
    [
      [0, 0],
      [-4.5, -3],
      [-5.7, -1.5],
      [-4.5, 1],
      [-0.5, 0.9],
    ],
    '#ba5f5b',
    '#853d42',
    0.42,
  );
  shape(
    c,
    [
      [0.3, 0.1],
      [4, -3.6],
      [5.2, -2.6],
      [4.5, 0.7],
      [0.9, 0.9],
    ],
    '#a84d50',
    '#813438',
    0.42,
  );
  oval(c, 0.3, 0.2, 1.4, 1.25, '#d9aa72');
  for (const [dx, dy] of [
    [-3.5, 2.5],
    [-4.8, 3.3],
    [-3.4, 4.3],
  ])
    oval(c, dx, dy, 0.76, 0.76, '#ab4847');
  c.restore();
}
function ChristmasTree(c, x, feet) {
  c.save();
  c.translate(x, feet);
  oval(c, 1, 1, 22, 3.6, 'rgba(50,32,18,.21)');
  shape(
    c,
    [
      [-8, -11],
      [8, -11],
      [6.8, 0],
      [-6.8, 0],
    ],
    grad(c, -8, 0, 8, 0, ['#694833', '#ad7952', '#795036']),
  );
  stroke(c, -7.3, -7, 7.1, -7, '#cb995f', 1.4);
  stroke(c, -6.6, -2.1, 6.6, -2.1, '#b58b57', 1);
  stroke(c, 0, -21, 0.3, -8, '#6c4a2d', 3.2);
  for (let tier = 7; tier >= 0; tier--) {
    const y = -65 + tier * 6.85,
      span = 3.7 + tier * 2.48;
    const branches = [
      [0, y - 9],
      [span * 0.22, y - 3],
      [span * 0.47, y],
      [span * 0.54, y + 2],
      [span * 0.83, y + 4.5],
      [span * 0.7, y + 4.3],
      [span, y + 8],
      [span * 0.77, y + 7.6],
      [span * 0.85, y + 9],
      [span * 0.47, y + 7.1],
      [span * 0.56, y + 9.5],
      [span * 0.19, y + 7.4],
      [0, y + 9.8],
      [-span * 0.24, y + 7.3],
      [-span * 0.5, y + 9.4],
      [-span * 0.47, y + 7],
      [-span * 0.85, y + 9],
      [-span * 0.77, y + 7],
      [-span, y + 8.4],
      [-span * 0.72, y + 4.6],
      [-span * 0.87, y + 4.8],
      [-span * 0.43, y],
      [-span * 0.21, y - 3],
    ];
    shape(c, branches, grad(c, -span, y - 3, span, y + 8, ['#738464', '#486548', '#2a4b39']));
    for (const sign of [-1, 1]) {
      for (let j = 1; j <= 3; j++) {
        const spread = j / 3.7;
        stroke(
          c,
          sign * span * (spread - 0.17),
          y + 2 * spread,
          sign * span * spread,
          y + 5.4 * spread,
          sign < 0 ? '#8794749c' : '#76906694',
          0.65,
        );
      }
    }
  }
  const swags = [
    [-5, -55, 5, -50],
    [-10, -45, 11, -38],
    [-14, -34, 15, -27],
    [-18, -22, 18, -16],
  ];
  for (const [x1, y1, x2, y2] of swags) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(0, y2 + 1, x2, y2 - 2);
    c.strokeStyle = '#b08c50';
    c.lineWidth = 0.77;
    c.stroke();
    for (const t of [0.09, 0.43, 0.79]) {
      const bx = x1 + (x2 - x1) * t,
        by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y2 + 1) + t * t * (y2 - 2);
      lamplight(c, bx, by, 3.3, 0.75);
      oval(c, bx, by, 0.83, 0.9, '#ffe0a0');
    }
  }
  for (const [ox, oy, color] of [
    [-5, -48, '#a65d55'],
    [5, -43, '#dfbd81'],
    [-10, -36, '#b9675a'],
    [6, -32, '#b98c9b'],
    [13, -25, '#d8b579'],
    [-12, -20, '#c88b82'],
    [-3, -24, '#d2ad75'],
    [4, -15, '#b85d58'],
  ]) {
    stroke(c, ox, oy - 2.3, ox, oy, '#c5ae7d', 0.55);
    oval(c, ox, oy + 1, 1.65, 1.8, color);
    oval(c, ox - 0.48, oy + 0.3, 0.48, 0.45, '#f2d9b4');
  }
  lamplight(c, 0, -72, 9, 0.65);
  bethlehemStar(c, 0, -72, 4.8);
  c.restore();
}
function nativityDisplay(c, x, feet) {
  c.save();
  c.translate(x, feet);
  oval(c, 0, 0.4, 26, 3, 'rgba(61,39,26,.2)');
  for (const x of [-19, 19]) {
    shape(
      c,
      [
        [x - 1.4, -12],
        [x + 1.5, -12],
        [x + 1, 0],
        [x - 1, 0],
      ],
      '#755033',
    );
    stroke(c, x - 0.7, -9, x - 0.7, -1, '#b88b59', 0.65);
  }
  shape(
    c,
    [
      [-23, -13],
      [22, -13],
      [24, -9.5],
      [-24, -9.5],
    ],
    '#bc8b54',
  );
  shape(
    c,
    [
      [-24, -9.5],
      [24, -9.5],
      [22.5, -7.6],
      [-23, -7.6],
    ],
    '#795333',
  );
  shape(
    c,
    [
      [-6, -12],
      [7, -12],
      [7, -4.3],
      [-6, -4.3],
    ],
    '#a04f50',
  );
  stroke(c, -5.5, -5.4, 6.4, -5.4, '#d3ad76', 0.8);
  shape(
    c,
    [
      [-19, -31],
      [0.5, -42],
      [19, -31],
      [18, -13],
      [-18, -13],
    ],
    grad(c, 0, -42, 0, -11, ['#725035', '#9a714c', '#b98a59']),
  );
  for (const px of [-14, -8, -2, 4, 10, 16]) stroke(c, px, -30, px, -14, '#84603d', 0.7);
  lamplight(c, 0, -23, 15, 0.32);
  stroke(c, -18, -33, -18, -13, '#60442e', 2.8);
  stroke(c, 18, -33, 18, -13, '#68492f', 2.8);
  shape(
    c,
    [
      [-23, -32],
      [-2, -44],
      [2, -45],
      [23, -32],
      [21, -29],
      [0.6, -40],
      [-22, -28.4],
    ],
    '#81603e',
    '#61472e',
    0.7,
  );
  stroke(c, -22, -32.4, 0, -44.6, '#ddbe83', 1.35);
  stroke(c, 1, -44.5, 22, -32, '#bd9d6c', 1.1);
  for (let i = 0; i < 11; i++) {
    const px = -20 + i * 3.8,
      py = -43 + Math.abs(px) * 0.52;
    stroke(c, px, py, px - 1.3, py + 2.9, '#bf9e6b', 0.7);
  }
  // Joseph's staff, Mary's blue mantle and the swaddled baby are distinct silhouettes.
  stroke(c, 14.8, -30, 14, -14, '#705132', 1);
  oval(c, 15, -29.7, 1, 1.25, '#a98252');
  shape(
    c,
    [
      [6, -23],
      [12, -23],
      [15, -13.5],
      [5.3, -13.5],
    ],
    '#777655',
  );
  oval(c, 9, -27, 2.9, 3.1, '#ceaa79');
  shape(
    c,
    [
      [6.3, -28],
      [7, -30.5],
      [11, -31],
      [12.6, -27],
      [9, -28.9],
    ],
    '#745a44',
  );
  shape(
    c,
    [
      [-11, -22],
      [-7, -24],
      [-3.6, -20.2],
      [-2.8, -15.5],
      [-13, -14],
    ],
    '#708b92',
  );
  oval(c, -8.6, -24.7, 2.6, 2.8, '#deb58b');
  c.beginPath();
  c.moveTo(-12.4, -20.7);
  c.quadraticCurveTo(-12.5, -29.2, -8.7, -28.4);
  c.lineTo(-6.1, -26.4);
  c.strokeStyle = '#b1c7ba';
  c.lineWidth = 1.8;
  c.stroke();
  stroke(c, -5, -16.4, 4.5, -11.7, '#6f4c31', 1.1);
  stroke(c, 5.1, -16.7, -3.3, -12, '#6f4c31', 1.1);
  shape(
    c,
    [
      [-6, -16.8],
      [-4, -19],
      [0, -18.2],
      [3, -19.7],
      [5, -17.8],
      [7, -18.1],
      [5.2, -15],
      [-4.3, -14.8],
    ],
    '#dbb76e',
  );
  oval(c, 0.5, -18.1, 3.9, 1.7, '#ede0bb');
  oval(c, -2.6, -19.1, 1.4, 1.4, '#e7bf91');
  lamplight(c, 0.4, -46.4, 6, 0.53);
  bethlehemStar(c, 0.4, -46.4, 3.5);
  c.restore();
}
function glassLantern(c, x, y, size) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  lamplight(c, 0, -7, 12, 0.33);
  rounded(c, -4.5, -2, 9, 2.8, 0.8);
  c.fillStyle = '#8d673b';
  c.fill();
  shape(
    c,
    [
      [-3.5, -3.2],
      [-3.2, -12.4],
      [3.5, -12.4],
      [3.8, -3.2],
    ],
    grad(c, -4, -7, 4, -7, ['#b2874e', '#f9d48a', '#b98d52']),
    '#8c683c',
    0.6,
  );
  rounded(c, -1.8, -6.7, 3.6, 4.4, 0.42);
  c.fillStyle = '#f6d6a0';
  c.fill();
  oval(c, 0, -8, 1, 2.1, '#fff2bc');
  stroke(c, -3.4, -12, -3.6, -2.6, '#997440', 0.7);
  shape(
    c,
    [
      [-4.7, -12.3],
      [-2.2, -14.5],
      [2.2, -14.5],
      [4.7, -12.3],
    ],
    '#937345',
  );
  c.beginPath();
  c.arc(0, -15.5, 1.5, Math.PI, Math.PI * 2);
  c.strokeStyle = '#aa8a58';
  c.lineWidth = 0.7;
  c.stroke();
  c.restore();
}
const propTop = H * 0.31,
  propBottom = H * 0.62;
let stageProps;
function drawStageProps(ctx) {
  if (!stageProps) {
    const tex = document.createElement('canvas'),
      scale = 2;
    tex.width = W * scale;
    tex.height = Math.ceil((propBottom - propTop) * scale);
    const c = tex.getContext('2d');
    c.scale(scale, scale);
    c.translate(0, -propTop);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    nativityDisplay(c, 145, H * 0.514);
    ChristmasTree(c, 855, H * 0.516);
    for (const [x, y, size] of [
      [129, 0.611, 1.04],
      [138, 0.613, 0.7],
      [864, 0.612, 1.04],
      [855, 0.614, 0.7],
    ])
      glassLantern(c, x, y * H, size);
    stageProps = tex;
  }
  ctx.drawImage(stageProps, 0, propTop, W, propBottom - propTop);
}

// The seat and its forward supports sit behind three people. A second sprite
// draws one continuous backrest in front of the whole pew.
const pewCache = new Map();
const pewPadding = 14;
const pewTop = 40;
const pewHeight = 51;
function pewSprite(pew, front) {
  const size = seatSize(pew);
  const length = ((pew.right - pew.left) * W) / size;
  const away = pew.side === 'left' ? 7 : -7;
  const tex = document.createElement('canvas');
  const ratio = 2.5;
  tex.width = Math.ceil((length + pewPadding * 2) * ratio);
  tex.height = Math.ceil(pewHeight * ratio);
  const c = tex.getContext('2d');
  c.scale(ratio, ratio);
  c.translate(pewPadding, pewTop);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const timber = grad(c, 0, -23, 0, -4, ['#b27a48', '#915c39', '#70442d']);
  const trim = grad(c, 0, -26, 0, -19, ['#d1a16a', '#ae7546', '#805134']);
  if (!front) {
    oval(c, length / 2 + 1.5, -0.7, length / 2 + 11, 5.1, 'rgba(72,41,24,.14)');
    oval(c, length / 2 + 1, -0.5, length / 2 + 3.5, 2.6, 'rgba(66,37,21,.18)');
    for (const x of [4, length / 2, length - 4]) {
      shape(
        c,
        [
          [x - 2.5, -16],
          [x + away + 3, -21],
          [x + away + 4, -8],
          [x + 1, -1],
          [x - 2.5, -2],
        ],
        '#795139',
      );
      stroke(c, x + away + 2, -13, x + away + 2, -7, '#b1855b', 1.1);
    }
    shape(
      c,
      [
        [1, -15],
        [length - 1, -15],
        [length + away - 4, -24],
        [away + 4, -24],
      ],
      '#bd8454',
      '#875a39',
      1,
    );
    const pad = grad(c, 0, -27, 0, -15, ['#b47871', '#965956', '#774348']);
    shape(
      c,
      [
        [3, -15.5],
        [length - 3, -15.5],
        [length + away - 6, -26.2],
        [away + 6, -26.2],
      ],
      pad,
    );
    stroke(c, 5 + away, -25.7, length - 7 + away, -25.7, '#d49b8e', 0.85);
    shape(
      c,
      [
        [0, -16],
        [length, -16],
        [length, -12],
        [0, -12],
      ],
      '#784a33',
    );
    // The curled arms and shaped end standards share the vanishing direction of the floor.
    for (const x of [2, length - 2]) {
      c.beginPath();
      c.moveTo(x - 2.4, 0);
      c.lineTo(x + 3.4, 0);
      c.lineTo(x + 3.2, -14);
      c.bezierCurveTo(x + 2, -19, x + away + 1, -17, x + away + 2, -22);
      c.lineTo(x + away + 2, -26);
      c.bezierCurveTo(x + away + 4, -31, x + away - 2, -31, x + away - 2, -27);
      c.bezierCurveTo(x + away - 2, -24, x + 2, -25, x - 2, -22);
      c.lineTo(x - 2.4, 0);
      c.closePath();
      c.fillStyle = timber;
      c.fill();
      c.strokeStyle = '#805133';
      c.lineWidth = 0.9;
      c.stroke();
      stroke(c, x + away, -27, x + away, -25, '#e1b17c', 1.6);
    }
    return tex;
  }

  const back = grad(c, 0, -24, 0, -7, ['#b57e53', '#a06b45', '#8b5639', '#77462f']);
  shape(
    c,
    [
      [3, -23],
      [length - 3, -23],
      [length - 4, -10],
      [4, -10],
    ],
    back,
    '#825032',
    0.8,
  );
  // Quiet waxed oak grain, uninterrupted across the three seating positions.
  c.save();
  c.beginPath();
  c.rect(6, -22, length - 12, 12);
  c.clip();
  for (let line = 0; line < 6; line++) {
    c.beginPath();
    const base = -21 + line * 1.8;
    for (let x = 0; x <= length + 4; x += 4) {
      const y =
        base +
        Math.sin(x * 0.059 + pew.row + line * 0.44) * 0.48 +
        Math.sin(x * 0.023 + line * 0.8) * 0.62;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.strokeStyle = line % 2 ? '#d5a57575' : '#77493053';
    c.lineWidth = line % 2 ? 0.5 : 0.62;
    c.stroke();
  }
  c.restore();
  rounded(c, 0, -24.9, length, 4.8, 2.1);
  c.fillStyle = trim;
  c.fill();
  stroke(c, 3, -24, length - 3, -24, '#ecc38e', 0.85);
  stroke(c, 3, -20.1, length - 3, -20.1, '#7c4b31', 0.7);
  stroke(c, 5, -10.3, length - 5, -10.3, '#c99762', 1.2);

  // A single book rest belongs to the pew. Hymnals lie at varying places along it.
  const rackLeft = 12,
    rackRight = length - 12;
  shape(
    c,
    [
      [rackLeft, -10],
      [rackRight, -10],
      [rackRight - 1, -6.5],
      [rackLeft + 1, -6.5],
    ],
    '#865737',
  );
  const books = [length * (0.28 + 0.035 * (pew.id % 4)), length * (0.68 + 0.03 * (pew.row % 3))];
  books.forEach((x, n) => {
    const cover = (n + pew.id) % 2 ? '#4c6655' : '#844c46';
    shape(
      c,
      [
        [x - 4, -15],
        [x + 5, -14.9],
        [x + 5.5, -8],
        [x - 3.7, -8],
      ],
      cover,
      '#624734',
      0.45,
    );
    stroke(c, x - 3, -14.1, x + 4, -14.1, '#d8c59b', 0.65);
    stroke(c, x + 0.5, -12.7, x + 0.6, -10.4, '#c9ac73', 0.5);
    stroke(c, x - 0.5, -11.8, x + 1.6, -11.8, '#c9ac73', 0.5);
  });
  stroke(c, rackLeft, -9.1, rackRight, -9.1, '#c49361', 2);
  for (const x of [2, length - 2]) {
    rounded(c, x - 2.3, -25.5, 4.6, 25.7, 1.4);
    c.fillStyle = timber;
    c.fill();
    rounded(c, x - 3, -26.2, 6, 3.3, 1.5);
    c.fillStyle = trim;
    c.fill();
    stroke(c, x - 1.2, -22.5, x - 1.2, -1.9, '#d0a070', 0.7);
    stroke(c, x + 1.3, -21.8, x + 1.3, -0.8, '#7e4e33', 0.7);
    oval(c, x, -19, 0.75, 0.7, '#d9b47b');
  }
  const inner = pew.side === 'left' ? length - 2 : 2;
  evergreenBow(c, inner, -22.1, pew.side === 'left' ? 1 : -1, pew.row % 2 ? 0.8 : 1);
  return tex;
}
function drawPew(c, pew, front) {
  const key = pew.id * 2 + Number(front);
  if (!pewCache.has(key)) pewCache.set(key, pewSprite(pew, front));
  const size = seatSize(pew);
  c.drawImage(
    pewCache.get(key),
    pew.left * W - pewPadding * size,
    pew.y * H - pewTop * size,
    (pew.right - pew.left) * W + 2 * pewPadding * size,
    pewHeight * size,
  );
}
function matchSeat(p) {
  for (let i = SANCTUARY_PEWS.length - 1; i >= 0; i--) {
    const pew = SANCTUARY_PEWS[i],
      size = seatSize(pew);
    const dy = (p.y - pew.y) * H;
    if (dy < -31 * size || dy > 4 * size || p.x < pew.left - 0.003 || p.x > pew.right + 0.003)
      continue;
    const position = clamp(Math.floor(((p.x - pew.left) / (pew.right - pew.left)) * 3), 0, 2);
    return SANCTUARY_SEATS[pew.seatIds[position]];
  }
}
function hitStation(p) {
  const st = stations.find(
    ({ bounds: [l, t, r, b] }) => p.x >= l && p.x <= r && p.y >= t && p.y <= b,
  );
  if (st) return st;
  if (p.y > 0.96 && Math.abs(p.x - door.x) < 0.055) return door;
  return null;
}

function orientation(dx, dy, current = 'front') {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.001) return current;
  return Math.abs(dx) > Math.abs(dy) * 1.15
    ? dx < 0
      ? 'left'
      : 'right'
    : dy < 0
      ? 'back'
      : 'front';
}
function bubble(c, text, x, y, color, zoom, maxWidth = 150) {
  if (!text) return;
  c.save();
  c.translate(x, y);
  c.scale(1 / zoom, 1 / zoom);
  c.font = '600 11px Pretendard, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const clean = Array.from(String(text)).slice(0, 22).join('');
  const width = Math.min(maxWidth, c.measureText(clean).width + 16);
  rounded(c, -width / 2, -17, width, 17, 7);
  c.fillStyle = color;
  c.fill();
  c.fillStyle = '#fff5e2';
  c.fillText(clean, 0, -8, width - 7);
  c.restore();
}

export function createSanctuary(
  canvas,
  { profile = {}, onMove = () => {}, onInteract = () => {} } = {},
) {
  const ctx = canvas.getContext('2d', { alpha: false }),
    image = new Image();
  image.decoding = 'async';
  image.src = ART.href;
  const local = {
    ...profile,
    ...SANCTUARY_ENTRY,
    seat: null,
    direction: 'back',
    gait: 0,
    walking: false,
  };
  const remotes = new Map(),
    keys = new Set(),
    listeners = [];
  const soft = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const ribbons = createRibbonTrail('church');
  let arriving = false;
  const keyboard = !(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  let width = 1,
    height = 1,
    pixel = 1,
    zoom = 1,
    left = 0,
    top = 0,
    center = 0.5,
    focusY = SANCTUARY_ENTRY.y,
    look = null;
  let route = [],
    goal = null,
    afterStand = null,
    awaitingStand = false,
    hover = null,
    pointer = null,
    lastMove = null;
  let notice = null,
    localEmote = '',
    emoteEnd = 0,
    active = true,
    visible = true,
    time = 0,
    prev = 0,
    raf = 0,
    lastSent = -1,
    settled = true;
  let notes = [],
    selected = null;
  const previousStyle = { cursor: canvas.style.cursor, touchAction: canvas.style.touchAction };
  const previousLabel = canvas.getAttribute('aria-label');
  canvas.style.touchAction = 'none';
  canvas.setAttribute(
    'aria-label',
    '별빛교회 예배당. 중앙 통로 양쪽에 3인용 장의자가 다섯 줄씩 있어요. 앉을 위치나 체험할 강단과 악기를 누르세요. 좁은 화면에서는 옆으로 밀어 둘러볼 수 있어요.',
  );
  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    listeners.push(() => target.removeEventListener(type, fn, opts));
  }
  function camera() {
    const dw = W * zoom,
      dh = H * zoom;
    left = clamp(width / 2 - center * dw, width - dw, 0);
    top = clamp(height * 0.75 - focusY * dh, height - dh, 0);
  }
  function cameraFocus() {
    const seat = seatFor(local.seat);
    const inset = 0.21 * width / (W * zoom);
    return look ?? (seat ? seat.x + clamp((0.5 - seat.x) / 2, -inset, inset) : local.x);
  }
  function resize() {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    width = b.width;
    height = b.height;
    pixel = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.round(width * pixel);
    canvas.height = Math.round(height * pixel);
    zoom = Math.max(width / W, height / H);
    camera();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (es) => {
            visible = es[0]?.isIntersecting ?? true;
          },
          { rootMargin: '90px' },
        )
      : null;
  io?.observe(canvas);
  function position(e) {
    const b = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - b.left) * width) / b.width - left) / (zoom * W),
      y: (((e.clientY - b.top) * height) / b.height - top) / (zoom * H),
    };
  }
  function occupied(id) {
    if (local.seat === id) return local;
    for (const p of remotes.values()) if (p.seat === id) return p;
    return null;
  }
  function flushMove(force = false) {
    if (local.seat != null || (!force && time - lastSent < 0.105)) return;
    if (
      lastMove &&
      lastMove.x === local.x &&
      lastMove.y === local.y &&
      lastMove.direction === local.direction
    )
      return;
    lastMove = { x: local.x, y: local.y, direction: local.direction };
    lastSent = time;
    onMove({ ...lastMove });
  }
  function perform(action) {
    if (!action) return;
    selected = null;
    if (action.type === 'ribbon') {
      if (ribbons.active(action) && ribbons.near(local) === action) collectRibbon(onInteract, action, local);
    } else if (action.type === 'seat') {
      const who = occupied(action.id);
      if (who && who !== local) {
        notice = {
          text: who.name + '님이 앉아 있어요',
          ...SANCTUARY_SEATS[action.id],
          end: time + 1.8,
        };
        return;
      }
      onInteract('seat', action.id);
    } else if (action.type === 'instrument') onInteract('instrument', action.title);
    else onInteract(action.type);
  }
  function plan(p, action = null) {
    look = null;
    if (local.seat != null) {
      if (action?.type === 'seat' && action.id === local.seat) {
        afterStand = null;
        onInteract('stand');
        return;
      }
      afterStand = { point: p, action };
      if (!awaitingStand) {
        awaitingStand = true;
        onInteract('stand');
      }
      return;
    }
    if (action?.type === 'seat' && occupied(action.id)) {
      perform(action);
      return;
    }
    goal = action;
    selected = action?.type === 'seat' ? action.id : null;
    route = pathTo(local, p);
    keys.clear();
  }
  function choose(p) {
    const station = ribbons.hit(p, W * zoom, H * zoom) || hitStation(p);
    if (station) {
      plan(station.at, station);
      return;
    }
    const seat = matchSeat(p);
    if (seat) {
      plan({ x: seat.standX, y: seat.standY }, { type: 'seat', id: seat.id });
      return;
    }
    if (p.y > 0.618 && p.y <= 1) plan(p);
  }
  function down(e) {
    if ((e.button !== undefined && e.button !== 0) || pointer) return;
    canvas.focus({ preventScroll: true });
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      anchor: center,
      panning: false,
      moved: false,
    };
    canvas.setPointerCapture?.(e.pointerId);
  }
  function move(e) {
    if (!pointer) {
      if (e.pointerType === 'touch') return;
      const p = position(e);
      hover = ribbons.hit(p, W * zoom, H * zoom) || hitStation(p) || matchSeat(p);
      canvas.style.cursor = hover ? 'pointer' : p.y > 0.625 ? 'crosshair' : 'default';
      return;
    }
    if (e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (Math.hypot(dx, dy) > 8) pointer.moved = true;
    if (
      !pointer.panning &&
      pointer.moved &&
      Math.abs(dx) > Math.abs(dy) * 1.25 &&
      W * zoom > width + 5
    )
      pointer.panning = true;
    if (pointer.panning) {
      look = clamp(
        pointer.anchor - dx / (W * zoom),
        width / (W * zoom * 2),
        1 - width / (W * zoom * 2),
      );
      center = look;
      camera();
    }
  }
  function up(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const was = pointer;
    pointer = null;
    if (!was.moved && Math.hypot(e.clientX - was.x, e.clientY - was.y) <= 9) choose(position(e));
  }
  function interactNear() {
    route = [];
    goal = null;
    keys.clear();
    if (local.seat != null) {
      onInteract('stand');
      return;
    }
    const ribbon = ribbons.near(local);
    if (ribbon) return perform(ribbon);
    const near = [...stations, door].map((s) => ({ action: s, d: dist(local, s.at) }));
    for (const s of SANCTUARY_SEATS)
      near.push({
        action: { type: 'seat', id: s.id },
        d: dist(local, { x: s.standX, y: s.standY }),
      });
    near.sort((a, b) => a.d - b.d);
    if (near[0].d < 0.14) perform(near[0].action);
  }
  const moves = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 's', 'd', 'w']);
  function keyDown(e) {
    if (!visible || document.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
    if (document.activeElement !== canvas && document.activeElement !== document.body) return;
    if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden])'))
      return;
    const key = e.key.toLowerCase();
    if (key === 'e' || ([' ', 'enter'].includes(key) && document.activeElement === canvas)) {
      e.preventDefault();
      if (!e.repeat) interactNear();
      return;
    }
    if (!moves.has(key)) return;
    e.preventDefault();
    if (document.activeElement !== canvas) canvas.focus({ preventScroll: true });
    keys.add(key);
    look = null;
    route = [];
    goal = null;
    selected = null;
    if (local.seat != null && !awaitingStand) {
      awaitingStand = true;
      onInteract('stand');
    }
  }
  listen(canvas, 'pointerdown', down);
  listen(canvas, 'pointermove', move);
  listen(canvas, 'pointerup', up);
  listen(canvas, 'pointercancel', () => {
    pointer = null;
  });
  listen(canvas, 'lostpointercapture', () => {
    pointer = null;
  });
  listen(canvas, 'pointerleave', () => {
    hover = null;
  });
  listen(window, 'keydown', keyDown);
  listen(window, 'keyup', (e) => keys.delete(e.key.toLowerCase()));
  listen(window, 'blur', () => {
    keys.clear();
    pointer = null;
  });

  function update(dt) {
    const x0 = local.x,
      y0 = local.y;
    if (local.seat == null) {
      let dx =
        Number(keys.has('arrowright') || keys.has('d')) -
        Number(keys.has('arrowleft') || keys.has('a'));
      let dy =
        Number(keys.has('arrowdown') || keys.has('s')) -
        Number(keys.has('arrowup') || keys.has('w'));
      const target = route[0],
        speed = 0.384,
        step = speed * dt;
      if (target && !dx && !dy) {
        dx = (target.x - local.x) * ASPECT;
        dy = target.y - local.y;
        const d = Math.hypot(dx, dy);
        if (d <= step + 0.00001) {
          local.x = target.x;
          local.y = target.y;
          route.shift();
        } else {
          local.x += ((dx / d) * step) / ASPECT;
          local.y += (dy / d) * step;
        }
      } else if (dx || dy) {
        const d = Math.hypot(dx, dy),
          nx = local.x + ((dx / d) * step) / ASPECT,
          ny = local.y + (dy / d) * step;
        if (clearLine(local, { x: nx, y: ny })) {
          local.x = nx;
          local.y = ny;
        } else if (clearLine(local, { x: nx, y: local.y })) local.x = nx;
        else if (clearLine(local, { x: local.x, y: ny })) local.y = ny;
      }
      local.direction = orientation(dx, dy, local.direction);
      const travelled = dist(local, { x: x0, y: y0 });
      local.walking = travelled > 0.00001;
      if (local.walking) {
        settled = false;
        local.gait += travelled * 35;
        flushMove();
      } else if (!settled) {
        settled = true;
        local.gait = 0;
        flushMove(true);
      }
      if (!route.length && goal) {
        const action = goal;
        goal = null;
        flushMove(true);
        perform(action);
      }
    } else {
      local.gait = 0;
      local.walking = false;
      local.direction = 'back';
    }
    for (const p of remotes.values()) {
      if (p.seat != null) {
        p.gait = 0;
        p.walking = false;
        continue;
      }
      const dx = (p.tx - p.x) * ASPECT,
        dy = p.ty - p.y,
        delta = Math.hypot(dx, dy);
      p.walking = delta > 0.002;
      if (p.walking) {
        p.gait += delta * Math.min(1, dt * 12) * 35;
        p.direction = p.face || orientation(dx, dy, p.direction);
      } else p.gait = 0;
      const ease = Math.min(1, dt * 12);
      p.x += (p.tx - p.x) * ease;
      p.y += (p.ty - p.y) * ease;
    }
    const ease = soft ? 1 : 1 - Math.exp(-dt * 8);
    center += (cameraFocus() - center) * ease;
    focusY += (local.y - focusY) * ease;
    camera();
    notes = notes.filter((n) => n.end > time);
  }
  function drawPerson(p, seated = null) {
    const x = (seated || p).x * W,
      y = (seated || p).y * H,
      scale = actorScale((seated || p).y) * (seated ? 1.06 : 1);
    const msg =
      p === local && emoteEnd > Date.now()
        ? localEmote
        : p.emote && p.emoteUntil > Date.now()
          ? p.emote
          : '';
    drawAvatar(ctx, p, x, y - (seated ? 16 * seatSize(seated) : 0), scale, {
      direction: seated ? 'back' : p.direction || 'front',
      time: soft ? 0 : time,
      step: p.walking && !soft ? p.gait : 0,
      seated: !!seated,
      emotion: msg,
      shadow: !seated,
    });
  }
  function drawSelection(seat, activeSeat) {
    const size = seatSize(seat),
      pew = SANCTUARY_PEWS[seat.pewId];
    const span = ((pew.right - pew.left) * W) / 3;
    ctx.save();
    rounded(ctx, seat.x * W - span / 2 + 3, seat.y * H - 25 * size, span - 6, 15 * size, 3 * size);
    ctx.strokeStyle = activeSeat ? '#fff1b5' : '#ecc473';
    ctx.fillStyle = activeSeat ? 'rgba(255,226,154,.14)' : 'rgba(255,226,154,.10)';
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function paint() {
    if (!width || !height) return;
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ctx.fillStyle = '#35251f';
    ctx.fillRect(0, 0, width, height);
    ctx.setTransform(pixel * zoom, 0, 0, pixel * zoom, pixel * left, pixel * top);
    if (image.complete !== false && (image.naturalWidth || image.width))
      ctx.drawImage(image, 0, 0, W, H);
    else {
      ctx.fillStyle = '#754c32';
      ctx.fillRect(0, 0, W, H);
    }
    drawStageProps(ctx);
    // Tiny lights follow the garland actually mounted along the stage apron.
    for (let i = 0; i < 10; i++) {
      const x = [0.176, 0.203, 0.281, 0.347, 0.399, 0.607, 0.656, 0.713, 0.77, 0.824][i];
      const y = [0.557, 0.571, 0.551, 0.563, 0.55, 0.552, 0.563, 0.551, 0.571, 0.555][i];
      const glow = soft ? 0.38 : (Math.sin(time * 1.8 + i * 3.2) + 1) * 0.28 + 0.1;
      oval(ctx, x * W, y * H, 1.45, 1.45, 'rgba(255,231,159,' + glow + ')');
    }
    const occupants = new Map();
    for (const p of [...remotes.values(), local]) if (p.seat != null) occupants.set(p.seat, p);
    const hoveredSeat = Number.isInteger(hover?.id) ? hover : null;
    const items = SANCTUARY_PEWS.map((pew) => ({ y: pew.y, pew }));
    for (const p of [...remotes.values(), local])
      if (p.seat == null) items.push({ y: p.y, player: p });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) {
      if (item.pew) {
        const pew = item.pew;
        drawPew(ctx, pew, false);
        for (const id of pew.seatIds) {
          const p = occupants.get(id);
          if (p) drawPerson(p, SANCTUARY_SEATS[id]);
        }
        drawPew(ctx, pew, true);
        for (const id of pew.seatIds) {
          if (id === selected || id === hoveredSeat?.id)
            drawSelection(SANCTUARY_SEATS[id], id === selected);
        }
      } else drawPerson(item.player);
    }
    const localPt = seatFor(local.seat) || local;
    const labelScale = clamp(zoom, 0.72, 1.5);
    const you = localEmote && emoteEnd > Date.now() ? localEmote : local.name || '나';
    bubble(
      ctx,
      you,
      localPt.x * W,
      localPt.y * H -
        actorScale(localPt.y) * (local.species === 'rabbit' ? 89 : 79) -
        (seatFor(local.seat) ? 12 : 4),
      localEmote && emoteEnd > Date.now() ? '#8a5944ed' : '#44362bec',
      labelScale,
    );
    for (const p of remotes.values()) {
      const s = seatFor(p.seat) || p,
        msg = p.emote && p.emoteUntil > Date.now() ? p.emote : '';
      if (msg || (!p.seat && p.seat !== 0 && remotes.size < 6))
        bubble(
          ctx,
          msg || p.name,
          s.x * W,
          s.y * H - actorScale(s.y) * (p.species === 'rabbit' ? 89 : 78) - 3,
          msg ? '#8a5944ed' : '#473b31d4',
          labelScale,
        );
    }
    if (hoveredSeat) {
      const who = occupants.get(hoveredSeat.id);
      bubble(
        ctx,
        hoveredSeat.row +
          1 +
          '열 ' +
          (hoveredSeat.side === 'left' ? '왼쪽' : '오른쪽') +
          ' · ' +
          (hoveredSeat.position + 1) +
          '번 · ' +
          (who?.name || '빈자리'),
        hoveredSeat.x * W,
        hoveredSeat.y * H - 33 * seatSize(hoveredSeat),
        '#594433f0',
        labelScale,
      );
    } else if (hover?.title && hover.type !== 'ribbon') {
      bubble(ctx, hover.title, hover.x * W, hover.y * H - 20, '#4f3d2ff0', labelScale);
    }
    if (notice && notice.end > time)
      bubble(ctx, notice.text, notice.x * W, notice.y * H - 37, '#80513ce8', labelScale);
    // A small inlaid door medallion marks the path back to the village.
    const doorX = door.x * W,
      doorY = 0.987 * H;
    ctx.save();
    ctx.translate(doorX, doorY);
    ctx.strokeStyle = '#f6de99';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(0, -0.5);
    ctx.lineTo(5, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -1);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(5, -1);
    ctx.stroke();
    ctx.restore();
    for (const n of notes) {
      const progress = 1 - (n.end - time) / 1.35;
      ctx.save();
      ctx.globalAlpha = clamp(1 - progress, 0, 1);
      ctx.fillStyle = '#ffdf86';
      ctx.shadowColor = '#72503e';
      ctx.shadowBlur = 3;
      ctx.font = 'bold 18px Georgia,serif';
      ctx.fillText('♪', n.x * W + Math.sin(progress * 5) * 6, n.y * H - progress * 25);
      ctx.restore();
    }
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ribbons.draw(ctx, local, width, W * zoom, H * zoom, left, top, time, soft, keyboard);
  }
  function frame(now) {
    if (!active) return;
    const wallTime = Date.now();
    let animating =
      keys.size ||
      route.length ||
      pointer?.panning ||
      notes.length ||
      emoteEnd > wallTime ||
      Math.abs(cameraFocus() - center) > 0.001;
    if (!animating) {
      for (const p of remotes.values()) {
        if (
          (p.seat == null && (Math.abs(p.tx - p.x) > 0.0007 || Math.abs(p.ty - p.y) > 0.0007)) ||
          p.emoteUntil > wallTime
        ) {
          animating = true;
          break;
        }
      }
    }
    // An audience sitting through a reading only needs gentle lamp updates.
    // Movement, touch camera control and expressions resume the active rate.
    const frameInterval = animating ? (width < 610 ? 32 : 16) : 115;
    if (prev && now - prev < frameInterval) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = prev ? Math.min(animating ? 0.08 : 0.2, Math.max(0, (now - prev) / 1000)) : 0;
    prev = now;
    if (visible && !document.hidden) {
      time += dt;
      update(dt);
      paint();
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  function reflectSeat(me) {
    const before = seatFor(local.seat),
      after = seatFor(me.seat);
    local.seat = after?.id ?? null;
    if (after) {
      local.x = after.x;
      local.y = after.y;
      local.direction = 'back';
      local.walking = false;
      if (before?.id !== after.id) {
        route = [];
        selected = null;
        goal = null;
        keys.clear();
      }
    } else if (before) {
      local.x = Number.isFinite(me.x) ? me.x : before.standX;
      local.y = Number.isFinite(me.y) ? me.y : before.standY;
      awaitingStand = false;
      local.direction = me.direction || 'front';
      lastMove = null;
      const deferred = afterStand;
      afterStand = null;
      if (deferred) plan(deferred.point, deferred.action);
    }
  }
  function instrumentEvent(player, event) {
    if (!event || player.played === event.time) return;
    player.played = event.time;
    const st = stations.find((s) => s.title === event.name);
    if (st && Date.now() - event.time < 2000)
      notes.push({ x: st.x, y: st.y - 0.06, end: time + 1.35 });
  }
  return {
    setPlayers(players = []) {
      if (arriving) {
        arriving = false;
        const spot = arrivalSpot('church', local, players);
        if (spot && !route.length && !keys.size) plan(spot);
      }
      const present = new Set();
      for (const row of players) {
        if (!row?.id || (row.area && row.area !== 'church')) continue;
        if (row.id === local.id) {
          reflectSeat(row);
          instrumentEvent(local, row.instrument);
          continue;
        }
        present.add(row.id);
        const old = remotes.get(row.id),
          s = seatFor(row.seat);
        const x = s?.x ?? (Number.isFinite(row.x) ? row.x : SANCTUARY_ENTRY.x),
          y = s?.y ?? (Number.isFinite(row.y) ? row.y : SANCTUARY_ENTRY.y);
        const p = old || { x, y, tx: x, ty: y, gait: 0, direction: 'back' };
        const lastX = p.x,
          lastY = p.y,
          wasSeated = p.seat != null;
        Object.assign(p, row, {
          tx: x,
          ty: y,
          x: wasSeated || s ? x : lastX,
          y: wasSeated || s ? y : lastY,
          seat: s?.id ?? null,
          face: row.direction,
        });
        remotes.set(row.id, p);
        instrumentEvent(p, row.instrument);
      }
      for (const id of remotes.keys()) if (!present.has(id)) remotes.delete(id);
    },
    setProfile(p = {}) {
      Object.assign(local, p);
      remotes.delete(local.id);
    },
    setCollectedRibbons(ids) {
      ribbons.setCollected(ids);
    },
    setPosition(p = {}) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
      const position = p.seat != null || onFloor(p.x, p.y) ? p : nearestNode(p);
      local.x = position.x;
      local.y = position.y;
      arriving = true;
      local.direction = p.direction || 'back';
      if ('seat' in p) local.seat = seatFor(p.seat)?.id ?? null;
      route = [];
      goal = null;
      selected = null;
      afterStand = null;
      awaitingStand = false;
      keys.clear();
      pointer = null;
      lastMove = null;
      look = null;
      focusY = local.y;
      center = cameraFocus();
      camera();
    },
    emote(text) {
      localEmote = String(text || '').slice(0, 22);
      emoteEnd = Date.now() + 3500;
    },
    destroy() {
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      listeners.forEach((off) => off());
      canvas.style.cursor = previousStyle.cursor;
      canvas.style.touchAction = previousStyle.touchAction;
      if (previousLabel != null) canvas.setAttribute('aria-label', previousLabel);
      else canvas.removeAttribute('aria-label');
      remotes.clear();
      keys.clear();
      notes = [];
    },
  };
}
