import { READINGS } from './journey-readings.js';
// A hand-drawn paper diorama. Paint the static scenery once per size or era,
// independent of the route animations and without network texture requests.
import {
  grad,
  glow,
  polygon as face,
  ellipse as oval,
  rect,
  line,
  star,
  rng,
  shade,
} from './party-paint.js';
const night = [
  ['#282d56', '#e09078', '#ffdea1', '#90ac87', '#485974'],
  ['#151c46', '#5e6389', '#efae80', '#c29a68', '#745360'],
  ['#203261', '#9e6279', '#ffb379', '#cb9065', '#705267'],
  ['#112748', '#4a6b88', '#f5b872', '#9ba67a', '#345667'],
  ['#1c274c', '#915779', '#fca766', '#ad8266', '#514667'],
  ['#151c46', '#414e7e', '#f8b781', '#83978a', '#394966'],
  ['#37275b', '#d27085', '#ffce91', '#a89368', '#5e5464'],
  ['#6ba2c0', '#ffecb0', '#fffcdc', '#a6ca9d', '#638d8b'],
];
const gold = '#ffda7d',
  honey = '#dc8c40',
  dark = '#402f47',
  wall = '#ffe6b6',
  dusk = '#ab765d';
function path(g, d, fill, stroke, l = 1) {
  const p = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = l;
    g.stroke(p);
  }
}
function at(g, x, y, s, draw, flip = false) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -s : s, s);
  draw(g);
  g.restore();
}
function shadow(g, x, y, w, h) {
  oval(g, x, y, w, h, '#33243f44');
  oval(g, x - w * 0.15, y, w * 0.73, h * 0.66, '#38213f3d');
}
function leaf(g, x, y, s, color, rot) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  path(g, 'M0 0Q-11 -12 0 -28Q11 -14 0 0', color);
  path(g, 'M0 0Q11 -14 0 -28L-2 -4Z', '#25404849');
  g.restore();
}
function shrub(g, x, y, s, c = '#31565a', flowers = false) {
  at(g, x, y, s, () => {
    shadow(g, 2, 1, 22, 5);
    for (let i = -3; i <= 3; i++)
      leaf(g, i * 2, 0, 0.98 - Math.abs(i) * 0.1, shade(c, i % 2 === 0 ? 1.2 : 1), i * 0.38);
    if (flowers)
      for (const [x, y] of [
        [-9, -14],
        [3, -8],
        [9, -19],
      ]) {
        for (let i = 0; i < 5; i++)
          oval(g, x + Math.sin(i * 1.257) * 3, y + Math.cos(i * 1.257) * 3, 2.5, 2.5, '#fbbfb3');
        oval(g, x, y, 2, 2, gold);
      }
  });
}
function palm(g, x, y, s, flip = false) {
  at(
    g,
    x,
    y,
    s,
    () => {
      shadow(g, 4, 0, 21, 5);
      path(g, 'M-6 0 Q-3 -27 -14 -66L-8 -68Q4 -36 6 0Z', '#864e42');
      path(g, 'M-5 0 Q-3 -27 -14 -66L-12 -67Q-1 -32 0 0Z', '#e8a260');
      for (let i = 0; i < 6; i++)
        line(
          g,
          [
            [-4 - i * i * 0.25, -5 - i * 10],
            [4 - i * i * 0.25, -8 - i * 10],
          ],
          '#b87649',
          2,
        );
      g.translate(-11, -65);
      for (let i = 0; i < 9; i++) {
        g.save();
        g.rotate(-1.8 + i * 0.48);
        g.scale(1, i % 2 ? 0.84 : 1.13);
        path(
          g,
          'M0 0Q-3 -25 25 -32Q16 -27 17 -22L11 -21L13 -18L6 -12L8 -11Z',
          i % 2 ? '#2c6f65' : '#315461',
        );
        path(
          g,
          'M0 0Q-5 -19 25 -32Q6 -31 -1 -26L1 -25Q-6 -24 -8 -13L-5 -15L-7 -10Z',
          i % 2 ? '#79a471' : '#50927a',
        );
        g.restore();
      }
      for (const [a, b] of [
        [-4, 0],
        [3, -3],
        [1, 3],
      ])
        oval(g, a, b, 4, 5, '#a26947');
    },
    flip,
  );
}
function cypress(g, x, y, s) {
  at(g, x, y, s, () => {
    shadow(g, 2, 0, 14, 4);
    rect(g, -3, -39, 6, 39, 1, dark);
    path(g, 'M0 -7C-27 -11 -8 -77 1 -81C9 -77 26 -8 0 -7', '#234451');
    path(g, 'M-8 -10Q-21 -23 -3 -76L-2 -55L1 -48L-5 -44L-2 -28L-8 -30Z', '#4b7a69');
    path(g, 'M-11 -35Q-10 -60 0 -81L-3 -57L-6 -58Z', '#9aad76');
  });
}
function flame(g, x, y, s) {
  glow(g, x, y, 26 * s, '#ffb637a5', '#ffb83600');
  oval(g, x, y, 3 * s, 5 * s, '#fffac4');
}
function lantern(g, x, y, s) {
  at(g, x, y, s, () => {
    shadow(g, 3, 0, 10, 4);
    rect(g, -3, -31, 6, 31, 2, '#593d42');
    rect(g, -6, -5, 12, 5, 2, dark);
    face(
      g,
      [
        [-8, -34],
        [-10, -52],
        [10, -52],
        [8, -34],
      ],
      '#ffe593',
      dark,
      2,
    );
    line(
      g,
      [
        [-5, -34],
        [-6, -52],
      ],
      honey,
      2,
    );
    for (const side of [-1, 1])
      line(
        g,
        [
          [side * 2, -35],
          [side * 3, -53],
        ],
        '#c08343',
        1,
      );
    face(
      g,
      [
        [-14, -51],
        [0, -64],
        [14, -51],
      ],
      dark,
    );
    face(
      g,
      [
        [-12, -52],
        [0, -64],
        [-4, -52],
      ],
      honey,
    );
    oval(g, 0, -64, 2.8, 2.8, gold);
    rect(g, -11, -35, 22, 4, 2, dark);
    flame(g, -1, -43, 1.45);
  });
}
function hut(g, x, y, s, tier = 0, roof = true) {
  at(g, x, y, s, () => {
    const h = 42 + tier * 19;
    shadow(g, 4, 1, 44, 9);
    face(
      g,
      [
        [-35, 0],
        [-35, -h],
        [16, -h],
        [16, 2],
      ],
      grad(g, 0, -h, 0, 0, [wall, '#da915b']),
    );
    face(
      g,
      [
        [16, 2],
        [38, -6],
        [38, -h - 7],
        [16, -h],
      ],
      '#925751',
    );
    face(
      g,
      [
        [-35, -h],
        [-13, -h - 7],
        [38, -h - 7],
        [16, -h],
      ],
      '#ffdd9e',
    );
    rect(g, -38, -h - 4, 57, 7, 1, wall);
    line(
      g,
      [
        [19, -h],
        [40, -h - 7],
      ],
      '#bd7861',
      7,
    );
    if (roof) {
      g.save();
      g.translate(-6, -h - 4);
      path(g, 'M-23 0Q-24 -22 1 -28Q25 -22 21 0Z', '#b9604d');
      path(g, 'M-23 0Q-24 -22 1 -28Q-10 -17 -8 0Z', '#e89657');
      line(
        g,
        [
          [0, -25],
          [0, -33],
        ],
        honey,
        3,
      );
      oval(g, 0, -34, 2.5, 2.5, gold);
      g.restore();
    }
    for (const [u, v] of [
      [-25, -22],
      [6, -22],
      [27, -27],
      ...(tier
        ? [
            [-25, -42],
            [-9, -42],
            [6, -42],
            [26, -47],
          ]
        : []),
    ]) {
      rect(g, u - 5, v - 5, 10, 13, [5, 5, 0, 0], dark);
      rect(g, u - 3, v - 3, 6, 11, [3, 3, 0, 0], gold);
      flame(g, u, v, 0.7);
    }
    rect(g, -16, -25, 15, 25, [8, 8, 0, 0], dark);
    rect(g, -14, -21, 10, 21, [5, 5, 0, 0], '#9d523e');
    rect(g, -14, -2, 10, 2, 1, gold);
  });
}
function sky(g, w, h, i, rand, reading) {
  const [top, sky, lit, ground, base] = night[i];
  g.fillStyle = grad(g, 0, 0, 0, h * 0.39, [top, sky, lit]);
  g.fillRect(0, 0, w, h);
  for (let n = 0; n < 90; n++) {
    const x = rand() * w,
      y = rand() * h * 0.29,
      s = rand() * 1.7;
    if (n % 12 === 0) star(g, x, y, s * 3, '#ffe5a6');
    else oval(g, x, y, s, s, '#ffeac899');
  }
  const x = w * (reading ? 0.842 : 0.94),
    y = h * (reading ? 0.138 : 0.17);
  const moon = Math.min(h, w * (reading ? 1.34 : 0.67));
  glow(g, x, y, moon * 0.2, lit + '98', lit + '00');
  if (i === 0 || (i === 5 && !reading)) {
    star(g, x, y, moon * 0.064, '#fff9d9');
    star(g, x, y, moon * 0.031, gold, 4, 0.785);
  } else if (i === 1) {
    at(g, x, y, moon * 0.001, () =>
      path(g, 'M16 -42 A45 45 0 1 0 43 10 Q-12 25 16 -42', '#ffeda7'),
    );
  } else if (i !== 5) {
    oval(g, x, y, moon * 0.055, moon * 0.055, '#fff0bc');
  }
  for (let j = 0; j < 3; j++) {
    const col = [sky, base, shade(base, 0.86)][j];
    const points = [[-10, h * 0.46]];
    for (let n = -2; n <= 18; n++)
      points.push([(w * n) / 16, h * (0.19 + j * 0.048 + 0.067 * rand())]);
    points.push([w * 1.1, h * 0.46]);
    g.globalAlpha = [0.5, 0.63, 0.92][j];
    face(g, points, col);
  }
  g.globalAlpha = 1;
  // Tiny hillside towns tie the eras together at the horizon.
  for (let n = 0; n < 56; n++) {
    const a = rand() * w,
      t = h * (0.301 + rand() * 0.04),
      d = h * (0.009 + rand() * 0.026);
    rect(g, a, t - d, 1.35 * d, d * 1.7, 2, shade(base, 0.74));
    if (n % 4 === 0) oval(g, a + d * 0.65, t - d, d * 0.52, d * 0.46, shade(base, 0.74));
    rect(g, a + d * 0.55, t - d * 0.47, d * 0.24, d * 0.38, 1, gold);
  }
  path(
    g,
    'M-3 ' +
      h * 0.33 +
      'Q' +
      w * 0.25 +
      ' ' +
      h * 0.287 +
      ' ' +
      w * 0.5 +
      ' ' +
      h * 0.322 +
      'T' +
      (w + 3) +
      ' ' +
      h * 0.325 +
      'V' +
      h +
      'H-3Z',
    grad(g, 0, h * 0.32, 0, h, [ground, base, shade(base, 0.74)]),
  );
  for (let n = 0; n < 185; n++) {
    const x = rand() * w,
      y = (0.36 + 0.64 * rand()) * h;
    oval(g, x, y, rand() * 14 + 2, rand() * 2 + 0.7, n % 2 ? '#f6cc8628' : '#29214227');
  }
}
function sheep(g, x, y, s, flip) {
  at(
    g,
    x,
    y,
    s,
    () => {
      shadow(g, 0, 1, 16, 4);
      for (const a of [-8, 7]) rect(g, a - 1, -9, 4, 9, 1, dark);
      oval(g, 0, -11, 14, 10, '#edc9a0');
      for (const [a, b] of [
        [-8, -13],
        [-3, -17],
        [5, -16],
        [8, -11],
        [-2, -10],
      ])
        oval(g, a, b, 7, 6, '#fff4d9');
      oval(g, 11, -14, 6, 7, dark);
      oval(g, 11, -19, 7, 3, wall);
      oval(g, 13, -15, 1, 1, 'white');
    },
    flip,
  );
}
function tent(g, x, y, s) {
  at(g, x, y, s, () => {
    shadow(g, 5, 0, 76, 11);
    face(
      g,
      [
        [-70, 1],
        [-9, -70],
        [65, -55],
        [82, -3],
        [11, 7],
      ],
      '#82434a',
    );
    face(
      g,
      [
        [9, 2],
        [-9, -69],
        [65, -54],
        [83, -3],
      ],
      '#bd6449',
    );
    for (let i = 1; i < 5; i++)
      face(
        g,
        [
          [-10 + i * 15, -70 + i * 3],
          [i * 15, -69 + i * 3],
          [19 + i * 15, -6],
          [9 + i * 15, -5],
        ],
        '#efa666',
      );
    face(
      g,
      [
        [-72, 1],
        [-9, -70],
        [23, 5],
      ],
      '#ffdba1',
    );
    face(
      g,
      [
        [-52, 1],
        [-10, -54],
        [7, 4],
      ],
      '#9f543f',
    );
    face(
      g,
      [
        [-44, 1],
        [-11, -45],
        [1, 3],
      ],
      '#592e44',
    );
    line(
      g,
      [
        [-8, -80],
        [-8, -70],
      ],
      dark,
      3,
    );
    face(
      g,
      [
        [-8, -81],
        [20, -76],
        [-8, -69],
      ],
      '#d34041',
    );
    line(
      g,
      [
        [-78, 5],
        [-10, -70],
        [39, 6],
      ],
      '#ffedad',
      2,
    );
    line(
      g,
      [
        [64, -55],
        [92, -3],
      ],
      '#f8db92',
      2,
    );
    flame(g, -17, -9, 1.33);
  });
}
function castle(g) {
  shadow(g, 0, 0, 110, 14);
  hut(g, 0, -20, 1.3, 1, true);
  for (const side of [-1, 1]) {
    hut(g, 55 * side, -3, 0.9, 2, false);
    for (let i = -2; i <= 2; i++) rect(g, side * 55 + i * 12 - 5, -87, 9, 9, 1, wall);
    rect(g, side * 55 - 1, -113, 2, 34, 1, dark);
    face(
      g,
      [
        [side * 55, -113],
        [side * 55 + 26, -107],
        [side * 55, -101],
      ],
      '#bd2941',
    );
  }
  rect(g, -46, -45, 92, 53, 3, '#d1936d');
  for (let i = -3; i <= 3; i++) rect(g, i * 13 - 6, -49, 11, 8, 1, wall);
  rect(g, -19, -34, 38, 42, [19, 19, 0, 0], wall);
  rect(g, -14, -28, 28, 36, [14, 14, 0, 0], dark);
  for (const x of [-26, 26]) flame(g, x, -17, 1.5);
}
function parchment(g) {
  shadow(g, 0, 3, 45, 9);
  g.rotate(-0.12);
  rect(g, -34, -67, 68, 68, 4, '#dcac66');
  rect(g, -30, -69, 60, 70, 4, '#ffe9b7');
  for (let i = 0; i < 6; i++)
    line(
      g,
      [
        [-19, -53 + i * 7],
        [i % 3 ? 17 : 6, -53 + i * 7],
      ],
      '#a96c48',
      2.1,
    );
  for (const y of [-68, 0]) {
    rect(g, -42, y - 5, 84, 11, 5, honey);
    line(
      g,
      [
        [-38, y - 2],
        [38, y - 2],
      ],
      wall,
      4,
    );
    oval(g, 38, y, 5, 5, '#ae5f3f');
  }
  line(
    g,
    [
      [13, -12],
      [9, 13],
    ],
    '#c34344',
    6,
  );
  line(
    g,
    [
      [15, -12],
      [20, 12],
    ],
    '#ad3344',
    7,
  );
  oval(g, 14, -11, 11, 11, '#a23542');
  oval(g, 14, -12, 9, 9, '#d54a4d');
  star(g, 14, -12, 6, wall);
}
function harp(g) {
  shadow(g, 0, 2, 25, 5);
  g.rotate(0.2);
  const outline = 'M-20 0Q-22 -32 -30 -53Q-17 -54 -8 -44T22 -62Q24 -25 -20 0Z';
  for (let i = 0; i < 7; i++)
    line(
      g,
      [
        [-16 + i * 5, -45],
        [-16 + i * 5, -4 - i * 6],
      ],
      '#ffe8ac',
      1.8,
    );
  path(g, outline, null, '#914933', 9);
  path(g, outline, null, '#ffcd57', 5);
  oval(g, 21, -63, 6, 6, gold);
}
function stable(g) {
  shadow(g, 0, 2, 74, 10);
  face(
    g,
    [
      [-60, 0],
      [-60, -46],
      [0, -91],
      [60, -46],
      [60, 0],
    ],
    '#5d3441',
  );
  for (let i = -3; i <= 3; i++) rect(g, 14 * i - 6, -47, 12, 45, 1, '#814342');
  for (const a of [-52, 52]) rect(g, a - 5, -56, 10, 58, 2, '#e6964f');
  line(
    g,
    [
      [-72, -43],
      [0, -92],
      [72, -43],
    ],
    '#563545',
    14,
  );
  line(
    g,
    [
      [-72, -47],
      [0, -96],
      [72, -47],
    ],
    '#e6a15c',
    8,
  );
  line(
    g,
    [
      [-72, -51],
      [0, -100],
      [72, -51],
    ],
    '#ffe09c',
    3,
  );
  star(g, 0, -74, 11, gold);
  for (const side of [-1, 1]) {
    oval(g, side * 22, -34, 12, 22, side < 0 ? '#48778d' : '#8a6142');
    oval(g, side * 22, -47, 12, 13, side < 0 ? '#7dbed3' : '#cb8b51');
    oval(g, side * 20, -45, 9, 9, '#ffcea0');
    oval(g, side * 16, -44, 1.4, 1.4, dark);
  }
  glow(g, 0, -16, 60, '#ffd156ee', '#ffd15600');
  line(
    g,
    [
      [-14, 2],
      [13, -16],
    ],
    '#7b4240',
    5,
  );
  line(
    g,
    [
      [14, 2],
      [-13, -16],
    ],
    '#7b4240',
    5,
  );
  face(
    g,
    [
      [-24, -19],
      [24, -19],
      [14, -6],
      [-14, -6],
    ],
    '#ca812f',
  );
  oval(g, 1, -21, 15, 7, '#fff5dc');
  oval(g, -11, -24, 6, 6, '#ffe0ab');
}
function tomb(g) {
  shadow(g, 0, 4, 104, 14);
  path(g, 'M-102 6Q-52 -37 -35 -27 Q34 -105 94 -3Z', '#7ea071');
  path(g, 'M-92 10Q-42 -59 -4 -81L49 -72L81 -17L70 4Z', '#a36d60');
  face(
    g,
    [
      [-92, 10],
      [-4, -81],
      [-5, -64],
      [-38, 1],
    ],
    '#dfa779',
  );
  face(
    g,
    [
      [-4, -81],
      [49, -72],
      [62, -46],
      [-5, -64],
    ],
    '#ffd294',
  );
  rect(g, -8, -48, 55, 52, [28, 28, 0, 0], dark);
  rect(g, -2, -41, 43, 45, [22, 22, 0, 0], '#ffe9ac');
  glow(g, 22, -8, 59, '#ffedb0f7', '#ffe0ad00');
  oval(g, 58, -16, 25, 25, '#a16755');
  oval(g, 52, -16, 23, 24, '#eabd8e');
  oval(g, 52, -16, 18, 19, '#da9a6e');
  line(
    g,
    [
      [-51, -25],
      [-51, -102],
    ],
    dark,
    10,
  );
  line(
    g,
    [
      [-75, -80],
      [-25, -80],
    ],
    dark,
    9,
  );
  line(
    g,
    [
      [-55, -30],
      [-55, -104],
    ],
    '#f2b26b',
    2,
  );
}
function garden(g) {
  shadow(g, 0, 1, 98, 15);
  path(g, 'M-23 0Q0 -16 -18 -66L-2 -89L9 -42L46 -69L54 -54Q18 -37 9 -18L24 0Z', '#733f40');
  path(g, 'M-16 0Q-2 -8 -9 -50L0 -56L2 -11Z', '#bd7854');
  for (const [x, y, r] of [
    [-42, -59, 33],
    [32, -70, 32],
    [0, -93, 37],
    [-6, -66, 26],
  ]) {
    oval(g, x, y, r, r * 0.82, '#235153');
    oval(g, x - 6, y - 5, r - 2, r * 0.7, '#4c825c');
    oval(g, x - 12, y - 9, r * 0.64, r * 0.5, '#89a862');
    for (const dx of [-16, 5]) oval(g, x + dx, y + 3, 4, 5, '#e89655');
  }
}
// A lantern-lit courtyard for Luke 1. The following page moves from
// Nazareth to the manger, with a distinct silhouette for each reading.
function courtyard(g) {
  shadow(g, 4, 5, 94, 13);
  cypress(g, -72, -12, 1.14);
  hut(g, 39, -9, 1, 0, false);
  rect(g, -58, -70, 78, 77, 3, grad(g, -52, -70, -30, 7, ['#ffd9a1', '#cb7456']));
  face(
    g,
    [
      [20, -70],
      [46, -78],
      [46, -9],
      [20, 7],
    ],
    '#82435a',
  );
  rect(g, -62, -76, 86, 10, 2, wall);
  face(
    g,
    [
      [24, -76],
      [48, -84],
      [48, -74],
      [24, -66],
    ],
    '#c47558',
  );
  face(
    g,
    [
      [-62, -76],
      [-35, -84],
      [48, -84],
      [24, -76],
    ],
    '#fff2c9',
  );
  for (const x of [-48, -14, 17]) {
    oval(g, x, -81, 6, 10, '#b35a47');
    rect(g, x - 4, -92, 8, 5, 2, '#ca7f54');
    leaf(g, x, -91, 0.5, '#487656', 0.6);
    leaf(g, x, -91, 0.64, '#7d9857', -0.4);
  }
  rect(g, -42, -55, 44, 62, [23, 23, 0, 0], dark);
  rect(
    g,
    -38,
    -51,
    36,
    58,
    [19, 19, 0, 0],
    grad(g, 0, -48, 0, 4, ['#e27836', '#ffdd7d', '#fff8d2']),
  );
  for (let j = 0; j < 3; j++) {
    rect(g, -48 - 4 * j, 4 + j * 5, 56 + 8 * j, 6, 1, '#ac5946');
    rect(g, -48 - 4 * j, 3 + j * 5, 56 + 8 * j, 3, 1, wall);
  }
  glow(g, -20, -18, 52, '#fff5bcbd', '#fff5bc00');
  lantern(g, 61, 8, 0.76);
  shrub(g, -62, 11, 0.83, '#39715b', true);
  shrub(g, 45, 10, 0.67);
}
function scene(g, i, x, y, k) {
  at(g, x, y, k, () => {
    if (i === 0) garden(g);
    if (i === 1) {
      palm(g, -84, -10, 0.89);
      tent(g, 20, -19, 0.75);
      tent(g, -38, 0, 0.88);
      sheep(g, 47, 0, 0.8, true);
      sheep(g, 76, -5, 0.53, true);
    } else if (i === 2) {
      castle(g);
      at(g, 73, 3, 0.87, harp);
    } else if (i === 3) {
      hut(g, -54, -6, 0.65, 1);
      hut(g, 39, -11, 1, 1);
      at(g, -15, 4, 1.08, parchment);
      lantern(g, 66, 4, 0.7);
    } else if (i === 4) {
      cypress(g, -78, -17, 0.88);
      cypress(g, -62, -26, 1.03);
      hut(g, 41, -12, 0.81, 1);
      hut(g, -30, -24, 0.76, 0, false);
      at(g, -8, 4, 1.54, lanternIcon);
      lantern(g, 72, 2, 0.8);
    } else if (i === 5) {
      stable(g);
      sheep(g, -66, 1, 0.89);
      sheep(g, 77, 1, 0.62, true);
    } else if (i === 6) tomb(g);
    else if (i === 7) {
      castle(g);
      for (let s of [-1, 1]) {
        cypress(g, s * 103, -2, 1.12);
        shrub(g, s * 92, 2, 0.86, '#408966', true);
      }
    }
  });
}
function lanternIcon(g) {
  rect(g, -23, -41, 46, 41, 3, dark);
  rect(g, -19, -37, 38, 33, 1, '#ffcc59');
  line(
    g,
    [
      [-14, -32],
      [14, -9],
    ],
    honey,
    2,
  );
  line(
    g,
    [
      [-14, -9],
      [14, -32],
    ],
    honey,
    2,
  );
  path(g, 'M-6 -53A6 6 0 1 1 6 -53', null, dark, 3);
  face(
    g,
    [
      [-27, -40],
      [-6, -55],
      [6, -55],
      [27, -40],
    ],
    '#9b5945',
  );
  line(
    g,
    [
      [-26, -39],
      [26, -39],
    ],
    gold,
    3,
  );
  rect(g, -25, -3, 50, 5, 2, '#814241');
  flame(g, 0, -20, 2);
}
function pictureBook(g, i, page, w, h, rand) {
  // Preserve the silhouette when switching between a narrow desktop
  // illustration and the short panoramic strip above a phone reading.
  const s = Math.min(h / 253, w / 303);
  const floor = h * 0.78;
  const [, , light, ground, base] = night[i];
  // Terrace and winding path into the foreground, outlined by fields.
  g.save();
  g.scale(w / 512, h / 400);
  path(g, 'M-2 229Q110 123 306 197Q441 245 514 155V402H-2Z', light + '55');
  path(
    g,
    'M-2 238Q106 146 312 207Q441 251 514 161V402H-2Z',
    grad(g, 0, 169, 0, 400, [ground, base, shade(base, 0.64)]),
  );
  path(
    g,
    'M-2 335Q57 283 170 338T514 298V402H-2Z',
    grad(g, 0, 290, 0, 400, [base, shade(base, 0.61)]),
  );
  path(
    g,
    'M237 310Q330 335 196 353Q128 365 108 405H278Q245 391 316 373Q397 344 258 310Z',
    grad(g, 0, 308, 0, 400, [light, ground, shade(ground, 0.77)]),
  );
  path(g, 'M237 311Q337 335 196 353Q128 365 108 405', null, light + '80', 3);
  for (let n = 0; n < 75; n++) {
    const x = n % 2 ? rand() * 148 : 364 + rand() * 149;
    const y = 240 + rand() * 155;
    oval(g, x, y, rand() * 9 + 1, rand() * 2 + 0.5, n % 4 ? '#fecc9930' : '#17253d33');
  }
  g.restore();
  const x = w / 2;
  if (page === 5 || i === 5 || i === 7) {
    const point = page === 5 ? x - 18 * s : x;
    const high = h * 0.15;
    const ray = grad(g, 0, high, 0, floor, ['#fff7bcad', '#fff7bc03']);
    face(
      g,
      [
        [point, high],
        [x + 60 * s, floor],
        [x - 72 * s, floor],
      ],
      ray,
    );
    glow(g, point, high, 53 * s, '#fffedddf', '#fff2af00');
    star(g, point, high, 20 * s, '#ffffe9');
    star(g, point, high, 10 * s, gold, 4, Math.PI / 4);
  }
  at(g, x, floor, s, () => {
    oval(g, 0, -5, 132, 20, base + '70');
    oval(g, 0, -9, 122, 21, light + '66');
    for (const side of [-1, 1]) {
      const u = side * 106;
      if (i === 1 || i === 5) palm(g, u, -8, 0.9, side > 0);
      else if (i !== 7) {
        cypress(g, u, -7, 1.02);
        cypress(g, u * 1.17, -1, 0.68);
      }
      shrub(g, u, 3, 0.82, '#375c54', true);
      for (let j = 0; j < 6; j++)
        oval(g, u + rand() * 36 - 19, 6 + rand() * 8, rand() * 4 + 1, 1.6, '#ffdb9a76');
    }
  });
  if (page === 5) at(g, x, floor, s, () => courtyard(g));
  else scene(g, i, x, floor, s);
  for (const side of [-1, 1]) {
    at(
      g,
      side < 0 ? 0 : w,
      h,
      s,
      () => {
        cypress(g, 5, -17, 1.3);
        lantern(g, 45, -18, 0.89);
        for (let j = 0; j < 7; j++)
          shrub(
            g,
            14 * j,
            -17 + 2 * j + rand() * 11,
            1.1 + rand() * 0.4,
            j % 2 ? '#345163' : '#326056',
            j % 3 === 1,
          );
      },
      side > 0,
    );
  }
}
export function landscape(g, w, h, round, page) {
  const reading = page != null;
  const i = reading ? (READINGS[page]?.background ?? round) : round;
  const rand = rng(1771 + i);
  const k = Math.min(w / 790, h / 515);
  g.lineCap = g.lineJoin = 'round';
  sky(g, w, h, i, rand, reading);
  const [, , lit, , base] = night[i];
  // A road crosses the horizon into the previous and next parts of the story.
  const p =
    'M0 ' +
    h * 0.34 +
    'C' +
    w * 0.2 +
    ' ' +
    h * 0.45 +
    ' ' +
    w * 0.8 +
    ' ' +
    h * 0.27 +
    ' ' +
    w +
    ' ' +
    h * 0.31;
  path(g, p, null, lit + '77', k * 7);
  for (const side of [-1, 1]) {
    const x = side < 0 ? w * 0.126 : w * 0.883,
      y = h * 0.36;
    at(
      g,
      x,
      y,
      k * 0.52,
      () => {
        if (i === 1) {
          hut(g, 7, -8, 1, 1);
          hut(g, -52, -5, 0.8);
          cypress(g, 50, -1, 1);
        } else if (i === 6 || i === 7) {
          stable(g);
          cypress(g, 80, -12, 0.8);
        } else {
          tent(g, 7, 1, 0.67);
          palm(g, -50, -4, 0.74);
        }
      },
      side > 0,
    );
  }
  for (let n = 0; n < 28; n++) {
    const side = n % 2 ? 1 : -1;
    const x = side < 0 ? w * 0.047 * rand() : w * (1 - 0.047 * rand());
    const y = h * (0.35 + rand() * 0.6);
    shrub(g, x, y, k * (0.35 + rand() * 0.73), '#365e56', n % 3 === 1);
  }
  const green = '#37695b';
  if (reading) {
    pictureBook(g, i, page, w, h, rand);
  } else {
    const cap = Math.min(w / 560, h / 485);
    at(g, w * 0.5, h * 0.639, cap, () => {
      const baseWidth = Math.min(188, (w * 0.227) / cap);
      oval(g, 0, -9, baseWidth, 32, base + '88');
      oval(g, -5, -9, baseWidth * 0.86, 23, lit + '18');
      for (const d of [-1, 1]) {
        const x = d * (baseWidth - 33);
        if (i === 3 || i === 4) {
          cypress(g, x, -13, 0.82);
          cypress(g, x - d * 21, -18, 0.63);
        } else if (i === 2 || i === 6) {
          cypress(g, x, -9, 0.68);
        } else lantern(g, x, -15, 0.69);
        shrub(g, x, -3, 0.8, '#487a68', true);
        shrub(g, x * 1.15, -12, 0.58, '#417259');
        for (let n = 0; n < 5; n++)
          oval(g, x + rand() * 19 - 6, -2 + rand() * 7, 2 + rand() * 3, 1.8, '#f1c88969');
      }
    });
    scene(g, i, w * 0.5, h * 0.639, cap * (i === 2 ? 0.953 : 1));
  }
  for (const side of [-1, 1]) {
    at(
      g,
      side < 0 ? 0 : w,
      h,
      k,
      () => {
        const c = side < 0 ? green : '#344957';
        if (!reading) {
          if (i === 1 || i === 5) palm(g, 40, -47, 1.6, true);
          else {
            cypress(g, 21, -72, 1.36);
            cypress(g, 53, -63, 1.08);
          }
          lantern(g, 79, -28, 0.94);
          for (let n = 0; n < 12; n++)
            shrub(g, 14 * n, -35 + 4 * n + rand() * 31, 1 + rand() * 0.85, c, n % 2 === 0);
        }
        for (let n = 0; n < 20; n++)
          leaf(g, 11 * n, 12, 1.02 + rand(), n % 2 ? c : shade(c, 1.1), rand() * 1.6 - 0.8);
      },
      side > 0,
    );
  }
  // A pair of hand-strung Christmas swags frames each illustrated chapter.
  for (const side of [-1, 1])
    at(
      g,
      side < 0 ? 0 : w,
      0,
      k,
      () => {
        path(g, 'M-12 29Q120 47 205 -23', null, '#18373e', 14);
        for (let i = 0; i < 26; i++) {
          const x = i * 8,
            y = 30 - 0.0013 * x * x;
          leaf(g, x, y, 0.66, i % 2 ? '#236254' : '#347563', i % 2 ? 1.88 : 1.14);
          if (i % 3 === 1) {
            const fill = ['#ffd47a', '#f34a54', '#ffe3a8'][((i - 1) / 3) % 3];
            line(
              g,
              [
                [x, y],
                [x, y + 10],
              ],
              '#bd9853',
              2,
            );
            glow(g, x, y + 12, 14, fill + '88', fill + '00');
            oval(g, x, y + 12, 5, 5, fill);
            oval(g, x - 1, y + 10, 1.6, 1.6, 'white');
          }
        }
      },
      side > 0,
    );
}
