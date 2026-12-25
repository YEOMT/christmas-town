import { miniRect } from './town-map.js';
import { drawSnack } from './town-snack.js';
import { drawMap } from './town-map.js';
import { asset } from './local-assets.js';
// Canvas route for browsers without WebGL. Draw and pick the same silhouettes;
// positions, walking, keyboard control and all room actions use the main model.
import { drawAvatar } from './avatar.js';
import {
  festivalVenues,
  roads,
  buildings,
  pinewoods,
  riverX,
  norm,
  spots,
  WIDTH,
  HEIGHT,
} from './winter-map.js';
import { SANCTUARY_EXHIBITS } from './sanctuary-nav.js';
import { SANCTUARY_SEATS } from './sanctuary-layout.js';
import { interior, chapelLight } from './sanctuary-architecture.js';
import { goals } from './scene-navigation.js';
import { foldedNote } from './scene-ribbons.js';
import { firstHint, RIBBON_LOCATIONS } from './ribbon-locations.js';
import { drawTreeOrnament } from './tree-art.js';
import { flatEvergreen } from './tree-winter.js';
import { treeAnchor, TREE_VIEW } from './tree-layout.js';

const tau = Math.PI * 2;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const font = 'Pretendard, "Malgun Gothic", sans-serif';
function block(c, x, y, w, h, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function oval(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fill();
}
function pool(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, '#ffb64000');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function poly(c, points, ink) {
  c.beginPath();
  for (const p of points) c.lineTo(...p);
  c.closePath();
  c.fillStyle = ink;
  c.fill();
}
function star(c, x, y, r) {
  pool(c, x, y, 2.6 * r, '#ffd776d9');
  poly(
    c,
    Array.from({ length: 10 }, (_, i) => {
      const a = (tau * i) / 10,
        k = (i % 2 ? 0.46 : 1) * r;
      return [x + k * Math.sin(a), y - k * Math.cos(a)];
    }),
    '#ffe479',
  );
  oval(c, x, y, r * 0.27, r * 0.25, '#fffde4');
}
// Festival silhouettes use the same southern approach as the 3D lots.
function festivalBooth(c, id, open, t) {
  const { w, title } = festivalVenues[id];
  const walnut = '#643946',
    trim = '#f3b66e',
    white = '#fff6e0',
    ink = '#253961',
    red = '#a53247';
  oval(c, 0, -2, w * 1.15, 16, '#43496b69');
  pool(c, 0, -12, w * 1.2, '#ffc6528a');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 18px ' + font;
  if (id === 'journey') {
    block(c, -150, -155, 300, 155, 11, walnut);
    block(c, -143, -147, 286, 127, 6, '#b7664d');
    for (const s of [-1, 1]) {
      block(c, s * 111 - 22, -110, 44, 68, 20, white);
      block(c, s * 111 - 17, -104, 34, 59, 15, '#ffcf78');
      block(c, s * 111 - 2, -107, 4, 63, 2, walnut);
      block(c, s * 111 - 19, -79, 38, 4, 2, walnut);
      pool(c, s * 111, -84, 52, '#ffc652bf');
    }
    oval(c, 0, -153, 94, 88, ink);
    for (let i = -2; i <= 2; i++) {
      c.lineWidth = 2.8;
      c.strokeStyle = trim;
      c.beginPath();
      c.ellipse(0, -153, Math.abs(i) * 39 + 1, 86, 0, Math.PI, Math.PI * 2);
      c.stroke();
    }
    star(c, 0, -259, 27);
    block(c, -161, -161, 322, 25, 7, '#114a4d');
    block(c, -165, -166, 330, 12, 5, '#eff5ff');
    for (let i = -8; i <= 8; i++) oval(c, i * 18, -146, 4, 4, '#ffe792');
    for (const [r, color] of [
      [85, walnut],
      [78, trim],
      [74, ink],
      [54, open ? '#fff1ae' : '#682f43'],
    ]) {
      oval(c, 0, -100, r, r, color);
      block(c, -r, -100, 2 * r, 95, 3, color);
    }
    for (const s of [-1, 1]) {
      block(c, s * (open ? 50 : 26) - (open ? 8 : 24), -103, open ? 16 : 48, 98, 4, red);
      if (!open) star(c, 26 * s, -65, 10);
      block(c, s * 66 - 6, -86, 12, 24, 4, '#fff0ab');
      pool(c, s * 66, -76, 32, '#ffd86fa0');
    }
    block(c, -77, -8, 154, 12, 4, trim);
    block(c, -82, -147, 164, 36, 5, trim);
    block(c, -79, -145, 158, 31, 4, ink);
    c.fillStyle = white;
    c.fillText(title, 0, -129);
    if (open) pool(c, 0, -46, 93, '#fff5bcca');
    return;
  }
  const color = id === 'ski' ? '#176471' : id === 'bowling' ? '#664989' : red;
  block(c, -84, -112, 168, 108, 4, walnut);
  block(c, -75, -108, 150, 79, 3, ink);
  block(c, -88, -41, 176, 41, 3, color);
  block(c, -92, -47, 184, 8, 2, trim);
  block(c, -91, -126, 182, 17, 5, color);
  for (let i = -4; i <= 4; i++) {
    block(c, i * 20 - 10, -119, 20, 21, 7, i % 2 ? white : color);
    oval(c, i * 20, -98, 2, 2, '#ffdf8a');
  }
  block(c, -93, -132, 186, 13, 6, '#f4f8ff');
  c.fillStyle = white;
  c.fillText(title, 0, -20);
  if (id === 'ski') {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(0, -104);
      c.rotate(s * 0.58);
      block(c, -8, -64, 16, 127, 8, trim);
      block(c, -6, -61, 12, 122, 7, s === 1 ? red : '#279fae');
      block(c, -8, -49, 16, 5, 1, white);
      block(c, -8, -40, 16, 5, 1, white);
      block(c, -7, 15, 14, 12, 1, ink);
      c.restore();
    }
  } else if (id === 'reaction') {
    for (const u of [-49, 0, 49]) oval(c, u, -48, 17, 5, trim);
    c.save();
    c.translate(0, Math.min(0, Math.cos(t * 2) * 4));
    oval(c, 0, -64, 20, 19, '#be7a54');
    for (const s of [-1, 1]) oval(c, 8 * s, -67, 2.5, 3, walnut);
    oval(c, 0, -57, 12, 7, white);
    oval(c, 0, -60, 5, 3, walnut);
    block(c, -17, -88, 34, 12, 4, red);
    block(c, -19, -79, 38, 5, 2, white);
    c.restore();
    c.save();
    c.translate(1, -137);
    c.rotate(0.57);
    block(c, -4, -10, 8, 38, 4, trim);
    block(c, -18, -19, 36, 25, 6, red);
    block(c, -11, -18, 5, 23, 2, trim);
    block(c, 7, -18, 5, 23, 2, trim);
    c.restore();
  } else {
    star(c, 0, -136, 20);
    for (const x of [-5, 18, 41]) {
      block(c, x - 9, -72, 18, 26, 10, white);
      block(c, x - 5, -91, 10, 23, 6, white);
      block(c, x - 6, -80, 12, 6, 2, red);
    }
    oval(c, -38, -66, 21, 21, '#6488d1');
    for (const [x, y] of [
      [-42, -76],
      [-35, -72],
      [-43, -67],
    ])
      oval(c, x, y, 2, 2, ink);
  }
}
function pine(c, x, y, k, tree) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  oval(c, 0, 0, 87, 16, '#3d43664a');
  block(c, -16, -42, 32, 45, 5, '#79472c');
  if (tree) {
    flatEvergreen(c, 0, 0, 43);
    tree.ornaments.forEach((o, i) => {
      const p = treeAnchor(o, i);
      if (p.z <= 0.01) return;
      drawTreeOrnament(c, o, p.x * 43, -p.y * 43, TREE_VIEW.radius * 43);
    });
    c.restore();
    return;
  }
  for (let i = 0; i < 4; i++) {
    const a = 110 - i * 17,
      b = -34 - i * 60;
    for (const [dy, col] of [
      [11, '#113e48'],
      [0, i % 2 ? '#166158' : '#216e5e'],
      [-9, '#347873'],
    ]) {
      poly(
        c,
        [
          [-a, b + dy],
          [0, b - 124 + dy],
          [a, b + dy],
          [0, b + 14 + dy],
        ],
        col,
      );
    }
    poly(
      c,
      [
        [-a, b - 7],
        [0, b - 133],
        [a, b - 7],
        [a * 0.54, b - 32],
        [a * 0.35, b - 22],
        [0, b - 36],
        [-a * 0.4, b - 25],
        [-a * 0.73, b - 35],
      ],
      '#f1f6ff',
    );
  }
  c.restore();
}
function house(c, type) {
  const church = type === 'church',
    shop = type === 'tower';
  const wall = church ? '#dfae7f' : shop ? '#af5143' : '#90533b';
  const roof = church ? '#3c557e' : type === 'cafe' ? '#25736a' : '#aa3c49';
  oval(c, 0, 1, 212, 25, '#42457849');
  pool(c, 0, -48, 205, '#ffbe5fcc');
  block(c, -176, -181, 352, 179, 7, '#683a36');
  block(c, -168, -181, 336, 161, 3, wall);
  for (let i = -157; i < 157; i += 22) block(c, i, -146, 2, 132, 1, '#60342f29');
  for (const x of [-138, -89, 89, 138]) {
    block(c, x - 20, -113, 40, 77, [19, 19, 0, 0], '#522d39');
    const glow = c.createLinearGradient(0, -110, 0, -38);
    glow.addColorStop(0, '#fff5bb');
    glow.addColorStop(1, '#f28a3c');
    block(c, x - 15, -108, 30, 67, [15, 15, 0, 0], glow);
    block(c, x - 2, -106, 4, 66, 0, '#7f4531');
    block(c, x - 15, -83, 30, 4, 0, '#7f4531');
    block(c, x - 22, -40, 44, 7, 3, '#fff6df');
    pool(c, x, -74, 55, '#ffaf4e7e');
  }
  block(c, -54, -107, 108, 107, [36, 36, 3, 3], '#632f28');
  for (const x of [-45, 2]) {
    block(c, x, -93, 43, 91, [21, 21, 0, 0], '#9f4c30');
    block(c, x + 5, -87, 33, 50, [15, 15, 0, 0], '#ffd072');
    oval(c, x + 22, -27, 4, 4, '#ffd778');
  }
  for (let i = 0; i < 3; i++)
    block(c, -62 - i * 5, -7 + i * 6, 124 + i * 10, 6, 3, i % 2 ? '#bc825d' : '#fff4e4');
  poly(
    c,
    [
      [-193, -146],
      [-114, -254],
      [114, -254],
      [193, -146],
    ],
    roof,
  );
  poly(
    c,
    [
      [-193, -164],
      [-117, -263],
      [117, -263],
      [193, -164],
      [132, -183],
      [84, -173],
      [15, -186],
      [-65, -170],
      [-126, -182],
    ],
    '#dceafd',
  );
  block(c, -195, -157, 390, 14, 6, '#632d34');
  block(c, -197, -169, 394, 13, 6, '#fcfbff');
  for (let i = -9; i <= 9; i++) {
    const x = i * 20,
      y = -137 + Math.cos(i * 0.85) * 6;
    oval(c, x, y, 11, 9, '#1c5a47');
    oval(c, x, y + 2, 3.5, 3.5, i % 3 ? '#ffdd76' : '#db4451');
  }
  if (church) {
    block(c, -48, -303, 96, 150, 3, '#e8be99');
    block(c, -21, -280, 42, 65, [21, 21, 2, 2], '#73423e');
    block(c, -15, -273, 30, 52, [15, 15, 1, 1], '#ffcf73');
    poly(
      c,
      [
        [-60, -292],
        [0, -380],
        [60, -292],
      ],
      roof,
    );
    poly(
      c,
      [
        [-60, -302],
        [0, -389],
        [60, -302],
        [15, -334],
        [0, -323],
        [-18, -336],
      ],
      '#f3faff',
    );
    pool(c, 0, -405, 65, '#ffc670e0');
    block(c, -5, -435, 10, 62, 3, '#fff7be');
    block(c, -23, -418, 46, 10, 3, '#fff7be');
    oval(c, 0, -174, 28, 28, '#863534');
    star(c, 0, -174, 22);
  } else {
    block(c, 84, -303, 47, 54, 3, '#87433c');
    block(c, 78, -307, 59, 12, 5, '#f5faff');
    star(c, 0, -205, 22);
  }
}
function gifts(c) {
  pool(c, 0, -49, 129, '#ffd777b8');
  oval(c, 0, 0, 84, 22, '#aa6133');
  oval(c, 0, -8, 84, 22, '#ffe6a5');
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 5 - r; i++) {
      const x = (i - (4 - r) / 2) * 31,
        y = -32 - 25 * r;
      block(c, x - 14, y, 28, 25, 3, ['#b73849', '#237d77', '#e89a3d'][(i + r) % 3]);
      block(c, x - 15, y, 30, 5, 2, '#ffce71');
      block(c, x - 3, y, 6, 25, 1, '#fff5b0');
      for (const dir of [-1, 1]) oval(c, x + dir * 5, y - 2, 4.5, 3, '#ffca5b');
    }
  star(c, 0, -154, 19);
}
const chapelArt = {
  bethlehemStar: star,
  ChristmasTree: (c, x, y) => pine(c, x, y, 0.21),
  evergreenBow: (c, x, y) => {
    oval(c, x, y, 11, 5, '#195340');
    oval(c, x, y, 4, 4, '#b4353c');
  },
  glassLantern: (c, x, y, k) => {
    block(c, x - 3 * k, y - 9 * k, 6 * k, 9 * k, 1, '#ffcc6c');
    pool(c, x, y, 13 * k, '#ffc456ac');
  },
};
function image(url) {
  const img = new Image();
  img.src = url;
  return img;
}
function plate(area) {
  if (area === 'plaza') return;
  if (area === 'cafe') return image(asset('art/cafe-evening.webp'));
  return image(asset('art/sanctuary-evening.jpg'));
}

export function createFallback(canvas, area) {
  const ctx = canvas.getContext('2d');
  const plaza = area === 'plaza',
    church = area === 'church';
  const art = plate(area),
    notes = RIBBON_LOCATIONS.filter((n) => n.area === area);
  let still = false;
  let W,
    H,
    dpr,
    scale,
    cx,
    cy,
    baseX,
    baseY,
    roomW,
    roomH,
    scene,
    last,
    backdrop,
    drag = false;
  const hits = [];
  const projection = (x, y) => {
    if (!plaza) return [baseX + x * roomW, baseY + y * roomH, roomW / 1250];
    const z = y * HEIGHT - cy,
      k = scale / Math.max(0.18, 1 - z / 1650);
    return [W / 2 + (x * WIDTH - cx) * k, H * 0.6 + z * k * 0.63, k];
  };
  const ground = (x, y) => {
    if (!plaza) {
      const p = { x: (x - baseX) / roomW, y: (y - baseY) / roomH };
      return p.y > (church ? 0.374 : 0.6) ? p : null;
    }
    const d = y - H * 0.6,
      s = scale * 0.63 + d / 1650;
    if (s <= 0) return null;
    const z = d / s;
    if (cy + z < 0 || cy + z > HEIGHT) return null;
    return norm(cx + ((x - W / 2) * (1 - z / 1650)) / scale, cy + z);
  };
  function box(id, x, y, w, h) {
    hits.push([id, (u, v) => Math.abs(u - x) <= w * 0.5 && Math.abs(v - y) <= h * 0.5]);
  }
  function tag(id, text, x, y, ink = '#263a50ef') {
    if (scene.photo || id === scene.actionId) return;
    ctx.font = 'bold 13px ' + font;
    const width = ctx.measureText(text).width + 22;
    if (x < -width || x > W + width || y < 20 || y > H - 10) return;
    x = clamp(x, width / 2 + 5, W - width / 2 - 5);
    const active = id === scene.pressed || id === scene.target;
    block(ctx, x - width / 2 - 1, y - 16, width + 2, 32, 12, '#ffdda5');
    block(ctx, x - width / 2, y - 15, width, 30, 11, active ? '#b13d40' : ink);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffae6';
    ctx.fillText(text, x, y + 1);
    box(id, x, y, Math.max(44, width), 44);
  }
  function sign(id, x, y) {
    tag(id, goals[area].get(id).label, x, y);
  }
  function outdoors() {
    const project = (x, y) => projection(x / WIDTH, y / HEIGHT);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#18294c');
    bg.addColorStop(0.22, '#735d8c');
    bg.addColorStop(0.39, '#eca591');
    bg.addColorStop(1, '#7386b4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 100; i++) {
      const sx = (i * 413.93) % W,
        sy = (24 + i * 85.15) % (H * 0.31);
      oval(ctx, sx, sy, i % 9 ? 0.8 : 1.3, i % 9 ? 0.8 : 1.3, '#fff4d5c6');
    }
    for (let i = 0; i < 36; i++) {
      const x = (i * W) / 30 - W * 0.1,
        y = H * (0.222 + 0.049 * Math.sin(45 * i));
      poly(
        ctx,
        [
          [x - W * 0.16, 0.34 * H],
          [x, y],
          [x + W * 0.14, 0.36 * H],
        ],
        i % 2 ? '#6179a1' : '#587295',
      );
      poly(
        ctx,
        [
          [x - W * 0.036, 0.775 * y + 0.0765 * H],
          [x, y],
          [x + W * 0.035, 0.75 * y + 0.09 * H],
          [x, 0.88 * y + 0.036 * H],
        ],
        '#cdddf0',
      );
    }
    const snowY = Math.min(H * 0.3, project(0, 0)[1] - 26);
    const groundColor = ctx.createLinearGradient(0, snowY, 0, H);
    groundColor.addColorStop(0, '#7988b3');
    groundColor.addColorStop(0.65, '#c4d0e6');
    groundColor.addColorStop(1, '#8798c2');
    ctx.fillStyle = groundColor;
    ctx.fillRect(0, snowY, W, H - snowY);
    for (let i = 0; i < 40; i++) pine(ctx, (i * W) / 39, snowY + 9, 0.056 + 0.04 * Math.sin(7 * i));
    const stroke = (list, w, ink) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      for (let i = 1; i < list.length; i++) {
        const [x, y, k] = project(...list[i - 1]),
          [a, b, m] = project(...list[i]);
        if (Math.min(y, b) > H || Math.max(y, b) < 0) continue;
        ctx.lineWidth = w * (m + k) * 0.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(a, b);
        ctx.stroke();
      }
    };
    for (const [w, col] of [
      [105, '#dfe7f3'],
      [93, '#979eb8'],
      [83, '#b4aebd'],
    ])
      for (const r of roads) stroke(r, w, col);
    for (let i = 0; i < 850; i++) {
      const x = 120 + ((i * 993.27) % 3400),
        y = 120 + ((i * 83.79) % 2100),
        [u, v, k] = project(x, y);
      if (u > 0 && u < W && v > 0 && v < H)
        oval(ctx, u, v, 2 * k, 1.2 * k, i % 2 ? '#5a6b9333' : '#ffffff6b');
    }
    for (const r of roads)
      for (let i = 1; i < r.length; i++) {
        const [x, y] = r[i - 1],
          [a, b] = r[i],
          len = Math.hypot(a - x, b - y);
        for (let step = 10; step < len; step += 24) {
          const [u, v, k] = project(x + ((a - x) * step) / len, y + ((b - y) * step) / len);
          if (u < -55 || u > W + 55 || v < -55 || v > H + 55) continue;
          ctx.save();
          ctx.translate(u, v);
          ctx.scale(k, k * 0.63);
          ctx.rotate(Math.atan2(b - y, a - x));
          for (let j = -2; j <= 2; j++)
            block(
              ctx,
              -10 + (j % 2) * 8,
              14 * j,
              20,
              12,
              2,
              (j + step) % 3 ? '#d9d3dc6c' : '#f1d3c677',
            );
          ctx.restore();
        }
      }
    const water = Array.from({ length: 24 }, (_, i) => [riverX(1630 + i * 30), 1630 + i * 30]);
    stroke(water, 196, '#eef5ff');
    stroke(water, 175, '#6d99c1');
    const [bx, by, bk] = project(1816, 1850);
    block(ctx, bx - 142 * bk, by - 35 * bk, 284 * bk, 70 * bk, 5, '#754637');
    for (let i = -6; i <= 6; i++)
      block(ctx, bx + (21 * i - 10) * bk, by - 35 * bk, 19 * bk, 70 * bk, 2, '#bc8258');
    box('bridge', bx, by, 284 * bk, 70 * bk);
    const [px, py, pk] = project(1330, 1870);
    oval(ctx, px, py, 145 * pk, 52 * pk, '#84b6da');
    box('pond', px, py, 270 * pk, 90 * pk);
    const objects = [];
    for (const [x, y] of [
      [1360, 1335],
      [1540, 1512],
      [1845, 1530],
      [1605, 1050],
      [1860, 1030],
      [869, 1445],
      [2510, 1480],
      [2990, 1405],
      [2040, 1913],
      [1635, 1775],
      [880, 848],
      [1660, 546],
      [2160, 838],
      [2800, 880],
      [3100, 1580],
      [2320, 1245],
    ]) {
      const [u, v, k] = project(x, y);
      if (u < -80 || u > W + 80 || v + 90 < 0 || v - 164 * k > H) continue;
      ctx.save();
      ctx.translate(u, v);
      ctx.scale(k, k);
      pool(ctx, 0, 0, 98, '#ffd17ebd');
      block(ctx, -4, -142, 8, 142, 1, '#584159');
      block(ctx, -14, -149, 28, 42, 6, '#492832');
      block(ctx, -9, -145, 18, 32, 4, '#ffda78');
      block(ctx, -17, -154, 34, 8, 4, '#fff9ed');
      pool(ctx, 0, -128, 71, '#ffbf45c9');
      oval(ctx, 0, -128, 5, 13, '#fff6bf');
      ctx.restore();
    }
    for (const [sx, sy, ex] of [
      [1605, 1050, 1599],
      [1860, 1030, 1888],
    ]) {
      for (let i = 0; i <= 12; i++) {
        const part = i / 12;
        const [u, v, k] = project(sx + (ex - sx) * part, sy + (885 - sy) * part);
        const y = v - k * (140 - 32 * Math.sin(part * Math.PI));
        if (u >= 0 && u <= W && y > 0 && y < H) {
          pool(ctx, u, y, 14 * k, '#ffdf6acb');
          oval(ctx, u, y, 3 * k, 4.4 * k, i % 3 ? '#fff1a6' : '#ff806d');
        }
      }
    }
    for (const [x, y, k] of pinewoods) objects.push([null, x, y, k * 0.5]);
    for (const [type, x, y] of buildings)
      objects.push([type === 'pine' ? 'tree' : type === 'shop' ? 'tower' : type, x, y, 1]);
    objects.push(['gifts', 2250, 1329, 1]);
    for (const [id, , x, y, , , , ay] of spots) {
      if (festivalVenues[id]) objects.push([id, x, festivalVenues[id].y, 1]);
      else if (!['church', 'tree', 'gifts', 'cafe', 'tower', 'bridge', 'pond'].includes(id))
        objects.push([id, x, id === 'market' ? y : (y + ay) / 2, 1]);
    }
    for (const [id, x, y, s] of objects.sort((a, b) => a[2] - b[2])) {
      const [u, v, k] = project(x, y);
      if (v < -30 || u < -230 * k || u > W + 230 * k || v > H + 445 * k) continue;
      ctx.save();
      ctx.translate(u, v);
      ctx.scale(k * s, k * s);
      if (!id) pine(ctx, 0, 0, 1);
      else if (id === 'tree') {
        pine(ctx, 0, 0, 1, scene);
        hits.push([
          id,
          (a, b) => {
            const dx = Math.abs(a - u) / k,
              dy = (v - b) / k;
            return dy >= -9 && dy <= 379 && dx < Math.max(24, dy < 27 ? 68 : 125 - dy * 0.295);
          },
        ]);
        sign(id, u, v + 16);
      } else if (['house', 'church', 'cafe', 'tower'].includes(id)) {
        const mult = id === 'church' ? 1 : id === 'cafe' ? 0.8 : 0.64;
        ctx.scale(mult, mult);
        house(ctx, id);
        if (id !== 'house') {
          hits.push([
            id,
            (a, b) => {
              const x = Math.abs(a - u) / (k * mult),
                y = (v - b) / (k * mult);
              return (
                y >= -10 &&
                ((y <= 164 && x < 193) ||
                  (y <= 265 && x < 195 - (y - 164) * 0.715) ||
                  (id === 'church'
                    ? (x < 55 && y <= 381) || (x < 28 && y < 438)
                    : x < 140 && y < 310))
              );
            },
          ]);
          sign(id, u, v + 16);
        }
      } else if (festivalVenues[id]) {
        const { w } = festivalVenues[id];
        const hall = id === 'journey',
          height = hall ? 164 : 131;
        festivalBooth(ctx, id, scene.journeyOpen, still ? 0 : scene.time / 1000);
        box(id, u, v - (k * height) / 2, 2 * w * k, height * k);
        if (hall) box(id, u, v - 204 * k, 136 * k, 100 * k);
        sign(id, u, v + 18);
      } else if (id === 'gifts') {
        gifts(ctx);
        box(id, u, v, 164 * k, 44 * k);
        for (let r = 0; r < 5; r++) box(id, u, v - (23 + 25 * r) * k, (5 - r) * 31 * k, 31 * k);
        box(id, u, v - 154 * k, Math.max(36, 39 * k), Math.max(36, 39 * k));
        sign(id, u, v + 20);
      } else if (id === 'market') {
        block(ctx, -66, -51, 132, 56, 8, '#965335');
        for (const d of [-1, 1]) block(ctx, d * 54 - 4, -103, 8, 57, 2, '#643a39');
        block(ctx, -71, -54, 142, 9, 4, '#ffedbe');
        for (let i = -4; i <= 4; i++)
          block(ctx, i * 16 - 8, -113, 17, 23, 5, i % 2 ? '#e14140' : '#fff3d6');
        for (let j = -2; j <= 2; j++) {
          oval(ctx, j * 22, -63, 10, 9, '#813667');
          oval(ctx, j * 22, -66, 8, 5, '#ffc642');
        }
        ctx.fillStyle = '#fff1d0';
        ctx.font = 'bold 19px ' + font;
        ctx.textAlign = 'center';
        ctx.fillText('군고구마', 0, -16);
        box(id, u, v - 46 * k, 144 * k, 119 * k);
        sign(id, u, v + 21);
      } else {
        const scale = Math.max(0.56, k);
        pool(ctx, 0, -35, 80, '#ffcd69bb');
        if (id === 'starlight') star(ctx, 0, -52, 50);
        else if (id === 'tent') {
          poly(
            ctx,
            [
              [-106, 0],
              [0, -159],
              [106, 0],
            ],
            '#c89060',
          );
          poly(
            ctx,
            [
              [-45, 0],
              [0, -134],
              [45, 0],
            ],
            '#91523d',
          );
          star(ctx, 0, -136, 19);
        } else if (id.startsWith('bench:')) {
          for (const x of [-46, 46]) block(ctx, x, -28, 10, 27, 3, '#613c34');
          block(ctx, -60, -55, 120, 27, 3, '#ac5d3d');
          block(ctx, -63, -58, 126, 7, 3, '#fdf3ea');
          block(ctx, -62, -27, 124, 11, 3, '#804639');
        } else {
          block(ctx, -7, -62, 14, 66, 3, '#794632');
          block(ctx, -43, -70, 86, 45, 7, '#714333');
          block(ctx, -46, -75, 92, 11, 5, '#f6faff');
          star(ctx, 0, -48, 16);
        }
        box(id, u, v - 41 * scale, 88 * scale, 83 * scale);
        if (k > 0.45 && u > 10 && u < W - 10 && v > 87) sign(id, u, v + 13);
      }
      ctx.restore();
    }
    function sign(id, x, y) {
      if (x < 0 || x > W || y < 93) return;
      if (scene.nearVenue && scene.nearVenue !== id && Math.abs(x - W / 2) < 88) return;
      if (
        !['church', 'tower', 'cafe', 'tree', 'gifts'].includes(id) &&
        Math.abs(cy - goals.plaza.get(id).at.y * HEIGHT) > 700
      )
        return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const suffix = id === 'journey' ? (scene.journeyOpen ? ' · 입장' : ' · 준비 중') : '';
      if (festivalVenues[id] && Math.abs(x - W / 2) < 85 && y > H * 0.6 - 127 && y <= H * 0.6 + 28)
        y = H * 0.6 + (scene.nearVenue === id ? 56 : 36);
      tag(
        id,
        goals[area].get(id).label + suffix,
        x,
        y,
        id === 'journey' && scene.journeyOpen ? '#176156' : undefined,
      );
      ctx.restore();
    }
  }
  function inside() {
    ctx.fillStyle = '#6b3927';
    ctx.fillRect(0, 0, W, H);
    const pt = (x, y, w, h, id) =>
      box(id, baseX + x * roomW, baseY + y * roomH, w * roomW, h * roomH);
    if (church) {
      if (!backdrop && art.naturalWidth) backdrop = interior(art, {}, chapelArt);
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.scale(roomW / 1380, roomH / 1100);
      if (backdrop) ctx.drawImage(backdrop, 0, 0, 1380, 1100);
      chapelLight(ctx, scene.local, scene.time / 1000, still, chapelArt);
      block(ctx, 130, 362, 95, 25, 4, '#834929');
      oval(ctx, 178, 355, 40, 11, '#ffe7ae');
      for (const {
        id,
        type,
        title,
        bounds: [l, t, r, b],
      } of SANCTUARY_EXHIBITS)
        pt(
          (l + r) / 2,
          (t + b) / 2,
          r - l,
          b - t,
          id || (type === 'instrument' ? 'instrument:' + title : type),
        );
      pt(0.5, 0.13, 0.145, 0.21, 'pulpit');
      for (const s of SANCTUARY_SEATS) {
        const x = s.x * 1380,
          y = s.y * 1100,
          w = 73 + s.row * 1.85;
        block(ctx, x - w / 2, y - 17, w, 31, 4, '#572823');
        block(ctx, x - w / 2 + 2, y - 15, w - 4, 22, 3, '#b36b41');
        block(ctx, x - w / 2 + 4, y - 13, w - 8, 15, 3, '#852c31');
        block(ctx, x - w / 2, y - 24, w, 8, 2, '#d99959');
        if (!scene.photo) {
          ctx.fillStyle = '#fff6d6';
          ctx.textAlign = 'center';
          ctx.font = 'bold 14px ' + font;
          ctx.fillText(s.id + 1, x, y - 1);
        }
        pt(s.x, s.y - 0.004, w / 1380, 0.055, 'seat:' + s.id);
      }
      ctx.restore();
    } else {
      if (art.naturalWidth) ctx.drawImage(art, baseX, baseY, roomW, roomH);
      pt(0.5, 0.409, 0.39, 0.334, 'drink');
      pt(0.156, 0.4, 0.196, 0.33, 'hearth');
      pt(0.765, 0.42, 0.13, 0.33, 'book');
      pt(0.882, 0.448, 0.103, 0.29, 'games');
      for (const [i, x] of [0.276, 0.724].entries()) {
        const [u, v] = projection(x, 0.806);
        oval(ctx, u, v, 0.055 * roomW, 0.036 * roomH, '#53312a');
        oval(ctx, u, v - 0.015 * roomH, 0.055 * roomW, 0.036 * roomH, '#ce8850');
        oval(ctx, u, v - 0.018 * roomH, 0.045 * roomW, 0.027 * roomH, '#943744');
        pt(x, 0.806, 0.112, 0.108, 'chair:' + i);
      }
    }
    pt(0.5, 0.961, 0.134, 0.072, 'exit');
    const targets = church ? ['manger', 'pulpit'] : ['hearth', 'drink', 'games', 'book'];
    for (const [i, id] of targets.entries()) {
      const [x, y] = projection(
        (church ? [0.132, 0.5, 0.872] : [0.155, 0.5, 0.885, 0.765])[i],
        church ? 0.31 : id === 'book' ? 0.35 : 0.45,
      );
      const outside = x < 20 || x > W - 20;
      const sy = outside ? H * (id === 'book' ? 0.565 : 0.38) : y;
      if (id === 'book' && !outside) continue;
      if (outside || sy > 86) sign(id, clamp(x, 3, W - 3), sy);
    }
  }
  function overlay() {
    const t = still ? 0 : scene.time / 1000;
    if (scene.path.length && !scene.photo) {
      ctx.beginPath();
      for (const p of [scene.local, ...scene.path]) {
        const [x, y] = projection(p.x, p.y);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#fff4c432';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 9]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const players = [...scene.players, scene.local].sort((a, b) => a.y - b.y);
    for (const p of players) {
      const [x, y, k] = projection(p.x, p.y),
        s = clamp(k * 1.13, 0.53, 1.62);
      const seatedHere = church && p.sitting;
      drawAvatar(ctx, p, x, y, s, {
        shadow: !seatedHere,
        direction: seatedHere ? 'back' : p.direction,
        step: p.walking ? p.phase : 0,
        time: t,
        seated: p.sitting,
        emotion: p.emoteUntil > Date.now() ? p.emote : '',
      });
      if (seatedHere) {
        const span = Math.max(14, roomW * 0.051);
        block(ctx, x - span * 0.5, y - s * 29, span, s * 27, 2, '#8b422d');
        block(ctx, x - span * 0.5, y - s * 29, span, s * 5, 2, '#dc9855');
      }
      if (scene.food && p === scene.local)
        drawSnack(
          ctx,
          scene.food,
          x + (p.direction === 'left' ? -1 : 1) * (17 - 12 * scene.sip) * s,
          y - (25 + 16 * scene.sip) * s,
          0.72 * s,
        );
      if (scene.photo) continue;
      const label = p.bubble || p.name || '마을 친구';
      ctx.font = 'bold 12px ' + font;
      const max = Math.min(158, ctx.measureText(label).width) + 16;
      const captionY = p === scene.local && scene.nearVenue && !p.bubble ? y + 17 : y - 88 * s - 11;
      block(
        ctx,
        x - max / 2,
        captionY - 10,
        max,
        21,
        9,
        p === scene.local ? '#753841e8' : '#232f4edb',
      );
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff2d5';
      ctx.fillText(label, x, captionY, 158);
    }
    if (plaza && !still && scene.snow)
      for (let i = 0; i < 60; i++) {
        const x = (i * 241.7 + Math.sin(t + i) * 14 + W) % W,
          y = (i * 53.2 + t * (11 + (i % 13))) % H;
        oval(ctx, x, y, 1 + (i % 2), 1 + (i % 2), '#ffffffa0');
      }
    if (scene.photo) return;
    const hint = firstHint(notes, scene);
    for (const n of notes) {
      if (scene.collected.has(n.id)) continue;
      const [x, y, k] = projection(n.x, n.y);
      if (x < -15 || x > W + 15 || y < 35 || y > H + 15) continue;
      if (plaza && Math.hypot(cx - n.x * WIDTH, cy - n.y * HEIGHT) > 745) continue;
      const scale = clamp(1.55 * k, 1.15, 1.8),
        id = 'note:' + n.id;
      ctx.save();
      ctx.translate(x, y);
      foldedNote(
        ctx,
        scale,
        -0.17,
        hint === n ? (still ? 0.85 : 0.66 + 0.34 * Math.sin(t * 3)) : 0.06,
      );
      ctx.restore();
      box(id, x, y, 44, 44);
    }
    if (plaza) {
      const [gx] = projection(2250 / WIDTH, 1329 / HEIGHT);
      if (gx > W && Math.abs(cx - 2250) < 760)
        tag('gifts', '예물 뽑기  ›', W - 46, H * 0.759, '#81501c');
      if (scene.mini && H > 275) {
        const { width: size, height: h, x, y } = miniRect(W, H);
        drawMap(
          ctx,
          x,
          y,
          size,
          h,
          scene.local,
          scene.players,
          0,
          scene.collected,
          false,
          scene.journeyOpen,
        );
        hits.push(['map', (a, b) => a >= x && a <= x + size && b >= y && b <= y + h]);
      }
    } else if (!document.getElementById('outdoors')) sign('exit', W / 2, H - 40);
  }
  function draw(frame) {
    if (!frame) return;
    scene = frame;
    still =
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('still');
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hits.length = 0;
    const f = still || !last ? 1 : 1 - Math.exp(-frame.dt / 0.18);
    scale = clamp(Math.min(W / 805, H / 873), 0.39, 1.13) * scene.zoom;
    if (!drag) {
      const tx = scene.local.x * WIDTH,
        ty = scene.local.y * HEIGHT;
      cx = cx == null ? tx : cx + (tx - cx) * f;
      cy = cy == null ? ty : cy + (ty - cy) * f;
    }
    if (plaza) outdoors();
    else {
      roomW = Math.max(W, H * (church ? 0.95 : 1.16), 670) * frame.zoom;
      roomH = Math.max(H, roomW * (church ? 0.567 : 0.56));
      baseX = clamp(W * 0.5 - (cx / WIDTH) * roomW, Math.min(0, W - roomW), Math.max(0, W - roomW));
      baseY = clamp(H * 0.68 - (cy / HEIGHT) * roomH, H - roomH, 0);
      inside();
    }
    overlay();
    last = frame;
  }
  return {
    draw,
    pick(x, y) {
      for (let i = hits.length - 1; i >= 0; i--) {
        const [id, hit] = hits[i];
        if (hit(x, y)) return typeof id === 'function' ? id(x, y) : id;
      }
      return last ? ground(x, y) : null;
    },
    pan(dx, dy) {
      drag = true;
      cx = clamp(cx - dx * (plaza ? 1 / scale : WIDTH / roomW), 0, WIDTH);
      cy = clamp(cy - dy * (plaza ? 1.55 / scale : HEIGHT / roomH), 0, HEIGHT);
    },
    center() {
      drag = false;
    },
    capture(vista) {
      const before = last,
        original = [cx, cy, drag];
      if (vista && plaza) {
        cx = 1800;
        cy = 1400;
        drag = true;
      }
      if (last) draw({ ...last, photo: true, zoom: vista ? 0.8 : last.zoom });
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      copy.getContext('2d').drawImage(canvas, 0, 0);
      [cx, cy, drag] = original;
      if (before) draw(before);
      return copy;
    },
    destroy() {
      hits.length = 0;
      backdrop = null;
      last = null;
    },
  };
}
