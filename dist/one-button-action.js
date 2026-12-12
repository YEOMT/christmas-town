import { drawRaceCamel, raceScenery, camelDust } from './party-camel.js';
import { createOneButtonKit, paintNight, drawStar, drawAvatarAt } from './one-button-kit.js';
import { drawAvatar } from './avatar.js';
import { raceCourse, judgeJump, jumpHeight, JUMP_HEIGHT } from './camel-physics.js';
const arrowGold = '#ffe19b',
  pale = '#fff4d9';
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
function lanternWindow(g, x, y, w) {
  const h = w * 1.3;
  rounded(g, x, y, w, h, 3, '#6d5967');
  rounded(g, x + 3, y + 3, w - 6, h - 6, 2, '#f4c982');
  line(g, x + w / 2, y + 2, x + w / 2, y + h - 2, '#8d7168', 2);
}
function background(g, stage) {
  paintNight(g, 0, { variant: 'desert', stage });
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
}
function plate(g, cx, y, text, color = '#efe1c9', w = 128) {
  rounded(g, cx - w / 2, y - 16, w, 32, 15, 'rgba(43,48,64,.85)');
  g.font = 'bold 17px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, cx, y + 0.5, w - 12);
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
    spd = w.speed;
  const reduced = s.reduced;
  raceScenery(g, k.time, w.stage, reduced);
  for (let i = 0; i < 15; i++) {
    const lx = i * 59 - ((reduced ? 0 : k.time * spd) % 59) - 9;
    line(g, lx, 272, lx + 9, 272, '#d3b596', 2);
  }
  for (const n of [w, s.course[w.i + 1]].filter(Boolean)) {
    const relative = k.time - n.start,
      ns = n.speed,
      launch = x + (n.centre - relative) * ns;
    const objectX = launch + (ns * n.jump) / 2;
    if (launch < 670 && launch > -130) {
      oval(g, launch, base + 2, ns * n.wide, 8, 'rgba(188,164,107,.28)');
      oval(g, launch, base + 2, ns * n.great, 6, 'rgba(255,220,135,.77)');
      footprints(g, launch, base - 3, 0.66, '#8f734f');
    }
    if (objectX > -58 && objectX < 704) obstacle(g, objectX, base, n.type);
  }
  // Keep an absolute animation clock: changing obstacle never cancels a landing.
  const age = s.jump ? k.time - s.jump.at : -1;
  const jumpDuration = s.jump?.duration || w.jump;
  const airborne = jumpHeight(age, jumpDuration) / JUMP_HEIGHT;
  const lift = airborne * JUMP_HEIGHT,
    bob = reduced ? 0 : Math.abs(Math.sin(k.time * 10)) * (1 - airborne) * 1.8;
  oval(g, x, base + 2, 38 - 6 * airborne, 7 - 2 * airborne, 'rgba(65,55,65,.22)');
  g.save();
  const impact = t - w.impact;
  if (!reduced && s.result === 'miss' && impact >= 0 && impact < 0.34) {
    const recoil = Math.sin((impact / 0.34) * Math.PI);
    g.translate(x, base);
    g.rotate(-0.045 * recoil);
    g.translate(-x - 3 * recoil, -base);
    for (let i = 0; i < 4; i++)
      circle(g, x - 30 - i * 7 * recoil, base - 3 - i * 3 * recoil, 1.5 + i * 0.5, '#e1c8a4');
  }
  const landingAge = age - jumpDuration;
  const landing =
    landingAge >= 0 && landingAge < 0.23 ? Math.sin((landingAge / 0.23) * Math.PI) : 0;
  camelDust(g, x, base, k.time, airborne, landing, reduced);
  drawRaceCamel(g, x, base - lift - bob, k.time, airborne, landing, reduced);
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

export function raceStation(ctx) {
  const course = raceCourse(ctx.seed),
    total = course.length;
  const k = createOneButtonKit(ctx, {
    id: 'race',
    title: '낙타 레이스',
    instruction: '금빛 발자국이 낙타 발밑에 오면 화면을 눌러요.',
    buttonLabel: '점프',
    total,
  });
  const s = {
    course,
    wave: course[0],
    local: 0,
    jump: null,
    result: null,
    reduced:
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  let passed = 0,
    perfect = 0,
    backdrop,
    feedback = '',
    judgedAt = -2;
  s.portrait = backing(176, 204, (g) =>
    drawAvatar(g, ctx.profile || {}, 88, 190, 2.03, {
      direction: 'right',
      seated: true,
      step: 0,
      shadow: false,
      detail: true,
    }),
  );
  function enter(w) {
    s.wave = w;
    s.result = null;
    if (w.i % 6 === 0) {
      backdrop = backing(640, 360, (g) => background(g, w.stage));
      k.setStage(w.stage + 1 + ' · ' + ['별빛 장터', '바람 부는 언덕', '베들레헴 성문'][w.stage]);
      k.setHint(
        ['첫 발자국을 기다려요.', '언덕길에서 속도가 빨라져요!', '마지막 여섯 고비를 넘어 봐요!'][
          w.stage
        ],
      );
    }
  }
  k.onPress = () => {
    const w = s.wave;
    if (s.result || (s.jump && k.time - s.jump.at < s.jump.duration)) return;
    s.jump = { at: k.time, duration: w.jump, quality: judgeJump(w, k.time - w.start) };
    k.tone(68, 0.12);
  };
  function judge(w) {
    const launch = s.jump ? s.jump.at - w.start : null;
    const quality = judgeJump(w, launch);
    judgedAt = k.time;
    s.result = quality;
    if (quality === 'miss') {
      feedback =
        !s.jump || launch < 0
          ? '다음엔 점프!'
          : launch < w.centre
            ? '조금 더 늦게!'
            : '조금 더 일찍!';
      k.award(0, feedback + ' 다음 발자국을 봐요.', quality);
      k.tone(50);
    } else {
      const exact = quality === 'perfect';
      if (exact) perfect++;
      passed++;
      const points =
        (exact ? [570, 595, 625] : [355, 380, 410])[w.stage] + Math.min(k.combo, 7) * 12;
      feedback = (exact ? '정확해요!' : '통과!') + ' +' + points;
      k.award(points, feedback + ' · 장애물 ' + passed + '개 통과', quality);
      k.burst(149, 210, exact ? '#ffdc86' : '#9de4ce');
    }
    k.progress(w.i + 1, total);
  }
  function paint() {
    const g = k.g,
      w = s.wave;
    if (!g) return;
    if (backdrop) g.drawImage(backdrop, 0, 0);
    drawRunner(k, s, ctx);
    plate(g, 90, 31, '장애물 ' + (w.i + 1) + ' / ' + total, pale, 148);
    const age = k.time - judgedAt;
    if (age < 1) plate(g, 320, 93 - (s.reduced ? 0 : age * 22), feedback, arrowGold, 174);
    const ready =
      !s.result &&
      Math.abs(s.local - w.centre) <= w.wide &&
      (!s.jump || k.time - s.jump.at >= s.jump.duration);
    if (ready) plate(g, 149, 319, '지금 점프!', arrowGold, 124);
    if (w.i === total - 1 && s.result) plate(g, 430, 188, '베들레헴 도착!', arrowGold, 154);
    k.paintEffects();
  }
  enter(course[0]);
  k.onStart = () => k.setHint('한 번에 한 장애물씩, 세 구간을 달려요.');
  if (ctx.autoStart) k.begin();
  paint();
  const update = (dt) => {
    if (!k.step(dt)) return;
    const w = s.wave;
    if (!s.result && k.time >= w.start + w.impact) judge(w);
    if (k.time >= w.start + w.duration) {
      if (w.i === total - 1) {
        k.finish('베들레헴 성문에 도착했어요', [
          ['통과', passed + ' / ' + total],
          ['정확한 점프', perfect + '회'],
          ['최고 연속', k.bestCombo + '회'],
        ]);
        return;
      }
      enter(course[w.i + 1]);
    }
    s.local = k.time - s.wave.start;
    paint();
  };
  update.rankSeconds = () => k.time;
  return update;
}
export const oneButtonActionStations = { race: raceStation };
