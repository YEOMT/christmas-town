import { createOneButtonKit, paintNight, drawStar, clamp } from './one-button-kit.js';

const TAU = Math.PI * 2;
const giftNames = ['황금', '유향', '몰약'];
const routes = {
  gifts: ['구리빛 장터', '향기로운 뜰', '별이 머문 집'],
  bells: ['작은 종탑', '눈 내리는 거리', '성탄의 합주'],
  lanterns: ['목자의 들판', '별빛 성문', '따뜻한 예배당'],
  preparation: ['예물 공방', '겨울 장터', '별빛 우체국'],
};
function rect(g, x, y, w, h, fill, r = 0, stroke) {
  g.beginPath();
  if (r && g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1.5;
    g.stroke();
  }
}
function ellipse(g, x, y, rx, ry, fill, stroke) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 2;
    g.stroke();
  }
}
function path(g, pts, fill, stroke, width = 2) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}
function words(g, text, x, y, size, color, align = 'center', weight = 700) {
  g.font = weight + ' ' + size + 'px Pretendard, system-ui, sans-serif';
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, x, y);
}
export function gift(g, type, x, y, scale = 1) {
  // One recognizable silhouette per gift, as on the request card.
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  if (type === 0) {
    path(g, [-27, -2, -21, -11, -6, -14, 3, -8, -1, 0, -18, 4], '#edbd5c', '#735346');
    path(g, [-6, 0, -1, -9, 16, -12, 25, -6, 23, 2, 7, 7], '#ffcf70', '#735346');
    path(g, [-15, -12, -10, -21, 6, -24, 15, -18, 11, -10, -5, -6], '#f9d789', '#735346');
    path(g, [-10, -20, 6, -22, 11, -19, -5, -16], '#fff0b7');
  } else if (type === 1) {
    path(
      g,
      [-21, -12, -15, -19, 15, -19, 21, -12, 17, -2, 8, 6, -8, 6, -17, -2],
      '#b6c9ba',
      '#4e675f',
    );
    path(g, [-22, -13, -16, -20, -6, -24, 6, -24, 16, -20, 22, -13], '#d9bb79', '#615d50');
    ellipse(g, 0, -24, 4, 4, '#f3d291');
    rect(g, -11, 5, 22, 3, '#ccb17e', 1);
    path(g, [-22, -12, -27, -13, -26, -7, -19, -3], null, '#bda57d', 2.5);
    path(g, [22, -12, 27, -13, 26, -7, 19, -3], null, '#bda57d', 2.5);
    for (const x of [-8, 0, 8]) ellipse(g, x, -16, 1.6, 1.7, '#786c58');
  } else {
    path(
      g,
      [-8, -23, 8, -23, 8, -16, 17, -9, 19, 0, 14, 7, -13, 7, -19, 0, -17, -9, -8, -15],
      '#b088ac',
      '#614e65',
    );
    rect(g, -10, -29, 20, 8, '#c3a477', 2, '#6e5a4e');
    path(g, [-15, -5, 15, -5, 16, 1, -16, 1], '#e3c594');
    path(g, [-11, -11, -6, -16, -3, -16], null, '#e1bad5', 2.5);
    drawStar(g, 0, -2, 4.8, '#815870');
  }
  g.restore();
}
function littleLamp(g, x, y, sz, lit = true) {
  g.save();
  g.translate(x, y);
  g.scale(sz, sz);
  if (lit) ellipse(g, 0, 0, 20, 20, '#ffe28e23');
  path(g, [-8, -9, 0, -15, 8, -9, 6, 7, -6, 7], lit ? '#eec46f' : '#52616a', '#5f504f', 2);
  path(g, [-8, -9, 0, -13, 8, -9, 0, -7], '#b58b63');
  rect(g, -7, 7, 14, 2.7, '#654e4a', 1);
  if (lit) ellipse(g, -1, 0, 2.5, 4.3, '#fff1b1');
  g.restore();
}
function holly(g, x, y, side = 1, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(side * scale, scale);
  path(
    g,
    [0, 0, 8, -5, 7, -8, 15, -8, 15, -12, 26, -12, 21, -6, 18, -7, 15, -2, 10, -3, 6, 1],
    '#789483',
    '#4f6c62',
    1,
  );
  path(
    g,
    [1, 1, 5, 5, 5, 8, 11, 7, 14, 11, 19, 9, 26, 13, 22, 6, 17, 6, 15, 2, 11, 3, 7, 0],
    '#637f70',
    '#4f6c62',
    1,
  );
  for (const [a, b] of [
    [0, 0],
    [-4, 2],
    [0, 5],
  ])
    ellipse(g, a, b, 2.7, 2.7, '#c17d74', '#855d5f');
  g.restore();
}

// Turn-based stations take exactly one decision at a time. The object stays on screen
// during its short result animation so players can see why a tap succeeded or missed.
function turnStation(ctx, spec) {
  const k = createOneButtonKit(ctx, spec);
  const s = {
    turn: 0,
    stage: 0,
    opened: 0,
    age: 0,
    result: null,
    clears: 0,
    perfect: 0,
    late: 0,
  };
  function next() {
    s.result = null;
    s.opened = k.time;
    s.age = 0;
    s.stage = spec.stage(s.turn);
    spec.prepare(k, s);
    k.setStage(s.stage + 1 + '구역 · ' + routes[spec.id][s.stage]);
    k.setHint(spec.hint(s));
    k.progress(s.turn, spec.total);
  }
  function resolve(award, quality, label, position) {
    if (s.result || k.ended) return;
    s.result = { at: k.time, quality, label, position };
    if (quality === 'perfect') s.perfect++;
    if (quality !== 'miss') s.clears++;
    k.award(award, label, quality);
    if (position && quality !== 'miss')
      k.burst(position.x, position.y, quality === 'perfect' ? '#fadd85' : '#a6d7bd');
    k.progress(s.turn + 1, spec.total);
  }
  function complete() {
    const rows = spec.recap(s);
    k.finish(spec.ending, rows);
  }
  k.onStart = next;
  k.onPress = () => {
    if (!k.started || k.paused || k.ended || s.result) return;
    s.age = k.time - s.opened;
    spec.press(k, s, resolve);
  };
  // The waiting screen uses the same geometry, without starting a ranked clock.
  spec.prepare(k, s);
  const update = (dt) => {
    if (k.step(dt)) {
      s.age = k.time - s.opened;
      if (s.result && k.time - s.result.at >= spec.rest) {
        s.turn++;
        if (s.turn === spec.total) {
          complete();
          return;
        }
        next();
      } else if (!s.result) spec.tick(k, s, resolve);
    }
    if (k.ended) return;
    spec.draw(k, s);
    k.paintEffects();
  };
  update.rankSeconds = () => k.time;
  return update;
}

const clawPegs = [161, 320, 479];
const clawOrders = [0, 2, 1, 1, 2, 0, 1, 0, 2, 1, 0, 2];
const clawTrays = [
  [0, 2, 1],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
  [0, 1, 2],
  [2, 0, 1],
  [1, 2, 0],
  [1, 2, 0],
  [0, 2, 1],
  [2, 0, 1],
  [1, 0, 2],
  [2, 1, 0],
];
function hookX(s, age) {
  const period = [5.6, 4.1, 2.85][s.stage],
    phase = (age / period + (s.turn % 2 ? 0.52 : 0.02)) % 1;
  return 110 + 420 * (phase < 0.5 ? 2 * phase : 2 - 2 * phase);
}
function booth(g, stage) {
  rect(g, 42, 26, 556, 303, '#614752', 18, '#ba9273');
  rect(g, 52, 36, 536, 262, '#304955', 14, '#b49a75');
  g.save();
  g.beginPath();
  if (g.roundRect) g.roundRect(56, 40, 528, 252, 12);
  else g.rect(56, 40, 528, 252);
  g.clip();
  const sky = g.createLinearGradient(0, 54, 0, 289);
  sky.addColorStop(0, ['#293447', '#4c3e56', '#2d414d'][stage]);
  sky.addColorStop(1, '#77827a');
  rect(g, 55, 39, 530, 252, sky);
  for (let i = 0; i < 22; i++)
    drawStar(g, 72 + ((i * 101) % 495), 66 + ((i * 37) % 112), i % 5 ? 1.8 : 3.4, '#efe1aa');
  path(
    g,
    [
      55, 193, 141, 156, 217, 175, 273, 147, 359, 174, 428, 149, 503, 166, 585, 143, 585, 267, 55,
      267,
    ],
    '#51666b',
  );
  for (let i = 0; i < 8; i++) {
    const x = 67 + i * 68,
      y = 185 + (i % 3) * 7;
    rect(g, x, y, 53, 61, i % 2 ? '#84756e' : '#756c68');
    path(g, [x - 1, y, x + 26, y - 17, x + 55, y], '#535562');
    path(g, [x, y, x + 26, y - 17, x + 52, y], null, '#999181', 1.3);
    rect(g, x + 11, y + 10, 8, 11, '#dfba80', 2);
    rect(g, x + 29, y + 15, 10, 23, '#685c5d', 4);
    if (i % 2) {
      rect(g, x + 33, y - 16, 5, 9, '#77706d');
      rect(g, x + 32, y - 18, 7, 3, '#a29885', 1);
    }
  }
  g.restore();
  for (let i = 0; i < 12; i++) {
    const x = 47 + i * 45.5;
    path(
      g,
      [x, 36, x + 45.5, 36, x + 43, 60, x + 26, 68, x + 3, 62],
      i % 2 ? '#bc7a75' : '#d6ab85',
      '#815d61',
      1,
    );
    path(g, [x + 4, 56, x + 26, 61, x + 42, 55], null, '#f2d1a366', 1.6);
  }
  for (const x of [47, 592]) {
    rect(g, x, 76, 3, 182, '#a4816f', 1);
    for (const y of [76, 169, 258]) ellipse(g, x + 1.5, y, 2.6, 2.6, '#dbb77e');
  }
  rect(g, 63, 76, 514, 9, '#4c4e58', 4, '#baa781');
  rect(g, 64, 76, 512, 2.4, '#dac198', 1);
  rect(g, 48, 265, 544, 21, '#aa805f', 5, '#634b4f');
  rect(g, 45, 282, 550, 17, '#79565a', 3);
  path(g, [62, 289, 578, 289], null, '#c59b846f', 1.2);
  holly(g, 65, 288, 1, 0.57);
  holly(g, 575, 288, -1, 0.57);
}
function clawDraw(k, s) {
  const g = k.g;
  paintNight(g, k.time, { variant: 'desert', stage: s.stage });
  booth(g, s.stage);
  const target = clawOrders[s.turn],
    tray = clawTrays[s.turn],
    slot = tray.indexOf(target);
  let x = s.result ? s.lockedX : hookX(s, s.age),
    armY = 121,
    lift = 0;
  if (s.result) {
    const u = Math.min(1, (k.time - s.result.at) / 0.86);
    armY += u < 0.46 ? (u / 0.46) * 94 : ((1 - u) / 0.54) * 94;
    if (s.result.quality !== 'miss' && u > 0.46) lift = ((u - 0.46) / 0.54) * 89;
  }
  for (let i = 0; i < 3; i++) {
    const px = clawPegs[i],
      py = 248;
    ellipse(
      g,
      px,
      py + 8,
      56,
      9,
      i === slot ? '#e1bd76' : '#8d927e',
      i === slot ? '#ffe4a1' : '#65706b',
    );
    if (i === slot) path(g, [px - 35, py + 11, px + 35, py + 11], null, '#fff0b5', 3);
    gift(g, tray[i], px, py - (i === slot ? lift : 0), 1.3);
    if (i === slot) drawStar(g, px + 34, 217, 7, '#ffdd88');
    words(g, giftNames[tray[i]], px, 278, 16, '#352f38');
  }
  if (!s.result) {
    g.save();
    g.setLineDash([3, 7]);
    path(g, [x, 142, x, 245], null, '#ffedb89a', 2);
    g.restore();
  }
  rect(g, x - 18, 74, 36, 18, '#c7a570', 5, '#6d5755');
  for (const d of [-11, 11]) ellipse(g, x + d, 78, 3.3, 3.3, '#574951');
  path(g, [x, 87, x, armY - 3], null, '#e2ceaa', 3);
  ellipse(g, x, armY, 7.8, 6, '#c89570', '#594f57');
  const grip = s.result && k.time - s.result.at > 0.34 ? 7 : 19;
  for (const sign of [-1, 1])
    path(
      g,
      [x + sign * 4, armY + 1, x + sign * grip, armY + 15, x + sign * (grip - 5), armY + 24],
      null,
      '#efcf9a',
      4,
    );
  rect(g, 176, 304, 288, 36, '#3f3440', 12, '#bba079');
  words(g, '찾을 예물   ' + giftNames[target], 314, 322, 22, '#ffe2a2');
  drawStar(g, 408, 322, 7, '#ffe2a2');
}
function gifts(ctx) {
  return turnStation(ctx, {
    id: 'gifts',
    title: '동방박사의 경배',
    buttonLabel: '예물 집기',
    total: 12,
    rest: 0.87,
    instruction: '집게가 별 표시 예물 위에 오면 한 번 눌러요.',
    stage: (t) => Math.floor(t / 4),
    prepare(_k, s) {
      s.lockedX = 0;
    },
    hint: (s) => '별이 붙은 ' + giftNames[clawOrders[s.turn]] + ' 위에서 한 번 눌러요.',
    tick(k, s, resolve) {
      if (s.age > [8, 6.5, 5.5][s.stage]) {
        s.lockedX = hookX(s, s.age);
        s.late++;
        resolve(0, 'miss', '다음 예물을 찾아봐요');
      }
    },
    press(k, s, resolve) {
      s.lockedX = hookX(s, s.age);
      const px = clawPegs[clawTrays[s.turn].indexOf(clawOrders[s.turn])],
        off = Math.abs(s.lockedX - px);
      const quality = off <= 16 ? 'perfect' : off <= 52 ? 'good' : 'miss';
      resolve(
        (quality === 'perfect' ? 930 : quality === 'good' ? Math.round(750 - (off - 16) * 4) : 0) +
          (quality === 'miss' ? 0 : Math.min(k.combo, 8) * 12),
        quality,
        quality === 'perfect'
          ? '중심에 착! ' + giftNames[clawOrders[s.turn]]
          : quality === 'good'
            ? '예물을 담았어요'
            : '조금 어긋났어요',
        { x: px, y: 226 },
      );
    },
    draw: clawDraw,
    recap: (s) => [
      ['담은 예물', s.clears + ' / 12'],
      ['정중앙', s.perfect + '회'],
    ],
    ending: '세 장터의 예물 찾기를 마쳤어요',
  });
}

const melodies = [
  [67, 69, 67, 64, 65, 67, 69, 67],
  [72, 71, 69, 67, 65, 67, 69, 72],
  [72, 74, 76, 74, 72, 69, 67, 72],
];
function bellBody(g, x, y, s, angle) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(angle);
  path(g, [0, -11, 0, -1], null, '#d7b679', 5);
  ellipse(g, 0, 53, 10, 11, '#a7704d', '#674d50');
  const metal = g.createLinearGradient(-50, 0, 50, 0);
  metal.addColorStop(0, '#bd8c56');
  metal.addColorStop(0.32, '#f2d18a');
  metal.addColorStop(0.62, '#dcac64');
  metal.addColorStop(1, '#9d6c51');
  g.beginPath();
  g.moveTo(-44, 44);
  g.bezierCurveTo(-24, 34, -33, 7, -17, -2);
  g.bezierCurveTo(-9, -10, 10, -10, 17, -2);
  g.bezierCurveTo(33, 8, 25, 34, 44, 44);
  g.quadraticCurveTo(3, 59, -44, 44);
  g.fillStyle = metal;
  g.fill();
  g.strokeStyle = '#6d5853';
  g.lineWidth = 2;
  g.stroke();
  ellipse(g, 0, 45, 44, 7, '#c3945f', '#6f5d56');
  ellipse(g, 0, 47, 36, 3.7, '#86654c');
  path(g, [-23, 22, -18, 5, -11, 0], null, '#ffe6ac', 3.5);
  drawStar(g, 3, 24, 7.6, '#a77952');
  g.restore();
}
const bellPerfectWindow = 0.105,
  bellGoodWindow = 0.23,
  bellNoteSpeed = 150;
function bellScene(k, s, beats) {
  const g = k.g,
    t = k.time,
    i = Math.min(23, s.index),
    stage = Math.floor(i / 8);
  paintNight(g, t, { variant: 'snow', stage });
  path(g, [53, 222, 64, 95, 121, 60, 155, 90, 151, 223], '#78616c');
  path(g, [45, 98, 116, 42, 161, 80, 155, 91, 117, 58, 58, 107], '#d3c9b7');
  rect(g, 88, 115, 36, 49, '#475465', 14);
  rect(g, 100, 122, 9, 28, '#f6cc80', 4);
  path(g, [458, 223, 466, 122, 512, 97, 551, 114, 552, 226], '#887274');
  path(g, [452, 128, 510, 87, 562, 112, 557, 121, 511, 101, 459, 137], '#ced0c0');
  for (const x of [473, 519]) rect(g, x, 138, 13, 21, '#edc98b', 4);
  for (const x of [88, 479, 525]) path(g, [x + 1, 147, x + 10, 147], null, '#9e866d', 1);
  for (const x of [183, 447]) {
    path(g, [x + 5, 58, x + 5, 193], null, '#c5a483', 1.4);
    for (const y of [40, 84, 173]) ellipse(g, x + 5, y, 2.2, 2.2, '#715955');
  }
  // Carved timber belfry, seen through the warm gallery arch.
  rect(g, 180, 28, 280, 17, '#a78167', 6, '#70585c');
  for (const x of [182, 443]) {
    rect(g, x, 30, 16, 178, '#a78269', 5, '#6a5556');
    path(g, [x + 3, 81, x + (x < 300 ? 47 : -36), 43], null, '#b39474', 8);
  }
  for (let j = 0; j < 9; j++) ellipse(g, 201 + j * 30, 44 + (j % 2) * 5, 2.8, 3.3, '#f4d394');
  holly(g, 198, 51, 1, 0.85);
  holly(g, 440, 51, -1, 0.85);
  path(g, [320, 45, 320, 75], null, '#bb9870', 4);
  const d = beats[i] - t;
  const active = k.started && !k.ended;
  if (active && d > -0.36 && d < 1.0) {
    const r = 58 + Math.max(0, d) * 32;
    ellipse(
      g,
      320,
      128,
      r,
      r * 0.83,
      '#eed7a008',
      Math.abs(d) <= bellPerfectWindow ? '#ffe5a4' : '#c3bda455',
    );
  }
  const swing =
    active && t - s.lastHit < 0.58
      ? Math.sin((t - s.lastHit) * 17) * 0.15 * Math.max(0, 1 - (t - s.lastHit) / 0.58)
      : 0;
  bellBody(g, 320, 88, 1.49, swing);
  for (let j = 0; j < 8; j++) {
    const q = stage * 8 + j,
      grade = s.grades[q],
      x = 179 + j * 40.4;
    if (!grade) {
      ellipse(g, x, 205, 5.8, 5.8, '#44545a', '#d4bf8a');
      continue;
    }
    if (grade === 'perfect') drawStar(g, x, 205, 8.2, '#ffe2a1');
    else if (grade === 'good') ellipse(g, x, 205, 6.5, 6.5, '#aaceb3');
    else
      path(
        g,
        [x - 3.5, 202, x + 3.5, 209, x, 205, x - 3.5, 209, x + 3.5, 202],
        null,
        '#c89187',
        2.3,
      );
  }
  rect(g, 54, 231, 532, 102, '#2c3948', 16, '#bca47b');
  rect(g, 82, 268, 476, 6, '#8f978e', 3);
  rect(
    g,
    320 - bellGoodWindow * bellNoteSpeed,
    247,
    bellGoodWindow * bellNoteSpeed * 2,
    44,
    '#f0cc7626',
    7,
  );
  path(g, [320, 242, 320, 299], null, '#ffe6a5', 3);
  for (let j = Math.max(0, i - 2); j < Math.min(24, i + 4); j++) {
    const delta = beats[j] - t;
    if (!k.started && j !== 0) continue;
    const x = k.started ? 320 + delta * bellNoteSpeed : 440;
    if (x < 88 || x > 552) continue;
    const hue = s.grades[j] ? (s.grades[j] === 'miss' ? '#a78381' : '#a7cbae') : '#efc97f';
    path(g, [x, 255, x + 12, 270, x, 285, x - 12, 270], hue, '#645b54');
    if (!s.grades[j]) ellipse(g, x - 2, 266, 2.2, 2.2, '#fff2bc');
  }
  const label = !active
    ? '금빛 음표가 가운데 선에 오면 눌러요'
    : Math.abs(d) <= bellGoodWindow
      ? '지금 · 종 울리기'
      : d > bellGoodWindow
        ? '음표가 선으로 다가와요'
        : '다음 음표를 보세요';
  words(g, label, 320, 310, 20, '#f7e4b8');
}
function bells(ctx) {
  const k = createOneButtonKit(ctx, {
    id: 'bells',
    title: '성탄 종소리',
    buttonLabel: '종 울리기',
    total: 24,
    instruction: '흘러오는 금빛 음표가 가운데 선에 닿을 때 한 번 눌러요.',
  });
  const beats = [];
  let at = 1.55;
  for (let i = 0; i < 24; i++) {
    beats.push(at);
    at +=
      [0.92, 0.76, 0.64][Math.floor(i / 8)] * [1, 1, 0.75, 1.25, 1, 0.75, 0.75, 1.5][i % 8] +
      (i % 8 === 7 ? 0.74 : 0);
  }
  const s = {
    index: 0,
    grades: Array(24).fill(null),
    perfect: 0,
    good: 0,
    lastHit: -9,
    lastTap: -9,
    endAt: Infinity,
  };
  function put(grade, delta) {
    const i = s.index,
      stage = Math.floor(i / 8);
    s.grades[i] = grade;
    s.index++;
    if (grade === 'perfect') s.perfect++;
    else if (grade === 'good') s.good++;
    const points =
      grade === 'perfect'
        ? 475
        : grade === 'good'
          ? Math.round(
              360 -
                170 *
                  Math.min(
                    1,
                    (Math.abs(delta) - bellPerfectWindow) / (bellGoodWindow - bellPerfectWindow),
                  ),
            )
          : 0;
    k.award(
      points + (grade === 'miss' ? 0 : Math.min(k.combo, 10) * 7),
      grade === 'perfect'
        ? '맑은 종소리 · 정박'
        : grade === 'good'
          ? '좋아요 · 음표 적중'
          : '지나간 음표 · 다음 박자예요',
      grade,
    );
    if (grade !== 'miss') {
      s.lastHit = k.time;
      k.tone(melodies[stage][i % 8], 0.32);
      k.burst(320, 148, '#f4d087');
    }
    k.progress(s.index, 24);
    if (s.index === 24) s.endAt = k.time + 0.65;
    else if (s.index % 8 === 0) {
      k.setStage(stage + 2 + '악절 · ' + routes.bells[stage + 1]);
      k.setHint('다음 여덟 음도 가운데 선에서 울려요.');
    }
  }
  k.onStart = () => {
    k.setStage('1악절 · ' + routes.bells[0]);
    k.setHint('같은 선, 같은 버튼이에요. 소리를 끄고도 음표를 볼 수 있어요.');
    k.progress(0, 24);
  };
  k.onPress = () => {
    if (!k.started || k.paused || k.ended || s.index >= 24 || k.time - s.lastTap < 0.23) return;
    s.lastTap = k.time;
    const d = k.time - beats[s.index];
    if (d < -0.5) {
      k.feedback('음표가 가운데로 올 때까지 기다려요', 'good');
      return;
    }
    put(
      Math.abs(d) <= bellPerfectWindow
        ? 'perfect'
        : Math.abs(d) <= bellGoodWindow
          ? 'good'
          : 'miss',
      d,
    );
  };
  const update = (dt) => {
    if (k.step(dt)) {
      while (s.index < 24 && k.time > beats[s.index] + bellGoodWindow) put('miss', 0);
      if (k.time >= s.endAt) {
        k.finish('세 악절의 성탄 종을 연주했어요', [
          ['맑은 정박', s.perfect + ' / 24'],
          ['적중한 음', s.perfect + s.good + ' / 24'],
        ]);
        return;
      }
    }
    if (!k.ended) {
      bellScene(k, s, beats);
      k.paintEffects();
    }
  };
  update.rankSeconds = () => k.time;
  return update;
}

const slotCount = 12,
  slotAngle = TAU / slotCount;
const ringCounts = [4, 5, 6],
  blocked = [
    [2, 7],
    [1, 4, 8],
    [1, 4, 6, 10],
  ];
function dial(s, at) {
  // Smooth acceleration is predictable; occupied sockets add pressure each turn.
  return (
    s.startAngle +
    (at * [0.88, 1.2, 1.55][s.stage] + 0.12 * Math.sin(at * 1.3)) * (s.stage === 1 ? -1 : 1)
  );
}
function socketAt(s, angle) {
  const fractional = (Math.PI / 2 - angle) / slotAngle;
  const nearest = Math.round(fractional),
    idx = ((nearest % slotCount) + slotCount) % slotCount;
  return { idx, offset: Math.abs(fractional - nearest) * slotAngle };
}
function wheelDraw(k, s) {
  const g = k.g;
  paintNight(g, k.time, { variant: 'field', stage: s.stage });
  const angle = s.result ? s.locked : dial(s, s.age),
    cx = 320,
    cy = 152,
    r = 100;
  // The fixed launch post sits below a rotating iron Christmas wreath.
  path(g, [118, 301, 132, 109, 165, 83, 173, 106, 151, 302], '#775d55', '#5b4f52', 2);
  path(g, [470, 302, 467, 102, 487, 85, 509, 111, 517, 302], '#775d55', '#5b4f52', 2);
  path(g, [140, 106, 207, 33, 433, 33, 489, 103], null, '#95765e', 12);
  for (const x of [144, 488]) {
    path(g, [x, 114, x + (x < 320 ? -9 : 9), 286], null, '#ac8870', 2);
    ellipse(g, x, 120, 3, 3, '#5e534f');
  }
  holly(g, 207, 36, 1, 0.8);
  holly(g, 433, 36, -1, 0.8);
  for (let i = 0; i < 5; i++) {
    const x = 193 + i * 62;
    littleLamp(g, x, 44 + (i % 2) * 4, 0.47, true);
  }
  ellipse(g, cx, cy, r + 6, r + 6, '#3a5256', '#a49674');
  ellipse(g, cx, cy, r - 10, r - 10, '#2d444e', '#819484');
  ellipse(g, cx, cy, r - 21, r - 21, '#354e55', '#778b7a');
  const goldenAngle = angle + s.gold * slotAngle;
  g.beginPath();
  g.arc(cx, cy, r, goldenAngle - slotAngle * 0.64, goldenAngle + slotAngle * 0.64);
  g.strokeStyle = '#f3cc686b';
  g.lineWidth = 13;
  g.stroke();
  for (let j = 0; j < 6; j++) {
    const theta = angle + (j * TAU) / 6;
    path(
      g,
      [
        cx + Math.cos(theta) * 24,
        cy + Math.sin(theta) * 24,
        cx + Math.cos(theta) * (r - 19),
        cy + Math.sin(theta) * (r - 19),
      ],
      null,
      '#81917b',
      3,
    );
  }
  ellipse(g, cx, cy, 31, 31, '#48625f', '#b9a36d');
  drawStar(g, cx, cy, 17, '#dfbd77');
  for (let i = 0; i < slotCount; i++) {
    const a = angle + i * slotAngle,
      x = cx + r * Math.cos(a),
      y = cy + r * Math.sin(a);
    if (s.sockets[i]) {
      littleLamp(g, x, y, 0.84, true);
      continue;
    }
    const golden = i === s.gold;
    ellipse(
      g,
      x,
      y,
      golden ? 15 : 11,
      golden ? 15 : 11,
      golden ? '#947c4c' : '#32444b',
      golden ? '#ffe2a1' : '#cdd5c0',
    );
    if (golden) drawStar(g, x, y, 7.5, '#f8dd96');
    else ellipse(g, x, y, 3, 3, '#a4bdaf');
  }
  path(g, [308, 277, 320, 264, 332, 277], '#f4dc92', '#7c7058', 1);
  let launchY = 303;
  if (s.result) {
    const u = Math.min(1, (k.time - s.result.at) / 0.42);
    launchY -= Math.sin((Math.min(1, u * 1.4) * Math.PI) / 2) * 42;
    if (s.result.quality === 'miss') launchY += Math.max(0, u - 0.55) * 72;
  }
  rect(g, 263, 306, 114, 21, '#806657', 9, '#bd9671');
  littleLamp(g, 320, launchY, 1, true);
  ellipse(g, 223, 345, 6, 6, '#40585b', '#d4dfc3');
  words(g, '빈 고리', 272, 345, 18, '#f4e2bf');
  drawStar(g, 337, 345, 7, '#f6d68a');
  words(g, '금빛 보너스', 399, 345, 18, '#f4e2bf');
}
function lanterns(ctx) {
  let previousStage = -1;
  return turnStation(ctx, {
    id: 'lanterns',
    title: '베들레헴 등불길',
    buttonLabel: '등불 걸기',
    instruction: '아래 화살표 위로 빈 고리가 오면 눌러 등불을 걸어요.',
    total: 15,
    rest: 0.6,
    stage: (t) => (t < 4 ? 0 : t < 9 ? 1 : 2),
    prepare(k, s) {
      const newStage = s.stage !== previousStage || s.turn === 0;
      if (newStage) {
        s.sockets = Array(slotCount).fill(false);
        for (const i of blocked[s.stage]) s.sockets[i] = true;
        s.startAngle = [0.18, 1.2, -1.1][s.stage];
      } else s.startAngle = s.locked;
      previousStage = s.stage;
      s.locked = s.startAngle;
      let i = (s.turn * 5 + 3 + s.stage) % slotCount;
      while (s.sockets[i]) i = (i + 1) % slotCount;
      s.gold = i;
    },
    hint: (s) => '빈 고리 ○에 등불을 걸어요. 금빛 별 자리 ✦는 더 높은 점수예요.',
    tick(k, s, resolve) {
      if (s.age > 9.8) {
        s.locked = dial(s, s.age);
        s.late++;
        resolve(0, 'miss', '다음 등불이 준비됐어요');
      }
    },
    press(k, s, resolve) {
      s.locked = dial(s, s.age);
      const nearest = socketAt(s, s.locked);
      const delta = s.locked + s.gold * slotAngle - Math.PI / 2;
      const goldDistance = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
      const idx = goldDistance <= slotAngle * 0.64 ? s.gold : nearest.idx,
        offset = idx === s.gold ? goldDistance : nearest.offset;
      if (s.sockets[idx]) {
        resolve(0, 'miss', '이미 등불이 걸린 자리예요');
        return;
      }
      s.sockets[idx] = true;
      const golden = idx === s.gold,
        quality = golden ? 'perfect' : 'good';
      const award =
        (golden ? 755 : 470) +
        Math.round(70 * clamp(1 - offset / (slotAngle * (golden ? 0.64 : 0.5)), 0, 1));
      resolve(award, quality, golden ? '별 자리에 불이 켜졌어요' : '빈 고리에 걸었어요', {
        x: 320,
        y: 251,
      });
    },
    draw: wheelDraw,
    recap: (s) => [
      ['새로 건 등불', s.clears + ' / ' + ringCounts.reduce((a, b) => a + b, 0)],
      ['금빛 자리', s.perfect + '회'],
    ],
    ending: '베들레헴의 세 구역에 등불을 걸었어요',
  });
}

const packOrders = [0, 1, 2, 1, 0, 2, 0, 2, 1, 2, 1, 0];
const presentAt = (s, index) => 0.85 + index * [1.62, 1.52, 1.42][s.stage];
function beltX(s, index) {
  return 326 + (s.age - presentAt(s, index)) * [132, 143, 154][s.stage];
}
function paperBox(g, x, y, sz, closed = false) {
  g.save();
  g.translate(x, y);
  g.scale(sz, sz);
  path(g, [-24, -8, 0, -17, 24, -8, 21, 10, 0, 15, -22, 9], '#b58a65', '#745445', 1.5);
  if (closed) {
    path(g, [-24, -8, 0, -18, 24, -8, 0, 0], '#e1b081', '#725947', 1);
    path(g, [-5, -16, 1, -18, 6, -16, -15, -6, -19, -7], '#b36467');
    path(g, [-3, -1, 3, -0.6, 3, 13, -2, 14], '#c07172');
  } else {
    path(g, [-24, -8, 0, -17, 24, -8, 0, 1], '#8c6b52');
    path(g, [-24, -8, -34, -13, -10, -23, 0, -17], '#d9ad82', '#9a7559', 1);
    path(g, [24, -8, 33, -13, 11, -23, 0, -17], '#d8ab7b', '#9a7559', 1);
  }
  g.restore();
}
function packingDraw(k, s) {
  const g = k.g;
  paintNight(g, k.time, { variant: 'snow', stage: s.stage });
  rect(g, 39, 24, 562, 281, '#6e5653', 17, '#c3a47b');
  rect(g, 51, 36, 538, 251, '#8c8473', 12);
  const wall = g.createLinearGradient(0, 40, 0, 263);
  wall.addColorStop(0, ['#738d88', '#9b8873', '#877b80'][s.stage]);
  wall.addColorStop(1, '#c8b79b');
  rect(g, 57, 42, 526, 242, wall, 8);
  // Postal workbench: paper rolls, parcel rack, brass press and one clearly framed order.
  rect(g, 78, 142, 145, 6, '#88694f', 2);
  rect(g, 78, 151, 145, 5, '#b39774', 2);
  for (let i = 0; i < 3; i++) {
    paperBox(g, 104 + i * 41, 129 - (i % 2) * 2, 0.65, true);
  }
  rect(g, 405, 124, 143, 8, '#937155', 2);
  for (let i = 0; i < 5; i++) {
    const x = 431 + i * 19;
    rect(g, x, 91 + (i % 3) * 3, 12, 33, ['#b87268', '#8c9b84', '#d6b276'][i % 3], 4, '#867460');
    ellipse(g, x + 6, 94 + (i % 3) * 3, 5, 2, '#e2cfab');
  }
  for (const x of [70, 562]) {
    path(g, [x, 74, x, 116], null, '#a29279', 2);
    littleLamp(g, x, 119, 0.55, true);
  }
  rect(g, 238, 48, 173, 108, '#e3d5ae', 8, '#8b775e');
  rect(g, 245, 55, 159, 94, '#f9edcb', 5);
  words(g, '이번 주문', 326, 73, 18, '#675c50');
  gift(g, packOrders[s.turn], 301, 119, 1.06);
  words(g, giftNames[packOrders[s.turn]], 357, 109, 27, '#463f42');
  holly(g, 246, 57, 1, 0.44);
  holly(g, 405, 57, -1, 0.44);
  const current = s.result ? s.lockedAge : s.age;
  rect(g, 66, 241, 508, 42, '#886c59', 16, '#725d54');
  rect(g, 74, 247, 492, 27, '#495557', 11, '#b4a589');
  for (let j = -1; j < 15; j++) {
    const x = 81 + ((((j * 39 + current * 65) % 490) + 490) % 490);
    path(g, [x, 249, x - 5, 271], null, '#74807b', 2);
  }
  for (const x of [82, 558]) ellipse(g, x, 260, 6, 6, '#8e917e', '#505d5d');
  rect(g, 259, 184, 134, 57, '#f8dda629', 9, '#e5c88b');
  path(g, [265, 185, 265, 178, 281, 178], null, '#fff1ba', 3);
  path(g, [371, 178, 387, 178, 387, 185], null, '#fff1ba', 3);
  for (let i = 0; i < s.line.length; i++) {
    const x = 326 + (current - presentAt(s, i)) * [132, 143, 154][s.stage];
    if (x < 83 || x > 559) continue;
    const packed = s.result && s.result.quality !== 'miss' && s.packed === i;
    paperBox(g, x, 240, 1.14, packed);
    if (!packed) gift(g, s.line[i], x, 225, 1);
    if (!packed) {
      rect(g, x - 20, 182, 40, 18, '#514e49', 5);
      words(g, giftNames[s.line[i]], x, 191, 14, '#f7e9c4');
    }
  }
  const pressY =
    s.result && s.result.quality !== 'miss'
      ? Math.sin(clamp((k.time - s.result.at) / 0.55, 0, 1) * Math.PI) * 17
      : 0;
  path(g, [423, 180, 422, 157, 377, 157], null, '#79675d', 8);
  rect(g, 365, 150 + pressY, 37, 13, '#ad805e', 5, '#705950');
  rect(g, 157, 297, 326, 42, '#4e4650', 12, '#bf9c79');
  words(g, '주문과 같은 예물만 포장해요', 320, 319, 21, '#f8e6ba');
}
function preparation(ctx) {
  return turnStation(ctx, {
    id: 'preparation',
    title: '동방박사의 예물 준비',
    buttonLabel: '포장하기',
    instruction: '주문 그림과 같은 예물이 금빛 틀 안에 오면 한 번 눌러요.',
    total: 12,
    rest: 0.72,
    stage: (t) => Math.floor(t / 4),
    prepare(k, s) {
      const wanted = packOrders[s.turn],
        a = (wanted + 1) % 3,
        b = (wanted + 2) % 3;
      s.line = [
        [a, wanted, b, wanted],
        [wanted, b, a, wanted],
        [b, a, wanted, wanted],
      ][s.turn % 3];
      s.packed = -1;
      s.stamped = new Set();
      s.lockedAge = 0;
      if (s.turn === 0) s.mispacked = 0;
    },
    hint: (s) => '주문은 ' + giftNames[packOrders[s.turn]] + '예요. 다른 그림은 그냥 보내요.',
    tick(k, s, resolve) {
      if (s.age > presentAt(s, 3) + 0.53) {
        s.lockedAge = s.age;
        s.late++;
        resolve(0, 'miss', '주문 시간이 끝났어요 · 다음 상자예요');
      }
    },
    press(k, s, resolve) {
      const i = Math.round((s.age - 0.85) / [1.62, 1.52, 1.42][s.stage]);
      const off = i >= 0 && i < s.line.length ? Math.abs(beltX(s, i) - 326) : Infinity;
      if (off > 67) {
        k.feedback('예물이 금빛 틀에 들어올 때 눌러요', 'good');
        return;
      }
      if (s.stamped.has(i)) return;
      s.stamped.add(i);
      if (s.line[i] !== packOrders[s.turn]) {
        s.mispacked++;
        k.award(-70, '주문과 다른 그림 · 다음 예물을 기다려요', 'miss');
        return;
      }
      const correctFirst = s.stamped.size === 1 && i === s.line.indexOf(packOrders[s.turn]);
      const quality = off <= 23 ? 'perfect' : 'good',
        award =
          (quality === 'perfect' ? 680 : 520) +
          Math.round(45 * (1 - off / 67)) +
          (correctFirst ? 50 : 0);
      s.packed = i;
      s.lockedAge = s.age;
      resolve(award, quality, '포장 완료 · ' + giftNames[s.line[i]], {
        x: 326,
        y: 216,
      });
    },
    draw: packingDraw,
    recap: (s) => [
      ['맞춘 주문', s.clears + ' / 12'],
      ['정중앙 포장', s.perfect + '회'],
      ['다른 그림 시도', s.mispacked + '회'],
    ],
    ending: '성탄 예물 공방의 주문을 마쳤어요',
  });
}
export const oneButtonFestivalStations = {
  gifts,
  bells,
  lanterns,
  preparation,
};
