import { drawAvatar } from './avatar.js';
import { BARE_PLAZA_URL, drawTreeOrnament } from './tree-decorations.js';
import { treeOrnamentPoint } from './tree-layout.js';
import { collectRibbon, createRibbonTrail } from './scene-ribbons.js';
import { arrivalSpot } from './arrival.js';
export { drawPortrait } from './avatar.js';
const ART_URL = BARE_PLAZA_URL;
const ASPECT = 1837 / 856;
const TAU = 2 * Math.PI;
const FONT = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const BASE = { color: '#c4534e', hair: '#493242', skin: '#ffd3ae', hat: 'beanie', name: '나' };
const LOCAL_START = { x: 0.477, y: 0.855 };
const villagers = [
  {
    id: 'npc-nuri',
    name: '사슴 누리',
    animal: 'deer',
    color: '#4a8e83',
    x: 0.267,
    y: 0.751,
    phase: 1.3,
    line: '반가워! 별을 따라온 동방박사 이야기는 마태복음 2장에서 만날 수 있어.',
  },
  {
    id: 'npc-bom',
    name: '토끼 봄이',
    animal: 'rabbit',
    color: '#b76585',
    x: 0.545,
    y: 0.704,
    phase: 3.2,
    line: '목자들은 밤에 양 떼를 지키다가 천사에게 기쁜 소식을 들었대. 누가복음 2장 8–12절을 찾아봐!',
  },
  {
    id: 'npc-dam',
    name: '곰 담이',
    animal: 'bear',
    color: '#ce9c46',
    x: 0.755,
    y: 0.814,
    phase: 4.7,
    line: '트리를 눌러 장식 하나를 걸어 볼래? 우리가 함께 꾸미는 성탄 트리야!',
  },
  {
    id: 'npc-sol',
    name: '여우 솔이',
    animal: 'fox',
    color: '#5e78a1',
    x: 0.866,
    y: 0.715,
    phase: 2.5,
    line: '선물은 황금과 유향과 몰약, 세 가지야. 마태복음 2장 11절에 나와!',
  },
];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
function rgb(color) {
  const match = typeof color === 'string' && color.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (!match) return [102, 103, 117];
  let code = match[1];
  if (code.length === 3) code = [...code].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(code.slice(i, i + 2), 16));
}
function tint(color, t) {
  const target = t < 0 ? [21, 20, 51] : [255, 244, 220];
  return (
    'rgb(' +
    rgb(color)
      .map((v, i) => Math.round(v + (target[i] - v) * Math.abs(t)))
      .join(',') +
    ')'
  );
}
function face(ctx, fill, points, stroke) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.05;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
function ellipse(ctx, x, y, rx, ry, fill, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx, pts, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => ctx.lineTo(...p));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function gradient(ctx, x, y, x2, y2, a, b) {
  const g = ctx.createLinearGradient(x, y, x2, y2);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function animalHead(ctx, type, blink) {
  const fur = { deer: '#bb805a', fox: '#d78347', rabbit: '#eee0d5', bear: '#a97551' }[type];
  const light = tint(fur, 0.36),
    shade = tint(fur, -0.22),
    ear = tint(fur, -0.04);
  if (type === 'rabbit') {
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign, 1);
      face(ctx, light, [
        [5, -56],
        [5, -69],
        [7, -80],
        [11, -83],
        [14, -79],
        [15, -69],
        [13, -57],
      ]);
      face(ctx, '#daa6a3', [
        [8, -60],
        [8, -72],
        [10, -79],
        [12, -76],
        [12, -68],
        [11, -61],
      ]);
      ctx.restore();
    }
  } else if (type === 'bear') {
    for (const sign of [-1, 1]) {
      ellipse(ctx, sign * 14, -58, 6.8, 6.8, ear);
      ellipse(ctx, sign * 14, -58, 3.3, 3.7, '#d4a083');
    }
  } else {
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign, 1);
      if (type === 'deer') {
        line(
          ctx,
          [
            [9, -58],
            [12, -68],
            [10, -76],
          ],
          '#775842',
          3.8,
        );
        line(
          ctx,
          [
            [12, -69],
            [17, -73],
            [17, -76],
          ],
          '#775842',
          3,
        );
        line(
          ctx,
          [
            [11, -65],
            [6, -69],
          ],
          '#775842',
          2.8,
        );
      }
      face(ctx, ear, [
        [9, -56],
        [16, -63],
        [22, -66],
        [22, -56],
        [17, -51],
      ]);
      face(ctx, type === 'fox' ? '#78493f' : '#d7a194', [
        [13, -56],
        [19.5, -62],
        [19, -55],
        [16, -53],
      ]);
      ctx.restore();
    }
  }
  face(ctx, gradient(ctx, -14, -57, 16, -32, light, shade), [
    [-17, -53],
    [-12, -59],
    [-2, -62],
    [9, -61],
    [16, -56],
    [19, -48],
    [21, -43],
    [16, -37],
    [9, -33],
    [0, -31],
    [-10, -33],
    [-17, -38],
    [-20, -44],
  ]);
  if (type === 'fox') {
    face(ctx, '#f8e6c8', [
      [-19, -44],
      [-13, -41],
      [-9, -41],
      [-4, -38],
      [0, -35],
      [5, -39],
      [11, -41],
      [18, -43],
      [18, -39],
      [11, -34],
      [1, -31],
      [-9, -33],
      [-16, -37],
    ]);
  } else {
    ellipse(ctx, 0, -38.5, type === 'rabbit' ? 6.5 : 8.3, 5.1, tint(fur, 0.67));
  }
  for (const x of [-8, 8]) {
    if (blink)
      line(
        ctx,
        [
          [x - 1.5, -44],
          [x + 1.4, -44],
        ],
        '#302b37',
        1.2,
      );
    else {
      ellipse(ctx, x, -44, 1.85, 2.75, '#342b37');
      ellipse(ctx, x - 0.4, -44.9, 0.55, 0.6, '#fff3da');
    }
    ellipse(ctx, x * 1.55, -40.5, 2.5, 1.2, 'rgba(224,151,138,.5)');
  }
  face(ctx, type === 'rabbit' ? '#bf8989' : '#584344', [
    [-2.5, -40.7],
    [-1.8, -42],
    [1.8, -42],
    [2.6, -40.7],
    [0, -38.6],
  ]);
  line(
    ctx,
    [
      [0, -38.7],
      [0, -37.4],
      [-1.6, -36.6],
    ],
    '#71544f',
    0.8,
  );
  line(
    ctx,
    [
      [0, -37.4],
      [1.6, -36.6],
    ],
    '#71544f',
    0.8,
  );
  if (type === 'deer') {
    for (const x of [-6, 0, 6]) ellipse(ctx, x, -53 - Math.cos(x) * 1.2, 1.4, 2.6, '#e2bd90');
  }
}
function character(
  ctx,
  p,
  x,
  feet,
  scale,
  t = 0,
  step = 0,
  facing = 1,
  back = false,
  portrait = false,
) {
  const color = p.color || BASE.color;
  const gait = step ? Math.sin(step) * 1.85 : 0;
  const bob = step ? -Math.abs(Math.sin(step)) * 1.1 : Math.sin(t * 2.1) * 0.32;
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(scale, scale);
  if (!portrait) {
    const shade = ctx.createRadialGradient(1, 0, 0, 1, 0, 17);
    shade.addColorStop(0, 'rgba(47,32,69,.48)');
    shade.addColorStop(0.6, 'rgba(62,42,86,.27)');
    shade.addColorStop(1, 'rgba(62,42,86,0)');
    ctx.save();
    ctx.scale(1, 0.31);
    ellipse(ctx, 1, 0, 17, 17, shade);
    ctx.restore();
  }
  ctx.scale(facing < 0 ? -1 : 1, 1);
  for (const side of [-1, 1]) {
    const foot = side * 6.3,
      lift = gait * side;
    face(ctx, '#5a4f68', [
      [foot - 3.4, -14],
      [foot + 3.4, -14],
      [foot + 3.2, -5 + lift],
      [foot - 3.2, -5 + lift],
    ]);
    face(ctx, gradient(ctx, foot - 3, -9, foot + 3, -1, '#80624f', '#473842'), [
      [foot - 3.9, -8 + lift],
      [foot + 3.5, -8 + lift],
      [foot + 3.8, -4 + lift],
      [foot + 5, -2 + lift],
      [foot + 4, 0 + lift],
      [foot - 3.8, 0 + lift],
      [foot - 4.8, -1.8 + lift],
    ]);
  }
  ctx.translate(0, bob);
  if (p.animal === 'fox') {
    face(ctx, '#c27948', [
      [9, -12],
      [17, -16],
      [21, -23],
      [22, -28],
      [27, -24],
      [26, -18],
      [21, -12],
      [14, -9],
    ]);
    face(ctx, '#efe2c9', [
      [20, -21],
      [22, -28],
      [27, -24],
      [26, -20],
      [24, -22],
      [23, -19],
    ]);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 9, -27);
    ctx.rotate(side * -0.25 + gait * side * 0.05);
    face(ctx, gradient(ctx, -3, 0, 4, 14, tint(color, 0.07), tint(color, -0.23)), [
      [-4, 0],
      [0, -2],
      [4, 0],
      [4, 12],
      [2, 14],
      [-3, 13],
      [-4, 10],
    ]);
    ellipse(ctx, 0, 14, 3.1, 3.5, p.animal ? '#b59880' : p.skin || BASE.skin);
    ctx.restore();
  }
  face(ctx, gradient(ctx, -10, -27, 12, -12, tint(color, 0.23), tint(color, -0.21)), [
    [-8, -31],
    [-3, -32],
    [6, -32],
    [10, -28],
    [12, -17],
    [13, -12],
    [9, -10],
    [-3, -9],
    [-12, -11],
    [-13, -14],
    [-11, -24],
  ]);
  face(ctx, tint(color, -0.09), [
    [7, -28],
    [10, -27],
    [11, -18],
    [13, -12],
    [9, -11],
    [7, -15],
  ]);
  line(
    ctx,
    [
      [-11, -13],
      [-5, -12],
      [5, -12],
      [10, -13],
    ],
    tint(color, 0.23),
    1,
  );
  const scarf =
    p.animal === 'deer'
      ? '#ce6b51'
      : p.animal === 'rabbit'
        ? '#91b7aa'
        : p.animal === 'bear'
          ? '#827c9e'
          : p.animal === 'fox'
            ? '#d5ad6b'
            : '#e4bd79';
  face(ctx, gradient(ctx, -9, -32, 7, -23, tint(scarf, 0.2), tint(scarf, -0.18)), [
    [-10, -33],
    [-6, -35],
    [8, -34],
    [11, -31],
    [8, -28],
    [-1, -27],
    [-9, -29],
  ]);
  if (!back) {
    face(ctx, scarf, [
      [3, -29],
      [7, -29],
      [9, -21],
      [6, -19],
      [3, -21],
    ]);
    line(
      ctx,
      [
        [5, -23],
        [8, -24],
      ],
      tint(scarf, 0.43),
      1,
    );
    for (const y of [-23, -17]) ellipse(ctx, -2, y, 0.95, 1.02, '#e9d8b3');
  }
  const blink = t % 5.4 > 5.19 && t % 5.4 < 5.35;
  animalHead(ctx, p.animal, blink);
  ctx.restore();
}
function seeded(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function makeSnow() {
  const random = seeded(9128);
  return Array.from({ length: 44 }, () => ({
    x: random(),
    y: random(),
    r: 0.5 + random() * 1.35,
    drift: random() * TAU,
    speed: 0.012 + random() * 0.03,
    alpha: 0.24 + random() * 0.52,
  }));
}
function star(ctx, x, y, size, color, points = 5) {
  const path = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? size * 0.43 : size,
      angle = (i * Math.PI) / points - Math.PI * 0.5;
    path.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  face(ctx, color, path);
}
function rounded(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function nameplate(ctx, x, y, text, local, size, viewportWidth) {
  ctx.save();
  ctx.font = '600 ' + size + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width + (local ? 23 : 16),
    h = size + 8;
  x = clamp(x, width / 2 + 3, viewportWidth - width / 2 - 3);
  const left = x - width / 2,
    top = y - h;
  rounded(ctx, left, top, width, h, h / 2, local ? 'rgba(43,37,59,.89)' : 'rgba(43,37,59,.75)');
  if (local) {
    ellipse(ctx, left + 9, y - h / 2, 2.4, 2.4, '#f7d082');
  }
  ctx.fillStyle = local ? '#fff0c9' : '#fff';
  ctx.fillText(text, x + (local ? 3 : 0), y - h / 2 + 0.4);
  ctx.restore();
}
function bubble(ctx, x, y, text, fontSize, viewportWidth) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 ' + fontSize + 'px ' + FONT;
  const w = Math.min(206, ctx.measureText(text).width + 17),
    h = fontSize + 12;
  const tail = x;
  x = clamp(x, w / 2 + 3, viewportWidth - w / 2 - 3);
  ctx.shadowColor = 'rgba(48,34,66,.23)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  rounded(ctx, x - w / 2, y - h, w, h, Math.min(12, h / 2), '#fff7e7');
  ctx.shadowColor = 'transparent';
  face(ctx, '#fff7e7', [
    [tail - 4, y - 1],
    [tail + 3, y - 1],
    [tail - 1, y + 4],
  ]);
  ctx.fillStyle = '#423b4e';
  ctx.fillText(text, x, y - h / 2 + 0.2, w - 12);
  ctx.restore();
}
function ornament(ctx, item, index, worldW, worldH, offsetX, offsetY, clock) {
  const p = treeOrnamentPoint(item, index);
  drawTreeOrnament(ctx, item, offsetX + p.x * worldW, offsetY + p.y * worldH,
    clamp(worldH * 0.016, 4.5, 11), clock);
}
function plazaFloor(x, y) {
  x = clamp(x, 0.051, 0.949);
  const fringe = Math.pow(Math.abs(x - 0.5) * 2, 3);
  const top = x > 0.767 && x < 0.865 ? 0.63 : 0.658 + fringe * 0.084;
  return { x, y: clamp(y, top, 0.962 - fringe * 0.136) };
}
function validPoint(p) {
  return p && Number.isFinite(p.x) && Number.isFinite(p.y);
}
const rankingBoard = {
  kind: 'ranking',
  name: '순위 게시판',
  x: 0.903,
  y: 0.861,
  contains: (x, y) => Math.abs(x - 0.903) < 0.052 && y > 0.71 && y < 0.872,
};
// The plaque and its icon are anchored to the building, including during a pan.
function plaque(ctx, x, y, icon, label, size, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.font = '700 14px ' + FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const width = Math.ceil(ctx.measureText(label).width) + 49;
  const edge = -width / 2;
  ctx.shadowColor = '#351a2799';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  rounded(ctx, edge - 2, -18, width + 4, 36, 10, '#56342b');
  ctx.shadowColor = 'transparent';
  rounded(ctx, edge, -17, width, 34, 9, '#e7bd76');
  rounded(ctx, edge + 1.7, -15.4, width - 3.4, 30.8, 7, active ? '#375b54' : '#1c383f');
  ctx.fillStyle = '#fff2d1';
  ctx.fillText(label, edge + 33, 1);
  ctx.translate(edge + 18, 0);
  if (icon === 'mug') {
    ctx.strokeStyle = '#f6d592';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(6, 1, 3.1, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    rounded(ctx, -7, -2.5, 13, 9, 3, '#ffda8b');
    for (const xx of [-3, 2]) line(ctx, [[xx, -5], [xx + 1, -7], [xx, -9]], '#f8d999', 1.3);
    line(ctx, [[-8, 8], [8, 8]], '#ffdb8d', 1.5);
  } else if (icon === 'game') {
    rounded(ctx, -10, -5.6, 20, 12, 5, '#f7d58e');
    line(ctx, [[-7, 0], [-1, 0]], '#344554', 1.8);
    line(ctx, [[-4, -3], [-4, 3]], '#344554', 1.8);
    ellipse(ctx, 4, 1.8, 1.45, 1.45, '#994e4a');
    ellipse(ctx, 6.5, -1.6, 1.45, 1.45, '#994e4a');
  } else {
    line(ctx, [[0, -7], [0, 6]], '#f7d58e', 2.5);
    line(ctx, [[-6, 0], [0, 6], [6, 0]], '#f7d58e', 2.5);
  }
  ctx.restore();
  return (width + 4) * size;
}
function boardArt(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, 3, 0, 37, 5.8, 'rgba(70,55,78,.22)');
  for (const side of [-1, 1]) {
    const px = side * 25;
    face(ctx, '#6c4b40', [
      [px - 2.6, -29],
      [px + 3.2, -29],
      [px + 3.2, 0],
      [px, -0.4],
      [px - 2.6, -1.7],
    ]);
    line(
      ctx,
      [
        [px - 1.3, -22],
        [px - 1.3, -2.5],
      ],
      '#ab8467',
      0.9,
    );
    ellipse(ctx, px + 0.6, -0.5, 4.5, 1.45, '#e3deec');
  }
  rounded(ctx, -40, -48, 80, 30, 4.5, '#654838');
  rounded(ctx, -41, -49.7, 80, 29, 4.5, '#d0aa72');
  rounded(ctx, -38.5, -47.4, 75, 24.5, 3.2, lit ? '#354e4b' : '#304645');
  line(
    ctx,
    [
      [-35, -44.4],
      [33, -44.4],
    ],
    '#c0aa75',
    0.65,
  );
  line(
    ctx,
    [
      [-35, -25.6],
      [33, -25.6],
    ],
    '#b19c70',
    0.65,
  );
  face(ctx, '#f3edf2', [
    [-42, -49.4],
    [-39, -52],
    [-24, -52.7],
    [-12, -51.5],
    [0, -52.3],
    [18, -51.8],
    [31, -52.4],
    [38, -51.4],
    [41, -49.1],
    [21, -49.8],
    [8, -49],
    [-10, -49.7],
    [-26, -48.8],
  ]);
  for (const xx of [-35, 33.5]) ellipse(ctx, xx, -35.1, 1.15, 1.15, '#d7bd87');
  star(ctx, -1, -52, 4.2, '#f4d48e', 4);
  ctx.font = '700 11px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff0c8';
  ctx.fillText('순위 게시판', -1, -34.5);
  ctx.restore();
}
function walkingDirection(dx, dy) {
  return Math.abs(dx) > Math.abs(dy) * 1.16
    ? dx < 0
      ? 'left'
      : 'right'
    : dy < 0
      ? 'back'
      : 'front';
}
const plazaPlaces = [
  rankingBoard,
  {
    kind: 'cafe',
    name: '코코아 카페',
    sign: { x: 0.899, y: 0.493, icon: 'mug', label: '코코아 카페' },
    x: 0.891,
    y: 0.706,
    contains: (x, y) => x > 0.85 && x < 0.99 && y > 0.363 && y < 0.701,
  },
  {
    kind: 'gifts',
    name: '트리 아래 선물',
    x: 0.661,
    y: 0.675,
    contains: (x, y) => x > 0.576 && x < 0.764 && y > 0.57 && y < 0.681,
  },
  {
    kind: 'tree',
    name: '성탄 트리',
    x: 0.674,
    y: 0.679,
    contains: (x, y) =>
      y > 0.025 && y < 0.66 && Math.abs(x - 0.67) < 0.019 + Math.max(0, y - 0.06) * 0.193,
  },
  {
    kind: 'church',
    name: '마을 교회',
    x: 0.352,
    y: 0.682,
    contains: (x, y) =>
      (x > 0.155 && x < 0.257 && y > 0.03 && y < 0.631) ||
      (x > 0.23 && x < 0.477 && y > 0.11 + Math.abs(x - 0.353) * 1.65 && y < 0.654),
  },
];
const activeKeys = [
  'arrowleft',
  'arrowright',
  'arrowup',
  'arrowdown',
  'w',
  'a',
  's',
  'd',
  'e',
  'enter',
  ' ',
];
const plazaScene = {
  area: 'plaza', start: LOCAL_START, art: ART_URL, residents: villagers,
  places: plazaPlaces, walkable: plazaFloor,
};

export function createVillage(canvas, config) {
  return createWalkScene(canvas, config, plazaScene);
}

export function createWalkScene(
  canvas,
  { profile = {}, onMove = () => {}, onInteract = () => {} } = {},
  scene,
) {
  const { area, start, places, walkable, residents } = scene;
  const plaza = area === 'plaza';
  const ribbons = createRibbonTrail(area);
  const keyboard = !(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  const ctx = canvas.getContext('2d', { alpha: false });
  const img = new Image();
  img.decoding = 'async';
  img.src = scene.art;
  const local = { ...BASE, ...profile, ...start, direction: plaza ? 'front' : 'back' };
  const remotes = new Map(),
    keys = new Set(),
    flakes = makeSnow();
  const snowballs = [];
  const footprints = [];
  const signs = [];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let decorations = [],
    w = 1,
    h = 1,
    worldW = 1,
    worldH = 1,
    offsetX = 0,
    offsetY = 0,
    dpr = 1;
  let destination = null,
    interaction = null,
    hover = null,
    frame = 0,
    last = 0,
    elapsed = 0,
    steps = 0,
    sent = 0;
  let walking = false,
    emoteText = '',
    emoteExpiry = 0,
    destroyed = false,
    cameraX = start.x,
    cameraY = start.y,
    panX = null;
  let sparkleAt = -999,
    clickPos = null,
    lastCoords = null,
    seen = true;
  let pointerStart = null;
  let arriving = false;
  const portraitSprites = new Map();
  let snowVisible = plaza && !reducedMotion;
  const oldTouch = canvas.style.touchAction,
    oldCursor = canvas.style.cursor;
  const oldTab = canvas.getAttribute('tabindex');
  if (oldTab === null) canvas.tabIndex = 0;
  if (!canvas.getAttribute('aria-label'))
    canvas.setAttribute(
      'aria-label',
      plaza ? '성탄 마을 광장. 걷거나 좌우로 밀어 둘러보세요. 마을 교회, 카페, 트리, 리본 쪽지를 누르거나 가까이에서 E 키를 누르세요.'
        : '크리스마스 카페. 카운터에서 게임을 골라요. 바닥을 눌러 걷고 책장이나 오락기를 둘러보세요.',
    );
  canvas.style.touchAction = 'none';
  const point = (x, y) => ({ x: offsetX + x * worldW, y: offsetY + y * worldH });
  function scaleAt(y) {
    return clamp(worldH, 408, 845) * (0.00137 + (y - 0.665) * 0.00165);
  }
  function positionCamera() {
    offsetX = clamp(w / 2 - cameraX * worldW, w - worldW, 0);
    // Keep the steeple in frame on arrival, then reveal more snow as we walk south.
    offsetY = clamp(h * 0.938 - cameraY * worldH, h - worldH, 0);
  }
  function getMapPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (((event.clientX - rect.left) * w) / rect.width - offsetX) / worldW,
      y: (((event.clientY - rect.top) * h) / rect.height - offsetY) / worldH,
    };
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    w = box.width;
    h = box.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    worldW = Math.max(w * (plaza ? 1.24 : 1.14), h * ASPECT);
    worldH = worldW / ASPECT;
    positionCamera();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const visibility =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            seen = Boolean(entries[0]?.isIntersecting);
          },
          { rootMargin: '90px' },
        )
      : null;
  visibility?.observe(canvas);
  function hit(p) {
    const ribbon = ribbons.hit(p, worldW, worldH);
    if (ribbon) return ribbon;
    for (const sign of signs) {
      if (Math.abs(p.x - sign.x) * worldW <= sign.width / 2 && Math.abs(p.y - sign.y) * worldH <= 23)
        return sign.place;
    }
    for (const npc of residents) {
      const xs = Math.abs(p.x - npc.x) * worldW,
        ys = (npc.y - p.y) * worldH,
        scale = scaleAt(npc.y);
      if (xs < Math.max(14, 24 * scale) && ys >= -4 && ys < 86 * scale)
        return { ...npc, kind: 'npc' };
    }
    return places.find((place) => place.contains(p.x, p.y)) || null;
  }
  function interactNear() {
    const note = ribbons.near(local);
    if (note) return trigger(note);
    const options = [...places, ...residents.map((v) => ({ ...v, kind: 'npc' }))].map((o) => ({
      o,
      d: Math.hypot((o.x - local.x) * ASPECT, o.y - local.y),
    }));
    options.sort((a, b) => a.d - b.d);
    if (options[0].d < 0.235) trigger(options[0].o);
  }
  function trigger(what) {
    interaction = null;
    destination = null;
    keys.clear();
    if (what.kind === 'ribbon') {
      if (ribbons.active(what) && ribbons.near(local) === what) collectRibbon(onInteract, what, local);
      return;
    }
    onInteract(what.kind, what.line);
  }
  function tap(e) {
    if (e.button !== undefined && e.button !== 0) return;
    canvas.focus({ preventScroll: true });
    const p = getMapPoint(e),
      object = hit(p);
    if (object) {
      interaction = object;
      const beside = object.kind === 'npc' ? (local.x < object.x ? -0.044 : 0.044) : 0;
      destination = object.at ? walkable(object.at.x, object.at.y) : walkable(object.x + beside, object.y + 0.009);
    } else if (p.y >= (plaza ? 0.615 : 0.57)) {
      interaction = null;
      destination = walkable(p.x, p.y);
    } else return;
    keys.clear();
    panX = null;
    clickPos = destination;
    sparkleAt = elapsed;
  }
  function press(e) {
    if (pointerStart || (e.button !== undefined && e.button !== 0)) return;
    pointerStart = { id: e.pointerId, x: e.clientX, y: e.clientY, cameraX, moved: false };
    canvas.setPointerCapture?.(e.pointerId);
  }
  function release(e) {
    const start = pointerStart;
    pointerStart = null;
    if (
      !start || start.moved ||
      start.id !== e.pointerId ||
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12
    )
      return;
    tap(e);
  }
  function cancelPress() {
    pointerStart = null;
  }
  function pointerHover(e) {
    if (pointerStart && pointerStart.id === e.pointerId) {
      const delta = e.clientX - pointerStart.x;
      if (Math.abs(delta) > 9) pointerStart.moved = true;
      if (pointerStart.moved) {
        const half = w / worldW / 2;
        panX = clamp(pointerStart.cameraX - delta / worldW, half, 1 - half);
        cameraX = panX;
        positionCamera();
      }
      return;
    }
    if (e.pointerType === 'touch') return;
    const p = getMapPoint(e);
    hover = hit(p);
    canvas.style.cursor = hover ? 'pointer' : p.y > 0.65 ? 'crosshair' : oldCursor;
  }
  function unhover() {
    hover = null;
  }
  function down(e) {
    const target = document.activeElement;
    if (target !== canvas && target !== document.body) return;
    if (
      !seen ||
      document.hidden ||
      document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden])')
    )
      return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (!activeKeys.includes(key)) return;
    if (key === 'e' || key === 'enter' || key === ' ') {
      if (target !== canvas && key !== 'e') return;
      e.preventDefault();
      if (!e.repeat) interactNear();
      return;
    }
    e.preventDefault();
    if (target !== canvas) canvas.focus({ preventScroll: true });
    keys.add(key);
    panX = null;
    interaction = null;
    destination = null;
  }
  function up(e) {
    keys.delete(e.key.toLowerCase());
  }
  function blur() {
    keys.clear();
    pointerStart = null;
  }
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', cancelPress);
  canvas.addEventListener('lostpointercapture', cancelPress);
  canvas.addEventListener('pointermove', pointerHover);
  canvas.addEventListener('pointerleave', unhover);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  function sendPosition() {
    if (
      lastCoords &&
      lastCoords.x === local.x &&
      lastCoords.y === local.y &&
      lastCoords.direction === local.direction
    )
      return;
    lastCoords = { x: local.x, y: local.y, direction: local.direction };
    onMove(lastCoords);
    sent = elapsed;
  }
  function throwSnow(from) {
    const candidates = [local, ...remotes.values(), ...residents].filter((p) => p !== from);
    candidates.sort(
      (a, b) =>
        Math.hypot((a.x - from.x) * ASPECT, a.y - from.y) -
        Math.hypot((b.x - from.x) * ASPECT, b.y - from.y),
    );
    const target =
      candidates.find((p) => Math.hypot((p.x - from.x) * ASPECT, p.y - from.y) > 0.045) ||
      candidates[0];
    const endX = target ? target.x : clamp(from.x + 0.13, 0.1, 0.9);
    const endY = target ? target.y : from.y;
    const direction = endX < from.x ? -1 : 1;
    const sourceScale = scaleAt(from.y),
      targetScale = scaleAt(endY);
    const white = {
      x: from.x + (direction * 10 * sourceScale) / worldW,
      y: from.y - (20 * sourceScale) / worldH,
      endX,
      endY: endY - (39 * targetScale) / worldH,
      born: elapsed,
      direction,
    };
    if (snowballs.length >= 32) snowballs.shift();
    snowballs.push(white);
  }
  function update(dt) {
    let dx =
      (keys.has('arrowright') || keys.has('d') ? 1 : 0) -
      (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    let dy =
      (keys.has('arrowdown') || keys.has('s') ? 1 : 0) -
      (keys.has('arrowup') || keys.has('w') ? 1 : 0);
    const speed = plaza ? 0.294 : 0.33;
    if (destination && !dx && !dy) {
      dx = (destination.x - local.x) * ASPECT;
      dy = destination.y - local.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= dt * speed + 0.002) {
        local.x = destination.x;
        local.y = destination.y;
        destination = null;
        dx = dy = 0;
        sendPosition();
        if (interaction) trigger(interaction);
      }
    }
    const length = Math.hypot(dx, dy),
      wasWalking = walking;
    walking = false;
    if (length > 0.0001) {
      const next = walkable(
        local.x + ((dx / length) * speed * dt) / ASPECT,
        local.y + (dy / length) * speed * dt,
      );
      const distance = Math.hypot((next.x - local.x) * ASPECT, next.y - local.y);
      walking = distance > 0.00001;
      local.x = next.x;
      local.y = next.y;
      local.direction = walkingDirection(dx, dy);
      const lastStride = Math.floor(steps / Math.PI);
      steps += distance * 40;
      if (plaza && !reducedMotion && Math.floor(steps / Math.PI) !== lastStride) {
        footprints.push({ x: local.x, y: local.y, angle: Math.atan2(dy, dx), side: lastStride % 2 ? -1 : 1, born: elapsed });
      }
      if (elapsed - sent > 0.12) sendPosition();
    } else if (wasWalking) {
      sendPosition();
    }
    for (const remote of remotes.values()) {
      const x = remote.x,
        y = remote.y;
      remote.x += (remote.tx - x) * Math.min(1, dt * 10);
      remote.y += (remote.ty - y) * Math.min(1, dt * 10);
      const dx = remote.x - x,
        dy = remote.y - y;
      const travelled = Math.hypot(dx * ASPECT, dy);
      remote.walk = travelled > 0.00013;
      if (remote.walk && !remote.direction)
        remote.travelDirection = walkingDirection(dx * ASPECT, dy);
      if (remote.walk) remote.step += travelled * 40;
    }
    const half = w / Math.max(1, worldW) / 2;
    const follow = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
    cameraX = clamp(cameraX + ((panX ?? local.x) - cameraX) * follow, half, 1 - half);
    cameraY += (local.y - cameraY) * follow;
    positionCamera();
  }
  function paintPerson(p, isLocal, isNPC) {
    const pos = point(p.x, p.y),
      scale = scaleAt(p.y);
    if (pos.x < -42 || pos.x > w + 42) return;
    const name = String(p.name || '마을 친구').slice(0, 16);
    const active = isLocal ? walking : p.walk;
    const step = active ? (isLocal ? steps : p.step) : 0;
    const phase = elapsed + (p.phase || 0);
    const speech = isLocal
      ? emoteExpiry > Date.now()
        ? emoteText
        : ''
      : p.emote && (!p.emoteUntil || p.emoteUntil > Date.now())
        ? p.emote
        : '';
    if (!isNPC) {
      drawAvatar(ctx, p, pos.x, pos.y, scale, {
        direction: p.direction || p.travelDirection || 'front',
        step: reducedMotion ? 0 : step,
        time: reducedMotion ? 1 : phase,
        emotion: speech,
      });
    } else {
      const pulse = !reducedMotion && phase % 5.4 > 5.19 && phase % 5.4 < 5.35 ? 5.25 : 1;
      const faceDir = p.animal === 'fox' || p.animal === 'rabbit' ? -1 : 1;
      const spriteKey = p.id + ':' + pulse;
      let sprite = portraitSprites.get(spriteKey);
      if (!sprite) {
        sprite = document.createElement('canvas');
        sprite.width = 140;
        sprite.height = 190;
        character(sprite.getContext('2d'), p, 70, 180, 2, pulse, 0, faceDir);
        portraitSprites.set(spriteKey, sprite);
      }
      ctx.drawImage(sprite, pos.x - 35 * scale, pos.y - 90 * scale, 70 * scale, 95 * scale);
    }
    const fontSize = clamp(h * 0.0275, 10, 13);
    const top =
      pos.y -
      (p.animal === 'rabbit' || p.species === 'rabbit' ? 86 : p.animal === 'deer' ? 79 : 76) *
        scale;
    if (speech) bubble(ctx, pos.x, top - 5, String(speech).slice(0, 18), fontSize + 1, w);
    else if (isLocal || !isNPC || hover?.id === p.id)
      nameplate(ctx, pos.x, top - 2, name, isLocal, fontSize, w);
    else if (!reducedMotion && p.id === 'npc-nuri' && elapsed % 57 < 8)
      bubble(ctx, pos.x, top - 2, '메리 크리스마스!', fontSize, w);
  }
  function paintSnowballs() {
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const ball = snowballs[i],
        age = elapsed - ball.born;
      if (age > 1.02) {
        snowballs.splice(i, 1);
        continue;
      }
      const start = point(ball.x, ball.y),
        end = point(ball.endX, ball.endY);
      const radius = clamp(worldH * 0.0125, 3.3, 7);
      const flight = 0.55;
      if (age < flight) {
        const k = age / flight;
        const location = (q) => ({
          x: start.x + (end.x - start.x) * q,
          y: start.y + (end.y - start.y) * q - Math.sin(Math.PI * q) * worldH * 0.105,
        });
        const current = location(k),
          trail = location(Math.max(0, k - 0.085)),
          ground = point(
            ball.x + (ball.endX - ball.x) * k,
            ball.y + (ball.endY - ball.y) * k + 0.085,
          );
        ellipse(ctx, ground.x, ground.y, radius * 1.3, radius * 0.42, 'rgba(71,57,98,.20)');
        line(
          ctx,
          [
            [trail.x, trail.y],
            [current.x, current.y],
          ],
          'rgba(235,249,255,.65)',
          radius * 0.85,
        );
        ellipse(
          ctx,
          current.x,
          current.y,
          radius,
          radius,
          gradient(
            ctx,
            current.x,
            current.y - radius,
            current.x + radius,
            current.y + radius,
            '#ffffff',
            '#8bb9e4',
          ),
        );
        ellipse(
          ctx,
          current.x - radius * 0.32,
          current.y - radius * 0.35,
          radius * 0.28,
          radius * 0.2,
          '#fff',
        );
      } else {
        const m = (age - flight) / 0.47;
        ctx.save();
        ctx.globalAlpha = 1 - m;
        for (let j = 0; j < 9; j++) {
          const angle = (j / 9) * TAU + 0.1 * ball.direction;
          const spread = radius * (0.65 + m * (3.1 + (j % 3)));
          const x = end.x + Math.cos(angle) * spread,
            y = end.y + Math.sin(angle) * spread + radius * m * m * 1.85;
          ellipse(
            ctx,
            x,
            y,
            radius * (0.32 + (j % 3) * 0.07),
            radius * (0.32 + (j % 3) * 0.07),
            j % 3 === 0 ? '#b6ddf1' : '#fff',
          );
        }
        ctx.restore();
      }
    }
  }
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, offsetX, offsetY, worldW, worldH);
    else {
      ctx.fillStyle = '#29335c';
      ctx.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < decorations.length; i++)
      ornament(ctx, decorations[i], i, worldW, worldH, offsetX, offsetY, elapsed);
    signs.length = 0;
    for (const place of places) {
      if (!place.sign) continue;
      const { x, y, label, icon } = place.sign;
      const pos = point(x, y);
      const near = Math.hypot((local.x - place.x) * ASPECT, local.y - place.y) < 0.137;
      const title = near && keyboard ? 'E · ' + label : label;
      const width = plaque(ctx, pos.x, pos.y, icon, title, clamp(worldH / 680, 0.87, 1.13), near || hover === place);
      signs.push({ x, y, width, place });
    }
    while (footprints.length && elapsed - footprints[0].born > 2.5) footprints.shift();
    for (const foot of footprints) {
      const pos = point(foot.x, foot.y), scale = scaleAt(foot.y);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(foot.angle);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, 1 - (elapsed - foot.born) / 2.5);
      ellipse(ctx, -4, 4.1 * foot.side, 4.4, 2.2, '#574e902f');
      ellipse(ctx, -6, 4.1 * foot.side + 1.8, 3.1, 0.7, '#fffaff88');
      ctx.restore();
    }
    if (clickPos && elapsed - sparkleAt < 0.9) {
      const p = point(clickPos.x, clickPos.y),
        n = (elapsed - sparkleAt) / 0.9;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,245,203,' + (1 - n) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 6 + n * 10, 2.3 + n * 3.9, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    const people = [...residents, ...remotes.values(), local];
    if (plaza) {
      const pos = point(rankingBoard.x, rankingBoard.y);
      boardArt(ctx, pos.x, pos.y, clamp(worldH / 466, 0.96, 1.78), hover?.kind === 'ranking');
    }
    people.sort((a, b) => a.y - b.y);
    for (const person of people) paintPerson(person, person === local, Boolean(person.animal));
    paintSnowballs();
    ribbons.draw(ctx, local, w, worldW, worldH, offsetX, offsetY, elapsed, reducedMotion, keyboard);
    if (snowVisible) {
      for (const flake of flakes) {
        const fy = ((flake.y + elapsed * flake.speed) % 1.03) * h - 3;
        const fx =
          ((flake.x + 0.02 * Math.sin(elapsed * 0.48 + flake.drift) + elapsed * 0.007) % 1.04) * w -
          3;
        ellipse(ctx, fx, fy, flake.r, flake.r, 'rgba(246,245,255,' + flake.alpha + ')');
      }
    }
  }
  function loop(stamp) {
    if (destroyed) return;
    if (!last) last = stamp;
    const dt = (stamp - last) / 1000;
    if (dt >= 1 / (keys.size || destination || pointerStart ? 64 : 32)) {
      last = stamp;
      if (seen && !document.hidden) {
        elapsed += Math.min(dt, 0.07);
        update(Math.min(dt, 0.07));
        render();
      }
    }
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);
  return {
    setPlayers(players = []) {
      const rows = Array.isArray(players) ? players : Object.values(players || {});
      if (arriving) {
        arriving = false;
        if (!destination && !keys.size) destination = arrivalSpot(area, local, rows);
      }
      const ids = new Set();
      for (const row of rows) {
        if (!row?.id || row.id === local.id || (row.area && row.area !== area) || !validPoint(row)) continue;
        ids.add(row.id);
        const next = walkable(row.x, row.y),
          old = remotes.get(row.id);
        const toss =
          row.emote === '눈송이 퐁!' &&
          (!row.emoteUntil || row.emoteUntil > Date.now()) &&
          (!old || old.emote !== row.emote || old.emoteUntil !== row.emoteUntil);
        if (old) {
          const { x, y, ...rest } = row;
          Object.assign(old, rest, { tx: next.x, ty: next.y });
        } else
          remotes.set(row.id, {
            ...BASE,
            ...row,
            ...next,
            tx: next.x,
            ty: next.y,
            step: 0,
            travelDirection: 'front',
          });
        if (toss) throwSnow(remotes.get(row.id));
      }
      for (const id of remotes.keys()) if (!ids.has(id)) remotes.delete(id);
    },
    setProfile(next = {}) {
      Object.assign(local, next);
      remotes.delete(local.id);
    },
    setPosition(position) {
      if (validPoint(position)) {
        Object.assign(local, walkable(position.x, position.y));
        arriving = !plaza;
        if (['front', 'back', 'left', 'right'].includes(position.direction))
          local.direction = position.direction;
        destination = null;
        interaction = null;
        keys.clear();
        footprints.length = 0;
        clickPos = null;
        hover = null;
        walking = false;
        steps = 0;
        cameraX = local.x;
        cameraY = local.y;
        panX = null;
        pointerStart = null;
        lastCoords = null;
        positionCamera();
      }
    },
    setCollectedRibbons(ids) {
      ribbons.setCollected(ids);
    },
    setDecorations(list = []) {
      decorations = Array.isArray(list) ? list.slice(-120) : [];
    },
    emote(text) {
      emoteText = String(text || '').slice(0, 18);
      emoteExpiry = Date.now() + 3500;
      if (emoteText === '눈송이 퐁!') throwSnow(local);
    },
    setSnow(enabled) {
      snowVisible = plaza && Boolean(enabled) && !reducedMotion;
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility?.disconnect();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', cancelPress);
      canvas.removeEventListener('lostpointercapture', cancelPress);
      canvas.removeEventListener('pointermove', pointerHover);
      canvas.removeEventListener('pointerleave', unhover);
      canvas.style.touchAction = oldTouch;
      canvas.style.cursor = oldCursor;
      if (oldTab === null) canvas.removeAttribute('tabindex');
      portraitSprites.clear();
    },
  };
}
