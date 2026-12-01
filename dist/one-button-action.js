import {
  createOneButtonKit,
  paintNight,
  drawStar,
  drawSheep,
  drawAvatarAt,
  clamp,
} from './one-button-kit.js';
import { drawAvatar } from './avatar.js';

// All four games accept one decision per encounter. Coordinates belong to the 640 × 360 stage.
const games = {
  race: {
    title: '별빛 낙타 레이스',
    instruction: '금빛 발자국이 낙타 발밑에 오면 한 번 눌러 점프해요.',
    button: '점프',
    total: 18,
    zones: ['별빛 장터', '바람 부는 언덕', '베들레헴 성문'],
    time: [2.7, 2.18, 1.78],
    perfect: [570, 595, 625],
    good: [355, 380, 410],
    bonus: 12,
    result: '별이 머문 집에 도착했어요',
  },
  escape: {
    title: '헤롯을 피해라',
    instruction: '■ 멈춤에서는 기다리고, 발자국이 켜져 “걸어요”가 보이면 한 번 눌러요.',
    button: '한 걸음',
    total: 15,
    zones: ['잠든 성문', '올리브 숲길', '이집트로 가는 길'],
    time: [3.1, 2.6, 2.24],
    perfect: [680, 715, 760],
    good: [435, 465, 510],
    bonus: 13,
    result: '등불 길의 마지막 밤을 지났어요',
  },
  stars: {
    title: '목자의 여정',
    instruction: '양이 울타리 앞 금빛 원에 다가오면 한 번 눌러 불러요.',
    button: '양 부르기',
    total: 15,
    zones: ['별빛 풀밭', '달빛 시냇가', '구유 곁의 우리'],
    time: [3.0, 2.55, 2.2],
    perfect: [685, 720, 765],
    good: [445, 475, 510],
    bonus: 12,
    result: '목장의 양들을 돌보았어요',
  },
  snowball: {
    title: '눈덩이 명사수',
    instruction: '조준 고리가 저절로 움직여요. 표적 한가운데와 겹칠 때 한 번 눌러요.',
    button: '눈덩이 던지기',
    total: 15,
    zones: ['눈사람 골목', '펭귄의 썰매장', '별빛 겨울 축제'],
    time: [2.9, 2.4, 1.98],
    perfect: [1440, 1510, 1630],
    good: [875, 960, 1040],
    bonus: 25,
    result: '축제 사격장의 마지막 종이 울렸어요',
  },
};
const animals = ['솜이', '보리', '구름', '초롱', '별이'];
const rocks = ['crate', 'hay', 'stream', 'pot', 'stone', 'plank'];
const phases = [0.02, -0.13, 0.14, 0.06, -0.06, 0.12, -0.09];
const raceJumpDurations = [1.15, 0.95, 0.78];
const arrowGold = '#ffe19b',
  pale = '#fff4d9';
const fraction = (a, b) => clamp(a / b, 0, 1);
const blend = (a, b, t) => a + (b - a) * t;
export function courseFor(id, seed) {
  const config = games[id],
    course = [];
  let start = 0;
  const offset = Math.abs(Math.trunc(Number(seed) || 0)) % phases.length;
  for (let i = 0; i < config.total; i++) {
    const stage = Math.floor(i / (config.total / 3)),
      phase = phases[(i + offset) % phases.length];
    const duration = config.time[stage] + phase * 0.9;
    let centre = duration * 0.48 + phase;
    if (id === 'escape') centre = duration * 0.56 + phase * 1.9;
    if (id === 'stars') centre = duration * 0.56 + phase;
    if (id === 'snowball') centre = duration * [0.41, 0.59, 0.5, 0.64, 0.39][(i + offset) % 5];
    const great = (id === 'snowball' ? [0.23, 0.18, 0.14] : [0.24, 0.19, 0.14])[stage],
      wide = (id === 'escape' ? [0.55, 0.43, 0.34] : [0.47, 0.38, 0.29])[stage];
    course.push({
      i,
      start,
      stage,
      duration,
      centre,
      great,
      wide,
      dir: (i + offset) % 2 ? 1 : -1,
    });
    start += duration;
  }
  return course;
}
function circle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function oval(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function line(g, x1, y1, x2, y2, color, width = 2) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
function shape(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
  g.fill();
}
function rounded(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function outlined(g, x, y, r, col, width = 2) {
  g.lineWidth = width;
  g.strokeStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}
function sprite(g, x, y, scale, paint) {
  g.save();
  g.translate(x, y);
  g.scale(scale, Math.abs(scale));
  paint(g);
  g.restore();
}
function lamp(g, x, y, size = 1) {
  sprite(g, x, y, size, (c) => {
    oval(c, 0, -27, 21, 23, 'rgba(247,195,106,.13)');
    line(c, 0, 0, 0, -22, '#725756', 4);
    shape(
      c,
      [
        [-7, -36],
        [0, -42],
        [8, -35],
        [6, -22],
        [-6, -22],
      ],
      '#92715f',
    );
    shape(
      c,
      [
        [-4, -34],
        [5, -34],
        [4, -26],
        [-4, -26],
      ],
      '#ffe1a0',
    );
  });
}
function palm(g, x, y, size = 1) {
  sprite(g, x, y, size, (c) => {
    oval(c, 0, 0, 22, 5, '#867f79');
    shape(
      c,
      [
        [-5, 0],
        [0, -46],
        [6, -51],
        [4, 0],
      ],
      '#8a735f',
    );
    for (const [dx, dy] of [
      [-33, -7],
      [-25, 5],
      [-12, 18],
      [20, 14],
      [32, 3],
      [17, -16],
    ]) {
      shape(
        c,
        [
          [2, -43],
          [dx * 0.48, -48 + dy * 0.62],
          [dx, -42 + dy],
          [dx * 0.48, -42 + dy * 0.2],
        ],
        dx < 0 ? '#698c78' : '#88a08a',
      );
    }
  });
}
function cottage(g, x, y, s = 1, light = false) {
  sprite(g, x, y, s, (c) => {
    oval(c, 0, 0, 32, 5, 'rgba(61,57,71,.19)');
    shape(
      c,
      [
        [-25, -1],
        [-25, -35],
        [6, -43],
        [30, -34],
        [29, -2],
        [6, 4],
      ],
      '#c6a38f',
    );
    shape(
      c,
      [
        [6, 4],
        [6, -33],
        [30, -34],
        [29, -2],
      ],
      '#a88b85',
    );
    shape(
      c,
      [
        [-31, -36],
        [4, -49],
        [36, -36],
        [6, -28],
      ],
      '#e1c3a5',
    );
    rounded(c, -17, -26, 9, 12, 2, light ? '#ffe09a' : '#a38678');
    rounded(c, -3, -20, 10, 22, 4, '#786971');
    rounded(c, 14, -23, 7, 11, 1, '#dfc091');
  });
}
function shop(g, x, y, s) {
  sprite(g, x, y, s, (c) => {
    line(c, -23, 0, -23, -43, '#826e64', 4);
    line(c, 22, 0, 22, -43, '#826e64', 4);
    shape(
      c,
      [
        [-30, -41],
        [-18, -54],
        [23, -54],
        [31, -41],
      ],
      '#d6b18c',
    );
    for (let j = 0; j < 6; j++)
      rounded(c, -30 + j * 10, -42, 10, 10, 3, j % 2 ? '#d58e7f' : '#f1d7a2');
    rounded(c, -25, -13, 52, 13, 2, '#a77d67');
    for (let i = 0; i < 5; i++)
      circle(c, -19 + i * 9, -15 - (i % 2) * 2, 5, i % 2 ? '#c77f72' : '#edc985');
  });
}
function olive(g, x, y, s = 1) {
  sprite(g, x, y, s, (c) => {
    oval(c, 0, 0, 23, 5, 'rgba(76,81,73,.17)');
    shape(
      c,
      [
        [-5, 0],
        [-2, -31],
        [-11, -45],
        [-6, -47],
        [3, -39],
        [9, -52],
        [13, -49],
        [5, -29],
        [5, 0],
      ],
      '#88756c',
    );
    for (const [a, b, r, col] of [
      [-11, -43, 16, '#739187'],
      [11, -48, 18, '#7e9b86'],
      [0, -59, 14, '#a2b49a'],
      [-14, -54, 9, '#94ab94'],
    ])
      circle(c, a, b, r, col);
  });
}
function rail(g, x, y, w, shade = '#a08269') {
  for (let i = 0; i <= Math.floor(w / 25); i++) rounded(g, x + i * 25 - 2, y - 21, 4, 24, 2, shade);
  line(g, x, y - 15, x + w, y - 15, shade, 3.5);
  line(g, x, y - 6, x + w, y - 6, shade, 3.5);
}
function lanternWindow(g, x, y, w) {
  const h = w * 1.3;
  rounded(g, x, y, w, h, 3, '#6d5967');
  rounded(g, x + 3, y + 3, w - 6, h - 6, 2, '#f4c982');
  line(g, x + w / 2, y + 2, x + w / 2, y + h - 2, '#8d7168', 2);
}
function background(g, id, stage) {
  const variant = id === 'snowball' ? 'snow' : id === 'stars' ? 'field' : 'desert';
  paintNight(g, 0, { variant, stage });
  if (id === 'race') {
    for (let i = 0; i < 13; i++) {
      const x = i * 59 - 15,
        base = 211 + ((i * 7) % 14);
      if (stage === 0 && i % 3 === 0) shop(g, x, base, 0.67);
      else if (stage === 1 || i % 4 === 1) palm(g, x, base, 0.64 + (i % 3) * 0.1);
      else cottage(g, x, base, 0.63 + (i % 4) * 0.09, stage === 2);
    }
    const soil = ['#a7867a', '#a38680', '#a5828c'][stage],
      sand = ['#e7c5a1', '#d8c9a8', '#dfc5b6'][stage];
    shape(
      g,
      [
        [0, 235],
        [82, 227],
        [178, 235],
        [243, 231],
        [375, 235],
        [510, 227],
        [640, 231],
        [640, 360],
        [0, 360],
      ],
      sand,
    );
    g.fillStyle = soil;
    g.fillRect(0, 275, 640, 85);
    g.fillStyle = '#c39d89';
    g.fillRect(0, 269, 640, 7);
    for (let i = 0; i < 51; i++) {
      const x = (i * 79) % 640,
        y = 289 + ((i * 17) % 66);
      line(g, x, y, x + 7 + (i % 5) * 2, y - 2, 'rgba(245,215,178,.28)', 2);
    }
    if (stage === 2) {
      lamp(g, 34, 243, 0.78);
      lamp(g, 599, 239, 0.81);
    }
  } else if (id === 'escape') {
    for (let i = 0; i < 10; i++) {
      const x = 17 + i * 70,
        y = 223 + ((i * 7) % 13);
      if (stage === 1) olive(g, x, y, 0.66 + (i % 4) * 0.1);
      else if (stage === 2 || i % 3 === 0) palm(g, x, y, 0.7 + (i % 3) * 0.12);
      else cottage(g, x, y, 0.8, true);
    }
    shape(
      g,
      [
        [0, 244],
        [200, 222],
        [395, 245],
        [640, 213],
        [640, 360],
        [0, 360],
      ],
      stage === 1 ? '#9fa695' : '#c7ac94',
    );
    shape(
      g,
      [
        [0, 322],
        [138, 289],
        [350, 278],
        [509, 225],
        [640, 209],
        [640, 236],
        [535, 253],
        [379, 307],
        [127, 319],
        [0, 350],
      ],
      '#e9cda7',
    );
    lamp(g, 46, 306, 1.06);
    lamp(g, 531, 256, 0.74);
    if (stage === 0) {
      shape(
        g,
        [
          [534, 218],
          [534, 155],
          [547, 155],
          [547, 164],
          [563, 164],
          [563, 153],
          [576, 153],
          [576, 166],
          [591, 166],
          [591, 154],
          [604, 154],
          [604, 220],
        ],
        '#a38b87',
      );
      lanternWindow(g, 556, 177, 11);
    }
  } else if (id === 'stars') {
    for (let i = 0; i < 7; i++)
      if (i % 2) olive(g, 33 + i * 94, 210 + (i % 3) * 6, 0.7);
      else cottage(g, 20 + i * 100, 216, 0.67, stage === 2);
    shape(
      g,
      [
        [0, 232],
        [80, 214],
        [195, 218],
        [302, 209],
        [428, 223],
        [510, 206],
        [640, 210],
        [640, 360],
        [0, 360],
      ],
      ['#b2b697', '#a5b4a0', '#c1b99c'][stage],
    );
    if (stage === 1) {
      g.strokeStyle = '#90b8c1';
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(0, 246);
      g.bezierCurveTo(123, 224, 125, 272, 238, 233);
      g.stroke();
    }
    for (let i = 0; i < 53; i++) {
      const x = (i * 97 + 12) % 640,
        y = 235 + ((i * 63) % 109);
      line(g, x, y, x + 3, y - 4, '#8d9c7b', 2);
      if (i % 7 === 0) circle(g, x + 2, y - 4, 2, '#e9d7b0');
    }
    rail(g, 446, 229, 169);
    rail(g, 609, 276, 26);
    lamp(g, 454, 232, 0.76);
    if (stage === 2) {
      cottage(g, 576, 207, 0.94, true);
      drawStar(g, 576, 151, 7, '#ffdc8d');
    }
  } else {
    const shelf = ['#8c706b', '#827077', '#826b75'][stage];
    for (let i = 0; i < 7; i++) cottage(g, i * 101 - 3, 201 + (i % 3) * 5, 0.66, true);
    shape(
      g,
      [
        [0, 217],
        [96, 200],
        [176, 210],
        [312, 197],
        [420, 211],
        [523, 191],
        [640, 207],
        [640, 360],
        [0, 360],
      ],
      '#c3d6d5',
    );
    rounded(g, -6, 260, 652, 29, 5, shelf);
    rounded(g, -5, 255, 650, 9, 4, '#edf1df');
    line(g, 0, 276, 640, 276, '#c09d84', 2.5);
    rounded(g, 0, 315, 640, 48, 1, '#92786e');
    line(g, 0, 314, 640, 314, '#dfbc91', 5);
    g.fillStyle = '#e3c49f';
    g.fillRect(0, 0, 640, 17);
    for (let i = 0; i < 20; i++) rounded(g, i * 32, -6, 32, 30, 7, i % 2 ? '#e6c99e' : '#b77c78');
    g.strokeStyle = '#64605d';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 25);
    g.bezierCurveTo(106, 57, 213, 54, 322, 27);
    g.bezierCurveTo(423, 54, 527, 49, 640, 24);
    g.stroke();
    for (let i = 0; i < 16; i++) {
      const x = 19 + i * 40,
        y = 30 + Math.abs(Math.sin(x / 103)) * 15;
      circle(g, x, y, 7, 'rgba(255,220,150,.14)');
      circle(g, x, y, 2.7, '#ffe09a');
    }
    lamp(g, 36, 246, 0.9);
    lamp(g, 598, 243, 0.83);
  }
}
function plate(g, cx, y, text, color = '#efe1c9', w = 128) {
  rounded(g, cx - w / 2, y - 16, w, 32, 15, 'rgba(43,48,64,.85)');
  g.font = 'bold 17px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, cx, y + 0.5, w - 12);
}
function signalHalo(g, x, y, rx, ry, color) {
  oval(g, x, y, rx, ry, color);
  g.strokeStyle = '#fff1bd';
  g.lineWidth = 2.4;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.stroke();
}

function camel(g, x, y, t, air, reduced) {
  sprite(g, x, y, 1.32, (c) => {
    for (const [index, p] of [-23, -12, 13, 23].entries()) {
      const angle = reduced
        ? 0
        : air
          ? 0.16 * (index % 2 ? 1 : -1)
          : Math.sin(t * 11 + index * 2.05) * 0.32;
      c.save();
      c.translate(p, -21);
      c.rotate(angle);
      shape(
        c,
        [
          [-3, 0],
          [3, 0],
          [4, 10],
          [1, 19],
          [6, 21],
          [5, 23],
          [-3, 22],
          [-3, 17],
          [0, 10],
        ],
        index % 2 ? '#bf8b64' : '#ae795e',
      );
      c.restore();
    }
    shape(
      c,
      [
        [-32, -21],
        [-35, -32],
        [-30, -38],
        [-21, -40],
        [-15, -48],
        [-9, -49],
        [-3, -44],
        [2, -42],
        [8, -48],
        [15, -48],
        [22, -41],
        [28, -43],
        [32, -53],
        [36, -66],
        [42, -69],
        [48, -64],
        [54, -63],
        [57, -58],
        [50, -54],
        [41, -55],
        [39, -43],
        [32, -29],
        [23, -20],
        [8, -16],
        [-14, -16],
      ],
      '#dda774',
    );
    shape(
      c,
      [
        [-26, -36],
        [-16, -39],
        [-5, -38],
        [10, -41],
        [19, -35],
        [16, -23],
        [-18, -25],
      ],
      '#b86c70',
    );
    line(c, -18, -34, 12, -32, '#ebc38d', 3);
    line(c, 39, -54, 17, -39, '#a47b66', 2);
    circle(c, 43, -63, 1.7, '#503d41');
    shape(
      c,
      [
        [36, -66],
        [35, -73],
        [40, -69],
      ],
      '#bb8466',
    );
  });
}
function obstacle(g, x, y, type) {
  sprite(g, x, y, type === 'stream' ? 1.55 : 1.4, (c) => {
    oval(c, 0, 2, 30, 5, 'rgba(38,33,42,.32)');
    if (type === 'stream') {
      oval(c, 0, 1, 36, 11, '#665751');
      oval(c, -2, 0, 30, 7, '#387c99');
      line(c, -20, -2, -5, -3, '#d0edf0', 2);
      line(c, 4, 2, 21, 1, '#a8dce9', 2);
      for (const side of [-1, 1]) {
        line(c, side * 36, 0, side * 36, -26, '#9e7358', 3);
        shape(
          c,
          [
            [side * 36, -26],
            [side * 36 + 14, -21],
            [side * 36, -16],
          ],
          '#e4a54d',
        );
      }
      return;
    }
    if (type === 'stone') {
      shape(
        c,
        [
          [-25, -1],
          [-17, -24],
          [0, -35],
          [17, -26],
          [25, -3],
          [5, 3],
        ],
        '#988c97',
      );
      shape(
        c,
        [
          [-25, -1],
          [-17, -24],
          [0, -35],
          [-5, -8],
        ],
        '#baadaf',
      );
    } else if (type === 'pot') {
      shape(
        c,
        [
          [-12, -31],
          [12, -31],
          [10, -26],
          [17, -17],
          [15, -5],
          [7, 0],
          [-8, 0],
          [-16, -6],
          [-18, -17],
          [-10, -25],
        ],
        '#b58378',
      );
      rounded(c, -14, -33, 28, 5, 2, '#d1a38b');
      line(c, -15, -12, 14, -12, '#dbc29a', 3);
    } else if (type === 'hay') {
      rounded(c, -23, -24, 46, 24, 4, '#d1b47d');
      line(c, -14, -23, -14, -1, '#977e60', 3);
      line(c, 13, -23, 13, -1, '#977e60', 3);
      for (let i = 0; i < 3; i++) line(c, -7, -7 - i * 5, 9, -8 - i * 5, '#e6ce98', 1);
    } else if (type === 'plank') {
      line(c, -21, 0, -18, -26, '#8d756a', 5);
      line(c, 21, 0, 18, -26, '#8d756a', 5);
      line(c, -22, -21, 22, -21, '#c59e7d', 7);
      line(c, -23, -31, 23, -31, '#e8b765', 9);
      for (const px of [-16, 0, 16]) line(c, px - 3, -34, px + 3, -28, '#785645', 4);
    } else {
      rounded(c, -23, -29, 46, 29, 2, '#af816b');
      line(c, -20, -26, 20, -3, '#d4ad87', 4);
      line(c, 20, -26, -20, -3, '#d4ad87', 4);
      line(c, -23, -27, 23, -27, '#e0b590', 3);
    }
  });
}
function footprints(g, x, y, scale, color) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.rotate(-0.12);
  oval(g, -6, 3, 3.8, 7, color);
  circle(g, -6, 12, 2.5, color);
  oval(g, 5, -5, 3.9, 7, color);
  circle(g, 5, 4, 2.5, color);
  g.restore();
}
function watchman(g, x, y, turned) {
  sprite(g, x, y, 0.99, (c) => {
    oval(c, 0, 0, 24, 5, 'rgba(64,58,67,.20)');
    line(c, -8, -17, -8, 0, '#5d5562', 6);
    line(c, 8, -18, 9, 0, '#5d5562', 6);
    shape(
      c,
      [
        [-15, -47],
        [8, -49],
        [17, -38],
        [22, -10],
        [-18, -9],
      ],
      '#a76d75',
    );
    shape(
      c,
      [
        [1, -46],
        [9, -47],
        [19, -32],
        [21, -12],
        [7, -11],
      ],
      '#8d646f',
    );
    rounded(c, -14, -27, 30, 5, 2, '#ddbc84');
    c.save();
    c.scale(turned ? -1 : 1, 1);
    oval(c, 0, -57, 14, 14, '#dcb399');
    shape(
      c,
      [
        [-15, -57],
        [-14, -69],
        [-6, -78],
        [7, -78],
        [14, -70],
        [14, -57],
        [9, -62],
        [-9, -61],
      ],
      '#969ca7',
    );
    shape(
      c,
      [
        [-3, -77],
        [-7, -90],
        [3, -89],
        [8, -79],
      ],
      '#bf7b80',
    );
    if (!turned) {
      circle(c, -8, -57, 1.8, '#554953');
      shape(
        c,
        [
          [-13, -54],
          [-18, -52],
          [-12, -50],
        ],
        '#c39780',
      );
    } else line(c, -8, -58, 8, -62, '#717582', 3);
    c.restore();
  });
}
function sheepWithScarf(g, x, y, s, index, flip = false) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -1 : 1, 1);
  drawSheep(g, 0, 0, s);
  sprite(g, 0, 0, s, (c) => {
    line(
      c,
      12,
      -24,
      22,
      -20,
      ['#b97878', '#83a6a0', '#bb9d74', '#958aaa', '#9aa983'][index % 5],
      4.3,
    );
  });
  g.restore();
}
const snowTypes = ['snow', 'penguin', 'deer', 'ice', 'gold'];
function targetFace(g, x, y, type, stagger) {
  g.save();
  g.translate(x, y);
  g.rotate(stagger * 0.18);
  g.scale(1 + stagger * 0.08, 1 - stagger * 0.21);
  if (type === 'penguin') {
    oval(g, 0, -14, 55, 62, '#4d687c');
    oval(g, 0, -6, 39, 49, '#e3e7dc');
    oval(g, -46, -6, 12, 30, '#476274');
    oval(g, 46, -7, 12, 30, '#476274');
    oval(g, 0, -59, 31, 27, '#4d687c');
    oval(g, -11, -64, 10, 10, '#dedfd3');
    oval(g, 11, -64, 10, 10, '#dedfd3');
    circle(g, -10, -65, 3, '#47444e');
    circle(g, 10, -65, 3, '#47444e');
    shape(
      g,
      [
        [-7, -56],
        [7, -56],
        [0, -48],
      ],
      '#e4ac6b',
    );
    line(g, -22, -38, 20, -41, '#c4847e', 9);
  } else if (type === 'deer') {
    oval(g, 0, -8, 51, 51, '#b88e71');
    oval(g, 0, -52, 35, 33, '#ce9f79');
    for (const s of [-1, 1]) {
      line(g, s * 17, -76, s * 29, -101, '#c8ad8b', 4);
      line(g, s * 25, -93, s * 40, -101, '#c8ad8b', 4);
      shape(
        g,
        [
          [s * 22, -67],
          [s * 42, -76],
          [s * 32, -58],
        ],
        '#ba8d74',
      );
      circle(g, s * 12, -57, 3.4, '#5b454d');
    }
    oval(g, 0, -46, 8, 6, '#bc6265');
  } else {
    const gold = type === 'gold',
      ice = type === 'ice',
      col = gold ? '#e9bd66' : ice ? '#b4d9dd' : '#f0eee0';
    oval(g, 0, -4, 54, 51, gold ? '#c8a263' : ice ? '#8bc1cf' : '#cad8d9');
    oval(g, -4, -9, 48, 47, col);
    oval(g, 0, -59, 33, 31, col);
    circle(g, -12, -64, 3.4, '#5b5261');
    circle(g, 12, -64, 3.4, '#5b5261');
    shape(
      g,
      [
        [1, -59],
        [23, -56],
        [1, -51],
      ],
      '#d89a65',
    );
    if (gold) {
      shape(
        g,
        [
          [-23, -82],
          [-28, -104],
          [-13, -97],
          [-3, -110],
          [8, -97],
          [24, -105],
          [21, -84],
        ],
        '#f4ce78',
      );
      drawStar(g, 31, -78, 8, '#fff0bd');
    } else if (ice) {
      shape(
        g,
        [
          [-28, -80],
          [-17, -98],
          [2, -105],
          [21, -97],
          [29, -83],
          [4, -91],
        ],
        '#d3e6e3',
      );
      line(g, -37, -20, -29, -9, '#80b4c3', 3);
    } else {
      rounded(g, -32, -87, 64, 8, 3, '#6f6272');
      shape(
        g,
        [
          [-20, -88],
          [-17, -108],
          [16, -111],
          [21, -87],
        ],
        '#826d79',
      );
      line(g, -26, -37, 24, -39, '#83a498', 8);
    }
  }
  g.restore();
}
function backing(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext?.('2d');
  if (!g) return null;
  paint(g);
  return c;
}
function drawRunner(k, s, ctx) {
  const g = k.g,
    w = s.wave,
    t = s.local,
    x = 149,
    base = 270,
    spd = [205, 275, 355][w.stage];
  const reduced = s.reduced;
  for (let i = 0; i < 15; i++) {
    const lx = i * 59 - ((reduced ? 0 : k.time * spd) % 59) - 9;
    line(g, lx, 272, lx + 9, 272, '#d3b596', 2);
  }
  for (const n of [w, s.course[w.i + 1]].filter(Boolean)) {
    const relative = k.time - n.start,
      ns = [205, 275, 355][n.stage],
      launch = x + (n.centre - relative) * ns;
    const objectX = launch + (ns * raceJumpDurations[n.stage]) / 2;
    if (launch < 670 && launch > -130) {
      oval(g, launch, base + 2, ns * n.wide, 8, 'rgba(188,164,107,.28)');
      oval(g, launch, base + 2, ns * n.great, 6, 'rgba(255,220,135,.77)');
      footprints(g, launch, base - 3, 0.66, '#8f734f');
    }
    if (objectX > -58 && objectX < 704)
      obstacle(g, objectX, base, rocks[(n.i + n.stage) % rocks.length]);
  }
  // Keep an absolute animation clock: changing obstacle never cancels a landing.
  const age = s.jump ? k.time - s.jump.at : -1;
  const jumpDuration = s.jump?.duration || raceJumpDurations[w.stage];
  const arc =
    age >= 0 && age < jumpDuration ? Math.max(0, Math.sin((age / jumpDuration) * Math.PI)) : 0;
  // A forgiving successful jump rises quickly and stays clear at both timing edges.
  const airborne = s.jump?.quality === 'good' || s.jump?.quality === 'perfect' ? arc ** 0.3 : arc;
  const lift = airborne * 86,
    bob = reduced ? 0 : Math.abs(Math.sin(k.time * 10)) * (1 - airborne) * 1.8;
  oval(g, x, base + 2, 38 - 6 * airborne, 7 - 2 * airborne, 'rgba(65,55,65,.22)');
  g.save();
  const impact = t - w.centre - raceJumpDurations[w.stage] / 2;
  if (!reduced && s.result === 'miss' && impact >= 0 && impact < 0.34) {
    const recoil = Math.sin((impact / 0.34) * Math.PI);
    g.translate(x, base);
    g.rotate(-0.045 * recoil);
    g.translate(-x - 3 * recoil, -base);
    for (let i = 0; i < 4; i++)
      circle(g, x - 30 - i * 7 * recoil, base - 3 - i * 3 * recoil, 1.5 + i * 0.5, '#e1c8a4');
  }
  camel(g, x, base - lift - bob, k.time, airborne > 0.15, reduced);
  if (s.portrait) g.drawImage(s.portrait, x - 44, base - lift - bob - 136, 88, 102);
  else drawAvatarAt(g, ctx.profile, x - 2, base - lift - bob - 38, 0.8, 0, 'right');
  g.restore();
  if (!reduced) {
    for (let i = 0; i < 8 + w.stage * 4; i++) {
      const px = 640 - ((k.time * spd * 1.35 + i * 93) % 720);
      const py = 305 + (i % 4) * 13;
      line(g, px, py, px + 13 + w.stage * 7, py, '#d5bc9c', 1.5);
    }
  }
  plate(g, 550, 31, ['산책 속도', '빠른 질주', '전력 질주'][w.stage], pale, 134);
  if (s.jump?.quality === 'perfect' && age >= 0 && age < 0.7)
    drawStar(g, x + 53, base - 80 - lift, 7, arrowGold);
}
function drawEscape(k, s, ctx) {
  const g = k.g,
    w = s.wave,
    t = s.local;
  const go = Math.abs(t - w.centre) <= w.wide;
  const safe = s.result === 'perfect' || s.result === 'good';
  const age = s.pressAt === null ? 0 : Math.max(0, t - s.pressAt),
    stride = safe ? fraction(age, 0.62) : 0;
  const q = s.safeInStage - (safe ? 1 : 0) + stride,
    x = 100 + q * 55;
  for (let i = 0; i < 5; i++)
    footprints(g, 132 + i * 55, 294 - i * 4, 0.65, i < q ? '#987f5f' : '#d1ba97');
  const ground = 287 - q * 2.8,
    bob = s.reduced ? 0 : Math.sin(stride * Math.PI) * 5;
  drawAvatarAt(g, ctx.profile, x, ground - bob, 1.03, safe && stride < 1 ? t : 0, 'right');
  sprite(g, x - 31, ground + 3, 0.74, (c) => {
    line(c, -6, -17, -7, -2, '#655d6c', 3);
    line(c, 3, -17, 4, -2, '#655d6c', 3);
    shape(
      c,
      [
        [-9, -40],
        [4, -41],
        [10, -31],
        [15, -7],
        [-17, -6],
      ],
      '#809bb3',
    );
    circle(c, 0, -44, 9, '#d7af92');
    shape(
      c,
      [
        [-10, -44],
        [-9, -54],
        [-1, -59],
        [9, -53],
        [9, -43],
        [1, -50],
      ],
      '#e5cfab',
    );
    oval(c, 5, -30, 8, 9, '#e3d4bd');
    circle(c, 8, -34, 4, '#e3b595');
  });
  const watcherX = 480,
    watcherY = 254;
  if (!go) {
    shape(
      g,
      [
        [watcherX - 8, watcherY - 57],
        [watcherX - 124, watcherY + 3],
        [watcherX - 146, watcherY - 36],
      ],
      'rgba(229,179,126,.23)',
    );
  }
  watchman(g, watcherX, watcherY, go);
  rounded(g, 214, 43, 212, 65, 22, 'rgba(49,55,67,.94)');
  if (go) {
    circle(g, 250, 75, 21, '#aad0a9');
    footprints(g, 250, 75, 0.84, '#365b53');
  } else {
    rounded(g, 232, 57, 36, 36, 7, '#e1a497');
    rounded(g, 241, 66, 18, 18, 2, '#744c54');
  }
  g.font = 'bold 30px system-ui,sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = go ? '#e4f3cf' : '#ffe5d1';
  g.fillText(go ? '걸어요' : '멈춤', 285, 75);
  if (w.stage === 2) drawStar(g, 563, 124, 8, arrowGold);
}
function drawFlock(k, s, ctx) {
  const g = k.g,
    w = s.wave,
    t = s.local,
    gateX = 443,
    spd = [160, 205, 255][w.stage];
  const x = gateX + (t - w.centre) * spd;
  const good = s.result === 'good' || s.result === 'perfect';
  const ringY = 272,
    age = s.pressAt === null ? -1 : t - s.pressAt,
    far = good ? fraction(age, [1.0, 0.86, 0.72][w.stage]) : 0;
  signalHalo(g, gateX, ringY, spd * w.wide, 18, 'rgba(220,201,143,.48)');
  oval(g, gateX, ringY, spd * w.great, 10, 'rgba(255,227,153,.78)');
  for (let i = 0; i < s.safeInStage - (good ? 1 : 0); i++)
    sheepWithScarf(g, 493 + (i % 3) * 39, 241 + Math.floor(i / 3) * 26, 0.57, i, i % 2 === 1);
  const sy =
    ringY +
    (s.reduced ? 0 : Math.abs(Math.sin(k.time * 8)) * 1.8) -
    Math.sin(far * Math.PI) * 66 -
    far * 25;
  if (good && far >= 1) sheepWithScarf(g, 519 + (w.i % 3) * 23, ringY - 24, 0.7, w.i);
  else if (!good && x > gateX + 54) {
    const away = fraction(x - gateX - 54, 87);
    sheepWithScarf(g, x, sy + away * 30, 0.93, w.i);
  } else sheepWithScarf(g, x, sy, 0.95, w.i);
  rail(g, 446, 301, 157);
  line(g, 437, 290, 437, 250, '#997653', 5);
  line(g, 437, 287, 459, good ? 264 : 287, '#b49066', 4);
  if (s.portrait) g.drawImage(s.portrait, 37, 191, 58, 80);
  else drawAvatarAt(g, ctx.profile, 64, 269, 0.72, 0, 'right');
  if (good && age >= 0 && age < 0.7)
    drawStar(g, Math.min(x, 563), sy - 56, 7 + Math.sin(far * Math.PI) * 3, arrowGold);
}
function aimInfo(s) {
  const w = s.wave,
    t = s.local,
    span = 382,
    startX = w.dir === 1 ? 126 : 508;
  const speed = span / w.duration;
  const kind =
    snowTypes[
      w.stage === 0 ? w.i % 2 : w.stage === 1 ? [1, 2, 3, 0, 2][w.i % 5] : [4, 2, 1, 3, 4][w.i % 5]
    ];
  const targetX =
    startX +
    w.dir * speed * w.centre +
    (kind === 'penguin' || kind === 'deer'
      ? Math.sin((t - w.centre) * (2.6 + w.stage)) * (12 + w.stage * 6)
      : 0);
  return {
    sightX: startX + w.dir * speed * t,
    targetX,
    y: 222 - (w.i % 3) * 5,
    speed,
    kind,
  };
}
function drawSnow(k, s) {
  const g = k.g,
    w = s.wave,
    t = s.local,
    { sightX, targetX, y, speed, kind } = aimInfo(s);
  const age = s.pressAt === null ? -1 : t - s.pressAt,
    good = s.result === 'good' || s.result === 'perfect';
  const stagger =
    good && age >= 0 && age < 0.49 && !s.reduced ? Math.sin((age / 0.49) * Math.PI) : 0;
  oval(g, targetX, 259, 56, 7, 'rgba(72,68,79,.19)');
  targetFace(g, targetX, y, kind, stagger);
  const centreWidth = speed * w.great,
    wide = speed * w.wide;
  oval(g, targetX, y, wide, 41, kind === 'gold' ? '#dbad62' : '#bf8684');
  oval(g, targetX, y, centreWidth, 28, '#f6d998');
  oval(g, targetX, y, centreWidth * 0.49, 15, kind === 'gold' ? '#bf9057' : '#af6a70');
  drawStar(g, targetX, y, 6, '#fff2c7');
  g.save();
  g.setLineDash([6, 8]);
  line(g, 119, y, 521, y, 'rgba(244,237,207,.69)', 2);
  g.restore();
  const crossX = s.shot ? s.shot.x : sightX;
  outlined(g, crossX, y, 18, '#344c61', 6);
  outlined(g, crossX, y, 18, '#fff5cc', 2.7);
  for (const [a, b, c, d] of [
    [-31, 0, -12, 0],
    [12, 0, 31, 0],
    [0, -30, 0, -12],
    [0, 12, 0, 30],
  ]) {
    line(g, crossX + a, y + b, crossX + c, y + d, '#415668', 5);
    line(g, crossX + a, y + b, crossX + c, y + d, '#fff0c0', 2);
  }
  circle(g, crossX, y, 2.7, '#334c61');
  circle(g, crossX, y, 1.2, '#fff1c0');
  if (s.shot && age >= 0 && age < 0.33 && !s.reduced) {
    const u = age / 0.33,
      bx = blend(324, s.shot.x, u),
      by = blend(339, y, u) - Math.sin(u * Math.PI) * 55;
    circle(g, bx, by, 9 - u * 4, '#f6f4e2');
    circle(g, bx - 2, by - 2, 2, '#fffdf1');
  }
  if (s.shot && age >= 0.2 && age < 0.75 && good) drawStar(g, targetX, y - 49, 9, arrowGold);
  sprite(g, 322, 343, 0.98, (c) => {
    oval(c, 0, -3, 35, 12, '#8b6b5e');
    for (const [a, b, r] of [
      [-18, -10, 10],
      [17, -13, 11],
      [0, -20, 11],
      [0, -8, 11],
    ])
      circle(c, a, b, r, '#f2f1df');
    shape(
      c,
      [
        [-36, -4],
        [35, -5],
        [28, 11],
        [-30, 12],
      ],
      '#b38c6b',
    );
    line(c, -35, -4, 34, -5, '#dfbc88', 4);
  });
}

const messages = {
  race: {
    wait: '낙타와 금빛 발자국을 지켜봐요.',
    good: '발자국이 가까워요 · 점프할 수 있어요.',
    perfect: '금빛 발자국이 겹쳤어요 · 지금 점프!',
    hit: '가볍게 뛰어넘었어요',
    bull: '별을 품은 점프!',
    early: '조금 일찍 뛰었어요. 다음 장애물이 오고 있어요.',
    late: '다음 발자국에서 함께 뛰어요.',
  },
  escape: {
    wait: '■ 멈춤 · 군사가 돌아설 때까지 기다려요.',
    good: '발자국 신호 · 지금 걸어도 좋아요.',
    perfect: '길이 열렸어요 · 지금 한 걸음!',
    hit: '조심조심 걸었어요',
    bull: '때맞춰 한 걸음!',
    early: '아직 멈춤 신호예요. 다음 발자국을 기다려요.',
    late: '이 신호는 지났어요. 다음 길을 기다려요.',
  },
  stars: {
    wait: '양이 울타리 쪽으로 걸어오고 있어요.',
    good: '양이 원에 들어왔어요 · 불러 보세요.',
    perfect: '양이 금빛 원에 왔어요 · 지금 불러요!',
    hit: '양이 울타리를 건넜어요',
    bull: '사뿐! 양이 따라왔어요',
    early: '아직 양이 멀어요. 다음 양을 기다려요.',
    late: '양이 옆길로 갔어요. 다음 양을 불러요.',
  },
  snowball: {
    wait: '움직이는 조준 고리를 지켜봐요.',
    good: '표적 테두리에 왔어요 · 던져도 좋아요.',
    perfect: '금빛 과녁과 겹쳤어요 · 지금 던져요!',
    hit: '표적 명중!',
    bull: '한가운데 명중!',
    early: '눈이 사르르! 다음 과녁을 기다려요.',
    late: '이번 과녁이 지나갔어요. 다음 눈덩이를 준비해요.',
  },
};
function gradeAt(id, s) {
  const w = s.wave;
  if (id === 'snowball') {
    const { sightX, targetX, speed } = aimInfo(s),
      difference = Math.abs(sightX - targetX) / speed;
    return difference <= w.great ? 'perfect' : difference <= w.wide ? 'good' : 'miss';
  }
  const difference = Math.abs(s.local - w.centre);
  return difference <= w.great ? 'perfect' : difference <= w.wide ? 'good' : 'miss';
}
function createStation(ctx, id) {
  const c = games[id],
    text = messages[id],
    course = courseFor(id, ctx.seed);
  const k = createOneButtonKit(ctx, {
    id,
    title: c.title,
    instruction: c.instruction,
    buttonLabel: c.button,
    total: c.total,
  });
  const limit = course.at(-1).start + course.at(-1).duration;
  const s = {
    course,
    wave: course[0],
    local: 0,
    cue: null,
    result: null,
    pressAt: null,
    jump: null,
    shot: null,
    portrait: null,
    perfect: 0,
    good: 0,
    miss: 0,
    taps: 0,
    safeInStage: 0,
    judged: 0,
    reduced:
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  const backdrops = [];
  if (k.g && (id === 'race' || id === 'stars')) {
    const seated = id === 'race';
    s.portrait = backing(176, 204, (g) =>
      drawAvatar(g, ctx.profile || {}, 88, 190, 2.03, {
        direction: 'right',
        seated,
        step: 0,
        shadow: false,
        detail: true,
      }),
    );
  }
  function chooseWave(n) {
    const previous = s.wave.stage;
    s.wave = course[n];
    s.local = Math.max(0, k.time - s.wave.start);
    s.cue = null;
    s.result = null;
    s.pressAt = null;
    s.shot = null;
    if (previous !== s.wave.stage) s.safeInStage = 0;
    const waveInStage = (n % (c.total / 3)) + 1;
    k.setStage(s.wave.stage + 1 + '구간 · ' + c.zones[s.wave.stage]);
    const tag =
      id === 'race'
        ? '장애물'
        : id === 'escape'
          ? '발자국'
          : id === 'stars'
            ? animals[n % animals.length]
            : '눈덩이';
    k.canvas.setAttribute(
      'aria-label',
      c.title + ', ' + c.zones[s.wave.stage] + ', ' + tag + ' ' + waveInStage + ' / ' + c.total / 3,
    );
  }
  function judge(quality, tapped) {
    if (s.result || k.ended) return;
    s.result = quality;
    s[quality]++;
    s.judged++;
    const w = s.wave;
    if (tapped) {
      s.taps++;
      s.pressAt = s.local;
      if (id === 'race' && (!s.jump || k.time >= s.jump.at + s.jump.duration))
        s.jump = { at: k.time, duration: raceJumpDurations[w.stage], quality };
      if (id === 'snowball') {
        const aim = aimInfo(s);
        s.shot = { x: aim.sightX };
      }
    }
    if (quality === 'miss') {
      const feedback = tapped && s.local < w.centre ? text.early : text.late;
      k.award(0, feedback, 'miss');
      if (tapped) k.tone(56, 0.1);
    } else {
      s.safeInStage++;
      const gold = id === 'snowball' && aimInfo(s).kind === 'gold' ? 200 : 0;
      const points = c[quality][w.stage] + Math.min(k.combo, 7) * c.bonus + gold;
      k.award(
        points,
        (quality === 'perfect' ? text.bull : text.hit) +
          ' · +' +
          points.toLocaleString('ko-KR') +
          '점',
        quality,
      );
      const point =
        id === 'escape'
          ? [111 + Math.min(5, s.safeInStage) * 55, 222]
          : id === 'stars'
            ? [447, 226]
            : id === 'race'
              ? [156, 178]
              : [aimInfo(s).targetX, aimInfo(s).y];
      k.burst(point[0], point[1], quality === 'perfect' ? arrowGold : '#c7e2d5');
    }
    k.progress(s.judged, c.total);
  }
  function stepWave() {
    const w = s.wave;
    s.local = clamp(k.time - w.start, 0, w.duration);
    if (!s.result && s.local > w.centre + w.wide + (id === 'snowball' ? 0.17 : 0.025))
      judge('miss', false);
    if (!s.result) {
      const grade = gradeAt(id, s),
        cue = grade === 'miss' ? 'wait' : grade;
      if (cue !== s.cue) {
        s.cue = cue;
        k.setHint((id === 'stars' ? animals[w.i % animals.length] + ' · ' : '') + text[cue]);
        if (cue !== 'wait') k.tone(cue === 'perfect' ? 78 : 69, 0.09);
      }
    }
    if (k.time + 1e-6 < w.start + w.duration) return;
    if (!s.result) judge('miss', false);
    if (w.i + 1 < course.length) {
      chooseWave(w.i + 1);
      stepWave();
      return;
    }
    const unit =
      id === 'race'
        ? '통과한 장애물'
        : id === 'escape'
          ? '안전한 발걸음'
          : id === 'stars'
            ? '울타리를 건넌 양'
            : '명중한 표적';
    k.finish(c.result, [
      [unit, s.perfect + s.good + ' / ' + c.total],
      ['정확한 타이밍', s.perfect + '회'],
      ['최고 연속 성공', k.bestCombo + '회'],
    ]);
  }
  function paint() {
    const g = k.g;
    if (!g || k.ended) return;
    const stage = s.wave.stage;
    if (!backdrops[stage]) backdrops[stage] = backing(640, 360, (bg) => background(bg, id, stage));
    g.save();
    if (backdrops[stage]) g.drawImage(backdrops[stage], 0, 0);
    else background(g, id, stage);
    if (id === 'race') drawRunner(k, s, ctx);
    else if (id === 'escape') drawEscape(k, s, ctx);
    else if (id === 'stars') drawFlock(k, s, ctx);
    else drawSnow(k, s);
    const tag =
      id === 'race'
        ? '장애물'
        : id === 'escape'
          ? '등불 신호'
          : id === 'stars'
            ? animals[s.wave.i % animals.length]
            : '눈덩이';
    plate(g, 88, 30, tag + ' ' + (s.wave.i + 1) + ' / ' + c.total, pale, 148);
    g.restore();
    k.paintEffects();
  }
  k.onStart = () => {
    chooseWave(0);
    k.setButton(c.button);
    stepWave();
    paint();
  };
  k.onPress = () => {
    if (!k.started || k.paused || k.ended || s.result) return;
    judge(gradeAt(id, s), true);
    paint();
  };
  paint();
  return Object.assign(
    (dt) => {
      if (k.ended) return;
      if (k.step(Math.min(dt, Math.max(0, limit - k.time)))) {
        stepWave();
        paint();
      }
    },
    { rankSeconds: () => k.time },
  );
}
export const oneButtonActionStations = {
  race: (ctx) => createStation(ctx, 'race'),
  escape: (ctx) => createStation(ctx, 'escape'),
  stars: (ctx) => createStation(ctx, 'stars'),
  snowball: (ctx) => createStation(ctx, 'snowball'),
};
