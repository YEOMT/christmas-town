import { createCraneModel, GIFT_NAMES, GIFT_SCALE, CHUTE } from './party-crane-model.js';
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
    if (-.26 * nx + .64 * ny + nz <= 0) continue;
    const lighting = clamp(0.94 + ((-0.38 * nx + 0.62 * ny + 0.24 * nz) / size) * 0.36, 0.68, 1.26);
    faces.push({
      pts,
      col: shade(color, lighting),
      d: pts.reduce((s, p) => s - .26 * p[0] + .64 * p[1] + p[2], 0) / pts.length,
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
const posed = (q) => ({position: {x:0,y:0,z:0}, quaternion:q});
function paintPrize(g, o) {
  const b = o.body;
  if (b.sleepState !== 2 || typeof document === 'undefined') {
    resting.delete(b);
    mesh(g,b,prizeMesh(o.spec));
    return;
  }
  // Most of a full tray sleeps. Reuse each settled pose until a collision
  // wakes it, instead of reprojecting thousands of idle faces every frame.
  if (!resting.has(b)) {
    const pad = document.createElement('canvas');
    pad.width = pad.height = 192;
    const c = pad.getContext('2d');
    c.setTransform(1.5,0,0,1.5,96-402*1.5,96-258*1.5);
    mesh(c,posed(b.quaternion),prizeMesh(o.spec));
    resting.set(b,pad);
  }
  const [x,y] = P(b.position.x,b.position.y,b.position.z);
  g.drawImage(resting.get(b),x-64,y-64,128,128);
}

// Draw the guide from the actual geometry and colours. The check appears only
// after a body falls through the chute, never when the claw starts lifting.
function makeGuide(ui,m) {
  const guide = ui.ctx.element('div','crane-guide');
  const row = ui.ctx.element('div','crane-reference');
  row.setAttribute('role','group');
  row.setAttribute('aria-label','찾을 예물 그림');
  const cells = [];
  for (const [id,name] of Object.entries(GIFT_NAMES)) {
    const item = m.objects.find(o => o.id === id);
    const pad = document.createElement('canvas');
    pad.width = pad.height = 160;
    const ctx = pad.getContext('2d');
    // The reference panel stays large enough to read on a small phone.
    const zoom = 1.71 / GIFT_SCALE;
    ctx.setTransform(zoom,0,0,zoom,80-402*zoom,84-258*zoom);
    mesh(ctx,posed({x:0,y:0,z:0,w:1}),prizeMesh(item.spec));
    const cell = ui.ctx.element('span','crane-token');
    const img = ui.ctx.element('img');
    img.alt = {gold:'십자가가 새겨진 금빛 함',incense:'금빛 뚜껑이 있는 초록 항아리',myrrh:'목이 긴 보라색 병'}[id];
    img.src = pad.toDataURL();
    const status = ui.ctx.element('b');
    cell.append(img, ui.ctx.element('span','',name),status);
    row.append(cell);
    cells.push({cell,id,status});
  }
  const count = ui.ctx.element('strong','crane-count');
  count.setAttribute('role','status');
  guide.append(row,count);
  ui.ctx.field.prepend(guide);
  return () => {
    for (const {cell,id,status} of cells) {
      const got = m.items.has(id);
      cell.dataset.collected = String(got);
      status.textContent = got ? '✓' : '';
      status.setAttribute('aria-label',got?'모았어요':'찾는 중');
    }
    count.textContent = m.items.size + ' / 3';
  };
}
function roundPart(out, x, y, z, rx, ry, rz, color, band) {
  const parts = [];
  rings(parts, [[-1, .07],[-.72,.71],[0,1],[.72,.71],[1,.07]], 8, color, band);
  for (const [pts, fill] of parts)
    out.push([pts.map(([a,b,c]) => [x + a * rx, y + b * ry, z + c * rz]),fill]);
}
function softToy(out, spec) {
  const {body, trim, kind} = spec;
  const penguin = kind === 'penguin', rabbit = kind === 'rabbit';
  const ivory = '#fff2d9', ink = '#2e2337';
  roundPart(out, 0, -.126, 0, .271, .227, .225, body);
  roundPart(out, 0, -.14, .135, .165, .154, .096, ivory);
  roundPart(out, 0, .152, 0, .297, .26, .25, body);
  roundPart(out, 0, .109, .158, penguin ? .21 : .153, .125, .117, ivory);
  for (const s of [-1,1]) {
    if (!penguin) {
      roundPart(out, s * .154, .369, -.052, .104, rabbit ? .196 : .094, .072, body);
      roundPart(out, s * .154, .384, .004, .051, rabbit ? .12 : .05, .036, '#ffab9b');
    }
    roundPart(out, s * .256, -.077, .071, .082, .134, .104, body);
    roundPart(out, s * .132, -.267, .108, .105, .094, .134, penguin ? '#ffad4e' : body);
    cuboid(out, s * .1, .177, .236, .028, .033, .025, ink);
    cuboid(out, s * .102, .194, .263, .011, .011, .008, ivory);
  }
  cuboid(out, 0, .119, .287, penguin ? .054 : .035, .024, .029, penguin ? '#ffad4e' : ink);
  cuboid(out, 0, -.052, .199, .248, .045, .038, trim);
  cuboid(out, .104, -.139, .213, .051, .091, .023, trim);
}
function sweet(out, spec) {
  const {body, trim, radius} = spec;
  roundPart(out, 0, 0, 0, radius, radius, radius, body, (n,i) => (i + n) % 4 ? body : trim);
  for (const s of [-1,1]) {
    const a = radius * s * .8, b = radius * s * 1.58;
    for (const t of [-1,1]) {
      const u = [a,.04*t,0],v = [b,.132*t,.026],w = [b,0,.085];
      out.push([[u,v,w],trim],[[w,v,u],trim],[[u,[a,0,.052],w],body],[[w,[a,0,.052],u],body]);
    }
  }
}
function prizeMesh(spec) {
  if (cache.has(spec.kind)) return cache.get(spec.kind);
  const out = [],
    col = spec.body,
    t = spec.trim;
  if (spec.radius) sweet(out, spec);
  else if (['bear','rabbit','penguin'].includes(spec.kind)) softToy(out, spec);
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
      gold: [
        [-0.13, 0.486],
        [-0.048, 0.488],
        [.152,.458],
        [.202,.427],
      ],
      incense: [
        [-0.06, 0.456],
        [0.029, 0.444],
        [0.23, 0.345],
        [0.27, 0.35],
      ],
      myrrh: [
        [-0.132, 0.448],
        [-0.037, 0.445],
        [0.297, 0.195],
        [0.375, 0.217],
      ],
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
    if (spec.kind === 'gold') {
      cuboid(out, 0, 0.314, 0, 0.075, 0.026, 0.16, t);
      cuboid(out, 0, 0.324, 0, 0.14, 0.027, 0.045, t);
      for (const s of [-1,1]) cuboid(out, 0, -.035, s * .47, .085,.106,.025,'#ffe989');
    }
    if (spec.kind === 'incense') {
      for (const s of [-1,1]) roundPart(out, s * .41, .079, 0, .116, .105, .074, t);
      rings(
        out,
        [
          [0.338, 0.192],
          [0.443, 0.107],
          [0.512, 0.052],
        ],
        10,
        t,
      );
    }
    if (spec.kind === 'myrrh')
      rings(
        out,
        [
          [0.4, 0.14],
          [0.5, 0.13],
        ],
        10,
        '#ffdc82',
      );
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
    ? out.map(([vertices, color]) => [vertices.map(p => p.map(v => v * GIFT_SCALE)), color])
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
    const p = obj.body.position,
      goal = Boolean(GIFT_NAMES[obj.id]);
    ellipse(
      g,
      px(p.x),
      pz(p.z),
      goal ? 3.9 : 2.3,
      goal ? 3.9 : 2.3,
      goal ? obj.spec.trim : '#92ada1',
    );
    if (goal) ellipse(g, px(p.x), pz(p.z), 2.8, 2.8, obj.spec.body);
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
function alignedGift(m) {
  if (m.phase !== 'aim') return;
  return m.objects.find((o) => {
    const p = o.body.position;
    return !o.delivered && GIFT_NAMES[o.id] && Math.hypot(p.x - m.claw.x, p.z - m.claw.z) < .12;
  });
}
// Keep the finger's offset inside each target instead of snapping a near miss
// to the centre. The same projection and depth order are used for rendering.
export function craneAim(m, point, touchRadius = 0) {
  let nearest, best = Infinity;
  for (const obj of m.objects) {
    if (obj.delivered || obj.body.position.y < 0) continue;
    const p = obj.body.position;
    const [x,y] = P(p.x, p.y, p.z);
    const size = GIFT_NAMES[obj.id] ? 35 * GIFT_SCALE : obj.spec.radius ? 16 : 24;
    const dx = point.x - x, dy = point.y - y;
    const distance = Math.hypot(dx, dy * 1.1);
    if (distance > Math.max(size, touchRadius)) continue;
    const bias = Math.max(0, distance - size * .38) - (p.z - .26 * p.x + .64 * p.y) * 2;
    if (bias < best) {
      // A little assistance softens fingertip error on narrow screens.
      const scale = touchRadius > 0 ? .81 : .94;
      const dz = scale * dy / 55;
      nearest = {obj,x:p.x + (scale * dx - dz * 20) / 77,z:p.z + dz};
      best = bias;
    }
  }
  return nearest;
}
export function drawCrane(g, m, target = null) {
  const aligned = alignedGift(m);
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
  g.strokeStyle = aligned ? '#8cffe4' : '#fee69c';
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
    line(g, [P(c.x, c.y, c.z), shadow], aligned ? '#fff3ae' : '#bafff2a8', 2.5);
    g.restore();
  }
  // Render by camera depth, including individual articulated fingers, so a prize can pass behind a tine.
  const draw = [];
  for (const o of m.objects.filter((o) => !o.delivered)) {
    const b = o.body;
    draw.push({ d: b.position.z - .26*b.position.x + .64*b.position.y, paint: () => paintPrize(g,o) });
  }
  for (const pts of m.geometry) {
    const mid = pts[2];
    draw.push({
      d: mid.z - .26*mid.x + .64*mid.y,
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
  if (m.phase === 'aim' && (target || aligned)) {
    const obj = target?.obj ?? aligned;
    const [x,y] = P(target?.x ?? c.x, obj.body.position.y, target?.z ?? c.z);
    g.save();
    for (const [width,color] of [[6,'#172c48'],[3,'#ffe387']]) {
      g.lineWidth = width;
      g.strokeStyle = color;
      g.beginPath();
      g.arc(x,y,19,0,Math.PI * 2);
      g.stroke();
    }
    ellipse(g,x,y,4,4,'#fff9bb');
    g.restore();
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
      ? aligned
        ? GIFT_NAMES[aligned.id] + ' 근처 · 가운데를 노려요'
        : '그림과 같은 물건을 찾아요'
      : {
          lower: '집게 내려가는 중',
          close: '세 발이 닫혀요',
          lift: '들어 올리는 중',
          carry: '배출구로 이동 중',
          open: '집게를 열어요',
        }[m.phase] || '',
    415,
    385,
    16,
    '#f0e3c6',
  );
}
export function craneStation(ui) {
  const m = createCraneModel(ui.ctx.seed),
    held = new Set(),
    pad = ui.ctx.element('div', 'party-crane-pad'),
    primary = ui.button('집게 내리기', trigger, 'party-primary');
  let target = null;
  const updateGuide = makeGuide(ui,m);
  const guide = '그림과 같은 예물의 한가운데를 눌러요.';
  ui.canvas.setAttribute('aria-label', '예물 뽑기. ' + guide + ' 방향키로 조정한 뒤 스페이스로 내려도 돼요.');
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function clear() {
    target = null;
    held.clear();
    m.move(0, 0);
  }
  function axes() {
    target = null;
    let x = 0,
      z = 0;
    for (const k of held) {
      const d = dirs[k];
      if (d) {
        x += d[0];
        z += d[1];
      }
    }
    m.move(x, z);
  }
  function trigger() {
    if (document.hidden || target) return;
    if (m.drop()) {
      clear();
      ui.tone(59, 0.12);
    }
  }
  for (const [key, txt] of [
    ['ArrowLeft', '← 왼쪽'],
    ['ArrowUp', '↑ 뒤'],
    ['ArrowDown', '↓ 앞'],
    ['ArrowRight', '오른쪽 →'],
  ]) {
    const b = ui.button(
      txt,
      (e) => {
        if (e.detail === 0) {
          clear();
          const d = dirs[key];
          m.aim(m.claw.x + d[0] * 0.16, m.claw.z + d[1] * 0.16);
        }
      },
      'party-key',
    );
    pad.append(b);
    ui.listen(b, 'pointerdown', (e) => {
      if (e.button > 0 || e.isPrimary === false) return;
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      held.add(key);
      axes();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      ui.listen(b, type, () => {
        held.delete(key);
        axes();
      });
  }
  ui.footer.append(pad, primary);
  ui.listen(
    window,
    'keydown',
    (e) => {
      if (e.target?.closest?.('input,textarea,select')) return;
      if (dirs[e.code]) {
        e.preventDefault();
        held.add(e.code);
        axes();
      } else if (['Space', 'Enter'].includes(e.code) && !e.target?.closest?.('button')) {
        e.preventDefault();
        if (!e.repeat) trigger();
      }
    },
    true,
  );
  ui.listen(
    window,
    'keyup',
    (e) => {
      if (dirs[e.code]) {
        held.delete(e.code);
        axes();
      }
    },
    true,
  );
  ui.listen(window, 'blur', clear);
  ui.listen(document, 'visibilitychange', clear);
  ui.listen(ui.canvas, 'pointerdown', (e) => {
    if (e.button > 0 || e.isPrimary === false || m.phase !== 'aim' || m.finished) return;
    const p = ui.point(e);
    if (
      p.x >= plan.x + 7 &&
      p.x <= plan.x + plan.w - 7 &&
      p.y >= plan.y + 24 &&
      p.y <= plan.y + plan.h - 7
    ) {
      clear();
      m.aim(
        ((p.x - plan.x - 8) / (plan.w - 16)) * 6.96 - 3.48,
        ((p.y - plan.y - 25) / (plan.h - 33)) * 4.16 - 2.08,
      );
      return;
    }
    const hitRadius = e.pointerType === 'touch'
      ? Math.min(53, 22 * 800 / ui.canvas.getBoundingClientRect().width) : 0;
    const prize = craneAim(m, p, hitRadius);
    if (prize) {
      clear();
      target = prize;
      m.aim(prize.x,prize.z);
      ui.hint('누른 곳으로 이동한 뒤 집게가 내려가요.');
      ui.tone(71, .1);
      return;
    }
    const z = (p.y - 258) / 34,
      x = (p.x - 402 - z * 20) / 77;
    if (z >= -2.16 && z <= 2.16) {
      clear();
      m.aim(x, z);
    }
  });
  let toast = '',
    toastAt = -10;
  let count = -1,
    done = false;
  function draw(dt) {
    if (done) return;
    m.step(dt);
    if (target && !m.goal && m.phase === 'aim') {
      target = null;
      trigger();
    }
    for (const event of m.events.splice(0)) {
      if (event.kind === 'prize') {
        toast = GIFT_NAMES[event.id]
          ? GIFT_NAMES[event.id] + ' 획득!  +2,700점'
          : '장난감이에요 · 예물을 찾아봐요';
        toastAt = m.elapsed;
        ui.hint(toast);
        ui.tone(GIFT_NAMES[event.id] ? 83 : 72, 0.28);
      } else if (event.kind === 'aim' && m.elapsed - toastAt > 1.8) {
        ui.hint('미끄러졌어요. 이번에는 예물의 가운데를 노려 보세요.');
      } else if (event.kind === 'lower') {
        ui.hint('집게가 내려가요. 배출구에 떨어지면 성공이에요.');
      } else if (event.kind === 'lift') ui.tone(66, 0.12);
      else if (event.kind === 'open') ui.tone(70, 0.13);
    }
    primary.disabled = m.phase !== 'aim' || !!target;
    if (m.items.size !== count) {
      count = m.items.size;
      updateGuide();
      const names = [...m.items].map(id => GIFT_NAMES[id]).join(' · ');
      ui.hud(names || '황금 · 유향 · 몰약을 모아요', count, 3);
    }
    ui.badge(Math.ceil(Math.max(0, m.total - m.elapsed)) + '초');
    drawCrane(ui.g, m, target);
    const age = m.elapsed - toastAt;
    if (age < 1.6) {
      const g = ui.g;
      g.save();
      g.globalAlpha = Math.min(1, (1.6 - age) * 3);
      rect(g, 235, 86, 330, 42, 16, '#193439ed', '#f0d18b', 2);
      text(g, toast, 400, 107, 20, '#ffe3a4');
      g.restore();
    }
    const aligned = alignedGift(m);
    const label = target ? '집게가 가고 있어요' :
      m.phase === 'aim' ? aligned ? GIFT_NAMES[aligned.id] + ' 잡기' : '집게 내리기' :
      { lower: '내려가는 중', close: '집는 중', lift: '들어 올리는 중', carry: '옮기는 중', open: '내려놓는 중' }[m.phase];
    if (primary.textContent !== label) primary.textContent = label;

    if (m.finished) {
      done = true;
      const success = count === 3,
        raw = count * 2700 + (success ? 2000 + Math.max(0, 60 - m.elapsed) * 36 : 0);
      ui.finish(
        raw,
        success ? '세 예물을 아기 예수님께 드렸어요' : '예물 공방을 마쳤어요',
        [
          ['모은 예물', count + ' / 3'],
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
  ui.hint(guide);
  draw(0);
  return draw;
}
