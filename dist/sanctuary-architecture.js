// The front illustration and the floor share a single scale. Repeating a strip
// of the empty oak boards extends the nave without stretching the altar.
import { CHAPEL_WIDTH as W, CHAPEL_HEIGHT as H, STAGE_HEIGHT } from './sanctuary-layout.js';

export const GLASS_ROWS = [0.532, 0.718, 0.904];
const TAU = Math.PI * 2;
const gold = '#efd19a';
const side = 106;

function fill(c, x, y, w, h, color, radius = 0) {
  c.fillStyle = color;
  if (!radius) c.fillRect(x, y, w, h);
  else {
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  }
}
function shape(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function wash(c, x, y, toX, toY, colors) {
  const g = c.createLinearGradient(x, y, toX, toY);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function spot(c, x, y, r, ry, color) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function softLight(c, x, y, rx, ry, color) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, color);
  glow.addColorStop(1, color.slice(0, 7) + '00');
  fill(c, -1, -1, 2, 2, glow);
  c.restore();
}
function stroke(c, pts, color, width = 1) {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function fillet(c, x, y, w, h) {
  fill(
    c,
    x,
    y,
    w,
    h,
    w > h
      ? wash(c, x, y, x, y + h, ['#cb8541', '#74321c', '#512116'])
      : wash(c, x, y, x + w, y, ['#662212', '#d67e44', '#6b2e1f', '#431b10']),
  );
}
function lancet(c, x, y, w, h) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - h * 0.65);
  c.bezierCurveTo(x, y - h * 0.84, x + w * 0.27, y - h * 0.96, x + w * 0.5, y - h);
  c.bezierCurveTo(x + w * 0.73, y - h * 0.96, x + w, y - h * 0.84, x + w, y - h * 0.65);
  c.lineTo(x + w, y);
  c.closePath();
}
function wall(c, image, mirror, art) {
  c.save();
  if (mirror) {
    c.translate(W, 0);
    c.scale(-1, 1);
  }
  const y0 = 431;
  const panel = wash(c, 0, 0, side, 0, ['#44190f', '#8e3c1c', '#ac582d', '#7f301b', '#5d2917']);
  // The side bays join the built-in side walls just below the platform.
  shape(
    c,
    [
      [0, y0],
      [side, 487],
      [side, H],
      [0, H],
    ],
    panel,
  );
  for (let x = 5; x < side; x += 14) {
    fill(c, x, y0 + 5 + x * 0.55, 1, H - y0, '#39100d88');
    fill(c, x + 1, y0 + 5 + x * 0.55, 1, H - y0, '#edab7777');
  }
  stroke(
    c,
    [
      [0, y0],
      [side - 2, 487],
      [side - 2, H],
    ],
    '#441710',
    10,
  );
  stroke(
    c,
    [
      [0, y0 - 2],
      [side - 4, 487],
      [side - 4, H],
    ],
    '#c67033',
    3,
  );
  for (const row of GLASS_ROWS) {
    const y = row * H;
    c.save();
    c.translate(0, y);
    c.transform(1, 0.19, 0, 1, 0, -7);
    fillet(c, 3, -146, 9, 189);
    fillet(c, 88, -128, 8, 149);
    fill(c, 10, -129, 78, 135, '#462014');
    lancet(c, 16, 0, 66, 135);
    c.fillStyle = '#301316';
    c.fill();
    c.save();
    lancet(c, 22, -7, 54, 122);
    c.clip();
    if (image.naturalWidth) {
      if (mirror) c.drawImage(image, 56, 120, 87, 331, 22, -129, 54, 122);
      else c.drawImage(image, 645, 77, 96, 254, 22, -129, 54, 122);
    }
    c.restore();
    lancet(c, 21, -5, 56, 124);
    c.strokeStyle = '#c4824d';
    c.lineWidth = 1.8;
    c.stroke();
    fillet(c, 11, -5, 76, 8);
    fillet(c, 5, 3, 86, 5);
    for (const x of [16, 28, 40, 52, 64, 76]) {
      fill(c, x, 10, 2, 37, '#6b2814');
      fill(c, x + 2, 10, 1, 37, '#cc8343');
    }
    fillet(c, 0, 45, 98, 8);
    c.restore();
    if (row !== GLASS_ROWS.at(-1)) {
      softLight(c, 79, y + 47, 72, 69, '#ffab3d99');
      art.glassLantern(c, 79, y + 68, 2.87);
    }
  }
  fill(c, 102, 489, 33, H - 489, wash(c, 102, 0, 135, 0, ['#3a0e0aa0', '#50230900']));
  c.restore();
}
function stainedReflection(c, x, y, mirror) {
  c.save();
  c.translate(x, y);
  if (mirror) c.scale(-1, 1);
  c.globalCompositeOperation = 'screen';
  c.transform(1, 0.2, -0.43, 0.43, 0, 0);
  const colors = mirror
    ? ['#73b3ff39', '#466bcb70', '#baa4ff4d']
    : ['#eb638f5b', '#7842f144', '#4c88ed66', '#e9b04044'];
  softLight(c, 75, 0, 126, 110, mirror ? '#659fef69' : '#af6ced4f');
  for (let u = 0; u < 6; u++) {
    for (let v = -2; v < 3; v++) {
      const a = 22 + 24 * u,
        b = v * 27 + (u % 2 ? 12 : 0);
      const opacity = c.globalAlpha;
      c.globalAlpha *= 0.95 - 0.085 * u - 0.08 * Math.abs(v);
      shape(
        c,
        [
          [a - 20, b],
          [a, b - 12],
          [a + 20, b],
          [a, b + 12],
        ],
        colors[(u + v + 5) % colors.length],
      );
      c.globalAlpha = opacity;
    }
  }
  shape(
    c,
    [
      [45, 0],
      [87, -8],
      [101, -47],
      [110, -9],
      [147, 0],
      [110, 8],
      [101, 46],
      [88, 7],
    ],
    '#fff9b39a',
  );
  c.restore();
}
function floor(c, img, art) {
  if (!img.naturalWidth) {
    fill(c, 0, 0, W, H, '#633525');
    return;
  }
  c.drawImage(img, 0, 0, W, STAGE_HEIGHT);
  // Alternate seam direction so matching ends of the oak strip touch.
  const strip = (210 * W) / 1816;
  for (let i = 0, y = STAGE_HEIGHT - 0.3; y < H; i++, y += strip - 0.5) {
    c.save();
    c.translate(0, y);
    if (i % 2 === 0) {
      c.translate(0, strip);
      c.scale(1, -1);
    }
    c.drawImage(img, 0, 656, 1816, 210, 0, 0, W, strip);
    c.restore();
  }
  fill(c, 0, 411, W, H - 411, wash(c, 0, 411, 0, H, ['#55160900', '#501e0944', '#4f190b7c']));
  for (const x of [0, W]) {
    fill(
      c,
      Math.max(0, x - 320),
      411,
      320,
      H - 411,
      wash(c, x, 0, x + (x ? -320 : 320), 0, ['#3d120eb2', '#42151100']),
    );
  }
  // Long velvet runner with stitched edging and a recessed star at the entrance.
  const cx = W / 2,
    upper = 409;
  const edge = 101;
  const half = (y) => 54 + (edge - 54) * (1 - Math.exp(-(y - upper) * 0.0095));
  const band = (k, color) => {
    const pts = [];
    for (let y = upper; y <= H + 3; y += 3) pts.push([cx - half(y) * k, y]);
    const right = pts
      .slice()
      .reverse()
      .map(([x, y]) => [W - x, y]);
    shape(c, [...pts, ...right], color);
  };
  band(1.035, '#51151866');
  band(1, '#62191f');
  band(0.947, '#df934a');
  band(0.92, '#7f1d25');
  band(0.875, '#f4bc6d');
  band(
    0.867,
    wash(c, cx - 90, 0, cx + 90, 0, ['#78202b', '#ac3242', '#962737', '#a52f3f', '#731c29']),
  );
  c.save();
  c.globalAlpha = 0.16;
  for (let y = upper + 5; y < H; y += 2) {
    const dx = half(y) * 0.85;
    stroke(
      c,
      [
        [cx - dx, y],
        [cx + dx, y],
      ],
      y % 6 ? '#fb8679' : '#490a08',
      0.55,
    );
  }
  c.restore();
  for (let y = upper + 5; y < H; y += 12)
    for (const dir of [-1, 1]) {
      const x = cx + dir * half(y) * 0.899;
      shape(
        c,
        [
          [x - 1.6, y],
          [x, y - 2],
          [x + 1.6, y],
          [x, y + 2],
        ],
        '#f6c579c9',
      );
    }
  fill(
    c,
    cx - 109,
    upper,
    218,
    H - upper,
    wash(c, 0, upper, 0, upper + 78, ['#f099523d', '#98182e00']),
  );
  for (let mirror of [false, true]) {
    wall(c, img, mirror, art);
    for (const y of GLASS_ROWS) stainedReflection(c, mirror ? W - side : side, H * y - 17, mirror);
  }
  for (let y of [453, 689, 888]) softLight(c, cx, y, 177, 117, '#ffe39b25');
  for (let ring = 0; ring < 2; ring++) {
    c.beginPath();
    c.ellipse(cx, 966, 64 + ring * 6, 37 + ring * 3, 0, 0, TAU);
    c.strokeStyle = '#e8ae6b99';
    c.lineWidth = ring ? 1 : 2;
    c.stroke();
  }
  const pts = [];
  for (let n = 0; n < 16; n++) {
    const v = (n * TAU) / 16,
      k = n % 2 ? 0.21 : n % 4 ? 0.54 : 1;
    pts.push([cx + Math.cos(v) * 54 * k, 966 + Math.sin(v) * 32 * k]);
  }
  shape(c, pts, '#ebb866aa');
}
function desk(c, x, y, w) {
  softLight(c, x, y - 3, w * 0.78, 26, '#431205b3');
  for (let dx of [-w / 2 + 9, w / 2 - 10]) fillet(c, x + dx - 4, y - 33, 9, 33);
  fill(c, x - w / 2, y - 31, w, 24, '#7e321d');
  for (const dx of [-0.45, -0.15, 0.15]) {
    const a = x + w * dx;
    fill(c, a, y - 27, w * 0.28, 16, '#59210e');
    fill(c, a + 1, y - 26, w * 0.28 - 2, 14, '#944522');
    fill(c, a + 3, y - 25, w * 0.28 - 5, 10, '#af612f');
    spot(c, a + w * 0.14, y - 20, 2.2, 1.7, '#efbf56');
  }
  shape(
    c,
    [
      [x - w / 2 - 3, y - 33],
      [x - w / 2 + 6, y - 51],
      [x + w / 2 - 6, y - 51],
      [x + w / 2 + 3, y - 33],
    ],
    wash(c, x, y - 51, x, y - 33, ['#a85422', '#e5984e']),
  );
  fillet(c, x - w / 2 - 3, y - 34, w + 6, 6);
  fill(c, x - w * 0.33, y - 51, w * 0.66, 17, '#8b2431');
  fill(c, x - w * 0.33, y - 34, w * 0.66, 6, '#641c1d');
  fill(c, x - w * 0.33, y - 30, w * 0.66, 1, gold);
}
function postcard(c, image, x, y, angle, wide) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  fill(c, -wide / 2 - 2, -wide * 0.67, wide + 4, wide * 0.69, '#481408', 2);
  fill(c, -wide / 2, -wide * 0.67, wide, wide * 0.67, '#ebbe77', 2);
  if (image?.naturalWidth)
    c.drawImage(image, -wide / 2 + 2, -wide * 0.67 + 2, wide - 4, wide * 0.67 - 4);
  c.restore();
}
function narthex(c, pictures, art) {
  for (const x of [0.243 * W, 0.757 * W]) {
    desk(c, x, 968, 197);
    art.glassLantern(c, x - 74, 925, 2.06);
    art.glassLantern(c, x + 75, 927, 1.43);
    art.evergreenBow(c, x - 74, 936, 1, 1.28);
    art.evergreenBow(c, x + 75, 936, -1, 1.28);
    softLight(c, x, 920, 120, 74, '#ffd07042');
  }
  const x = W * 0.243;
  postcard(c, pictures.nativity, x - 34, 922, -0.09, 56);
  postcard(c, pictures.plaza, x + 19, 924, 0.035, 76);
  const cx = 0.757 * W;
  for (let i = 0; i < 4; i++) {
    const a = cx - 38 + i * 24;
    c.save();
    c.translate(a, 923);
    c.rotate(0.09 * (i - 1));
    fill(c, -12, -28, 23, 30, '#642010', 1);
    fill(c, -11, -30, 23, 30, ['#e9ba95', '#dcb36b', '#fce3bc', '#ebc589'][i], 1);
    fill(c, -9, -28, 19, 25, ['#1b5e49', '#751f2a', '#325375', '#8e2036'][i], 1);
    art.bethlehemStar(c, 1, -18, 6);
    stroke(
      c,
      [
        [-5, -9],
        [6, -9],
      ],
      '#f8d598',
      0.8,
    );
    c.restore();
  }
  for (let ratio of [0.116, 0.884]) {
    c.save();
    c.translate(W * ratio, 1068);
    c.scale(2.45, 2.45);
    art.ChristmasTree(c, 0, 0);
    c.restore();
  }
}

const candleDeskX = 0.876 * W,
  candleDeskY = 0.369 * H;
export function interior(image, pictures, art) {
  const scale = 1.3;
  const layer = document.createElement('canvas');
  layer.width = Math.round(W * scale);
  layer.height = Math.round(H * scale);
  const c = layer.getContext('2d');
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  floor(c, image, art);
  narthex(c, pictures, art);
  desk(c, candleDeskX, candleDeskY, 168);
  fill(c, candleDeskX - 66, candleDeskY - 68, 132, 21, '#723618');
  fillet(c, candleDeskX - 70, candleDeskY - 63, 140, 5);
  fillet(c, candleDeskX - 70, candleDeskY - 51, 140, 5);
  return layer;
}

export function chapelLight(c, local, count, time, still, art) {
  const t = still ? 0 : time;
  const atCrib = Math.max(0, 1 - Math.hypot((local.x - 0.137) * W, (local.y - 0.4) * H) / 204);
  const sx = 0.13 * W,
    sy = 0.615 * STAGE_HEIGHT - 146;
  softLight(c, sx, sy, 35 + atCrib * 28, 35 + atCrib * 28, '#fad06e89');
  softLight(c, sx + 1, sy + 87, 50, 39, atCrib > 0.2 ? '#fff0a773' : '#f3a9412a');
  art.bethlehemStar(c, sx, sy, 11 + atCrib * 4 + Math.sin(t * 2) * 0.55);
  // Candlelight accumulates once per room member. A separate lamp remains on
  // before the first visitor lights a votive.
  const x = candleDeskX,
    y = candleDeskY;
  const strength = Math.min(1, count / 30);
  if (count > 0) {
    softLight(c, x, y - 60, 138 + 74 * strength, 145 + 50 * strength, '#ffb32b64');
    c.save();
    c.globalAlpha = 0.15 + strength * 0.45;
    softLight(c, x - 139, y + 153, 537, 488, '#ffca594f');
    softLight(c, W / 2, 633, W * 0.56, H * 0.56, '#ffd98133');
    c.restore();
  }
  for (let i = 0; i < 30; i++) {
    const row = Math.floor(i / 10),
      col = i % 10;
    const a = x + 12.75 * (col - 4.5),
      b = y - 68 + row * 12,
      h = 11 + ((i * 7) % 6);
    spot(c, a, b + 1, 5.5, 2, '#56220f77');
    fill(
      c,
      a - 4.1,
      b - h,
      8.2,
      h,
      wash(c, a - 4, b, a + 4, b, ['#c37e48', '#ffefc2', '#eaa362']),
      1.4,
    );
    spot(c, a, b - h, 4.1, 1.3, '#fff2c8');
    stroke(
      c,
      [
        [a, b - h],
        [a, b - h - 2.8],
      ],
      '#532414',
      1,
    );
    if (i < count) {
      const age = t * 6 + col * 2.5 + row;
      softLight(c, a, b - h - 3, 13, 15, '#ffab18e6');
      spot(c, a + 0.4 * Math.cos(age), b - h - 3.9, 2.1, 4.1 + 0.65 * Math.sin(age), '#fff8c7');
    }
  }
  // Subtle coloured reflections drift over anyone walking through a beam.
  for (let side of [0, 1])
    for (const row of GLASS_ROWS) {
      const x = side ? W - 203 : 203,
        y = row * H + 8;
      if (!still)
        for (let i = 0; i < 8; i++) {
          const a = i * 23.1 + t * 0.55;
          spot(c, x + Math.sin(a) * 77, y - 42 + Math.cos(a * 0.64) * 38, 1, 0.98, '#ffeabc9a');
        }
    }
}
export function windowLight(c, x, y) {
  const intensity =
    GLASS_ROWS.reduce((k, row) => Math.max(k, 1 - Math.abs(y - H * row - 9) / 60), 0) *
    Math.max(0, 1 - Math.abs(Math.min(x, W - x) - 204) / 113);
  if (intensity > 0) {
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = intensity;
    softLight(c, x, y - 31, 38, 53, x > W / 2 ? '#809ee881' : '#ee8acb70');
    c.restore();
  }
}
