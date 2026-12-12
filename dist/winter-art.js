import { WIDTH, HEIGHT, roads, buildings, pinewoods, riverX } from './winter-map.js';
import { drawTreeOrnament } from './tree-decorations.js';
import { treeOrnamentPoint } from './tree-layout.js';
import { drawRaceCamel } from './party-camel.js';
const tau = Math.PI * 2;
function fill(g, c) {
  g.fillStyle = c;
  g.fill();
}
function oval(g, x, y, w, h, c, ang = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, ang, 0, tau);
  fill(g, c);
}
function rect(g, x, y, w, h, c, r = 0) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  fill(g, c);
}
function path(g, a) {
  g.beginPath();
  for (const [x, y] of a) g.lineTo(x, y);
}
function line(g, a, c, w = 1) {
  path(g, a);
  g.strokeStyle = c;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = w;
  g.stroke();
}
function poly(g, a, c) {
  path(g, a);
  g.closePath();
  fill(g, c);
}
function grad(g, y, h, ...colors) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
  return gr;
}
function glow(g, x, y, r, c, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, k);
  const a = g.createRadialGradient(0, 0, 0, 0, 0, r);
  a.addColorStop(0, c);
  a.addColorStop(1, c.slice(0, 7) + '00');
  oval(g, 0, 0, r, r, a);
  g.restore();
}
function sparkle(g, x, y, s, c = '#fff3bb') {
  poly(
    g,
    [
      [x, y - s],
      [x + s * 0.2, y - s * 0.2],
      [x + s * 0.75, y],
      [x + s * 0.2, y + s * 0.2],
      [x, y + s],
      [x - s * 0.2, y + s * 0.2],
      [x - s * 0.75, y],
      [x - s * 0.2, y - s * 0.2],
    ],
    c,
  );
}
function text(g, str, x, y, size = 14, col = '#ffedc5') {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.font = '700 ' + size + 'px Pretendard,sans-serif';
  g.fillText(str, x, y);
}
function shadow(g, x, y, w, h) {
  oval(g, x, y + 2, w, h, '#503e8930');
  oval(g, x + 3, y, w * 0.76, h * 0.68, '#3928583a');
}
function gift(g, x, y, w, col) {
  const h = w * 0.8;
  rect(g, x - w / 2, y - h, w, h, grad(g, y - h, h, col, '#8d2445'), 3);
  rect(g, x - w * 0.54, y - h, w * 1.08, h * 0.22, col, 2);
  rect(g, x - w * 0.08, y - h, w * 0.16, h, '#ffcd52');
  for (let i of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + i * w * 0.12, y - h - 4, w * 0.15, w * 0.07, -i * 0.4, 0, tau);
    g.strokeStyle = '#ffd372';
    g.lineWidth = 3;
    g.stroke();
  }
}
function wood(g, x, y, w, h) {
  rect(g, x, y, w, h, grad(g, y, h, '#c88351', '#85423b', '#5b3543'), 3);
  line(
    g,
    [
      [x + 3, y + 1],
      [x + w - 3, y + 1],
    ],
    '#f7b576',
    1.4,
  );
}
function fence(g, x, y, n) {
  for (const h of [-26, -12]) {
    wood(g, x, y + h, n * 49, 8);
    rect(g, x, y + h - 3, n * 49, 5, '#ede4ff', 4);
  }
  for (let i = 0; i <= n; i++) {
    wood(g, x + 49 * i - 5, y - 35, 11, 36);
    oval(g, x + 49 * i, y - 35, 8, 4, '#f4e9ff');
  }
}
function bench(g, x, y) {
  shadow(g, x, y + 2, 82, 11);
  for (const sign of [-1, 1]) {
    wood(g, x + sign * 52 - 5, y - 53, 11, 55);
  }
  for (let i = 0; i < 2; i++) wood(g, x - 65, y - 54 + i * 13, 130, 11);
  wood(g, x - 70, y - 26, 140, 15);
  rect(g, x - 68, y - 58, 133, 6, '#f7eaff', 5);
}
function station(g, x, y) {
  wood(g, x - 66, y - 72, 132, 72);
  rect(g, x - 57, y - 56, 114, 47, '#602d38', 3);
  for (let i = 0; i < 8; i++) {
    oval(g, x - 52 + i * 15, y - 81 - (i % 2) * 4, 9, 8, '#aa5d30');
    oval(g, x - 52 + i * 15, y - 84 - (i % 2) * 4, 8, 6, '#f1b360');
  }
  for (let i = -1; i <= 1; i += 2) wood(g, x + i * 62 - 4, y - 143, 8, 79);
  for (let i = 0; i < 10; i++) {
    const a = x - 80 + i * 16,
      c = i % 2 ? '#be394d' : '#ffdfba';
    poly(
      g,
      [
        [a + 12 - i * 2.4, y - 155],
        [a + 26 - i * 2.4, y - 155],
        [a + 16, y - 121],
        [a, y - 121],
      ],
      c,
    );
    oval(g, a + 8, y - 121, 8, 9, c);
  }
  rect(g, x - 70, y - 161, 140, 8, '#f4ecff', 5);
  text(g, '별과자', x, y - 34, 20);
}
const pieces = {
  church: [
    572,
    564,
    [
      [280, 348],
      [280, 315],
      [305, 289],
      [305, 174],
      [292, 178],
      [290, 153],
      [367, 85],
      [367, 53],
      [345, 50],
      [346, 32],
      [368, 36],
      [369, 14],
      [384, 16],
      [382, 38],
      [410, 42],
      [407, 58],
      [382, 55],
      [382, 81],
      [405, 84],
      [451, 143],
      [455, 165],
      [439, 173],
      [442, 247],
      [486, 184],
      [620, 126],
      [656, 119],
      [682, 136],
      [829, 328],
      [865, 363],
      [857, 378],
      [846, 382],
      [846, 476],
      [866, 512],
      [865, 548],
      [581, 563],
      [462, 559],
      [420, 548],
      [312, 534],
      [300, 501],
      [304, 347],
    ],
  ],
  pine: [
    1226,
    565,
    [
      [1226, 104],
      [1167, 178],
      [1198, 167],
      [1138, 221],
      [1165, 215],
      [1118, 289],
      [1143, 280],
      [1096, 338],
      [1122, 333],
      [1080, 386],
      [1111, 375],
      [1043, 448],
      [1075, 443],
      [1038, 501],
      [1077, 496],
      [1067, 539],
      [1176, 564],
      [1295, 567],
      [1394, 549],
      [1397, 502],
      [1376, 494],
      [1406, 494],
      [1384, 460],
      [1419, 473],
      [1354, 421],
      [1390, 426],
      [1329, 385],
      [1373, 399],
      [1321, 338],
      [1350, 346],
      [1300, 301],
      [1333, 313],
      [1284, 253],
      [1317, 272],
      [1262, 207],
      [1295, 220],
      [1249, 147],
      [1272, 157],
    ],
  ],
  house: [
    142,
    580,
    [
      [0, 325],
      [151, 326],
      [151, 309],
      [217, 307],
      [217, 373],
      [258, 448],
      [245, 465],
      [237, 457],
      [234, 565],
      [118, 581],
      [47, 567],
      [0, 525],
    ],
  ],
  cafe: [
    1697,
    590,
    [
      [1566, 438],
      [1642, 309],
      [1668, 300],
      [1722, 322],
      [1723, 287],
      [1785, 280],
      [1783, 305],
      [1777, 308],
      [1777, 317],
      [1837, 311],
      [1837, 553],
      [1739, 561],
      [1641, 587],
      [1589, 572],
      [1589, 481],
      [1565, 476],
      [1582, 449],
    ],
  ],
  fir: [
    1772,
    295,
    [
      [1770, 11],
      [1720, 77],
      [1741, 66],
      [1705, 123],
      [1725, 118],
      [1682, 190],
      [1700, 181],
      [1648, 234],
      [1678, 229],
      [1644, 293],
      [1710, 300],
      [1775, 286],
      [1836, 305],
      [1836, 135],
      [1816, 107],
      [1836, 119],
      [1804, 64],
      [1816, 71],
    ],
  ],
  lamp: [
    905,
    534,
    [
      [898, 534],
      [886, 513],
      [888, 487],
      [898, 480],
      [899, 415],
      [885, 387],
      [903, 368],
      [926, 389],
      [916, 418],
      [914, 485],
      [923, 494],
      [925, 518],
      [922, 534],
    ],
  ],
};
function sprite(img, key) {
  const [cx, cy, p] = pieces[key],
    l = Math.min(...p.map((pt) => pt[0])),
    t = Math.min(...p.map((pt) => pt[1]));
  const c = document.createElement('canvas');
  c.width = Math.max(...p.map((pt) => pt[0])) - l;
  c.height = Math.max(...p.map((pt) => pt[1])) - t;
  const g = c.getContext('2d');
  g.translate(-l, -t);
  path(g, p);
  g.clip();
  g.drawImage(img, 0, 0, 1837, 856);
  // Edge scenery in the plaza painting ends at the frame. Use each gable or
  // tree's centre as a seam and draw the missing half from intact branches.
  const axis = { fir: 1770, house: 119, cafe: 1654 }[key];
  if (axis) {
    const right = key === 'house',
      half = right ? c.width - (axis - l) : axis - l;
    const full = document.createElement('canvas');
    full.width = half * 2;
    full.height = c.height;
    const pen = full.getContext('2d');
    for (const side of [-1, 1]) {
      pen.setTransform(side, 0, 0, 1, half, 0);
      pen.drawImage(
        c,
        right ? axis - l : 0,
        0,
        half,
        c.height,
        right ? 0 : -half,
        0,
        half,
        c.height,
      );
    }
    if (key === 'cafe') {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      // Restore the door, broad eaves and garland on the front.
      pen.drawImage(c, 0, 447 - t, c.width, cy - 447, 0, 447 - t, full.width, cy - 447);
    }
    return { c: full, x: -half, y: t - cy };
  }
  return { c, x: l - cx, y: t - cy };
}
function scenery(g, img) {
  let seed = 173;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Alternate mirrored patches from the original plaza to avoid hard seams in the snow.
  const tile = document.createElement('canvas');
  tile.width = 680;
  tile.height = 300;
  const b = tile.getContext('2d');
  for (const u of [1, -1])
    for (const v of [1, -1]) {
      b.setTransform(u, 0, 0, v, 340, 150);
      b.drawImage(img, 578, 626, 340, 150, 0, 0, 340, 150);
    }
  rect(g, 0, 0, WIDTH, HEIGHT, g.createPattern(tile, 'repeat'));
  rect(
    g,
    0,
    0,
    WIDTH,
    HEIGHT,
    grad(g, 0, HEIGHT, '#25377fa1', '#847ac548', '#fff2e303', '#6364c259'),
  );
  for (let i = 0; i < 220; i++)
    glow(
      g,
      rnd() * WIDTH,
      rnd() * HEIGHT,
      100 + rnd() * 200,
      rnd() < 0.5 ? '#fef3ff50' : '#514caa35',
      0.41,
    );
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(900 * (i + (i % 2)), 0);
    if (i % 2) g.scale(-1, 1);
    g.drawImage(img, 738, 0, 350, 238, 0, 0, 901, 291);
    g.restore();
  }
  rect(g, 0, 178, WIDTH, 226, grad(g, 178, 226, '#5b67b100', '#8896d8', '#9396d500'));
  for (let i = 0; i < 3400; i++) {
    const x = rnd() * WIDTH,
      y = 330 + rnd() * HEIGHT;
    oval(g, x, y, 1 + rnd() * 2, 1, rnd() > 0.5 ? '#fffaff9a' : '#8876b979');
  }
  for (const road of roads) {
    line(g, road, '#7765a52e', 109);
    line(g, road, '#f2d4ee6a', 103);
    line(g, road, '#a49bcc52', 87);
    for (let j = 1; j < road.length; j++) {
      const [x, y] = road[j - 1],
        [x1, y1] = road[j],
        d = Math.hypot(x1 - x, y1 - y);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(y1 - y, x1 - x));
      for (let lane = -2; lane <= 2; lane++)
        for (let offset = lane % 2 ? 10 : 0; offset < d; offset += 24) {
          const l = offset + rnd() * 2,
            k = lane * 17 + rnd() * 3,
            w = rnd() * 2 + 20;
          rect(g, l, k - 6, w, 15, '#695c9760', 6);
          rect(
            g,
            l,
            k - 7,
            w,
            13,
            ['#c199b7a9', '#c9aed0a9', '#c0949996', '#f0d5df85', '#957eaf88'][
              Math.floor(rnd() * 5)
            ],
            6,
          );
          rect(g, l + 1, k + 3, w - 2, 2, '#ffe7ef75', 1);
        }
      g.restore();
    }
  }
  // Frozen brook, bridge and a small skateable pool.
  const bank = [];
  for (let y = 1658; y < 2340; y += 8) bank.push([riverX(y), y]);
  line(g, bank, '#f9eaff', 223);
  line(g, bank, '#8b80c2', 201);
  line(g, bank, '#365590', 180);
  line(g, bank, '#567cbc', 156);
  for (let j = 0; j < 270; j++) {
    const y = 1600 + rnd() * 690;
    oval(g, riverX(y) + rnd() * 154 - 77, y, 1 + rnd() * 16, 1.5, '#b1ddff68');
  }
  for (let x = 1640; x < 1970; x += 22) {
    wood(g, x, 1794, 21, 122);
    rect(g, x + 2, 1797, 16, 116, '#723a3b55', 5);
  }
  fence(g, 1654, 1801, 6);
  fence(g, 1654, 1925, 6);
  oval(g, 1330, 1870, 167, 90, '#f2e4ff');
  oval(g, 1330, 1870, 158, 85, grad(g, 1780, 174, '#627dc3', '#9de4fd', '#7a97d3'));
  for (let i = 0; i < 60; i++) {
    let y = rnd() * 114 - 57;
    oval(g, 1330 + rnd() * 185 - 93, 1870 + y, 8 + rnd() * 29, 1.1, '#d4edff6c', -0.1);
  }
  fence(g, 2675, 709, 3);
  fence(g, 3005, 733, 4);
  fence(g, 1630, 347, 9);
  for (let [k, x, y, f] of buildings) {
    shadow(g, x, y, 170 * f, 32 * f);
    glow(g, x, y + 33, k === 'church' ? 367 : 227, '#ffe7a1d3', 0.5);
  }
  for (const [x, y] of lamps) glow(g, x, y, 121, '#ffcf8ea6', 0.54);
  for (let i = 0; i < 125; i++) {
    let x = rnd() * 3400 + 100,
      y = rnd() * 1990 + 300;
    oval(g, x, y, 1.6, 1.4, '#ffeecc');
  }
}
const lamps = [
  [624, 1754],
  [942, 1167],
  [1116, 1213],
  [1650, 1141],
  [2216, 1141],
  [2440, 1305],
  [2670, 1310],
  [3083, 1290],
  [2210, 1867],
  [1485, 1746],
  [942, 786],
  [323, 951],
  [436, 1458],
  [1988, 758],
  [1455, 703],
  [2579, 862],
  [3260, 808],
  [2266, 500],
  [1342, 475],
  [307, 773],
  [3020, 1554],
];
function stringLights(g, a, b, t) {
  const curve = (u) => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 39,
  ];
  const count = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32);
  line(
    g,
    Array.from({ length: count + 1 }, (_, i) => curve(i / count)),
    '#694655',
    2,
  );
  for (let i = 1; i < count; i++) {
    const [x, y] = curve(i / count);
    glow(g, x, y + 4, 20 + 4 * Math.sin(t * 2 + i), '#ffae3bcc');
    oval(g, x, y + 4, 3.6, 5, '#fff9ba');
  }
}
function sheep(g, x, y, t, face) {
  g.save();
  g.translate(x, y);
  g.scale(face, 1);
  shadow(g, 0, 0, 29, 6);
  for (const d of [-1, 1]) rect(g, d * 13, -14, 5, 14, '#705056', 2);
  g.translate(0, -16 - Math.abs(Math.sin(t)) * 4);
  oval(g, 0, 0, 26, 14, '#e3c8cd');
  for (let j = 0; j < 9; j++)
    oval(g, Math.cos(j * 0.7) * 17, Math.sin(j * 0.7) * 7 - 4, 10, 10, '#fff4e3');
  oval(g, 21, -1, 12, 13, '#75535a');
  oval(g, 11, -7, 5, 4, '#87616a');
  oval(g, 24, -2, 2, 2, '#ffeaa2');
  g.restore();
}
export function makeArt(img, small) {
  const sprites = Object.fromEntries(Object.keys(pieces).map((key) => [key, sprite(img, key)]));
  const land = document.createElement('canvas'),
    k = small ? 0.72 : 1;
  land.width = WIDTH * k;
  land.height = HEIGHT * k;
  const base = land.getContext('2d', { alpha: false });
  base.scale(k, k);
  scenery(base, img);
  const actors = [
    ...buildings,
    ...pinewoods.map(([x, y, k]) => ['fir', x, y, k * 0.94]),
    ...lamps.map(([x, y]) => ['lamp', x, y, 0.79]),
  ];
  function stamp(g, key, x, y, f) {
    const sp = sprites[key];
    g.drawImage(sp.c, x + sp.x * f, y + sp.y * f, sp.c.width * f, sp.c.height * f);
  }
  function hills(g, t) {
    for (let i = 0; i < 160; i++) {
      const x = (i * 97) % 3600,
        y = (i * 31) % 153;
      glow(g, x, y, 4, '#f9e4ff95');
      sparkle(g, x, y, 2 + 1.9 * Math.sin(t + i));
    }
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      for (let x = 950; x < 2600; x += 5)
        g.lineTo(x, 78 + j * 12 + 30 * Math.cos(t * 0.22 + j * 0.6 + x * 0.004));
      g.lineWidth = 21;
      g.strokeStyle = ['#7de7f21c', '#5bf2ba3b', '#65fce623', '#7de7f208'][j];
      g.stroke();
    }
    glow(g, 1830, 107, 108, '#ffdf7d99');
    sparkle(g, 1830, 107, 37);
    for (const i of [-1, 1])
      line(
        g,
        [
          [1939, 355],
          [1939 + 30 * i, 411],
        ],
        '#513645',
        8,
      );
    line(
      g,
      [
        [1902, 373],
        [1981, 327],
      ],
      '#443457',
      25,
    );
    line(
      g,
      [
        [1902, 370],
        [1981, 324],
      ],
      '#dca770',
      17,
    );
    line(
      g,
      [
        [1965, 311],
        [1985, 345],
      ],
      '#6b4744',
      11,
    );
    sparkle(g, 1980, 307, 13);
    bench(g, 1722, 384);
  }
  function paintFloor(g, view, t) {
    const { x, y, w, h } = view;
    const a = Math.max(x, 0),
      b = Math.max(y, 0),
      aw = Math.min(WIDTH, x + w) - a,
      ah = Math.min(HEIGHT, y + h) - b;
    if (y < 0) {
      rect(g, x, y, w, -y + 1, grad(g, y, -y, '#0c1238', '#15195b'));
      for (let i = 0; i < 520; i++)
        oval(g, (i * 93) % 3600, -((i * 59) % 770), 1.9, 1.8, '#ffecc3');
    }
    g.drawImage(land, a * k, b * k, aw * k, ah * k, a, b, aw, ah);
    if (y < 0) rect(g, x, 0, w, 36, grad(g, 0, 36, '#15195b', '#15195b00'));
    if (y < 450) hills(g, t);
    if (y + h > 1490) {
      for (let i = 0; i < 12; i++) {
        const yy = 1642 + ((t * 19 + i * 55) % 640),
          xx = riverX(yy) + Math.sin(t + i * 23) * 48;
        if (yy < 1792 || yy > 1927) {
          oval(g, xx, yy, 4, 10, '#193e766e');
          poly(
            g,
            [
              [xx, yy - 7],
              [xx + 4, yy - 15],
              [xx - 5, yy - 15],
            ],
            '#193e7658',
          );
        }
      }
      bench(g, 1280, 1561);
      bench(g, 2774, 1634);
    }
    if (y < 1220 && y + h > 843) {
      for (let i = 0; i < 4; i++) {
        const xx = [911, 1650, 2216, 2440, 2670];
        stringLights(
          g,
          [xx[i], i === 0 ? 1039 : i === 3 ? 1185 : 1020],
          [xx[i + 1], i >= 2 ? 1185 : 1020],
          t,
        );
      }
    }
    if (x < 1020) {
      station(g, 495, 1350);
      for (const n of [0, 1]) {
        const x = 455 + n * 165,
          y = 666 - n * 12;
        poly(
          g,
          [
            [x - 100, y],
            [x - 13, y - 139],
            [x + 93, y],
          ],
          '#9f5649',
        );
        poly(
          g,
          [
            [x - 94, y],
            [x - 14, y - 137],
            [x + 43, y],
          ],
          '#de9d62',
        );
        poly(
          g,
          [
            [x - 47, y],
            [x - 10, y - 86],
            [x + 20, y],
          ],
          '#672f34',
        );
        line(
          g,
          [
            [x - 100, y],
            [x - 13, y - 139],
            [x + 93, y],
          ],
          '#ffedc9',
          6,
        );
        glow(g, x - 17, y, 88, '#ffc780bd');
      }
      drawRaceCamel(g, 628, 744, t * 0.05, 0, 0, true);
      drawRaceCamel(g, 484, 696, t * 0.05, 0, 0, true);
      glow(g, 390, 755, 110, '#ffc65fd1');
      for (let i = 0; i < 12; i++)
        oval(g, 390 + Math.sin(i) * 27, 768 + Math.cos(i) * 11, 9, 7, '#815354');
      for (let i = 0; i < 4; i++)
        oval(
          g,
          385 + i * 5,
          750,
          10,
          18 + Math.sin(t * 6 + i) * 7,
          i % 2 ? '#ffdf5c' : '#ff813c',
          0.5 - i * 0.25,
        );
      wood(g, 957, 1290, 12, 58);
      rect(g, 933, 1275, 58, 44, '#b7313e', 10);
      rect(g, 940, 1286, 43, 6, '#412a46');
      rect(g, 931, 1272, 60, 8, '#f8edff', 5);
      for (const j of [-1, 1]) {
        oval(g, 365 + j * 9, 1178, 17, 28, '#663645', j * 0.3);
        oval(g, 365 + j * 9, 1170, 12, 21, '#ffb644', j * 0.3);
      }
    }
    if (x + w > 2600) {
      fence(g, 2860, 660, 2);
      stamp(g, 'house', 2758, 652, 0.81);
    }
  }
  function addActors(queue, view, t, p, fx, decorations, clock = t) {
    if (fx.bridge && clock - fx.bridge < 3) {
      for (let j = 0; j < 4; j++) {
        const a = ((clock - fx.bridge) * 0.72 + 0.25 * j) % 1;
        const y = 1960 + 33 * j;
        queue.push([
          y,
          (g) => {
            const x = riverX(y) - 36 + j * 22;
            oval(g, x, y - a * 13, 4, 10, '#f2ae57', 0.3);
            g.globalAlpha = 1 - a;
            g.beginPath();
            g.ellipse(x, y, 8 + a * 34, 4 + a * 14, 0, 0, tau);
            g.strokeStyle = '#deefff';
            g.lineWidth = 2;
            g.stroke();
          },
        ]);
      }
    }
    queue.push([
      553,
      (g) => {
        wood(g, 1104, 475, 39, 5);
        line(
          g,
          [
            [1124, 475],
            [1124, 491],
          ],
          '#402640',
          2,
        );
        oval(g, 1124, 524, 5, 6, '#8c4717');
        g.beginPath();
        g.moveTo(1105, 520);
        g.bezierCurveTo(1114, 514, 1107, 491, 1124, 491);
        g.bezierCurveTo(1141, 491, 1134, 513, 1143, 520);
        fill(g, grad(g, 490, 33, '#e68720', '#ffdf70', '#d26a1c'));
        rect(g, 1103, 518, 42, 5, '#ffdf70', 2);
      },
    ]);
    for (const [key, x, y, f] of actors) {
      if (
        x + 330 < view.x ||
        x - 330 > view.x + view.w ||
        y + 75 < view.y ||
        y - 580 > view.y + view.h
      )
        continue;
      queue.push([
        y,
        (g) => {
          const w =
            key === 'church' ? 241 : key === 'pine' ? 169 : key === 'fir' ? 100 * f : 143 * f;
          g.save();
          if (p.y < y && p.y > y - (key === 'fir' ? 300 * f : 390) && Math.abs(p.x - x) < w)
            g.globalAlpha = 0.32;
          if (key === 'fir') {
            shadow(g, x, y, 59 * f, 11 * f);
            stamp(g, 'fir', x, y, f);
          } else if (key === 'lamp') {
            stamp(g, 'lamp', x, y, f);
            glow(g, x, y - 104, 66 + 8 * Math.sin(x + t), '#ffcc6f9a');
          } else {
            const type = key === 'shop' ? 'cafe' : key;
            if (key === 'cafe' || key === 'shop') {
              const flip = key === 'shop' ? -1 : 1;
              g.save();
              g.translate(x, y);
              g.scale(flip * 1.42 * f, f);
              wood(g, 32, -304, 22, 119);
              for (let j = 0; j < 9; j++)
                line(
                  g,
                  [
                    [32, -302 + 12 * j],
                    [54, -302 + 12 * j],
                  ],
                  '#53304073',
                  1.35,
                );
              rect(g, 29, -305, 28, 9, '#fbf0ff', 4);
              stamp(g, type, 0, 0, 1);
              wood(g, -30, -135, 60, 25);
              g.scale(flip, 1);
              text(g, key === 'shop' ? 'GIFTS' : 'COCOA', 0, -122, 12);
              glow(g, 0, -70, 68, '#ffb34c6d');
              g.restore();
            } else stamp(g, type, x, y, f);
            if (key === 'pine') {
              decorations.forEach((d, i) => {
                const a = treeOrnamentPoint(d, i);
                drawTreeOrnament(
                  g,
                  d,
                  x + (a.x * 1837 - 1226) * f,
                  y + (a.y * 856 - 565) * f,
                  9,
                  t,
                );
              });
              glow(g, x, y - 388, 38, '#ffe39db5');
              sparkle(g, x, y - 388, 16 + Math.sin(t) * 2);
              for (let i = 0; i < 13; i++) {
                let xx = x + Math.sin(i * 1.735) * (25 + 8 * i),
                  yy = y - 310 + 21 * i;
                glow(g, xx, yy, 12, '#ffd888b5');
                oval(g, xx, yy, 3, 3, '#ffedaa');
              }
            }
            if (key === 'church') {
              glow(g, x - 149, y - 395, 66, '#ffe39682');
              glow(g, x + 61, y - 75, 76, '#ffae5f45');
            }
            if (key === 'cafe' || key === 'shop' || key === 'house')
              for (let i = 0; i < 5; i++) {
                const a = (t * 0.2 + 0.2 * i) % 1;
                oval(
                  g,
                  x +
                    (key === 'shop' ? -1 : 1) *
                      ((key === 'house' ? 63 : 77) * f + Math.sin(a * 4) * 23),
                  y - ((key === 'house' ? 268 : 304) + a * 87) * f,
                  (9 + 11 * a) * f,
                  (8 + 6 * a) * f,
                  'rgba(251,233,255,' + 0.3 * (1 - a) + ')',
                );
              }
          }
          g.restore();
        },
      ]);
    }
    queue.push([
      1409,
      (g) => {
        const n = fx.floors || 0;
        for (let i = 0; i < Math.min(14, Math.max(2, n)); i++)
          gift(
            g,
            580 + 5 * Math.sin(i * 2),
            1415 - i * 22,
            30,
            ['#db5949', '#55b2a7', '#f29432'][i % 3],
          );
        if (n) {
          rect(g, 532, 1414, 99, 29, '#673335', 9);
          text(g, '최고 ' + n + '층', 581, 1428);
        }
      },
    ]);
    for (let i = 0; i < 6; i++) {
      const follow = i === 0 && fx.sheep > clock;
      const x = follow ? p.x - 51 : 2811 + i * 47 + Math.sin(t * 0.57 + i) * 31,
        y = follow ? p.y + 11 : 676 + Math.sin(i * 7 + t * 0.36) * 42;
      queue.push([y, (g) => sheep(g, x, y, t * 2 + i, i % 2 || follow ? 1 : -1)]);
    }
    queue.push([
      1773,
      (g) => {
        shadow(g, 831, 1773, 45, 10);
        oval(g, 831, 1740, 39, 39, '#d8d8ff');
        oval(g, 831, 1737, 34, 35, '#fff4ed');
        oval(g, 831, 1694, 28, 29, '#fffbeb');
        oval(g, 831, 1717, 28, 7, '#b72f3c');
        for (let i of [-1, 1]) oval(g, 831 + i * 9, 1690, 3.6, 4, '#453647');
        poly(
          g,
          [
            [830, 1696],
            [850, 1698],
            [830, 1702],
          ],
          '#ee7720',
        );
        const shift = fx.hat > clock ? 95 : 0;
        rect(g, 813 + shift, 1645 + shift, 36, 26, '#422f4c', 3);
        rect(g, 805 + shift, 1664 + shift, 52, 8, '#593446', 4);
      },
    ]);
    queue.push([
      1540,
      (g) => {
        const k = fx.bird > clock ? Math.sin(((fx.bird - clock) * Math.PI) / 3) : 0;
        oval(g, 2346 + 120 * k, 1521 - 143 * k, 18, 11, '#7b4050');
        oval(g, 2356 + 120 * k, 1515 - 143 * k, 10, 10, '#735165');
        oval(g, 2348 + 120 * k, 1525 - 143 * k, 12, 7, '#ff995b');
        oval(g, 2358 + 120 * k, 1512 - 143 * k, 2, 2, '#fff');
      },
    ]);
  }
  return {
    paintFloor,
    addActors,
    destroy() {
      land.width = land.height = 1;
    },
  };
}
export function paintMini(g, left, top, w, h, p, view, remotes) {
  g.save();
  g.translate(left, top);
  rect(g, 0, 0, w, h, '#101d37d9', 13);
  g.scale(w / WIDTH, h / HEIGHT);
  for (const route of roads) line(g, route, '#b5bfd187', 26);
  for (const [x, y] of [
    [1380, 1150],
    [2895, 1300],
    [748, 1404],
    [1980, 1166],
    [550, 660],
    [1926, 425],
    [2875, 720],
  ])
    oval(g, x, y, 64, 64, '#f5c679');
  for (const q of remotes) oval(g, q.x * WIDTH, q.y * HEIGHT, 43, 43, '#83ffe3');
  g.strokeStyle = '#fffae599';
  g.lineWidth = 20;
  g.strokeRect(view.x, Math.max(0, view.y), view.w, view.h + Math.min(0, view.y));
  oval(g, p.x, p.y, 114, 114, '#fff3e1');
  oval(g, p.x, p.y, 71, 71, '#ed453b');
  g.restore();
}
