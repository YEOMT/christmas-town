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
  drawScenery,
} from './party-paint.js';

export const SAFE_COVER = [
  [16, 21],
  [38, 44],
  [61, 66],
  [83, 89],
];
const LENGTH = 108;
const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export function createSneakModel(seed = 1) {
  const random = rng(seed);
  let duration = 1.9 + random(),
    age = 0,
    retreat = null,
    safeTime = 0,
    nextFoot = 0.2;
  const m = {
    time: 0,
    x: 0,
    length: LENGTH,
    phase: 'away',
    watch: 0,
    held: false,
    covered: false,
    caught: 0,
    steps: 0,
    finished: false,
    events: [],
    setHeld(v) {
      m.held = Boolean(v);
    },
    step,
  };
  function change(phase) {
    m.phase = phase;
    age = 0;
    duration = {
      away: 1.4 + random() * 1.95,
      prepare: 0.59 + random() * 0.26,
      look: 1.02 + random() * 1.45,
      feint: 0.45 + random() * 0.22,
      return: 0.38 + random() * 0.24,
    }[phase];
    if (phase === 'prepare' || phase === 'feint' || phase === 'look')
      m.events.push({ kind: phase });
  }
  function guard(dt) {
    age += dt;
    const t = age / duration;
    m.watch =
      m.phase === 'away'
        ? 0.035 + Math.sin(m.time * 2) * 0.026
        : m.phase === 'prepare'
          ? mix(0.07, 0.64, smooth(t))
          : m.phase === 'look'
            ? mix(0.64, 1, smooth(t * 4))
            : m.phase === 'return'
              ? mix(1, 0.06, smooth(t))
              : mix(0.64, 0.06, smooth(t));
    if (age >= duration) {
      if (m.phase === 'away') change('prepare');
      else if (m.phase === 'prepare') change(random() < 0.31 ? 'feint' : 'look');
      else if (m.phase === 'look') change('return');
      else change('away');
    }
  }
  function advance(dt) {
    m.time += dt;
    guard(dt);
    safeTime = Math.max(0, safeTime - dt);
    if (retreat) {
      retreat.t += dt;
      m.x = mix(retreat.start, retreat.end, smooth(retreat.t / 0.66));
      if (retreat.t >= 0.66) retreat = null;
    } else if (m.held) {
      const covered = SAFE_COVER.some(([a, b]) => m.x >= a && m.x <= b);
      if (!covered && m.phase === 'look' && m.watch > 0.8 && safeTime === 0) {
        m.caught++;
        const previousCover = SAFE_COVER.filter(([a, b]) => b < m.x).at(-1);
        const checkpoint = previousCover ? previousCover[1] - 0.75 : 0;
        retreat = { start: m.x, end: Math.max(checkpoint, m.x - 4.6, 0), t: 0 };
        safeTime = 1.08;
        m.events.push({ kind: 'caught' });
      } else {
        m.x = Math.min(LENGTH, m.x + 6.8 * dt);
        m.steps += 6.8 * dt;
        nextFoot -= dt;
        if (nextFoot <= 0) {
          m.events.push({ kind: 'foot' });
          nextFoot = 0.38;
        }
      }
    }
    m.covered = SAFE_COVER.some(([a, b]) => m.x >= a && m.x <= b);
    m.retreat = Boolean(retreat);
    if (m.x >= LENGTH) {
      m.held = false;
      m.finished = true;
    }
  }
  function step(delta) {
    let remain = clamp(delta, 0, 0.25);
    while (remain > 1e-8 && !m.finished) {
      const dt = Math.min(1 / 60, remain);
      advance(dt);
      remain -= dt;
    }
  }
  return m;
}
function palm(g, x, y, s, t, color = '#47796f') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const sway = Math.sin(t * 1.1 + x) * 2.1;
  g.beginPath();
  g.moveTo(-4, 0);
  g.bezierCurveTo(-6, -19, 2, -43, 7 + sway, -61);
  g.lineTo(12 + sway, -59);
  g.bezierCurveTo(5, -40, 2, -13, 3, 0);
  g.fillStyle = '#806d69';
  g.fill();
  for (let j = 0; j < 5; j++)
    line(
      g,
      [
        [j * 0.85 - 2, -9 - j * 8],
        [j * 0.85 + 3, -11 - j * 8],
      ],
      '#ad947b',
      1.5,
    );
  g.translate(8 + sway, -60);
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.15 + (i * Math.PI * 2) / 8,
      len = 28 + (i % 3) * 5;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(12, -10, len - 5, -6, len, 6);
    g.quadraticCurveTo(len - 10, -1, len - 10, 4);
    g.lineTo(len - 14, 0);
    g.lineTo(len - 17, 3);
    g.quadraticCurveTo(6, -2, 0, 0);
    g.fillStyle = shade(color, 0.87 + (i % 3) * 0.13);
    g.fill();
    g.restore();
  }
  g.restore();
}
function town(g, x, y, s, phase) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let i = 0; i < 9; i++) {
    const xx = i * 17,
      top = -17 - ((i * 17) % 27);
    rect(g, xx, top, 21, -top, 0, i % 2 ? '#746e80' : '#817782');
    polygon(
      g,
      [
        [xx + 21, top],
        [xx + 27, top - 2],
        [xx + 27, -3],
        [xx + 21, 0],
      ],
      '#665f72',
    );
    if (i % 3 === 0) {
      g.beginPath();
      g.arc(xx + 10, top, 10, Math.PI, 2 * Math.PI);
      g.fillStyle = '#ad9293';
      g.fill();
    } else rect(g, xx - 1, top - 2, 23, 3, 0, '#ac9290');
    rect(g, xx + 7, top + 7, 4, 6, 1, i % 3 ? '#d6b891' : '#f4cd87');
  }
  if (phase > 0) palm(g, 143, 4, 0.75, phase, '#537574');
  g.restore();
}
function arch(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (const [xx, col] of [
    [-33, '#b89a8a'],
    [22, '#a98c86'],
  ]) {
    rect(g, xx, -61, 16, 61, 0, col);
    polygon(
      g,
      [
        [xx + 16, -61],
        [xx + 24, -65],
        [xx + 24, -6],
        [xx + 16, 0],
      ],
      shade(col, 0.82),
    );
    for (let i = 0; i < 3; i++) {
      rect(g, xx + i * 6, -69, 4, 10, 0, shade(col, 1.1));
    }
    rect(g, xx + 5, -50, 4, 11, 1, '#776977');
  }
  g.beginPath();
  g.moveTo(-18, 0);
  g.lineTo(-18, -53);
  g.lineTo(24, -53);
  g.lineTo(24, 0);
  g.lineTo(16, 0);
  g.lineTo(16, -22);
  g.bezierCurveTo(11, -45, -5, -44, -10, -22);
  g.lineTo(-10, 0);
  g.closePath();
  g.fillStyle = '#ad9284';
  g.fill();
  for (const [xx, yy] of [
    [-30, -21],
    [26, -26],
    [1, -48],
    [-12, -42],
  ])
    line(
      g,
      [
        [xx, yy],
        [xx + 7, yy],
      ],
      '#8f7b77',
      1.6,
    );
  g.restore();
}
function background(g, m) {
  const t = m.time,
    cam = m.x,
    zone = Math.min(2, Math.floor(cam / 38));
  if (drawScenery(g, 'escape', -20 - cam * 0.62, -9, 912, 442)) {
    // The family leaves the village by passing stonework, olive groves and the river in separate layers.
    for (let i = 0; i < 11; i++) {
      const sx = ((i * 159 - cam * 5.4 + 1900) % 1900) - 120;
      if (sx < 0 || sx > 800) continue;
      if (i % 3 === 0) {
        g.save();
        g.globalAlpha = 0.76;
        arch(g, sx, 282, 0.44);
        g.restore();
      } else if (zone === 2 && i % 3 === 1) {
        g.save();
        g.globalAlpha = 0.69;
        palm(g, sx, 275, 0.6, t, '#537583');
        g.restore();
      }
    }
    for (let i = 0; i < 18; i++) {
      const sx = (i * 149 + Math.sin(t * 0.38 + i) * 6) % 800,
        sy = 250 + ((i * 31) % 70) + Math.cos(t * 0.45 + i) * 4;
      ellipse(g, sx, sy, i % 4 === 0 ? 1.7 : 1, 0.8, '#ffdeb375');
    }
    return;
  }
  const colors = [
    ['#23334e', '#576983', '#b59897'],
    ['#283c58', '#6b778e', '#c7a792'],
    ['#233d56', '#567988', '#a5b3a4'],
  ][zone];
  g.fillStyle = grad(g, 0, 0, 0, 290, colors);
  g.fillRect(0, 0, 800, 420);
  for (let i = 0; i < 85; i++) {
    const x = (((i * 137 + 17 - cam * 0.32) % 815) + 815) % 815,
      y = 8 + ((i * 79) % 173);
    g.globalAlpha = 0.55 + 0.19 * Math.sin(i + t);
    star(g, x, y, i % 9 ? 1.25 : 3, '#fff1c2');
  }
  g.globalAlpha = 1;
  const moonX = 216 - cam * 0.36;
  glow(g, moonX, 74, 79, '#f9ce922c', '#f3bc8000');
  ellipse(g, moonX, 74, 23, 23, '#e9d2a1');
  ellipse(g, moonX + 8, 67, 20, 20, '#4e617c');
  star(g, 616, 63, 5, '#f2d9a6');
  for (let j = 0; j < 3; j++) {
    const pts = [[-10, 285]],
      ox = (cam * (j + 1) * 0.7) % 80;
    for (let i = -1; i <= 12; i++) {
      const x = i * 79 - ox,
        y = 178 + j * 21 + Math.sin(i * 1.61 + j * 0.6) * 17 + Math.cos(i * 0.8 + 0.6) * 8;
      pts.push([x, y]);
    }
    pts.push([810, 285]);
    polygon(g, pts, ['#68788a', '#858a94', '#a49c9a'][j]);
  }
  for (let i = -1; i < 5; i++) {
    const x = i * 246 - ((cam * 1.3) % 246),
      y = 218 + (i % 2) * 9;
    if (i % 2 === 0) town(g, x, y, 0.75, zone);
    else palm(g, x + 65, y, 0.84, t, '#687f7c');
  }
  polygon(
    g,
    [
      [-10, 254],
      [98, 231],
      [193, 240],
      [275, 222],
      [371, 238],
      [521, 223],
      [691, 246],
      [810, 231],
      [810, 420],
      [-10, 420],
    ],
    grad(
      g,
      0,
      214,
      0,
      420,
      zone === 2 ? ['#9ea29a', '#a6a99a', '#789591'] : ['#b9a49a', '#b49b8e', '#9c8787'],
    ),
  );
  if (zone === 2) {
    g.fillStyle = grad(g, 0, 230, 0, 287, ['#7eaaa9', '#adc3b8']);
    g.beginPath();
    g.moveTo(-10, 249);
    g.bezierCurveTo(300, 205, 480, 280, 810, 231);
    g.lineTo(810, 251);
    g.bezierCurveTo(470, 297, 220, 245, -10, 282);
    g.fill();
  }
  for (let i = -1; i < 5; i++) {
    const x = i * 220 - ((cam * 3.4) % 220);
    if ((i + zone) % 3 === 0) arch(g, x + 102, 249, 0.8);
    else palm(g, x + 68, 251, 0.76, t, '#708983');
  }
  const earth = grad(
    g,
    0,
    260,
    0,
    413,
    zone === 2 ? ['#adac98', '#d0c3a6', '#8f998d'] : ['#c1a999', '#dbc4a9', '#b69c8f'],
  );
  polygon(
    g,
    [
      [-10, 286],
      [130, 269],
      [277, 282],
      [438, 273],
      [628, 282],
      [810, 266],
      [810, 420],
      [-10, 420],
    ],
    earth,
  );
  g.strokeStyle = '#e5cfad';
  g.lineWidth = 35;
  g.beginPath();
  g.moveTo(-20, 354);
  g.bezierCurveTo(161, 336, 390, 365, 827, 323);
  g.stroke();
  for (let i = 0; i < 90; i++) {
    const x = (((i * 127 - cam * 9.8) % 825) + 825) % 825,
      y = 290 + ((i * 43) % 118);
    ellipse(g, x, y, 1.1 + (i % 4), 0.6 + (i % 2) * 0.3, i % 4 ? '#ac93856c' : '#eee0bf8a');
  }
}
function donkey(g, x, y, walk) {
  g.save();
  g.translate(x, y);
  const bob = Math.sin(walk * 2) * 1.6;
  ellipse(g, -1, 2, 32, 6, '#75687663');
  for (const j of [-1, 1]) {
    const k = Math.sin(walk + (j + 1) * 1.6) * 6;
    line(
      g,
      [
        [j * 12, -23],
        [j * 13 + k * 0.65, -10],
        [j * 13 + k, 0],
      ],
      j < 0 ? '#8d7f86' : '#a08b88',
      5,
    );
    line(
      g,
      [
        [j * 13 + k - 2, 0],
        [j * 13 + k + 3, 0],
      ],
      '#5e5868',
      4,
    );
  }
  g.translate(0, bob);
  line(
    g,
    [
      [-23, -26],
      [-31, -23],
      [-32, -12],
      [-35, -8],
    ],
    '#7e737c',
    3,
  );
  ellipse(g, -34, -8, 3, 5, '#625e6d', 0.45);
  ellipse(g, -1, -24, 23, 13, grad(g, 0, -39, 0, -12, ['#b3a29d', '#a29395', '#897f8a']));
  polygon(
    g,
    [
      [12, -26],
      [17, -43],
      [27, -45],
      [30, -34],
      [23, -23],
    ],
    '#ae9b96',
  );
  ellipse(g, 25, -44, 12, 8, '#b3a099', 0.15);
  ellipse(g, 33, -41, 7, 5, '#cbb8a7');
  ellipse(g, 20, -55, 3, 11, '#998894', -0.36);
  ellipse(g, 25, -55, 3.2, 11, '#a6979f', 0.18);
  ellipse(g, 28, -45, 1.6, 1.8, '#473f4c');
  line(
    g,
    [
      [18, -45],
      [32, -38],
      [35, -42],
    ],
    '#9c745d',
    1.8,
  );
  polygon(
    g,
    [
      [-17, -36],
      [9, -35],
      [14, -19],
      [-10, -17],
    ],
    '#9c646e',
  );
  line(
    g,
    [
      [-11, -31],
      [8, -30],
    ],
    '#e1b97f',
    3,
  );
  g.restore();
}
function traveller(g, x, y, s, palette, walk, baby = false) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const bob = Math.sin(walk * 2) * 1.25;
  if (!baby) {
    for (const j of [-1, 1]) {
      const k = j * Math.sin(walk) * 4;
      line(
        g,
        [
          [j * 4, -11],
          [j * 4 + k, -1],
          [j * 4 + k + 3, 0],
        ],
        '#6a5964',
        4,
      );
    }
  }
  g.translate(0, bob);
  g.beginPath();
  g.moveTo(-9, -27);
  g.quadraticCurveTo(-7, -34, 3, -30);
  g.quadraticCurveTo(10, -27, 12, -5);
  g.quadraticCurveTo(2, 0, -11, -4);
  g.closePath();
  g.fillStyle = grad(g, -12, 0, 12, 0, [shade(palette, 0.75), palette, shade(palette, 1.12)]);
  g.fill();
  polygon(
    g,
    [
      [-8, -25],
      [-4, -29],
      [0, -8],
      [-10, -5],
    ],
    shade(palette, 0.81),
  );
  ellipse(g, 2, -34, 8, 8.5, '#d6aa8c');
  g.beginPath();
  g.moveTo(-10, -24);
  g.quadraticCurveTo(-13, -46, -1, -46);
  g.quadraticCurveTo(9, -46, 12, -35);
  g.lineTo(5, -36);
  g.lineTo(1, -40);
  g.lineTo(-2, -26);
  g.lineTo(-8, -19);
  g.closePath();
  g.fillStyle = baby ? '#98aebc' : '#d7c29e';
  g.fill();
  ellipse(g, 7, -34, 1, 1.3, '#594649');
  line(
    g,
    [
      [0, -24],
      [6, -17],
      [11, -20],
    ],
    shade(palette, 1.13),
    5,
  );
  if (baby) {
    ellipse(g, 9, -18, 7, 12, '#eee4c7', -0.55);
    ellipse(g, 13, -23, 4.2, 4.2, '#e2b69a');
    line(
      g,
      [
        [7, -16],
        [12, -13],
      ],
      '#c7bba4',
      1.25,
    );
  } else
    line(
      g,
      [
        [12, 0],
        [15, -33],
        [18, -37],
        [20, -35],
      ],
      '#977857',
      2.2,
    );
  g.restore();
}
function guardFigure(g, x, y, m) {
  const f = m.watch,
    t = m.time,
    look = Math.max(0, (f - 0.13) / 0.87),
    sway = Math.sin(t * 2.3) * 1.1;
  g.save();
  g.translate(x, y);
  g.scale(1.19, 1.19);
  const faceX = mix(4, -3, look),
    torchX = mix(33, -25, smooth(f));
  const lightX = torchX,
    lightY = -68 + sway;
  // The lantern, face and shoulders pivot independently. A held stare is visible without a signal colour.
  const beam = g.createLinearGradient(lightX, lightY, lightX + (1 - 2 * f) * 160, lightY + 93);
  beam.addColorStop(0, '#f7d18062');
  beam.addColorStop(1, '#fae5a000');
  polygon(
    g,
    [
      [lightX, lightY],
      [lightX + (1 - 2 * f) * 188 - 44, lightY + 106],
      [lightX + (1 - 2 * f) * 170 + 38, lightY + 104],
    ],
    beam,
  );
  ellipse(g, 0, 2, 19, 5, '#665c714a');
  line(
    g,
    [
      [-7, -17],
      [-8, -2],
      [-13, 0],
    ],
    '#5d5a67',
    5,
  );
  line(
    g,
    [
      [6, -16],
      [8, -2],
      [13, -2],
    ],
    '#685c68',
    5,
  );
  polygon(
    g,
    [
      [-12, -50],
      [3, -53],
      [14, -44],
      [17, -11],
      [-15, -11],
    ],
    '#8e646d',
  );
  polygon(
    g,
    [
      [5, -50],
      [15, -45],
      [20, -16],
      [11, -11],
      [7, -26],
    ],
    '#af7a7c',
  );
  rect(g, -12, -29, 27, 5, 1, '#65535d');
  rect(g, -1, -29, 6, 5, 1, '#dcba7d');
  g.save();
  g.translate(faceX, -59 + sway * 0.3);
  ellipse(g, 0, 0, 12, 13, '#dcaf8e');
  ellipse(g, 8 * (1 - 2 * f), 3, 5, 4, '#d8aa8b');
  if (f > 0.29) {
    ellipse(g, -4, 0, 1.4, 2, '#57444b');
    if (f > 0.59) ellipse(g, 3, 0, 1.4, 2, '#57444b');
  }
  g.beginPath();
  g.moveTo(-15, -2);
  g.bezierCurveTo(-15, -24, 8, -24, 15, -5);
  g.lineTo(15, -2);
  g.lineTo(5, -5);
  g.lineTo(-7, -5);
  g.lineTo(-12, 6);
  g.closePath();
  g.fillStyle = grad(g, -12, -18, 12, 2, ['#687486', '#acaca9', '#7b858e']);
  g.fill();
  line(
    g,
    [
      [-12, -4],
      [-2, -7],
      [12, -5],
    ],
    '#d2b482',
    2,
  );
  g.beginPath();
  g.moveTo(-3, -17);
  g.bezierCurveTo(-10, -34, 6, -38, 14, -31);
  g.bezierCurveTo(3, -30, 1, -20, 3, -16);
  g.fillStyle = '#b77974';
  g.fill();
  g.restore();
  line(
    g,
    [
      [7, -43],
      [torchX * 0.57, -34 + sway],
      [torchX, -48 + sway],
    ],
    '#af7d79',
    8,
  );
  ellipse(g, torchX, -48 + sway, 4, 4, '#d8ab8d');
  line(
    g,
    [
      [torchX, -45 + sway],
      [torchX, -62 + sway],
    ],
    '#856856',
    3.7,
  );
  glow(g, lightX, lightY, 29 + Math.sin(t * 12) * 2, '#ffd69079', '#f9ca7000');
  polygon(
    g,
    [
      [lightX - 5, lightY + 5],
      [lightX - 7, lightY - 4],
      [lightX, lightY - 12],
      [lightX + 6, lightY - 3],
      [lightX + 4, lightY + 6],
    ],
    '#d89c6b',
  );
  ellipse(g, lightX, lightY, 3, 6, '#ffe9aa');
  g.restore();
}
function coverArt(g, x, y, s, which) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (which % 2 === 0) {
    for (const [xx, yy, w, h] of [
      [-24, 0, 34, 25],
      [4, 0, 34, 31],
      [-6, -23, 27, 20],
    ]) {
      rect(g, xx, yy - h, w, h, 2, '#ac8971', '#907360', 1.3);
      polygon(
        g,
        [
          [xx + w, yy],
          [xx + w + 6, yy - 3],
          [xx + w + 6, yy - h - 4],
          [xx + w, yy - h],
        ],
        '#8c7265',
      );
      line(
        g,
        [
          [xx + 3, yy - 2],
          [xx + w - 5, yy - h + 4],
        ],
        '#c7a083',
        3,
      );
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const xx = -34 + i * 6,
        dy = (i * 7) % 17;
      line(
        g,
        [
          [xx, 0],
          [xx + 3 * Math.sin(i), -23 - dy],
        ],
        '#7c836e',
        2,
      );
      ellipse(g, xx - 2, -19 - dy, 4, 9, '#96a18b', -0.5);
      ellipse(g, xx + 3, -26 - dy, 3, 8, '#a5ac8e', 0.5);
    }
  }
  g.restore();
}
export function drawSneak(g, m) {
  background(g, m);
  const cam = m.x,
    t = m.time,
    walk = m.steps * 0.65;
  // A row of lookout posts passes in parallax. The nearest guard stays readable above the route.
  const gx = 581 + Math.sin(cam * 0.053) * 32,
    gy = 294;
  ellipse(g, gx - 2, gy + 35, 57, 7, '#655d6d55');
  polygon(
    g,
    [
      [gx - 39, gy + 4],
      [gx + 32, gy + 3],
      [gx + 33, gy + 30],
      [gx + 10, gy + 37],
      [gx - 38, gy + 33],
    ],
    grad(g, gx - 32, gy, gx + 32, gy + 36, ['#ae938b', '#847b80']),
  );
  for (const [xx, yy] of [
    [-30, 18],
    [-9, 29],
    [14, 20],
  ])
    line(
      g,
      [
        [gx + xx, gy + yy],
        [gx + xx + 11, gy + yy - 1],
      ],
      '#b6a192',
      1.2,
    );
  polygon(
    g,
    [
      [gx - 48, gy + 15],
      [gx + 7, gy + 2],
      [gx + 45, gy + 6],
      [gx + 33, gy + 19],
      [gx - 39, gy + 27],
    ],
    '#9c8784',
  );
  polygon(
    g,
    [
      [gx - 41, gy + 6],
      [gx - 38, gy - 1],
      [gx + 2, gy - 8],
      [gx + 34, gy - 5],
      [gx + 42, gy + 5],
      [gx - 1, gy + 13],
    ],
    '#c3ac9b',
  );
  guardFigure(g, gx, gy - 3, m);
  const sign =
    m.phase === 'prepare'
      ? '고개를 돌려요'
      : m.phase === 'look'
        ? '이쪽을 봐요'
        : m.phase === 'feint'
          ? '다시 고개를 돌려요'
          : m.phase === 'return'
            ? '시선을 거둬요'
            : '저쪽을 봐요';
  rect(g, gx - 61, gy - 132, 122, 23, 11, '#344653d4', '#c6b38f', 1);
  text(g, sign, gx, gy - 120, 13, '#fff1cd');
  const px = 235,
    py = 345,
    bob = m.held && !m.retreat ? Math.sin(walk * 2) : 0;
  for (let i = 0; i < 6; i++) {
    const dx = (m.steps * 11 + i * 15) % 91;
    ellipse(g, px - 25 - dx, py + 4 + (i % 2) * 2, 3.6, 1.5, '#ab8f7f85', -0.23);
  }
  g.save();
  g.translate(px, py);
  g.scale(1.2, 1.2);
  donkey(g, -4, 0, walk);
  traveller(g, -9, -28 + bob, 0.93, '#8394a8', 0, true);
  traveller(g, 44, 1, 1.1, '#9d8084', walk);
  g.restore();
  for (let i = 0; i < SAFE_COVER.length; i++) {
    const [a, b] = SAFE_COVER[i],
      x = px + ((a + b) / 2 - cam) * 10.6;
    if (x < -78 || x > 879) continue;
    coverArt(g, x, py + 11, 1, i);
    const w = (b - a) * 10.6;
    line(
      g,
      [
        [x - w / 2, py + 17],
        [x + w / 2, py + 17],
      ],
      '#769484',
      2.5,
    );
    if (m.covered && cam >= a && cam <= b) {
      rect(g, px - 45, py - 94, 92, 22, 11, '#3d665bd9', '#c8dab3');
      text(g, '엄폐물 뒤', px, py - 83, 13, '#e9f3d6');
    }
  }
  const goal = px + (m.length - cam) * 10.6;
  if (goal < 860) {
    arch(g, goal - 1, py + 4, 1.12);
    rect(g, goal - 48, py - 103, 96, 24, 6, '#5a766f', '#e0c798');
    text(g, '이집트', goal, py - 91, 15);
  }
  rect(g, 38, 369, 724, 34, 14, '#384753e4', '#c8b18b');
  const left = 166,
    width = 450;
  text(g, '베들레헴', 100, 386, 15, '#f5dfb3');
  text(g, '이집트', 690, 386, 15, '#f5dfb3');
  line(
    g,
    [
      [left, 386],
      [left + width, 386],
    ],
    '#7e8986',
    4,
  );
  for (const [a, b] of SAFE_COVER)
    line(
      g,
      [
        [left + (a / LENGTH) * width, 386],
        [left + (b / LENGTH) * width, 386],
      ],
      '#9fba9f',
      7,
    );
  line(
    g,
    [
      [left, 386],
      [left + (width * cam) / LENGTH, 386],
    ],
    '#e4bd79',
    3,
  );
  star(g, left + (width * cam) / LENGTH, 386, 8, '#ffdfa0', 5);
}
export function sneakStation(ui) {
  const m = createSneakModel(ui.ctx.seed);
  let finished = false,
    lastMetre = -1;
  const b = ui.button('누르고 달리기', () => {}, 'party-primary party-run'),
    help = ui.ctx.element('span', 'party-help', '손을 떼면 즉시 정지 · 스페이스 길게');
  ui.footer.append(b, help);
  const heldPointers = new Set();
  let key = false;
  function updateHold() {
    m.setHeld(key || heldPointers.size > 0);
    b.setAttribute('aria-pressed', String(m.held));
    b.textContent = m.held ? '달리는 중 · 떼면 정지' : '누르고 달리기';
  }
  for (const target of [b, ui.canvas]) {
    ui.listen(target, 'pointerdown', (e) => {
      e.preventDefault();
      target.setPointerCapture?.(e.pointerId);
      heldPointers.add(e.pointerId);
      updateHold();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      ui.listen(target, type, (e) => {
        heldPointers.delete(e.pointerId);
        updateHold();
      });
  }
  ui.listen(
    window,
    'keydown',
    (e) => {
      if (e.code === 'Space' && !e.target?.closest?.('input,textarea,select')) {
        e.preventDefault();
        key = true;
        updateHold();
      }
    },
    true,
  );
  ui.listen(
    window,
    'keyup',
    (e) => {
      if (e.code === 'Space') {
        key = false;
        updateHold();
      }
    },
    true,
  );
  const stop = () => {
    key = false;
    heldPointers.clear();
    updateHold();
  };
  ui.listen(window, 'blur', stop);
  ui.listen(document, 'visibilitychange', stop);
  function update(dt) {
    if (finished) return;
    m.step(dt);
    for (const e of m.events.splice(0)) {
      if (e.kind === 'foot') ui.tone(38, 0.034, 0.038);
      else if (e.kind === 'prepare') {
        ui.tone(62, 0.1);
        ui.hint('횃불과 고개를 보세요. 군사가 돌아보려 해요.');
      } else if (e.kind === 'look') ui.hint('군사가 이쪽을 보고 있어요. 손을 떼고 기다려요.');
      else if (e.kind === 'feint') ui.hint('고개를 다시 돌렸어요. 길을 살펴보세요.');
      else if (e.kind === 'caught') {
        ui.tone(48, 0.2);
        ui.hint('발소리를 들었대요. 몇 걸음만 물러나 다시 가요.');
      }
    }
    const metre = Math.floor(m.x);
    if (lastMetre !== metre) {
      lastMetre = metre;
      ui.hud('이집트까지', metre, LENGTH);
    }
    ui.badge(m.covered ? '엄폐 중' : m.retreat ? '살짝 후퇴' : metre + ' m');
    drawSneak(ui.g, m);
    if (m.finished) {
      finished = true;
      const raw = Math.max(1000, 9000 + Math.max(0, 60 - m.time) * 30 - m.caught * 100);
      ui.finish(
        raw,
        '예수님 가족이 이집트에 도착했어요',
        [
          ['완주', LENGTH + ' m'],
          ['걸린 시간', m.time.toFixed(1) + '초'],
          ['발소리를 들킨 횟수', m.caught + '회'],
        ],
        m.time,
      );
    }
  }
  ui.hint('군사가 저쪽을 볼 때만 누르고 달려요. 상자와 갈대 뒤에서는 쉬어 가요.');
  update(0);
  return update;
}
