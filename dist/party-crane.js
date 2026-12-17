import {
  createCraneModel,
  giftModels,
  GIFT_NAMES,
  GIFT_SCALE,
  CHUTE,
} from './party-crane-model.js';
import {
  clamp,
  shade,
  grad,
  glow,
  polygon,
  line,
  ellipse,
  rect,
  text,
  star,
  drawScenery,
} from './party-paint.js';

// Slightly steeper cabinet view makes the back rows easier to pick out.
export const craneProjection = (x, y, z) => [402 + x * 77 + z * 20, 258 - y * 53 + z * 34];
const P = craneProjection;
const plan = { x: 663, y: 12, w: 126, h: 88 };
const xyz = ([x, y, z]) => P(x, y, z);
const face = (g, points, fill, edge, width) => polygon(g, points.map(xyz), fill, edge, width);
const ray = (g, points, col, width) => line(g, points.map(xyz), col, width);
function transform(p, b) {
  const q = b.quaternion,
    x = p[0],
    y = p[1],
    z = p[2],
    tx = 2 * (q.y * z - q.z * y),
    ty = 2 * (q.z * x - q.x * z),
    tz = 2 * (q.x * y - q.y * x);
  return [
    b.position.x + x + q.w * tx + q.y * tz - q.z * ty,
    b.position.y + y + q.w * ty + q.z * tx - q.x * tz,
    b.position.z + z + q.w * tz + q.x * ty - q.y * tx,
  ];
}
function mesh(g, body, polys) {
  const faces = [];
  for (const [poly, color] of polys) {
    const pts = poly.map((p) => transform(p, body)),
      a = pts[0],
      b = pts[1],
      c = pts[2];
    const u = b.map((n, i) => n - a[i]),
      v = c.map((n, i) => n - a[i]);
    const nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0],
      size = Math.hypot(nx, ny, nz) || 1;
    if (-0.26 * nx + 0.64 * ny + nz <= 0) continue;
    const lighting = clamp(0.94 + ((-0.38 * nx + 0.62 * ny + 0.24 * nz) / size) * 0.36, 0.68, 1.26);
    faces.push({
      pts,
      col: shade(color, lighting),
      d: pts.reduce((s, p) => s - 0.26 * p[0] + 0.64 * p[1] + p[2], 0) / pts.length,
    });
  }
  for (const f of faces.sort((a, b) => a.d - b.d)) face(g, f.pts, f.col);
}
function rings(out, rows, n, color, band = () => color, offset = 0) {
  const verts = rows.map(([y, r]) =>
    Array.from({ length: n }, (_, i) => [
      r * Math.cos((i * 2 * Math.PI) / n + offset),
      y,
      r * Math.sin((i * 2 * Math.PI) / n + offset),
    ]),
  );
  for (let j = 1; j < verts.length; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      out.push([[verts[j - 1][i], verts[j][i], verts[j][k], verts[j - 1][k]], band(j, i)]);
    }
  out.push([verts.at(-1).slice().reverse(), band(rows.length, 0)]);
}
function cuboid(out, x, y, z, wx, hy, dz, col) {
  const p = [
    [-wx, -hy, -dz],
    [wx, -hy, -dz],
    [wx, hy, -dz],
    [-wx, hy, -dz],
    [-wx, -hy, dz],
    [wx, -hy, dz],
    [wx, hy, dz],
    [-wx, hy, dz],
  ].map((v) => [x + v[0], y + v[1], z + v[2]]);
  for (const idx of [
    [4, 5, 6, 7],
    [1, 0, 3, 2],
    [7, 6, 2, 3],
    [0, 1, 5, 4],
    [5, 1, 2, 6],
    [0, 4, 7, 3],
  ])
    out.push([idx.map((i) => p[i]), col]);
}
const cache = new Map();
const resting = new WeakMap();
const posed = (q) => ({ position: { x: 0, y: 0, z: 0 }, quaternion: q });
function paintPrize(g, o) {
  const b = o.body;
  if (b.sleepState !== 2 || typeof document === 'undefined') {
    resting.delete(b);
    mesh(g, b, prizeMesh(o.spec));
    return;
  }
  // Most of a full tray sleeps. Reuse each settled pose until a collision
  // wakes it, instead of reprojecting thousands of idle faces every frame.
  if (!resting.has(b)) {
    const pad = document.createElement('canvas');
    pad.width = pad.height = 192;
    const c = pad.getContext('2d');
    c.setTransform(1.5, 0, 0, 1.5, 96 - 402 * 1.5, 96 - 258 * 1.5);
    mesh(c, posed(b.quaternion), prizeMesh(o.spec));
    resting.set(b, pad);
  }
  const [x, y] = P(b.position.x, b.position.y, b.position.z);
  g.drawImage(resting.get(b), x - 64, y - 64, 128, 128);
}

// Draw the guide from the actual geometry and colours. The check appears only
// after a body falls through the chute, never when the claw starts lifting.
function makeGuide(ui, m) {
  const guide = ui.ctx.element('div', 'crane-guide');
  const row = ui.ctx.element('div', 'crane-reference');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', '찾을 예물 그림');
  const cells = [];
  for (const [id, name] of Object.entries(GIFT_NAMES)) {
    const cell = ui.ctx.element('span', 'crane-token');
    const img = ui.ctx.element('img');
    img.alt = descriptions[id];
    img.src = referenceImage(id);
    const status = ui.ctx.element('b');
    cell.append(img, ui.ctx.element('span', '', name), status);
    row.append(cell);
    cells.push({ cell, id, status });
  }
  const count = ui.ctx.element('strong', 'crane-count');
  count.setAttribute('role', 'status');
  guide.append(row, count);
  ui.ctx.field.prepend(guide);
  return () => {
    for (const { cell, id, status } of cells) {
      const got = m.items.has(id);
      cell.dataset.collected = String(got);
      status.textContent = got ? '✓' : '';
      status.setAttribute('aria-label', got ? '모았어요' : '찾는 중');
    }
    count.textContent = m.items.size + ' / 3';
  };
}
function roundPart(out, x, y, z, rx, ry, rz, color, band) {
  const parts = [];
  rings(
    parts,
    [
      [-1, 0.07],
      [-0.72, 0.71],
      [0, 1],
      [0.72, 0.71],
      [1, 0.07],
    ],
    8,
    color,
    band,
  );
  for (const [pts, fill] of parts)
    out.push([pts.map(([a, b, c]) => [x + a * rx, y + b * ry, z + c * rz]), fill]);
}
function softToy(out, spec) {
  const { body, trim, kind } = spec;
  const penguin = kind === 'penguin',
    rabbit = kind === 'rabbit';
  const ivory = '#fff2d9',
    ink = '#2e2337';
  roundPart(out, 0, -0.126, 0, 0.271, 0.227, 0.225, body);
  roundPart(out, 0, -0.14, 0.135, 0.165, 0.154, 0.096, ivory);
  roundPart(out, 0, 0.152, 0, 0.297, 0.26, 0.25, body);
  roundPart(out, 0, 0.109, 0.158, penguin ? 0.21 : 0.153, 0.125, 0.117, ivory);
  for (const s of [-1, 1]) {
    if (kind === 'cat') {
      const x = 0.174 * s;
      out.push([
        [
          [x - 0.09, 0.3, 0.08],
          [x + 0.09, 0.3, 0.08],
          [x * 1.24, 0.538, 0],
        ],
        body,
      ]);
      out.push([
        [
          [x - 0.058, 0.36, 0.085],
          [x + 0.058, 0.36, 0.085],
          [x * 1.19, 0.497, 0.03],
        ],
        '#f3988e',
      ]);
    } else if (kind === 'sheep') {
      for (let j = 0; j < 3; j++)
        roundPart(out, s * (0.05 + j * 0.088), 0.386 - j * 0.043, 0.064, 0.09, 0.093, 0.077, body);
    } else if (kind === 'snowman') {
      cuboid(out, 0, 0.36, 0, 0.222, 0.03, 0.15, trim);
      cuboid(out, 0, 0.44, 0, 0.156, 0.078, 0.134, trim);
    } else if (kind === 'deer') {
      cuboid(out, 0.17 * s, 0.403, 0, 0.031, 0.129, 0.033, '#673929');
      cuboid(out, 0.225 * s, 0.454, 0, 0.085, 0.025, 0.029, '#673929');
      roundPart(out, 0, 0.136, 0.3, 0.056, 0.06, 0.055, trim);
    } else if (!penguin) {
      roundPart(out, s * 0.154, 0.369, -0.052, 0.104, rabbit ? 0.196 : 0.094, 0.072, body);
      roundPart(out, s * 0.154, 0.384, 0.004, 0.051, rabbit ? 0.12 : 0.05, 0.036, '#ffab9b');
    }
    roundPart(out, s * 0.256, -0.077, 0.071, 0.082, 0.134, 0.104, body);
    roundPart(out, s * 0.132, -0.267, 0.108, 0.105, 0.094, 0.134, penguin ? '#ffad4e' : body);
    cuboid(out, s * 0.1, 0.177, 0.236, 0.028, 0.033, 0.025, ink);
    cuboid(out, s * 0.102, 0.194, 0.263, 0.011, 0.011, 0.008, ivory);
  }
  cuboid(out, 0, 0.119, 0.287, penguin ? 0.054 : 0.035, 0.024, 0.029, penguin ? '#ffad4e' : ink);
  cuboid(out, 0, -0.052, 0.199, 0.248, 0.045, 0.038, trim);
  cuboid(out, 0.104, -0.139, 0.213, 0.051, 0.091, 0.023, trim);
}
function sweet(out, spec) {
  const { body, trim, radius } = spec;
  roundPart(out, 0, 0, 0, radius, radius, radius, body, (n, i) => ((i + n) % 4 ? body : trim));
  for (const s of [-1, 1]) {
    const a = radius * s * 0.8,
      b = radius * s * 1.58;
    for (const t of [-1, 1]) {
      const u = [a, 0.04 * t, 0],
        v = [b, 0.132 * t, 0.026],
        w = [b, 0, 0.085];
      out.push(
        [[u, v, w], trim],
        [[w, v, u], trim],
        [[u, [a, 0, 0.052], w], body],
        [[w, [a, 0, 0.052], u], body],
      );
    }
  }
}
function referenceImage(id) {
  const pad = document.createElement('canvas');
  pad.width = pad.height = 160;
  const ctx = pad.getContext('2d'),
    zoom = 1.82 / GIFT_SCALE;
  ctx.setTransform(zoom, 0, 0, zoom, 80 - 402 * zoom, 84 - 258 * zoom);
  mesh(ctx, posed({ x: 0, y: 0, z: 0, w: 1 }), prizeMesh(giftModels[id]));
  return pad.toDataURL();
}
const descriptions = {
  gold: '나무 그릇 속 귀한 금속',
  incense: '토기에 담긴 밝고 향기로운 수지',
  myrrh: '주머니 속 향기로운 적갈색 수지',
};
export function giftPreview() {
  const box = document.createElement('div');
  box.className = 'gift-preview';
  for (const [id, name] of Object.entries(GIFT_NAMES)) {
    const tile = document.createElement('div'),
      pic = document.createElement('img'),
      title = document.createElement('strong');
    pic.alt = '';
    pic.src = referenceImage(id);
    title.textContent = name;
    tile.append(pic, title, descriptions[id]);
    box.append(tile);
  }
  return box;
}
function offering(out, spec) {
  const { kind, body, trim, segments: n, edge } = spec;
  const gold = kind === 'gold',
    resin = kind === 'incense';
  const row = gold
    ? [
        [-0.33, 0.25],
        [-0.22, 0.46],
        [0.105, 0.48],
      ]
    : resin
      ? [
          [-0.34, 0.24],
          [-0.225, 0.45],
          [0.02, 0.47],
          [0.13, 0.4],
          [0.17, 0.435],
        ]
      : [
          [-0.345, 0.25],
          [-0.225, 0.455],
          [0.04, 0.465],
          [0.175, 0.32],
          [0.23, 0.27],
          [0.29, 0.32],
        ];
  rings(out, row, n, body, (layer, i) =>
    layer === row.length ? edge : shade(body, i % 2 ? 0.92 : 1.07),
  );
  if (gold) {
    rings(
      out,
      [
        [-0.225, 0.467],
        [-0.17, 0.471],
      ],
      n,
      trim,
    );
    rings(
      out,
      [
        [0.05, 0.486],
        [0.11, 0.487],
      ],
      n,
      trim,
    );
    for (const s of [-1, 1]) cuboid(out, 0, -0.025, s * 0.45, 0.065, 0.081, 0.025, '#ffcb55');
  } else if (resin) {
    rings(
      out,
      [
        [-0.127, 0.464],
        [-0.04, 0.472],
      ],
      n,
      '#388a87',
    );
    rings(
      out,
      [
        [0.12, 0.423],
        [0.18, 0.442],
      ],
      n,
      '#f2c697',
    );
  } else {
    rings(
      out,
      [
        [0.132, 0.375],
        [0.182, 0.335],
        [0.22, 0.31],
      ],
      n,
      trim,
    );
    for (const s of [-1, 1]) roundPart(out, 0.1 * s, 0.184, 0.31, 0.114, 0.047, 0.044, trim);
    roundPart(out, 0, 0.155, 0.336, 0.067, 0.076, 0.07, '#ffe1a1');
  }
  const palette = gold
    ? ['#ffd12b', '#ffb718', '#ffde53']
    : resin
      ? ['#efcc92', '#fff3d7', '#fff9ee']
      : ['#95401e', '#bd6128', '#762917'];
  const count = gold ? 7 : resin ? 13 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      rad = Math.sqrt(i / count) * (gold ? 0.33 : resin ? 0.34 : 0.243),
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad;
    const r = (gold ? 0.137 : resin ? 0.089 : 0.096) * (1 + 0.2 * Math.cos(i * 4));
    const y = (gold ? 0.244 : resin ? 0.31 : 0.369) - rad * (gold ? 0.27 : 0.3);
    if (gold) cuboid(out, x, y, z, r * 0.79, r * 0.72, r * 0.65, palette[i % 3]);
    else roundPart(out, x, y, z, r, r * 0.92, r * 0.82, palette[i % 3]);
    if (i % 3 !== 1)
      cuboid(
        out,
        x - r * 0.34,
        y + 0.68 * r,
        z + 0.22 * r,
        0.023,
        0.014,
        0.02,
        gold ? '#fff2ac' : resin ? '#fffdf1' : '#de8954',
      );
  }
}
function prizeMesh(spec) {
  if (cache.has(spec.kind)) return cache.get(spec.kind);
  const out = [],
    col = spec.body,
    t = spec.trim;
  if (spec.radius) sweet(out, spec);
  else if (GIFT_NAMES[spec.kind]) offering(out, spec);
  else if (['cat', 'deer', 'sheep', 'snowman', 'bear', 'rabbit', 'penguin'].includes(spec.kind))
    softToy(out, spec);
  else if (spec.box) {
    const [a, b, c] = spec.box;
    cuboid(out, 0, 0, 0, a, b, c, col);
    if (spec.kind.startsWith('parcel')) {
      cuboid(out, 0, 0.01, 0, 0.053, b + 0.009, c + 0.012, t);
      cuboid(out, 0, b + 0.015, 0, a + 0.004, 0.014, 0.04, t);
      for (const k of [-1, 1]) cuboid(out, k * 0.071, b + 0.054, 0, 0.063, 0.037, 0.049, t);
    } else {
      for (const k of [-1, 1]) {
        cuboid(out, k * (a - 0.048), 0, 0.004, 0.037, b + 0.015, c + 0.014, t);
        cuboid(out, 0, k * (b - 0.038), c + 0.008, a, 0.027, 0.012, '#946e5b');
      }
    }
  } else {
    rings(out, spec.rings, spec.segments, col, (n, i) =>
      n === spec.rings.length
        ? shade(col, 1.13)
        : n === 2 && spec.kind === 'gem'
          ? shade(col, 0.86 + (i % 3) * 0.16)
          : col,
    );
    const bands = {
      bell: [
        [-0.27, 0.372],
        [-0.24, 0.375],
      ],
      sack: [
        [0.175, 0.2],
        [0.21, 0.19],
      ],
      ornament: [
        [-0.036, 0.27],
        [0.025, 0.274],
      ],
      toy: [
        [-0.09, 0.283],
        [-0.045, 0.25],
      ],
    };
    const br = bands[spec.kind] || [];
    for (let i = 0; i < br.length; i += 2) rings(out, br.slice(i, i + 2), spec.segments, t);

    if (spec.kind === 'toy') {
      for (const k of [-1, 1]) {
        cuboid(out, k * 0.17, 0.32, 0, 0.07, 0.07, 0.07, col);
        cuboid(out, k * 0.078, 0.2, 0.191, 0.029, 0.031, 0.018, '#453b46');
      }
      cuboid(out, 0, 0.14, 0.222, 0.065, 0.05, 0.036, '#ead6ad');
    }
  }
  // Each polygon can share vertices with neighbours. Make scaled copies
  // once, including the lids and bands, without mutating the shared points.
  const result = GIFT_NAMES[spec.kind]
    ? out.map(([vertices, color]) => [vertices.map((p) => p.map((v) => v * GIFT_SCALE)), color])
    : out;
  cache.set(spec.kind, result);
  return result;
}
function frameBack(g, t) {
  g.fillStyle = grad(g, 0, 0, 800, 420, ['#1d293d', '#3b415e', '#332d4d']);
  g.fillRect(0, 0, 800, 420);
  if (drawScenery(g, 'crane', 0, 0, 800, 420)) {
    g.fillStyle = '#15252f33';
    g.fillRect(0, 0, 800, 420);
  } else glow(g, 409, 140, 360, '#8c89b285', '#76719000');
  for (let i = 0; i < 55; i++) {
    const x = (i * 157 + 19) % 800,
      y = (i * 91 + 7) % 330;
    star(g, x, y, 1.4 + (i % 8 === 0 ? 1.9 : 0), '#d3c6ab75');
  }
  ellipse(g, 410, 382, 320, 18, '#16253877');
  // Backglass with illuminated vaulted display and a miniature Bethlehem skyline.
  const backG = grad(g, 160, 42, 200, 276, ['#193e4bf2', '#315958ed', '#61917cdd']);
  face(
    g,
    [
      [-3.5, 3.48, -2.08],
      [3.5, 3.48, -2.08],
      [3.5, 0, -2.08],
      [-3.5, 0, -2.08],
    ],
    backG,
  );
  for (let i = 0; i < 17; i++) {
    const x = -3.52 + i * 0.43,
      y = 0.31 + ((i * 37) % 19) * 0.024;
    face(
      g,
      [
        [x, 0, -2.05],
        [x, y, -2.05],
        [x + 0.3, y + 0.065, -2.05],
        [x + 0.36, y, -2.05],
        [x + 0.36, 0, -2.05],
      ],
      '#396263',
    );
    if (i % 2 === 0)
      ray(
        g,
        [
          [x + 0.1, 0.18, -2.03],
          [x + 0.1, 0.29, -2.03],
        ],
        '#dcbb7e',
        2.6,
      );
  }
  for (let i = 0; i < 37; i++) {
    const x = -3.2 + ((i * 37) % 96) / 15,
      y = 0.83 + ((i * 7) % 16) / 7;
    const p = P(x, y, -2.07);
    star(g, ...p, i % 6 ? 1.4 : 3.3, '#eedcaaaf');
  }
  ray(
    g,
    [
      [-3.45, 3.4, -2.1],
      [-3.45, 0, -2.1],
      [3.45, 0, -2.1],
      [3.45, 3.4, -2.1],
    ],
    '#b89968',
    8,
  );
  const wire = [];
  for (let i = 0; i < 25; i++) {
    const f = i / 24,
      x = -3.39 + 6.78 * f,
      y = 3.22 - 0.46 * Math.abs(Math.sin(f * Math.PI * 2));
    wire.push(P(x, y, -2.04));
  }
  line(g, wire, '#45434a', 2);
  for (let i = 0; i < 15; i++) {
    const f = i / 14,
      p = P(-3.39 + 6.78 * f, 3.17 - 0.46 * Math.abs(Math.sin(f * Math.PI * 2)), -2.04);
    glow(g, ...p, 12, '#ffe2a13e', '#ffd68100');
    ellipse(g, ...p, 2.8, 3.5, i % 3 ? '#ffe8af' : '#f4bd96');
  }
  face(
    g,
    [
      [-3.47, 0, -2.08],
      [3.47, 0, -2.08],
      [3.47, 0, 2.08],
      [-3.47, 0, 2.08],
    ],
    grad(g, 0, 228, 0, 330, ['#527b77', '#68918a', '#476867']),
  );
  for (let i = 0; i < 100; i++) {
    const x = -3.3 + ((i * 17) % 97) / 14.7,
      z = -1.92 + ((i * 47) % 97) / 25.0;
    const p = P(x, 0, z);
    ellipse(g, ...p, 1.5, 0.55, '#ded6ac59');
  }
  const ch = [
    [-3.44, 0.01, 0.46],
    [-1.99, 0.01, 0.46],
    [-1.99, 0.01, 2.08],
    [-3.44, 0.01, 2.08],
  ];
  face(g, ch, '#263740', '#ccb27c', 3);
  face(
    g,
    [
      [-3.4, 0, 0.52],
      [-2.02, 0, 0.52],
      [-2.1, -0.3, 0.82],
      [-3.35, -0.3, 0.82],
    ],
    '#21353e',
  );
  const out = P(-2.67, -0.02, 1.25);
  text(g, '배출구', ...out, 14, '#ebd9af');
  // Cabinet apron and brass edging.
  face(
    g,
    [
      [-3.48, 0, 2.1],
      [3.48, 0, 2.1],
      [3.48, -0.63, 2.1],
      [-3.48, -0.63, 2.1],
    ],
    grad(g, 0, 320, 0, 370, ['#568782', '#335b60', '#254453']),
  );
  face(
    g,
    [
      [-3.48, 0, -2.1],
      [-3.48, 0, 2.1],
      [-3.48, -0.63, 2.1],
      [-3.48, -0.63, -2.1],
    ],
    '#305257',
  );
  ray(
    g,
    [
      [-3.48, 0, -2.1],
      [-3.48, 0, 2.1],
      [3.48, 0, 2.1],
    ],
    '#f3d391',
    5,
  );
  ray(
    g,
    [
      [-3.45, -0.61, 2.1],
      [3.45, -0.61, 2.1],
    ],
    '#c29a6d',
    3,
  );
  for (const x of [-3.16, 3.12]) {
    const p = P(x, -0.4, 2.1);
    ellipse(g, ...p, 4, 4, '#d8b87f');
    ellipse(g, p[0] - 1, p[1] - 1, 1.1, 1, '#fff0c0');
  }
  const slot = P(-2.68, -0.32, 2.1);
  rect(g, slot[0] - 42, slot[1] - 8, 84, 16, 6, '#1a343d', '#c8aa72', 2);
  for (let i = 0; i < 4; i++) {
    const light = P(2.2 + i * 0.16, -0.3, 2.12);
    ellipse(g, ...light, 3, 2.7, i === Math.floor(t * 3) % 4 ? '#ffe9b5' : '#8dac93');
  }
}
function drawFront(g, m) {
  const caseGlass = 'rgba(142,222,216,.052)';
  face(
    g,
    [
      [-3.48, 3.48, 2.08],
      [3.48, 3.48, 2.08],
      [3.48, 0, 2.08],
      [-3.48, 0, 2.08],
    ],
    caseGlass,
  );
  for (const [x, z] of [
    [-3.48, 2.08],
    [3.48, 2.08],
    [3.48, -2.08],
  ]) {
    ray(
      g,
      [
        [x, 0, z],
        [x, 3.46, z],
      ],
      '#31565a',
      9,
    );
    ray(
      g,
      [
        [x - 0.026, 0, z],
        [x - 0.026, 3.46, z],
      ],
      '#d9bd88',
      3,
    );
  }
  const canopy = [
    [-3.54, 3.48, -2.15],
    [3.54, 3.48, -2.15],
    [3.54, 3.48, 2.15],
    [-3.54, 3.48, 2.15],
  ];
  ray(g, [canopy[3], canopy[0], canopy[1], canopy[2]], '#34575b', 11);
  ray(g, [canopy[3], canopy[0], canopy[1], canopy[2]], '#dcc28d', 3);
  ray(g, [canopy[2], canopy[3]], '#fbe5b666', 2);
  for (const x of [-3.23, -3.15, 3.19])
    ray(
      g,
      [
        [x, 2.69, 2.075],
        [x + 0.17, 3.12, 2.075],
      ],
      '#cfeee332',
      2,
    );
  // Ledger riveted to the front of the cabinet. The symbols and written names both identify each goal.
  for (const [i, id] of Object.keys(GIFT_NAMES).entries()) {
    const x = 375 + i * 84,
      complete = m.items.has(id);
    rect(
      g,
      x - 37,
      336,
      76,
      21,
      7,
      complete ? '#78643c' : '#294b52',
      complete ? '#f6d38a' : '#72918c',
      1,
    );
    if (complete)
      line(
        g,
        [
          [x - 26, 345],
          [x - 23, 348],
          [x - 18, 341],
        ],
        '#ffdf95',
        2.1,
      );
    else ellipse(g, x - 22, 346, 4, 4, ['#f4c668', '#92c3b1', '#d8aac5'][i]);
    text(g, GIFT_NAMES[id], x + 6, 347, 13, complete ? '#ffedb9' : '#e5e4cf');
  }
}
function topView(g, m) {
  const x = plan.x,
    y = plan.y,
    w = plan.w,
    h = plan.h,
    px = (n) => x + 8 + ((n + 3.48) / 6.96) * (w - 16),
    pz = (n) => y + 25 + ((n + 2.08) / 4.16) * (h - 33);
  rect(g, x, y, w, h, 10, '#21393fea', '#c5a876', 1.5);
  text(g, '위에서 보기', x + w / 2, y + 13, 12, '#f6e4bb');
  rect(g, x + 7, y + 24, w - 14, h - 31, 2, '#416764', '#8ea399');
  rect(g, px(-3.45), pz(0.46), px(-1.99) - px(-3.45), pz(2.03) - pz(0.46), 0, '#23363a');
  for (const obj of m.objects.filter((o) => !o.delivered)) {
    const p = obj.body.position;
    ellipse(g, px(p.x), pz(p.z), 2.9, 2.9, '#b5c8ba');
  }
  const cx = px(m.claw.x),
    cz = pz(m.claw.z);
  line(
    g,
    [
      [cx - 6, cz],
      [cx + 6, cz],
    ],
    '#ffeca0',
    1.4,
  );
  line(
    g,
    [
      [cx, cz - 6],
      [cx, cz + 6],
    ],
    '#ffeca0',
    1.4,
  );
}
export function drawCrane(g, m) {
  const c = m.claw,
    t = m.elapsed;
  frameBack(g, t);
  for (const o of m.objects)
    if (!o.delivered) {
      const p = o.body.position,
        s = P(p.x, 0, p.z);
      ellipse(g, ...s, Math.max(11, 28 - p.y * 4), Math.max(4, 9 - p.y * 1.2), '#233c4648');
    }
  const shadow = P(c.x, 0.012, c.z);
  ellipse(g, ...shadow, 39, 12, '#d3dfa62a');
  g.save();
  g.strokeStyle = '#fee69c';
  g.lineWidth = 1.8;
  g.setLineDash([5, 4]);
  g.beginPath();
  g.ellipse(...shadow, 36, 11, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  line(
    g,
    [
      [shadow[0] - 9, shadow[1]],
      [shadow[0] + 9, shadow[1]],
    ],
    '#fff4b5',
    1.8,
  );
  line(
    g,
    [
      [shadow[0], shadow[1] - 4],
      [shadow[0], shadow[1] + 4],
    ],
    '#fff4b5',
    1.8,
  );
  g.restore();
  if (m.phase === 'aim') {
    g.save();
    g.setLineDash([6, 6]);
    line(g, [P(c.x, c.y, c.z), shadow], '#bafff2a8', 2.5);
    g.restore();
  }
  // Render by camera depth, including individual articulated fingers, so a prize can pass behind a tine.
  const draw = [];
  for (const o of m.objects.filter((o) => !o.delivered)) {
    const b = o.body;
    draw.push({
      d: b.position.z - 0.26 * b.position.x + 0.64 * b.position.y,
      paint: () => paintPrize(g, o),
    });
  }
  for (const pts of m.geometry) {
    const mid = pts[2];
    draw.push({
      d: mid.z - 0.26 * mid.x + 0.64 * mid.y,
      paint: () => {
        const screen = pts.map((p) => P(p.x, p.y, p.z));
        line(g, screen, '#354450', 9);
        line(g, screen, '#a2b9b2', 6);
        line(g, screen.slice(1), '#deb982', 3.8);
        for (const i of [1, 2]) {
          ellipse(g, ...screen[i], 4.4, 4.4, '#596e72');
          ellipse(g, screen[i][0] - 1, screen[i][1] - 1, 1.8, 1.8, '#e0d7b4');
        }
        line(g, screen.slice(2), '#62585b', 6);
      },
    });
  }
  draw.sort((a, b) => a.d - b.d).forEach((a) => a.paint());
  const hub = P(c.x, c.y + 0.07, c.z),
    top = P(c.x, 3.38, c.z);
  ray(
    g,
    [
      [-3.45, 3.38, c.z],
      [3.45, 3.38, c.z],
    ],
    '#4f696a',
    5,
  );
  ray(
    g,
    [
      [-3.45, 3.4, c.z],
      [3.45, 3.4, c.z],
    ],
    '#c4cbbb',
    2,
  );
  rect(g, top[0] - 12, top[1] - 5, 24, 10, 4, '#a3835e', '#e1c894', 1.2);
  line(
    g,
    [
      [top[0] - 2, top[1] + 3],
      [hub[0] - 2, hub[1] - 5],
    ],
    '#485860',
    3,
  );
  line(
    g,
    [
      [top[0] + 2, top[1] + 3],
      [hub[0] + 2, hub[1] - 5],
    ],
    '#ceb98d',
    2,
  );
  rect(
    g,
    hub[0] - 17,
    hub[1] - 9,
    34,
    15,
    6,
    grad(g, hub[0] - 17, 0, hub[0] + 15, 0, ['#836c61', '#f8d799', '#96a69e', '#685e66']),
    '#6f6864',
  );
  ellipse(g, hub[0], hub[1] - 8, 14, 4.1, '#f2dba5');
  drawFront(g, m);
  if (m.phase === 'aim') {
    const [x, y] = shadow;
    // Keep the floor target visible even when the prize pile covers its shadow.
    g.save();
    g.beginPath();
    g.ellipse(x, y, 28, 9, 0, 0, Math.PI * 2);
    g.strokeStyle = '#172b455c';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = '#fff1a3';
    g.lineWidth = 2;
    g.setLineDash([8, 5]);
    g.stroke();
    g.restore();
    ellipse(g, x, y, 8, 5, '#142840c4');
    ellipse(g, x, y, 4, 2.8, '#fff1a3');
  }
  topView(g, m);
  // Front control deck has the same axes and coordinates as the glass floor.
  const ex = 170,
    ey = 382;
  rect(g, ex - 48, ey - 12, 96, 23, 11, '#3c5260', '#92876e');
  ellipse(g, ex, ey + 1, 17, 5, '#253e48');
  line(
    g,
    [
      [ex, ey],
      [ex + 5, ey - 10],
    ],
    '#d5bd8c',
    4,
  );
  ellipse(g, ex + 5, ey - 12, 8, 7, '#ba7171');
  ellipse(g, ex + 3, ey - 14, 3, 2, '#efa392');
  rect(g, 266, 368, 298, 33, 13, '#233e45eb', '#b79a68', 1.3);
  text(
    g,
    m.phase === 'aim'
      ? '황금 · 유향 · 몰약'
      : {
          lower: '집게 내려가는 중',
          close: '세 발이 닫혀요',
          lift: '들어 올리는 중',
          carry: '배출구로 이동 중',
          open: '집게를 열어요',
          return: '제자리로 돌아와요',
        }[m.phase] || '',
    415,
    385,
    16,
    '#f0e3c6',
  );
}
export function craneStation(ui) {
  const m = createCraneModel(ui.ctx.seed),
    pad = ui.ctx.element('div', 'party-crane-pad'),
    primary = ui.button('집게 내리기', trigger, 'party-primary');
  const held = new Map(),
    dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const guide = '방향키로 조준하고 집게를 내려요.';
  const updateGuide = makeGuide(ui, m);
  const glyph = ui.ctx.element('span', 'claw-icon');
  glyph.setAttribute('aria-hidden', 'true');
  const label = ui.ctx.element('span', '', '집게 내리기');
  primary.replaceChildren(glyph, label);
  ui.canvas.setAttribute('aria-label', '예물 뽑기. ' + guide);
  let done = false,
    toast = '',
    toastAt = -10,
    count = -1,
    delivered = 0;
  const ready = () =>
    !document.hidden &&
    !done &&
    !m.finished &&
    m.phase === 'aim' &&
    m.elapsed < m.total &&
    (ui.ctx.canInput?.() ?? true);
  function clear() {
    held.clear();
    m.move(0, 0);
    for (const b of pad.children) b.setAttribute('aria-pressed', 'false');
  }
  function axes() {
    let x = 0,
      z = 0;
    const active = new Set([...held.values()].map((v) => v.code));
    for (const code of active) {
      x += dirs[code][0];
      z += dirs[code][1];
    }
    for (const b of pad.children) b.setAttribute('aria-pressed', String(active.has(b.dataset.dir)));
    m.move(x, z);
  }
  function press(owner, code) {
    if (!ready() || held.has(owner)) return;
    held.set(owner, { code, time: m.elapsed });
    axes();
  }
  function release(owner, tapped) {
    const heldKey = held.get(owner);
    if (!heldKey) return;
    held.delete(owner);
    if (tapped && ready() && m.elapsed - heldKey.time < 0.04)
      m.nudge(...dirs[heldKey.code], 0.04 - (m.elapsed - heldKey.time));
    axes();
  }
  function trigger() {
    if (ready() && m.drop()) {
      clear();
      delivered = m.deliveries.length;
      ui.tone(59, 0.12);
      buttons();
    }
  }
  for (const [d, dir, title] of [
    ['↑', 'ArrowUp', '위'],
    ['←', 'ArrowLeft', '왼쪽'],
    ['→', 'ArrowRight', '오른쪽'],
    ['↓', 'ArrowDown', '아래'],
  ]) {
    const b = ui.button(d, (e) => {
      if (e.detail === 0 && ready()) m.nudge(...dirs[dir], 0.04);
    });
    b.setAttribute('aria-label', title);
    b.dataset.dir = dir;
    ui.listen(b, 'pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(e.pointerId, dir);
    });
    for (const type of ['pointerup', 'lostpointercapture', 'pointercancel'])
      ui.listen(b, type, (e) => release(e.pointerId, type === 'pointerup'));
    pad.append(b);
  }
  ui.footer.append(pad, primary);
  ui.listen(
    window,
    'keydown',
    (e) => {
      if (ui.ctx.canInput?.() === false || e.target?.closest?.('button.arcade-start')) return;
      if (e.altKey || e.metaKey || e.ctrlKey || !(dirs[e.code] || e.code === 'Space')) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Space') trigger();
      else press(e.code, e.code);
    },
    true,
  );
  ui.listen(window, 'keyup', (e) => release(e.code, true), true);
  ui.listen(window, 'blur', clear);
  ui.listen(window, 'orientationchange', clear);
  ui.listen(document, 'visibilitychange', clear);
  function buttons() {
    const busy = !ready();
    if (primary.disabled !== busy) {
      primary.disabled = busy;
      for (const b of pad.children) b.disabled = busy;
    }
    const stage =
      {
        lower: '하강 중',
        close: '집는 중',
        lift: '상승 중',
        carry: '이송 중',
        open: '놓는 중',
        return: '복귀 중',
      }[m.phase] || '집게 내리기';
    if (label.textContent !== stage) label.textContent = stage;
  }
  function draw(dt) {
    if (done) return;
    if (dt > 0) m.step(dt);

    for (const event of m.events.splice(0)) {
      if (event.kind === 'prize') {
        toast = GIFT_NAMES[event.id]
          ? GIFT_NAMES[event.id] + ' 획득!  +2,700점'
          : '장난감이에요 · 예물을 찾아봐요';
        toastAt = m.elapsed;
        ui.hint(toast);
        ui.tone(GIFT_NAMES[event.id] ? 83 : 72, 0.28);
      } else if (event.kind === 'aim' && delivered === m.deliveries.length) {
        ui.hint('예물 한가운데를 노려 봐요.');
      } else if (event.kind === 'lower') {
        ui.hint('배출구에 떨어지면 성공!');
      } else if (event.kind === 'lift') ui.tone(66, 0.12);
      else if (event.kind === 'close') ui.tone(52, 0.08);
      else if (event.kind === 'carry') ui.tone(62, 0.13);
      else if (event.kind === 'open') ui.tone(70, 0.13);
    }
    buttons();
    if (m.items.size !== count) {
      count = m.items.size;
      updateGuide();
      const names = [...m.items].map((id) => GIFT_NAMES[id]).join(' · ');
      ui.hud(names || '황금 · 유향 · 몰약을 모아요', count, 3);
    }
    ui.badge(Math.ceil(Math.max(0, m.total - m.elapsed)) + '초');
    drawCrane(ui.g, m);
    const age = m.elapsed - toastAt;
    if (age < 1.6) {
      const g = ui.g;
      g.save();
      g.globalAlpha = Math.min(1, (1.6 - age) * 3);
      rect(g, 235, 86, 330, 42, 16, '#193439ed', '#f0d18b', 2);
      text(g, toast, 400, 107, 20, '#ffe3a4');
      g.restore();
    }

    if (m.finished) {
      done = true;
      const success = count === 3,
        raw = count * 2700 + (success ? 2000 + Math.max(0, 60 - m.elapsed) * 36 : 0);
      ui.finish(
        raw,
        success ? '세 예물을 아기 예수님께 드렸어요' : '예물 공방을 마쳤어요',
        [
          ['모은 예물', count + ' / 3'],
          [
            '예물',
            Object.keys(GIFT_NAMES)
              .map((id) => (m.items.has(id) ? '✓ ' : '○ ') + GIFT_NAMES[id])
              .join(' · '),
          ],
          ['도전 시간', m.elapsed.toFixed(1) + '초'],
          ['예물 점수', (count * 2700).toLocaleString('ko-KR') + '점'],
          ...(success
            ? [
                ['완성 보너스', '2,000점'],
                [
                  '시간 보너스',
                  Math.round(Math.max(0, 60 - m.elapsed) * 36).toLocaleString('ko-KR') + '점',
                ],
              ]
            : []),
          ['집게를 내린 횟수', m.tries + '회'],
          ['배출한 물건', m.deliveries.length + '개'],
        ],
        m.elapsed,
      );
    }
  }
  draw.settle = () => {
    clear();
    if (done) return true;
    // Finish only the cycle which was already under way at the official deadline.
    if (m.phase !== 'aim')
      for (let i = 0; i < 32 && !m.finished && m.phase !== 'aim'; i++) m.step(0.25);
    m.finished = true;
    draw(0);
    return true;
  };
  ui.hint(guide);
  draw(0);
  return draw;
}
