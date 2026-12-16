import { asset } from './local-assets.js';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
export function rng(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16),
    rgb = hex.startsWith('#')
      ? [n >> 16, (n >> 8) & 255, n & 255]
      : (hex.match(/[\d.]+/g) || ['0', '0', '0']).slice(0, 3).map(Number);
  return (
    'rgb(' +
    rgb
      .map((v) =>
        Math.round(clamp(factor <= 1 ? v * factor : v + (255 - v) * (factor - 1), 0, 255)),
      )
      .join(',') +
    ')'
  );
}
const scenery = new Map();
export function warmScenery(id) {
  if (typeof Image === 'undefined') return false;
  if (!scenery.has(id)) {
    const picture = new Image();
    picture.decoding = 'async';
    picture.src = asset('art/party-' + id + '-night.webp');
    scenery.set(id, picture);
  }
  return scenery.get(id);
}
export function drawScenery(g, id, x, y, w, h) {
  const picture = warmScenery(id);
  if (!picture) return false;
  if (picture.complete === false || !(picture.naturalWidth || picture.width)) return false;
  g.drawImage(picture, x, y, w, h);
  return true;
}
export function grad(g, x1, y1, x2, y2, stops) {
  const out = g.createLinearGradient(x1, y1, x2, y2);
  stops.forEach((s, i) => out.addColorStop(i / (stops.length - 1), s));
  return out;
}
export function glow(g, x, y, r, color, fade) {
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, fade);
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function polygon(g, points, fill, edge, width = 1) {
  if (points.length < 3) return;
  g.beginPath();
  g.moveTo(...points[0]);
  points.slice(1).forEach((p) => g.lineTo(...p));
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
export function line(g, points, stroke, width = 2) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (const p of points.slice(1)) g.lineTo(...p);
  g.strokeStyle = stroke;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}
export function ellipse(g, x, y, rx, ry, col, turn = 0) {
  if (rx <= 0 || ry <= 0) return;
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI);
  g.fill();
}
export function rect(g, x, y, w, h, r, fill, stroke, width = 1) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}
export function text(g, str, x, y, size = 15, color = '#ffedcc', align = 'center', weight = 700) {
  g.save();
  g.font = weight + ' ' + size + 'px Pretendard, "Malgun Gothic", sans-serif';
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(str, x, y);
  g.restore();
}
export function star(g, x, y, r, fill = '#ffdf8a', points = 4, rotation = 0) {
  const p = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + rotation + (i * Math.PI) / points,
      k = i % 2 ? r * 0.29 : r;
    p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
  }
  polygon(g, p, fill);
}
export function pine(g, x, y, s, snow = true, tint = '#3d6671') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  line(
    g,
    [
      [0, -4],
      [2, -25],
    ],
    '#71615f',
    5,
  );
  for (const [bottom, top, width] of [
    [-5, -45, 25],
    [-23, -62, 21],
    [-41, -76, 14],
  ]) {
    polygon(
      g,
      [
        [-width, bottom - 1],
        [1, top],
        [width, bottom - 4],
        [width * 0.24, bottom - 7],
        [-width * 0.12, bottom],
      ],
      shade(tint, 0.78),
    );
    polygon(
      g,
      [
        [1, top],
        [width, bottom - 4],
        [width * 0.23, bottom - 9],
        [-width * 0.05, bottom - 8],
      ],
      shade(tint, 1.1),
    );
    if (snow)
      polygon(
        g,
        [
          [-width, bottom - 2],
          [1, top],
          [width * 0.6, bottom - 15],
          [width * 0.14, bottom - 19],
          [-width * 0.15, bottom - 12],
          [-width * 0.31, bottom - 15],
        ],
        '#d5e4e1',
      );
  }
  g.restore();
}
