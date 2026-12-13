import { isPerson, isAnimal, normalizeLook } from './character-styles.js';
export { DEFAULT_LOOK, LOOK_OPTIONS, normalizeLook } from './character-styles.js';
// Shared outfit data and compact canvas portraits for menus and non-WebGL maps.
export const EMOTIONS = [
  { id: 'hello', label: '인사', text: '반가워요!', icon: 'hand' },
  { id: 'joy', label: '신나요', text: '신나요!', icon: 'sparkles' },
  { id: 'love', label: '하트', text: '사랑해요!', icon: 'heart' },
  { id: 'clap', label: '박수', text: '짝짝짝!', icon: 'hand-heart' },
  { id: 'surprise', label: '깜짝', text: '깜짝이야!', icon: 'circle-alert' },
];
const TAU = 2 * Math.PI;
const cache = new Map();
const toneCache = new Map();
function rim2d(c, p, x, y, w, h, color) {
  c.beginPath();
  if (p.frames === 'square') c.roundRect(x - w, y - h, w * 2, h * 2, 1.45);
  else c.ellipse(x, y, w, p.frames === 'wire' ? h * 0.87 : h, 0, 0, TAU);
  c.strokeStyle = p.frames === 'wire' ? '#dda451' : color;
  c.lineWidth = p.frames === 'wire' ? 0.82 : 1.12;
  c.stroke();
}
function tone(hex, level) {
  const id = hex + level;
  if (toneCache.has(id)) return toneCache.get(id);
  const n = parseInt(hex.slice(1), 16),
    source = [n >> 16, (n >> 8) & 255, n & 255];
  const dest = level < 0 ? [40, 31, 48] : [255, 248, 228];
  const out =
    'rgb(' + source.map((v, i) => Math.round(v + (dest[i] - v) * Math.abs(level))).join(',') + ')';
  if (toneCache.size > 1000) toneCache.clear();
  toneCache.set(id, out);
  return out;
}
function poly(c, fill, ...vertices) {
  c.beginPath();
  c.moveTo(vertices[0], vertices[1]);
  for (let i = 2; i < vertices.length; i += 2) c.lineTo(vertices[i], vertices[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function oval(c, x, y, rx, ry, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function stroke(c, ink, width, ...points) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = ink;
  c.stroke();
}
function soft(c, x, y, xx, yy, a, b) {
  const g = c.createLinearGradient(x, y, xx, yy);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function spark(c, x, y, r, fill) {
  poly(
    c,
    fill,
    x,
    y - r,
    x + r * 0.32,
    y - r * 0.3,
    x + r,
    y,
    x + r * 0.3,
    y + r * 0.27,
    x,
    y + r,
    x - r * 0.3,
    y + r * 0.28,
    x - r,
    y,
    x - r * 0.3,
    y - r * 0.3,
  );
}
function heart(c, x, y, s, fill) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, 4);
  c.bezierCurveTo(-8, -1, -3, -7, 0, -3);
  c.bezierCurveTo(4, -7, 8, -1, 0, 4);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}
function footwear(c, p, side, depth, phase, seated, back) {
  const swing = Math.sin(phase) * depth;
  const dx = side ? depth * 1.65 + swing * 4.1 : depth * (5.1 - Math.abs(swing) * 0.65);
  const knee = seated ? (side ? 4.1 : 0) : side ? swing * 2.1 : 0;
  const stride = back ? -swing : swing;
  const lift = seated ? -1.8 : Math.min(0, -stride) * (side ? 2.15 : 3.3);
  c.save();
  c.translate(dx, side && !seated ? -0.7 * depth : 0);
  poly(
    c,
    depth < 0 ? '#5f5466' : '#75677a',
    -3,
    -15,
    3,
    -15,
    3 + knee,
    -7 + lift,
    2.4 + knee,
    -3.3 + lift,
    -2.7 + knee,
    -3.8 + lift,
    -3.8 + knee,
    -8 + lift,
  );
  c.translate(knee, lift);
  poly(
    c,
    soft(c, -4, -8, 3, 0, '#936f58', '#503e43'),
    -3.7,
    -6.7,
    2.8,
    -6.7,
    3.4,
    -3.1,
    side ? 6.6 : 4.5,
    -2,
    side ? 6.5 : 4.25,
    -0.6,
    side ? 5 : 3,
    0,
    -4,
    0,
    -4.4,
    -1.9,
  );
  stroke(c, '#ab8669', 1, -2.5, -5, 2.3, -5);
  c.restore();
}
function sleeve(c, p, x, y, rotation, far = false) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  const color = far ? tone(p.color, -0.23) : p.color;
  poly(c, color, -3.5, -1, 1.3, -2.2, 4.2, 0.1, 3.6, 8.4, 2.9, 11, -3.2, 11, -4.2, 8);
  poly(c, tone(p.trim, 0.16), -3.5, 8, 3.6, 8.5, 3.3, 11, -3, 11);
  const paw = isPerson(p.species) ? p.skin : p.fur;
  oval(c, 0.1, 12, 2.85, 3.25, far ? tone(paw, -0.18) : paw);
  c.restore();
}
function outerwear(c, p, side, back) {
  const ink = p.color,
    light = tone(ink, 0.25),
    dark = tone(ink, -0.2);
  let w = side ? 9 : 12;
  if (p.coat === 'cape') w += 3;
  if (p.coat === 'quilt') w += 1;
  const bottom = p.coat === 'knit' ? -12 : p.coat === 'cape' ? -12.2 : -9.9;
  poly(
    c,
    soft(c, -10, -34, 13, -8, light, ink),
    -w * 0.58,
    -32,
    -w * 0.3,
    -34,
    w * 0.38,
    -34,
    w * 0.63,
    -31,
    w * 0.81,
    -25,
    w,
    bottom - 3,
    w * 0.86,
    bottom,
    -w * 0.11,
    bottom + 1,
    -w * 0.84,
    bottom,
    -w,
    bottom - 2.8,
    -w * 0.88,
    -22,
  );
  poly(
    c,
    dark,
    w * 0.48,
    -30,
    w * 0.69,
    -28,
    w * 0.85,
    -23,
    w,
    bottom - 2.8,
    w * 0.78,
    bottom - 0.2,
    w * 0.48,
    bottom + 0.2,
    w * 0.65,
    -19,
  );
  if (p.coat === 'dress' || p.coat === 'pinafore') {
    const dress = p.coat === 'dress';
    poly(c, ink, -8, -21, 8, -21, 14, -10, 10, -8, -10, -8, -14, -10);
    for (let i = -2; i <= 2; i++) {
      oval(c, 5 * i, -9.4, 3, 1.7, p.trim);
      if (dress) spark(c, i * 4.4, -13.6, 1.4, p.trim);
    }
    stroke(c, p.trim, 1.8, -9, -20, 9, -20);
    if (!back) {
      for (const s of [-1, 1]) stroke(c, p.trim, 1.4, 5 * s, -30, 4 * s, -20);
      poly(c, p.trim, -4, -22, 0, -20, 4, -22, 4, -18, 0, -20, -4, -18);
    }
  } else if (p.coat === 'tux' || p.coat === 'varsity') {
    if (!back) {
      const formal = p.coat === 'tux';
      if (formal) poly(c, '#fff6e4', -5, -30, 5, -30, 0, -19);
      else spark(c, -5.8, -22, 2.45, p.trim);
      for (const y of [-19, -15]) oval(c, 0, y, 1, 1, '#ffda82');
    }
    stroke(c, p.trim, 1.3, -w * 0.86, -11, w * 0.86, -11);
  } else if (p.coat === 'parka') {
    if (back) poly(c, tone(ink, -0.2), -7, -32, 7, -32, 9, -28, 5, -23, 0, -21, -6, -24, -9, -28);
    else {
      stroke(c, dark, 0.85, side ? 3 : 0, -29, side ? 4 : 0, -12);
      for (const s of side ? [1] : [-1, 1])
        stroke(c, tone(p.trim, 0.1), 1, s * 6, -18, s * 8.5, -16);
    }
    stroke(c, tone(p.trim, 0.18), 1.5, -w * 0.8, bottom - 1, w * 0.65, bottom - 1);
  } else if (p.coat === 'duffle') {
    if (!back) {
      for (const y of [-25, -20, -15]) {
        stroke(c, tone(ink, -0.44), 0.9, side ? 2 : -3, y, side ? 6 : 3, y);
        stroke(c, '#f1d5a0', 1.35, side ? 3 : -1.5, y + 0.4, side ? 5 : 1.6, y - 0.5);
      }
    } else {
      stroke(c, dark, 1, -7, -23, 7, -23);
      stroke(c, dark, 0.65, 0, -19, 0, -11);
    }
  } else if (p.coat === 'knit') {
    for (const y of [-25, -15])
      stroke(c, tone(p.trim, 0.19), 1.15, -w * 0.76, y, w * 0.74, y + 0.2);
    for (let x = -w * 0.65; x < w * 0.7; x += 4.4)
      poly(c, p.trim, x - 1.6, -20, x, -22.3, x + 1.6, -20, x, -17.8);
    for (let x = -w * 0.65; x < w * 0.8; x += 2.7) stroke(c, dark, 0.65, x, -14, x, -12);
  } else if (p.coat === 'quilt') {
    for (const y of [-26, -21, -16]) {
      stroke(c, dark, 0.85, -w * 0.8, y - 1, -1, y + 1, w * 0.85, y - 0.4);
      stroke(c, light, 0.5, -w * 0.7, y, -2, y + 1.7);
    }
    if (!back) stroke(c, tone(p.trim, 0.15), 1, side ? 4 : 0, -29, side ? 5 : 0, -10);
  } else if (p.coat === 'cardigan') {
    const middle = side ? 3.8 : 0;
    poly(c, tone(p.trim, 0.48), middle - 5, -32, middle + 4.5, -32, middle, -24);
    stroke(c, tone(p.color, -0.36), 1.05, middle - 5, -32, middle, -23, middle, -11);
    for (const x of side ? [-3] : [-6, 6]) {
      for (const y of [-20.5, -16]) {
        poly(c, p.trim, x - 2, y, x, y - 2.6, x + 2, y, x, y + 2.6);
        stroke(c, tone(p.trim, 0.32), 0.45, x - 2.3, y - 2.6, x + 2.3, y + 2.7);
      }
    }
    if (!back) for (const y of [-21, -17, -13]) oval(c, middle + 0.4, y, 0.8, 0.8, '#eed8a7');
    stroke(c, dark, 1.1, -w * 0.8, -12, 0, -11, w * 0.78, -12);
  } else if (p.coat === 'overalls') {
    poly(c, p.trim, -w * 0.86, -30, -5, -32, 4, -32, w * 0.8, -29, w * 0.8, -18, -w * 0.8, -18);
    if (back) {
      stroke(c, dark, 2.1, -6, -31, 6, -17);
      stroke(c, ink, 2.1, 6, -31, -6, -17);
    } else {
      for (const x of side ? [3.8] : [-5, 5]) {
        stroke(c, ink, 2.4, x, -32, x, -23);
        oval(c, x, -23, 1.05, 1.05, '#f1cc82');
      }
    }
    poly(
      c,
      tone(ink, 0.07),
      -6,
      -25,
      7,
      -25,
      7.8,
      -18,
      w * 0.83,
      -16,
      w * 0.72,
      -10,
      -w * 0.73,
      -10,
      -w * 0.84,
      -16,
      -6,
      -18,
    );
    for (let x = -6; x < 7; x += 2.4) stroke(c, tone(ink, -0.13), 0.48, x, -20, x, -11);
    if (!back) {
      poly(c, tone(ink, -0.15), -3, -22, 4, -22, 4, -18, 0.7, -16.8, -3, -18);
      stroke(c, tone(p.trim, 0.25), 0.6, -2, -21, 3, -21);
    }
  } else if (p.coat === 'pea') {
    if (!back) {
      poly(c, tone(ink, 0.39), -8, -31, -3, -33, 2, -23, -5, -26, -4, -27);
      poly(c, tone(ink, -0.15), 8, -31, 4, -33, -1, -23, 6, -26, 4, -27);
      for (const x of side ? [3.7] : [-3.5, 3.5])
        for (const y of [-23, -18, -13]) {
          oval(c, x, y, 1.15, 1.15, '#be8d4d');
          oval(c, x - 0.24, y - 0.3, 0.62, 0.62, '#ffe6a2');
        }
    } else {
      stroke(c, dark, 1, -6, -21, 6, -21);
      oval(c, -5, -21, 1, 1, '#f0cd82');
      oval(c, 5, -21, 1, 1, '#f0cd82');
    }
    stroke(c, tone(ink, 0.34), 0.75, -w * 0.76, -11.8, 0, -10.9, w * 0.72, -11.8);
  } else {
    stroke(c, p.trim, 1.8, -w * 0.83, -14, -w * 0.4, -12.8, 0, -12.2, w * 0.76, -13.5);
    if (!back) {
      poly(c, tone(ink, 0.38), -7, -32, 0, -30, -3, -25, -8, -28);
      poly(c, tone(ink, -0.06), 8, -32, 1, -30, 3, -25, 8, -28);
      oval(c, side ? 3 : 0.5, -27, 1.1, 1.1, '#f8d897');
    }
  }
}
function neck(c, p, side, back) {
  const trim = p.trim;
  if (p.accessory === 'scarf') {
    poly(
      c,
      soft(c, -8, -34, 8, -25, tone(trim, 0.3), tone(trim, -0.15)),
      -10,
      -33,
      -5,
      -35,
      6,
      -35,
      10,
      -32,
      8,
      -29,
      2,
      -28,
      -8,
      -29.4,
    );
    if (!back) {
      poly(
        c,
        trim,
        side ? 1 : -5,
        -30,
        side ? 6 : 0,
        -30,
        side ? 5 : 0,
        -20,
        side ? 2 : -3,
        -18,
        side ? 0 : -6,
        -20,
      );
      stroke(c, tone(trim, 0.6), 1.1, side ? 0.9 : -5, -22, side ? 5 : 0, -22);
    }
  } else if (p.accessory === 'bow' && !back) {
    const x = side ? 5 : 0;
    poly(c, trim, x, -29, x - 6, -32, x - 6, -26);
    poly(c, tone(trim, -0.1), x, -29, x + 5, -32, x + 5, -26);
    oval(c, x, -29, 1.6, 1.8, tone(trim, 0.3));
  } else if (p.accessory === 'brooch' && !back) {
    const x = side ? 4 : -6;
    oval(c, x - 2, -26, 3, 1.4, '#688e73', -0.6);
    oval(c, x + 0.8, -27.8, 1.65, 3.1, '#86a775', 0.36);
    oval(c, x + 1, -25, 1.55, 1.55, '#d7636a');
    oval(c, x - 1, -24, 1.25, 1.25, '#ba5364');
    oval(c, x + 0.7, -25.5, 0.48, 0.48, '#fff0cd');
  } else if (p.accessory === 'camera') {
    if (back) stroke(c, tone(trim, -0.24), 1.6, -8, -31, 7, -17);
    else {
      const x = side ? 4 : 0;
      stroke(c, tone(trim, -0.3), 1.3, -6, -32, x - 4, -20, x + 4, -20, 8, -32);
      poly(
        c,
        '#514a50',
        x - 5.5,
        -21,
        x - 2.7,
        -21,
        x - 2.2,
        -22.5,
        x + 0.9,
        -22.5,
        x + 1.7,
        -21,
        x + 5,
        -21,
        x + 5.4,
        -15,
        x - 5.3,
        -15,
      );
      poly(c, trim, x - 5, -20.4, x + 4.6, -20.4, x + 4.9, -18.2, x - 5, -18.2);
      oval(c, x + 0.6, -18.1, 2.5, 2.5, '#d4c8b4');
      oval(c, x + 0.6, -18.1, 1.7, 1.7, '#3f5366');
      oval(c, x + 0.1, -18.7, 0.6, 0.6, '#c1d8e5');
    }
  } else if (p.accessory === 'satchel') {
    const s = back ? -1 : 1;
    stroke(c, tone(trim, -0.25), 2.3, -7 * s, -32, 7 * s, -14);
    poly(
      c,
      soft(c, 1, -18, 12, -10, tone(trim, 0.12), tone(trim, -0.33)),
      2 * s,
      -17,
      10 * s,
      -18,
      12 * s,
      -16,
      12 * s,
      -10,
      4 * s,
      -9,
      2 * s,
      -10,
    );
    stroke(c, tone(trim, 0.55), 0.8, 4 * s, -15, 7 * s, -14, 11 * s, -15);
  }
}
// Positions are in the head's own coordinates. Brim Y is the centre of the lower fabric edge.
const hatFits = {
  human: { brimY: -50.5, width: 1, profileWidth: 0.89, padX: 17.6, padY: -44.4, profilePadX: -7.7 },
  dog: {
    brimY: -51.1,
    width: 0.96,
    profileWidth: 0.87,
    padX: 18.1,
    padY: -48.1,
    profilePadX: -8.8,
  },
  cat: { brimY: -52, width: 0.94, profileWidth: 0.86, padX: 15.3, padY: -55.2, profilePadX: -9.4 },
  rabbit: {
    brimY: -52.2,
    width: 0.94,
    profileWidth: 0.86,
    padX: 10.4,
    padY: -59,
    profilePadX: -8.6,
  },
  fox: {
    brimY: -52.1,
    width: 0.94,
    profileWidth: 0.86,
    padX: 15.5,
    padY: -55.4,
    profilePadX: -9.5,
  },
  bear: { brimY: -51.5, width: 0.96, profileWidth: 0.87, padX: 15.3, padY: -56, profilePadX: -9.6 },
};
const closedCaps = new Set(['santa', 'beanie', 'beret']);

function antlerBranch(c, x, y, sign, scale, far) {
  c.save();
  c.translate(x, y);
  c.scale(sign * scale, scale);
  const wood = far ? '#9e765a' : '#b88759';
  stroke(c, wood, 2.15, 0, 0.2, 0.6, -4.7, 3.8, -8.2, 3.7, -13.1);
  stroke(c, wood, 1.65, 3.6, -8.4, 0.55, -10.2, 0.4, -12);
  stroke(c, wood, 1.6, 1.9, -6.4, 6.3, -8.4);
  oval(c, 0, 0, 2.05, 1.18, '#966752');
  c.restore();
}
function headband(c, p, side, back, farBow) {
  const fit = hatFits[p.species] || hatFits.human,
    a = p.trim;
  const isMuff = p.hat === 'earmuffs',
    isAntlers = p.hat === 'antlers';
  const ink = isMuff ? tone(a, -0.28) : isAntlers ? '#a76258' : a;
  const width = isMuff ? fit.padX : 16.5;
  const temple = isMuff ? fit.padY : -49.8;
  const crown = !isAnimal(p.species) ? -63 : side ? -60.8 : -61.8;
  c.save();
  if (back) c.scale(-1, 1);
  c.lineCap = 'round';
  c.beginPath();
  if (side) {
    // The far end passes behind the skull in profile. The visible end meets the near temple.
    const x = isMuff ? fit.profilePadX : -10.7;
    c.moveTo(x, temple);
    c.bezierCurveTo(
      x - 2.2,
      Math.min(crown + 2.8, temple - 3.6),
      -5.8,
      crown - 0.8,
      1.7,
      crown + 0.1,
    );
  } else {
    c.moveTo(-width, temple);
    c.bezierCurveTo(-width + 0.5, Math.min(temple - 5.2, crown + 2), -7.2, crown, 0, crown);
    c.bezierCurveTo(7.2, crown, width - 0.5, Math.min(temple - 5.2, crown + 2), width, temple);
  }
  c.strokeStyle = ink;
  c.lineWidth = isMuff ? 2.5 : 2.05;
  c.stroke();
  if (isMuff) {
    const centers = side ? [fit.profilePadX] : [-fit.padX, fit.padX];
    const animalCup = isAnimal(p.species) && p.species !== 'dog';
    for (const x of centers) {
      c.save();
      c.translate(x, fit.padY);
      c.rotate(side ? -0.15 : Math.sign(x) * (animalCup ? 0.32 : 0.14));
      oval(c, 0, 0, animalCup ? 4.4 : 4.75, animalCup ? 4.9 : 6.1, tone(a, -0.28));
      oval(c, -0.5, -0.45, animalCup ? 3.4 : 3.55, animalCup ? 3.9 : 4.8, tone(a, 0.39));
      oval(c, -1.25, -1.65, 1.45, 0.75, tone(a, 0.55), -0.26);
      c.restore();
    }
  } else if (isAntlers) {
    const x = p.species === 'rabbit' ? 13.3 : ['cat', 'fox'].includes(p.species) ? 7.8 : 9.4;
    if (side) {
      antlerBranch(c, 1.5, crown + 0.1, 1, 0.78, true);
      antlerBranch(c, -8.3, crown + 2.6, -1, 0.98, false);
    } else {
      const base = crown + (x > 12 ? 4.4 : x < 8 ? 0.65 : 1.4);
      for (const sign of [-1, 1]) antlerBranch(c, sign * x, base, sign, 1, false);
    }
    if (!back) {
      const x = side ? -8.8 : -9.9,
        y = crown + (side ? 3.2 : 2.1);
      oval(c, x - 1.3, y + 0.5, 2.3, 1.25, '#729c77', -0.56);
      oval(c, x + 0.6, y + 0.55, 1.23, 1.3, '#dc7367');
    }
  } else {
    const x = side ? (farBow ? 0.8 : -9.8) : -12.8;
    const y = crown + (side ? (farBow ? 0.25 : 4.1) : 3.75);
    c.translate(x, y);
    if (side && farBow) c.scale(0.55, 0.64);
    c.rotate(side ? -0.13 : -0.24);
    poly(c, a, -0.6, -0.4, -7, -4.6, -7.4, 1.8, -4.5, 2.6, -0.3, 0.8);
    poly(c, tone(a, 0.32), 0.1, -0.7, 4.8, -6, 7.2, -4.1, 5.7, 0.65, 1.1, 1);
    stroke(c, tone(a, -0.16), 0.6, -5.2, -0.9, -1.9, 0.1);
    oval(c, 0, 0, 1.75, 1.7, tone(a, -0.28));
  }
  c.restore();
}

function capFabric(c, p) {
  const a = p.trim,
    sh = tone(a, -0.24),
    hi = tone(a, 0.38);
  if (p.hat === 'beanie') {
    poly(
      c,
      soft(c, -13, -69, 13, -48, hi, sh),
      -18,
      -49,
      -18.5,
      -57,
      -15,
      -63.5,
      -8,
      -68,
      0,
      -69.5,
      9,
      -68,
      16,
      -63,
      19,
      -55,
      19,
      -49,
      -10,
      -48,
    );
    for (let i = -12; i <= 12; i += 5)
      stroke(c, tone(a, 0.08), 0.85, i, -55, i * 0.87, -63, i * 0.62, -65.5);
    poly(
      c,
      soft(c, -15, -56, 17, -47, hi, a),
      -19,
      -54,
      -12,
      -57,
      0,
      -58,
      13,
      -56,
      20,
      -52.6,
      19,
      -47,
      11,
      -49.3,
      -0.5,
      -50.4,
      -12,
      -49.1,
      -19,
      -46.5,
    );
    for (let x = -15; x < 17; x += 4)
      stroke(c, sh, 0.62, x, -50 - Math.cos(x / 15) * 2, x, -53 - Math.cos(x / 15) * 1.8);
    oval(c, -1, -69.8, 5.4, 4.9, tone(a, 0.42));
    oval(c, -2, -71.3, 2.7, 1.9, tone(a, 0.68));
  } else if (p.hat === 'santa') {
    poly(
      c,
      soft(c, -14, -70, 19, -49, '#f38472', '#a14350'),
      -18,
      -52,
      -14,
      -60,
      -8,
      -66.5,
      -1,
      -72,
      5,
      -73,
      12,
      -69,
      16,
      -65,
      21,
      -55,
      16,
      -57,
      11,
      -62,
      12,
      -57,
      17,
      -52,
    );
    poly(c, '#bd4851', 2, -70, 8, -68, 15, -63, 20, -56, 16, -58, 11, -63);
    poly(
      c,
      soft(c, -17, -56, 19, -46, '#fff6df', '#d9c7ac'),
      -20,
      -52,
      -16,
      -55.6,
      -7,
      -57,
      5,
      -57,
      16,
      -54,
      19,
      -52,
      19,
      -47,
      15,
      -46,
      6,
      -49.4,
      -5,
      -49.8,
      -15,
      -47,
      -19.5,
      -46.5,
    );
    oval(c, 21, -54.5, 4.7, 4.9, '#f7e7c9');
    oval(c, 19.7, -56, 2.1, 1.7, '#fff7e4');
  } else if (p.hat === 'beret') {
    poly(
      c,
      soft(c, -15, -67, 15, -52, hi, sh),
      -20,
      -55,
      -20.6,
      -59,
      -16,
      -63.5,
      -10,
      -66,
      0,
      -67,
      10,
      -65,
      18,
      -61,
      21,
      -56,
      18,
      -52,
      12,
      -51,
      -8,
      -52,
    );
    poly(c, sh, -17, -54, 15, -52.4, 15, -49.3, 6, -50, -7, -51, -16, -49.7);
    stroke(c, sh, 2.1, 0, -66, 1, -70, 3, -70.5);
    oval(c, -7, -61, 5, 1.1, tone(a, 0.52), -0.23);
  }
}
function hat(c, p, side, back, farBow = false) {
  if (p.hat === 'none') return;
  if (!closedCaps.has(p.hat)) {
    headband(c, p, side, back, farBow);
    return;
  }
  const fit = hatFits[p.species] || hatFits.human;
  c.save();
  // Scale around the forehead seam, never around the character's feet.
  c.translate(side ? -1.2 : 0, fit.brimY);
  const width = side ? fit.profileWidth : fit.width;
  const mirrored = back || (side && p.hat === 'santa');
  c.scale(mirrored ? -width : width, !isAnimal(p.species) ? 1 : 0.91);
  c.translate(0, 50);
  capFabric(c, p);
  c.restore();
}
const skShape = [
  -18, -51, -14, -58, -5, -62, 5, -62, 14, -59, 19, -53, 20, -46, 19, -40, 15, -35, 10, -31.7, 0.7,
  -30, -8, -31, -15, -35, -19, -41,
];
function hairBack(c, p, side, back) {
  const a = p.hair,
    sh = tone(a, -0.2),
    hi = tone(a, 0.22);
  if (p.hairStyle === 'bob') {
    poly(
      c,
      soft(c, -15, -59, 14, -30, hi, sh),
      -18,
      -54,
      -15,
      -59,
      0,
      -63,
      15,
      -58,
      18.7,
      -50,
      21,
      -35,
      23,
      -32,
      17,
      -29,
      8,
      -30,
      -4,
      -29,
      -18,
      -30,
      -21,
      -32,
      -19,
      -44,
    );
  } else if (p.hairStyle === 'braid') {
    for (const s of side ? [-1] : [-1, 1]) {
      const x = side ? -14 : s * 16;
      for (let i = 0; i < 4; i++) {
        oval(
          c,
          x + s * (i % 2) * 1.5,
          -44 + i * 3.75,
          4.1 - i * 0.44,
          3.5 - i * 0.32,
          i % 2 ? sh : a,
          0.3 * s,
        );
      }
      stroke(c, p.trim, 1.6, x - 2, -29.5, x + 2, -29.5);
      poly(c, hi, x - 1.2, -29, x + 1.4, -29, x + 2.6, -25.2, x - 0.7, -26.2, x - 2.5, -25.5);
    }
  }
  if (back) {
    poly(c, soft(c, -13, -61, 15, -31, hi, sh), ...skShape);
    for (const [x, y] of [
      [-11, -48],
      [-5, -45],
      [3, -43],
      [11, -46],
    ])
      stroke(c, tone(a, 0.04), 0.8, x - 1, -50, x + 0.6, y, x + 1, y + 4);
  }
}
function fringe(c, p, side, back) {
  const a = p.hair,
    hi = tone(a, 0.19),
    sh = tone(a, -0.2);
  const low = side ? -47 : -49;
  if (p.hairStyle === 'curl') {
    if (!back)
      poly(
        c,
        a,
        -17,
        -49,
        -17,
        -56,
        -9,
        -62,
        6,
        -63,
        17,
        -58,
        19,
        -50,
        14,
        -49,
        12,
        -51,
        3,
        -53,
        -4,
        -53,
        -11,
        -51,
      );
    const lumps = back
      ? [
          [-14, -54],
          [-11, -59],
          [-4, -62],
          [3, -62],
          [11, -60],
          [16, -55],
          [-16, -48],
          [16, -47],
        ]
      : [
          [-14, -50],
          [-13, -55],
          [-9, -60],
          [-2, -62],
          [5, -61],
          [12, -58],
          [16, -54],
          [-8, -53],
          [0, -54],
          [8, -53],
        ];
    for (const [x, y] of lumps)
      oval(c, x + (side ? 1 : 0), y, 4.5, 4.05, soft(c, x - 2, y - 3, x + 2, y + 3, hi, a));
  } else {
    const shape =
      p.hairStyle === 'tuft'
        ? [
            -18, -46, -18, -54, -13, -60, -8, -61, -11, -66, -4, -64, 0, -70, 4, -64, 12, -65, 10,
            -62, 16, -59, 19, -54, 18, -47, 12, -51, 8, -48, 7, -51, 3, -48, 2, -53, -6, -47, -5,
            -51, -13, -46, -14, -41, -17, -42,
          ]
        : p.hairStyle === 'bob'
          ? [
              -19, -44, -18, -54, -14, -59, -6, -63, 3, -63, 13, -60, 18, -55, 19, -44, 17, -37, 14,
              -37, 13, -51, 8, -49, 0, -50, -7, -49, -13, -50, -14, -38, -17, -39,
            ]
          : p.hairStyle === 'braid'
            ? [
                -18, -46, -17, -55, -10, -61, -2, -63, 7, -62, 15, -58, 19, -52, 18, -44, 14, -43,
                12, -50, 6, -54, 3, -50, -3, -49, -8, -47, -13, -47, -15, -42,
              ]
            : [
                -18, -44, -19, -52, -15, -58, -9, -62, -1, -64, 6, -63, 13, -60, 18, -55, 19, -48,
                17, -43, 14, -44, 12, -51, 9, -49, 5, -53, -2, -48, -2, -51, -9, -47, -8, -50, -13,
                -46, -15, -42,
              ];
    if (!back) poly(c, soft(c, -10, -63, 13, low, hi, sh), ...shape);
    else if (p.hairStyle === 'tuft')
      poly(c, hi, -12, -58, -11, -65, -5, -63, -1, -70, 3, -64, 12, -65, 10, -60);
    if (!back && side)
      poly(c, a, -18, -52, -14, -55, -8, -51, -6, -45, -9, -43, -9, -40, -15, -37, -17, -40);
  }
  if (!back && p.hairStyle !== 'curl') stroke(c, tone(a, 0.33), 0.9, -10, -57, -7, -59, -3, -60);
}
function features(c, p, side, emotion, blink) {
  const xs = side ? [8.5] : [-7.6, 7.6];
  for (const x of xs) {
    if (blink || ['joy', 'clap', 'love'].includes(emotion))
      stroke(c, '#3a2c38', 1.6, x - 2, -42, x, -43.3, x + 1.9, -42);
    else {
      oval(
        c,
        x,
        -42.4,
        emotion === 'surprise' ? 2.35 : 1.95,
        emotion === 'surprise' ? 3.35 : 2.8,
        '#392d39',
      );
      oval(c, x - 0.52, -43.4, 0.65, 0.83, '#fff7e8');
    }
    oval(c, x + (side ? -4 : x < 0 ? -4 : 4), -39.7, 2.7, 1.32, 'rgba(221,119,113,.49)');
  }
  const mouth = side ? 13 : 0.4;
  if (emotion === 'surprise') oval(c, mouth, -36.6, 1.65, 2.05, '#9e615d');
  else if (emotion === 'joy' || emotion === 'love') {
    oval(c, mouth, -36.4, 2.12, 1.45, '#a76a65');
    oval(c, mouth + 0.1, -35.9, 1.4, 0.55, '#efa18e');
  } else stroke(c, '#976960', 0.85, mouth - 1.8, -36.7, mouth, -36.1, mouth + 1.6, -36.8);
  if (!side) poly(c, tone(p.skin, -0.14), -1.5, -40, 0, -41, 1.6, -39.8, 0.1, -39.1);
  if (p.frames && p.frames !== 'none') {
    for (const x of xs) {
      rim2d(c, p, x, -42.4, 4.6, 4.1, tone(p.trim, -0.55));
    }
    if (side) stroke(c, tone(p.trim, -0.55), 1.05, -10, -45, 1, -44, 4, -43.4);
    else {
      stroke(c, tone(p.trim, -0.55), 1, -3, -43, 0, -43.6, 3, -43);
      stroke(c, tone(p.trim, -0.55), 0.9, -17, -44, -12, -43.5);
      stroke(c, tone(p.trim, -0.55), 0.9, 12, -43.5, 16, -44);
    }
  }
}
function robotHead(c, p, side, back, emotion, blink, farBow) {
  const shell = p.fur,
    lamp = p.hair;
  const pad = (x, y, w, h, r, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  };
  if (!closedCaps.has(p.hat)) {
    const a = side ? -6 : 9;
    stroke(c, '#364564', 1.5, a, -54, a + 2, -65);
    oval(c, a + 2, -65, 3, 3, '#405468');
    oval(c, a + 2, -65, 2, 2, lamp);
  }
  const width = side ? 29 : 36;
  pad(
    -width / 2,
    -58,
    width,
    27,
    9,
    soft(c, -12, -55, 7, -28, tone(shell, 0.28), tone(shell, -0.28)),
  );
  pad(-width / 2 + 1, -56, width - 2, 21, 7, shell);
  if (back) {
    pad(-12, -52, 24, 15, 4, tone(shell, -0.24));
    for (let i = 0; i < 3; i++) pad(-6, -49 + i * 3, 12, 1.4, 0.7, '#40546a');
  } else {
    pad(side ? 5 : -15.7, -54, side ? 10.8 : 31.4, 19, 6, '#14273c');
    for (const x of side ? [11] : [-7, 7]) {
      if (blink || p.marking === 'blaze' || emotion === 'joy')
        stroke(c, lamp, 1.65, x - 2.45, -43, x, -45.4, x + 2.45, -43);
      else if (p.marking === 'patch') heart(c, x, -45, 0.82, lamp);
      else if (p.marking === 'speckles') spark(c, x, -45, 3.7, lamp);
      else pad(x - 1.76, -48.8, 3.52, 7.1, 1.74, lamp);
    }
    if (!side) {
      stroke(c, lamp, 1.1, -2, -41, 0, -39.3, 2, -41);
      for (const s of [-1, 1]) oval(c, s * 11, -40.2, 1.9, 0.83, '#ff8580');
    }
  }
  for (const x of side ? [-6] : [-18.1, 18.1]) {
    pad(x - 3.1, -49.3, 6.2, 10, 3, '#364461');
    pad(x - 2.3, -47.8, 4.6, 7, 2.3, p.trim);
    oval(c, x, -44.5, 1.4, 1.9, lamp);
  }
  if (!back && p.frames && p.frames !== 'none') {
    for (const x of side ? [11] : [-7, 7]) {
      rim2d(c, p, x, -45, 5.5, 5.5, p.trim);
    }
  }
  hat(c, p, side, back, farBow);
}
function head(c, p, side, back, emotion, blink, farBow) {
  c.save();
  if (closedCaps.has(p.hat)) {
    c.beginPath();
    c.rect(-36, -61, 72, 42);
    c.clip();
  }
  if (p.species === 'girl' && p.hairStyle === 'tuft') {
    oval(c, side ? -16 : 0, -40, 7, 14, p.hair);
    c.save();
    oval(c, side ? -16 : 0, -51, 5, 3, p.trim);
    c.restore();
  }
  hairBack(c, p, side, back);
  if (!back) {
    const face = soft(c, -10, -55, 15, -32, tone(p.skin, 0.23), tone(p.skin, -0.08));
    if (side) {
      poly(
        c,
        face,
        -15,
        -50,
        -9,
        -57,
        3,
        -60,
        12,
        -56,
        16,
        -50,
        16.5,
        -44.8,
        19.8,
        -42.4,
        19.1,
        -40.2,
        17.2,
        -39.9,
        16,
        -36,
        11,
        -32.8,
        4,
        -31,
        -4,
        -32,
        -12,
        -37,
        -15,
        -43,
      );
      oval(c, -7, -43.5, 3.8, 4.1, tone(p.skin, -0.1));
      stroke(c, tone(p.skin, -0.22), 0.7, -8.4, -44.4, -6.8, -45.1, -6.2, -43.7);
    } else {
      for (const s of [-1, 1]) oval(c, s * 17.5, -43.7, 3.6, 4.25, tone(p.skin, -0.13));
      poly(c, face, ...skShape);
    }
    fringe(c, p, side, false);
    features(c, p, side, emotion, blink);
    if (p.species === 'girl' && !side) {
      spark(c, -13, -48, 2.3, p.trim);
      for (const x of [-11, 11]) oval(c, x, -39, 2.8, 1.1, '#ef9890');
    }
  } else fringe(c, p, false, true);
  c.restore();
  hat(c, p, side, back, farBow);
}
// Ears, snout and tail all change silhouette, including when seen from a pew behind.
function animalEars(c, p, side, back, swing, singleEar = 0) {
  const species = p.species,
    fur = p.fur,
    inner = tone(fur, -0.25),
    pink = '#d9a3a1';
  for (const sign of side ? [1, -1] : [-1, 1]) {
    if (singleEar && sign !== singleEar) continue;
    const near = !side || sign === -1;
    c.save();
    c.translate(
      side ? (near ? -9 : 5) : sign * (species === 'rabbit' ? 8 : 13),
      -55.5 + (side && !near ? -1.5 : 0),
    );
    c.scale(sign, 1);
    if (species === 'rabbit') {
      c.rotate((side ? (near ? 0.12 : -0.04) : 0.11) + swing * 0.028);
      poly(
        c,
        soft(c, -3, -25, 7, 3, tone(fur, 0.26), inner),
        -4,
        2,
        -4,
        -11,
        -3,
        -20,
        -0.8,
        -26,
        2.2,
        -28,
        5,
        -27,
        6.8,
        -22,
        6.7,
        -13,
        4.1,
        -2,
        2,
        3,
      );
      if (!back && near)
        poly(
          c,
          soft(c, -1, -25, 4, -3, '#e8bdba', pink),
          -0.9,
          -3,
          -1,
          -12,
          0,
          -20,
          1.8,
          -24,
          3.3,
          -23.8,
          4.2,
          -20,
          4,
          -12,
          2,
          -4,
        );
      else stroke(c, tone(fur, 0.3), 0.8, 1, -24, -0.8, -18, -1.6, -11);
    } else if (species === 'dog') {
      c.rotate(0.04 + swing * 0.075);
      poly(
        c,
        soft(c, 0, -3, 9, 19, tone(fur, -0.08), tone(fur, -0.43)),
        -3.4,
        -2,
        1.4,
        -4,
        5,
        -2.9,
        8.8,
        1.5,
        11,
        8.5,
        10.1,
        17,
        7.4,
        21,
        4.7,
        21.5,
        2.1,
        18,
        1.5,
        12,
        -0.4,
        7,
      );
      stroke(c, tone(fur, 0.04), 1.25, 3.1, -0.5, 6, 4.4, 7.6, 10.4, 7.2, 14.1);
    } else if (species === 'cat' || species === 'fox') {
      const fox = species === 'fox';
      c.rotate(fox ? 0.09 : -0.04);
      poly(
        c,
        soft(c, -5, -11, 5, 5, fur, inner),
        -7,
        1,
        -5.1,
        -4.5,
        1.4,
        -10.6,
        fox ? 5.1 : 4.6,
        fox ? -14.5 : -13,
        6.5,
        -12,
        7.4,
        -2.4,
        6.7,
        6.5,
      );
      if (!back && near)
        poly(c, fox ? '#634c50' : pink, -3.5, 0.1, 1.9, -6.4, 4.5, -9.2, 4.8, -2.6, 4, 3.4);
      if (fox) poly(c, '#554448', 2.8, -11.7, 5.1, -14.5, 6.5, -12, 7, -6, 5, -8.5, 4.2, -7.8);
    } else {
      oval(c, 1, -3.3, 6.7, 6.65, soft(c, -3, -9, 5, 3, tone(fur, 0.27), inner));
      if (!back && near) oval(c, 1, -3.2, 3.6, 3.7, tone(fur, -0.29));
    }
    c.restore();
  }
}

// Upright ears emerge through the crown, with the band and forehead remaining in front.
function capEarOpenings(c, p, side, back, swing) {
  if (p.species === 'dog' || !closedCaps.has(p.hat)) return;
  const rabbit = p.species === 'rabbit';
  for (const sign of side ? [-1] : [-1, 1]) {
    const x = side ? (rabbit ? -9.5 : -11.7) : sign * (rabbit ? 9 : 15.1);
    const y =
      (rabbit ? -62.2 : p.species === 'bear' ? -59.7 : -60.9) + (p.hat === 'beret' ? 0.7 : 0);
    const w = rabbit ? 5.2 : 7.2;
    c.save();
    c.beginPath();
    c.moveTo(x - w, -88);
    c.lineTo(x + w, -88);
    c.lineTo(x + w, y - 0.55);
    c.quadraticCurveTo(x, y + 2.1, x - w, y - 0.55);
    c.closePath();
    c.clip();
    animalEars(c, p, side, back, swing, sign);
    c.restore();
  }
}
function muzzle(c, p, side, emotion) {
  const species = p.species,
    cream = tone(p.fur, 0.72),
    nx = side ? (species === 'dog' || species === 'fox' ? 17.2 : 15) : 0;
  const ny = species === 'rabbit' ? -39.8 : -40.1;
  if (species === 'fox') {
    if (side)
      poly(
        c,
        cream,
        -9,
        -40,
        -1,
        -41,
        5,
        -40,
        12,
        -40.5,
        18,
        -43,
        20,
        -42,
        20.6,
        -39,
        15.3,
        -35,
        6,
        -31,
        -4,
        -32,
        -10,
        -35,
      );
    else
      poly(
        c,
        cream,
        -20,
        -43,
        -14,
        -42,
        -9,
        -42.7,
        -5,
        -40.7,
        -0.6,
        -36.2,
        3.2,
        -39.2,
        9,
        -42,
        13,
        -41,
        20,
        -43,
        18,
        -39,
        20,
        -38.8,
        14,
        -35,
        6,
        -31.5,
        0.3,
        -30.7,
        -8,
        -32.3,
        -16,
        -36,
        -19,
        -38.1,
        -16,
        -38.2,
      );
  } else if (species === 'dog' || species === 'bear') {
    oval(
      c,
      side ? 11.6 : 0,
      -38.3,
      side ? 7.7 : species === 'bear' ? 9 : 8.6,
      side ? 4.7 : 5.25,
      soft(c, -4, -43, 5, -34, tone(p.fur, 0.83), tone(p.fur, 0.48)),
    );
  } else {
    for (const s of side ? [1] : [-1, 1])
      oval(c, side ? 11.5 : s * 3.2, -38.1, side ? 6.2 : 5.4, 3.35, cream);
  }
  const noseColor = species === 'rabbit' || species === 'cat' ? '#b47878' : '#4c3940';
  const nw = species === 'dog' ? 3.65 : species === 'bear' ? 3.2 : 2.5;
  poly(
    c,
    noseColor,
    nx - nw,
    ny - 0.8,
    nx - nw * 0.66,
    ny - 2.1,
    nx + nw * 0.5,
    ny - 2.2,
    nx + nw,
    ny - 1,
    nx + nw * 0.65,
    ny + 0.5,
    nx + 0.15,
    ny + 1.5,
    nx - nw * 0.5,
    ny + 0.5,
  );
  oval(c, nx - 0.5, ny - 1.4, 0.7, 0.4, '#f5dfca');
  if (emotion === 'surprise') oval(c, nx - (side ? 2.5 : 0), ny + 4, 0.98, 1.5, '#805552');
  else if (emotion === 'joy' || emotion === 'love') {
    oval(c, nx - (side ? 2.5 : 0), ny + 3.1, 2.45, 1.65, '#805452');
    oval(c, nx - (side ? 2.3 : 0), ny + 3.8, 1.65, 0.95, '#e5a093');
  } else {
    stroke(
      c,
      '#805d59',
      0.8,
      nx + 0.12,
      ny + 1.15,
      nx - 0.2,
      ny + 2.5,
      nx - 1.6,
      ny + 3.45,
      nx - 2.85,
      ny + 3.05,
    );
    if (!side)
      stroke(c, '#805d59', 0.74, nx - 0.2, ny + 2.5, nx + 1.55, ny + 3.45, nx + 2.8, ny + 3.05);
  }
}
function faceMark(c, p, side, back) {
  if (p.marking === 'plain') return;
  const cream = tone(p.fur, 0.68),
    dark = tone(p.fur, -0.31);
  if (p.marking === 'blaze') {
    const x = side ? 8.7 : 0;
    poly(
      c,
      cream,
      x - 1.7,
      -60.1,
      x + 2.4,
      -59.3,
      x + 4.5,
      -54.7,
      x + 2.1,
      -51,
      x + 3,
      -48.2,
      x + 0.55,
      -43.8,
      x - 0.95,
      -47,
      x - 2.6,
      -48.5,
      x - 1.4,
      -52.4,
      x - 3.7,
      -56.7,
    );
    if (back) stroke(c, cream, 1.5, x - 0.2, -44.5, x - 1.2, -40.2);
  } else if (p.marking === 'patch') {
    const x = side ? 6.4 : -8.3,
      y = back ? -48.1 : -45.5;
    poly(
      c,
      dark,
      x - 7,
      y - 4.5,
      x - 4.3,
      y - 8,
      x + 0.7,
      y - 8.5,
      x + 5.1,
      y - 6,
      x + 6.8,
      y - 1.4,
      x + 5,
      y + 3.7,
      x + 1.9,
      y + 5.6,
      x - 3.3,
      y + 6.1,
      x - 7,
      y + 3.4,
    );
  } else {
    const locations = back
      ? [
          [-9, -53],
          [2, -55],
          [10, -49],
          [-3, -47],
          [4, -43],
        ]
      : side
        ? [
            [0, -50],
            [4, -52.7],
            [-2, -39.8],
            [2, -38.1],
            [5, -38.7],
          ]
        : [
            [-4, -52],
            [0, -53.5],
            [3.5, -52],
            [-13, -40.2],
            [-10, -39.2],
            [11, -39.9],
            [13, -41.6],
          ];
    for (const [x, y] of locations) oval(c, x, y, 1.25, 1.15, dark);
  }
}
function animalFace(c, p, side, back, emotion, blink, swing, farBow) {
  const species = p.species,
    fur = p.fur;
  animalEars(c, p, side, back, swing);
  const faceFill = soft(c, -11, -58, 14, -33, tone(fur, 0.22), tone(fur, -0.11));
  const snout = species === 'dog' || species === 'fox' ? 21 : 18;
  const tuft = species === 'fox' || species === 'cat';
  if (side) {
    poly(
      c,
      faceFill,
      -17,
      -50,
      -14,
      -56,
      -8,
      -60,
      1,
      -61.3,
      9,
      -59.1,
      13,
      -55,
      15,
      -49.5,
      15.6,
      -45,
      snout,
      -42.6,
      snout - 0.4,
      -39.6,
      snout - 4.2,
      -36.3,
      10,
      -33.4,
      4,
      -30.7,
      -5,
      -31.4,
      -11,
      -34,
      tuft ? -17 : -14,
      -38,
      -13.7,
      -39.1,
      -18,
      -41,
      -16.6,
      -44.9,
    );
  } else {
    poly(
      c,
      faceFill,
      -18,
      -51.5,
      -14.5,
      -57.5,
      -8,
      -61,
      0,
      -62,
      8,
      -61,
      14.5,
      -57.5,
      18,
      -51.5,
      18.8,
      -45,
      tuft ? 21 : 18.5,
      -42.3,
      17.2,
      -41.2,
      tuft ? 20.8 : 17.8,
      -38.6,
      13.6,
      -34,
      6.2,
      -31.4,
      0,
      -30.5,
      -6.2,
      -31.4,
      -13.6,
      -34,
      tuft ? -20.8 : -17.8,
      -38.6,
      -17.2,
      -41.2,
      tuft ? -21 : -18.5,
      -42.3,
      -18.8,
      -45,
    );
  }
  faceMark(c, p, side, back);
  if (side && species === 'dog') {
    c.save();
    c.translate(-8, -54);
    c.rotate(swing * 0.06);
    poly(
      c,
      soft(c, -6, -1, 5, 15, tone(fur, -0.08), tone(fur, -0.37)),
      -6.5,
      0,
      -3,
      -3,
      1.7,
      -2.1,
      5,
      1.4,
      5.2,
      8.1,
      3.1,
      15,
      0,
      18.6,
      -3.4,
      18,
      -5.8,
      12.8,
      -7,
      6.7,
    );
    stroke(c, tone(fur, 0.1), 0.9, -4.7, 1.6, -2.7, -0.2, -0.4, 0.5);
    c.restore();
  }
  if (back) {
    for (const [x, y] of [
      [-6, -45],
      [1, -42],
      [7, -47],
    ])
      stroke(c, tone(fur, -0.09), 0.66, x - 1.2, y - 1.4, x, y, x + 1.1, y - 0.84);
  } else {
    const cat = species === 'cat',
      fox = species === 'fox';
    if (p.marking === 'plain' && !cat) {
      const origin = side ? 6 : 0;
      if (cat || fox) {
        for (const [x, y, tilt] of [
          [-3.7, -54, 1],
          [0, -56, 0.2],
          [3.6, -54, -1],
        ]) {
          poly(
            c,
            tone(fur, fox ? 0.32 : -0.14),
            origin + x - 0.8,
            y - 1,
            origin + x + 0.85,
            y - 0.8,
            origin + x + tilt,
            y + 2.15,
          );
        }
      } else if (species === 'dog' || species === 'bear') {
        for (const x of side ? [7] : [-8.1, 8.1])
          oval(c, x, -49, 2.1, 0.95, tone(fur, 0.33), x < 0 ? -0.2 : 0.2);
      } else {
        stroke(
          c,
          tone(fur, -0.1),
          0.68,
          origin - 3,
          -54,
          origin,
          -52.3,
          origin + 1.8,
          -54.5,
          origin + 3.7,
          -53.5,
        );
      }
    }
    for (const x of side ? [7.3] : [-8.2, 8.2]) {
      if (blink || ['joy', 'love', 'clap'].includes(emotion)) {
        stroke(c, '#44343d', 1.65, x - 2.1, -44, x - 0.65, -45.3, x + 0.8, -45.5, x + 2.2, -44.15);
      } else {
        if (cat || fox) stroke(c, '#4b3943', 1, x - 2, -44.9, x + 1.3, -46.1, x + 2.9, -46.1);
        oval(c, x, -44, 2.15, emotion === 'surprise' ? 3.6 : 2.8, '#3e3038');
        oval(c, x + 0.2, -42.8, 1.15, 0.8, '#74605a');
        oval(c, x - 0.57, -45, 0.71, 0.83, '#fff3dc');
      }
      oval(c, side ? x - 5.8 : x * 1.5, -40.65, 2.8, 1.35, 'rgba(219,132,120,.46)');
    }
    muzzle(c, p, side, emotion);
    if (cat || species === 'rabbit') {
      for (const s of side ? [-1] : [-1, 1]) {
        const bx = side ? 3.2 : s * 10;
        stroke(
          c,
          tone(fur, -0.46),
          0.64,
          bx,
          -39.6,
          bx + s * 5,
          -40.8,
          bx + s * (cat ? 10 : 7.5),
          -40.7,
        );
        stroke(c, tone(fur, -0.35), 0.6, bx + s * 0.8, -38, bx + s * (cat ? 9.4 : 6.5), -36.7);
      }
    }
    if (p.frames && p.frames !== 'none') {
      const xs = side ? [7.3] : [-8.2, 8.2];
      for (const x of xs) {
        rim2d(c, p, x, -44, 4.7, 4.35, tone(p.trim, -0.62));
      }
      if (side) stroke(c, tone(p.trim, -0.62), 1, -10, -47, -1, -46.5, 3, -45.2);
      else stroke(c, tone(p.trim, -0.62), 1, -3.6, -44.7, 0, -45.2, 3.6, -44.7);
    }
  }
  hat(c, p, side, back, farBow);
  capEarOpenings(c, p, side, back, swing);
}
function animalTail(c, p, side, back, swing) {
  if (!isAnimal(p.species)) return;
  c.save();
  c.translate(back ? 2 : side ? -8 : 8, -13);
  if (side) c.scale(-1, 1);
  c.rotate(swing * 0.075);
  const fur = p.fur,
    shade = tone(fur, -0.16);
  if (p.species === 'rabbit') {
    oval(c, back ? 0 : 2, -0.8, 4.7, 4.65, soft(c, -2, -5, 4, 4, tone(fur, 0.83), tone(fur, 0.18)));
  } else if (p.species === 'bear') {
    oval(c, back ? 0 : 2, -1.2, 3.6, 3.4, soft(c, -2, -4, 3, 1, tone(fur, 0.24), shade));
  } else if (p.species === 'cat') {
    c.beginPath();
    c.moveTo(0, 2.2);
    c.bezierCurveTo(8, 7, 15, 4, 17, -4);
    c.bezierCurveTo(18, -10, 21, -12, 21.1, -8.2);
    c.strokeStyle = tone(fur, -0.18);
    c.lineWidth = 4.9;
    c.lineCap = 'round';
    c.stroke();
    c.beginPath();
    c.moveTo(0, 1);
    c.bezierCurveTo(8, 6, 14.1, 2.8, 15.5, -4.4);
    c.bezierCurveTo(17, -10.1, 19.6, -11.6, 21.1, -9.4);
    c.strokeStyle = tone(fur, 0.17);
    c.lineWidth = 3.2;
    c.stroke();
  } else if (p.species === 'fox') {
    poly(
      c,
      soft(c, 1, 0, 15, -15, tone(fur, -0.21), tone(fur, 0.17)),
      -1,
      2,
      4,
      -2,
      8,
      -9,
      15,
      -14,
      23,
      -15.3,
      26.5,
      -18,
      26,
      -11.8,
      23,
      -7.2,
      17,
      -2,
      9,
      1.5,
      2,
      3.5,
    );
    poly(
      c,
      tone(fur, 0.77),
      16,
      -14,
      23,
      -15.3,
      26.5,
      -18,
      26,
      -11.8,
      22,
      -6.6,
      20.1,
      -9.3,
      17.5,
      -8.4,
      18.7,
      -11.5,
      15.4,
      -10.9,
    );
  } else {
    poly(
      c,
      soft(c, 2, 3, 15, -12, shade, tone(fur, 0.2)),
      -1,
      2,
      4,
      0.3,
      8,
      -2.3,
      11,
      -7.4,
      11.2,
      -13.7,
      13.5,
      -15.1,
      16.1,
      -12.1,
      16.4,
      -7,
      14.4,
      -2.1,
      10,
      1.1,
      4.7,
      3.4,
      0.8,
      3.8,
    );
    poly(
      c,
      tone(fur, 0.63),
      11.2,
      -13.7,
      13.5,
      -15.1,
      16.1,
      -12.1,
      16.4,
      -8.2,
      14.5,
      -9.2,
      13.4,
      -7.9,
      11.5,
      -9.3,
    );
  }
  c.restore();
}
function frames(direction, step, time, emotion, p) {
  const gait = step ? 1 + Math.floor(((((step % TAU) + TAU) % TAU) / TAU) * 12) : 0;
  const mood = emotion ? Math.floor(time * 7) % 8 : 0;
  const blink = p.eyes === 'happy' || (!emotion && time % 5.4 > 5.18 && time % 5.4 < 5.34);
  return { direction, gait, mood, blink };
}
function body(c, p, dir, gait, emotion, beat, blink, seated) {
  const side = dir === 'left' || dir === 'right',
    back = dir === 'back',
    angle = gait ? ((gait - 0.5) * TAU) / 12 : 0;
  const wave = Math.sin((beat * TAU) / 8),
    joy = emotion === 'joy' ? Math.max(0, wave) * 3.6 : 0;
  c.save();
  if (dir === 'left') c.scale(-1, 1);
  if (seated) c.translate(0, 3.3);
  c.translate(0, -joy);
  for (const depth of [-1, 1]) footwear(c, p, side, depth, seated ? 0 : angle, seated, back);
  const bob = gait
    ? -Math.abs(Math.sin(angle)) *
      (p.species === 'rabbit' ? 2.85 : p.species === 'bear' ? 1.1 : 1.5)
    : 0;
  c.translate(gait && !side ? Math.sin(angle) * 0.95 : 0, bob + (seated ? 3.1 : 0));
  const swing = Math.sin(angle);
  if (!back) animalTail(c, p, side, false, swing + (emotion === 'joy' ? wave * 2 : 0));
  const armAngle = (hand) => {
    if (emotion === 'hello' && hand === 1) return -2.48 + wave * 0.34;
    if (emotion === 'joy') return -hand * (2.16 + wave * 0.18);
    if (emotion === 'clap') return hand * (0.91 + wave * 0.31);
    if (emotion === 'love') return hand * 0.78;
    if (emotion === 'surprise') return -hand * 1.39;
    return side ? hand * swing * 0.78 - 0.04 : -hand * 0.22 + swing * 0.28;
  };
  sleeve(c, p, side ? -2 : -9, -28, armAngle(-1), true);
  outerwear(c, p, side, back);
  sleeve(c, p, side ? -1 : 9, -28, armAngle(1), false);
  if (!side && ['love', 'clap'].includes(emotion)) sleeve(c, p, -9, -28, armAngle(-1));
  neck(c, p, side, back);
  if (back) animalTail(c, p, false, true, swing);
  c.save();
  c.translate(0, -(emotion === 'surprise' ? 1.1 : 0));
  c.rotate(gait ? Math.sin(angle) * 0.017 : 0);
  if (p.species === 'robot') robotHead(c, p, side, back, emotion, blink, dir === 'left');
  else if (isPerson(p.species)) head(c, p, side, back, emotion, blink, dir === 'left');
  else animalFace(c, p, side, back, emotion, blink, swing, dir === 'left');
  c.restore();
  if (emotion === 'love') {
    heart(c, 18 + wave, -63 + wave * 1.7, 1.14, '#ed8d9c');
    heart(c, 24, -68 - wave, 0.61, '#ffc3c5');
  }
  if (emotion === 'joy') {
    spark(c, -23, -57 + wave * 2.4, 2.75, '#ffe086');
    spark(c, 21, -63 - wave * 2, 2, '#fff0af');
  }
  if (emotion === 'clap') {
    for (const s of [-1, 1]) stroke(c, '#f9d98f', 1.5, s * 2, -23.4, s * 4.9, -26 - wave * 1.2);
  }
  if (emotion === 'surprise') {
    stroke(c, '#ffe3a0', 1.85, 22, -65, 24, -72);
    oval(c, 21.5, -62.4, 1.05, 1.25, '#ffe3a0');
  }
  if (emotion === 'hello') {
    for (let i = 0; i < 2; i++) stroke(c, '#ffdeb1', 1.05, 19 + i * 2, -34, 22 + i * 2, -37 - wave);
  }
  c.restore();
}
function shade(c, x, y, scale) {
  c.save();
  c.translate(x, y + 0.3 * scale);
  c.scale(scale, scale);
  oval(c, 0, 0.4, 14.3, 3.65, 'rgba(40,28,54,.12)');
  oval(c, 0, 0.2, 10.8, 2.6, 'rgba(40,28,54,.15)');
  c.restore();
}
export function drawAvatar(ctx, profile, x, feet, scale, pose = {}) {
  if (!ctx || !(scale > 0)) return;
  const p = normalizeLook(profile),
    direction = pose.direction || 'front';
  const emotion = EMOTIONS.find((e) => e.text === pose.emotion || e.id === pose.emotion)?.id || '';
  const { gait, mood, blink } = frames(direction, pose.step || 0, pose.time || 0, emotion, p);
  const seated = !!pose.seated;
  if (pose.shadow !== false) shade(ctx, x, feet, scale);
  if (pose.detail || typeof document === 'undefined') {
    ctx.save();
    ctx.translate(x, feet);
    ctx.scale(scale, scale);
    body(ctx, p, direction, gait, emotion, mood, blink, seated);
    ctx.restore();
    return;
  }
  const key =
    Object.values(p).join(':') + '|' + [direction, gait, mood, emotion, blink, seated].join(':');
  let sprite = cache.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = 146;
    sprite.height = 196;
    const c = sprite.getContext('2d');
    c.translate(73, 180);
    c.scale(2, 2);
    body(c, p, direction, gait, emotion, mood, blink, seated);
    if (cache.size >= 220) cache.delete(cache.keys().next().value);
    cache.set(key, sprite);
  }
  ctx.drawImage(sprite, x - 36.5 * scale, feet - 90 * scale, 73 * scale, 98 * scale);
}
export function drawPortrait(canvas, profile = {}) {
  if (!canvas) return;
  const w = canvas.clientWidth || canvas.width || 64,
    h = canvas.clientHeight || canvas.height || w;
  const dpr = Math.min(globalThis.devicePixelRatio || globalThis.window?.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const rabbit = profile.species === 'rabbit';
  const span = rabbit ? 62 : 53,
    top = rabbit ? 87 : 78;
  // Leave horizontal room for the sideward Santa pom-pom and vertical room for the antlers.
  const s = Math.min(w / 56, h / span);
  drawAvatar(ctx, profile, w / 2, (h - span * s) / 2 + top * s, s, { detail: true, shadow: false });
}
