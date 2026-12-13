import { createOneButtonKit, drawStar, drawAvatarAt, clamp } from './one-button-kit.js';
import { drawManger } from './star-manger.js';
import {
  STAR_FINISH_METRES,
  STAR_OBSERVE_SECONDS,
  STAR_START_X,
  createBethlehemCourse,
  groundHeight,
  launchStar,
  advanceStarView,
  objectPosition,
  nearStarObjects,
  windmillBlades,
  starDistancePoints,
} from './star-physics.js';

const TAU = Math.PI * 2;
const metres = new Intl.NumberFormat('ko-KR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const labelDistance = (body) => metres.format(starDistancePoints(body) / 10) + 'm';
const destination = STAR_FINISH_METRES.toLocaleString('ko-KR') + 'm';
const COURSE_CUES = {
  spring: ['트램펄린', '높이 통통!', 15, true],
  ice: ['얼음 호수', '빠르게 미끄럼', 0, true],
  stable: ['경사 지붕', '각도를 바꿔요', 29],
  bell: ['대형 종', '댕! 반동', 18],
  tree: ['탄성 전나무', '가지가 퉁!', 19, true],
  windmill: ['회전 풍차', '날개로 재발사', 24, true],
  snowman: ['눈사람', '사르르 · 감속', 24],
  cannon: ['별 대포', '쏙! 다시 발사', 18, true],
  updraft: ['상승기류', '둥실 위로', 40, true],
  giftpile: ['선물 더미', '와르르 · 감속', 19],
  camel: ['낙타 담요', '포근하게 통통', 21, true],
  shepherd: ['목자 돗자리', '다시 힘차게', 25, true],
  rock: ['눈 덮인 바위', '방향이 바뀌어요', 14],
  river: ['작은 강', '물수제비 · 감속', 0],
};
function ellipse(g, x, y, rx, ry, fill) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fillStyle = fill;
  g.fill();
}
function shape(g, points, fill, stroke, lineWidth = 1) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }
}
function box(g, x, y, w, h, fill, r = 0, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }
}
function text(g, value, x, y, size = 14, fill = '#fff2ce', align = 'center', weight = 700) {
  g.fillStyle = fill;
  g.font = `${weight} ${size}px Pretendard, system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(value, x, y);
}
function fir(g, x, y, size, shade = '#356b63') {
  box(g, x - size * 0.08, y - size * 0.25, size * 0.16, size * 0.29, '#876b64', 1);
  for (let i = 0; i < 3; i++) {
    const top = y - size + i * size * 0.23,
      width = size * (0.22 + i * 0.09);
    shape(
      g,
      [
        [x, top],
        [x - width, top + size * 0.54],
        [x + width, top + size * 0.54],
      ],
      shade,
    );
    shape(
      g,
      [
        [x, top],
        [x - width * 0.48, top + size * 0.27],
        [x, top + size * 0.22],
        [x + width * 0.48, top + size * 0.27],
      ],
      '#e7eff0',
    );
  }
}
export function drawStarCourseObject(g, o, sx, sy, scale, time, state = null) {
  const s = scale;
  g.save();
  g.translate(sx, sy);
  g.scale(s, s);
  const hitAge = state ? Math.max(0, time - state.hitAt) : 99;
  const kick = hitAge < 0.7 ? Math.sin(hitAge * 19) * Math.exp(-hitAge * 6) : 0;
  if (state?.destroyed) {
    const age = Math.min(hitAge, 2.5),
      snowy = o.type === 'snowman';
    for (let i = 0; i < (snowy ? 7 : 6); i++) {
      const vx = (i - 2.5) * 5 + (state.direction || 1) * Math.min(18, state.impact * 0.2);
      const x = vx * age,
        ground = o.y - groundHeight(o.x + x),
        y = Math.min(ground, -4 - (14 + (i % 3) * 5) * age + 14 * age * age);
      if (snowy) ellipse(g, x, y, 2.2 + (i % 3) * 0.6, 1.7 + (i % 3) * 0.5, '#e9f2f1');
      else {
        g.save();
        g.translate(x, y);
        g.rotate(age * (i % 2 ? 3 : -4));
        box(g, -2.8, -3, 5.6, 6, ['#ce7c85', '#68a79e', '#debb7f'][i % 3], 0.6, '#fff0c8');
        shape(
          g,
          [
            [0, -3],
            [0, 3],
          ],
          null,
          '#fff0c8',
          0.9,
        );
        g.restore();
        shape(
          g,
          [
            [mark, y - 12],
            [mark + 13, y - 17],
            [mark, y - 23],
          ],
          '#9ff6ea',
          '#9ff6ea',
          1,
        );
      }
    }
    g.restore();
    return;
  }
  if (o.type === 'rock') {
    shape(
      g,
      [
        [-o.r, 2],
        [-o.r * 0.75, -o.r * 0.7],
        [-1, -o.r],
        [o.r * 0.7, -o.r * 0.75],
        [o.r, 2],
        [0, o.r * 0.45],
      ],
      '#7d8899',
      '#4c6079',
      0.6,
    );
    shape(
      g,
      [
        [-o.r * 0.7, -o.r * 0.7],
        [-1, -o.r],
        [o.r * 0.7, -o.r * 0.75],
        [2, -o.r * 0.45],
      ],
      '#dce6e8',
    );
  } else if (o.type === 'spring') {
    ellipse(g, 0, 2, 8.8, 2.5, '#3c536577');
    const top = -6.5 + kick * 4;
    for (const x of [-6, 6])
      shape(
        g,
        [
          [x, 1],
          [x, top],
          [x * 0.7, top],
        ],
        null,
        '#d0ab62',
        1.6,
      );
    ellipse(g, 0, top, 7.2, 2.7, '#f3cd77');
    ellipse(g, 0, top - 0.5, 5.4, 1.8, '#67a9a4');
    drawStar(g, 0, top - 0.8, 2.3, '#fff0bc');
  } else if (o.type === 'stable') {
    box(g, -11, -12, 22, 13, '#93725e', 0.8);
    for (let i = -9; i <= 9; i += 3)
      shape(
        g,
        [
          [i, -10],
          [i, 0],
        ],
        null,
        '#6b554b',
        0.5,
      );
    box(g, -4, -9, 8, 10, '#3e424e', 2);
    box(g, -9, -9, 3.5, 4, '#ffd58a', 0.6);
    box(g, 5.5, -9, 3.5, 4, '#ffd58a', 0.6);
    shape(
      g,
      [
        [-14, -11],
        [0, -23],
        [14, -11],
      ],
      '#a76262',
      '#493e4c',
      0.8,
    );
    shape(
      g,
      [
        [-14, -11.7],
        [0, -23.7],
        [14, -11.7],
      ],
      null,
      '#f7eeee',
      2.2,
    );
    for (let i = -10; i <= 10; i += 4) ellipse(g, i, -11.2, 0.7, 0.7, '#ffe3a0');
    drawStar(g, 0, -17, 2, '#ffe0a5');
  } else if (o.type === 'tree') {
    g.transform(1, 0, kick * 0.15, 1 - Math.abs(kick) * 0.1, 0, 0);
    fir(g, 0, 18, 31, '#46766b');
    for (let i = 0; i < 6; i++)
      ellipse(g, Math.sin(i * 7) * (3 + i * 0.5), -9 + i * 3.4, 0.75, 0.75, '#ffe5a7');
  } else if (o.type === 'bell') {
    const swing = Math.sin(time * 2 + (o.phase || 0)) * 0.09 + kick * 0.45;
    box(g, -10, -10, 2, 29, '#87664e', 0.5);
    box(g, 8, -10, 2, 29, '#87664e', 0.5);
    box(g, -11, -11, 22, 3, '#b89667', 0.5);
    shape(
      g,
      [
        [-10, -12],
        [0, -15],
        [10, -12],
      ],
      null,
      '#e9f2f1',
      2,
    );
    g.save();
    g.rotate(swing);
    shape(
      g,
      [
        [0, -9],
        [0, -5],
      ],
      null,
      '#e2c37f',
      1.3,
    );
    shape(
      g,
      [
        [-3, -5],
        [3, -5],
        [4, 1],
        [6, 4],
        [-6, 4],
        [-4, 1],
      ],
      '#dfb458',
      '#fff0bb',
      0.6,
    );
    ellipse(g, 0, 4, 6, 1.9, '#a77838');
    ellipse(g, 0, 5.2, 1.1, 1.8, '#ffe1a0');
    shape(
      g,
      [
        [-1.5, -3.5],
        [-2.5, 1],
      ],
      null,
      '#fff4ce',
      1.2,
    );
    g.restore();
    if (hitAge < 0.8) {
      g.globalAlpha = 1 - hitAge / 0.8;
      for (const side of [-1, 1])
        shape(
          g,
          [
            [side * (9 + hitAge * 8), -5],
            [side * (11 + hitAge * 8), 0],
            [side * (9 + hitAge * 8), 5],
          ],
          null,
          '#ffe9ae',
          1.1,
        );
    }
  } else if (o.type === 'windmill') {
    shape(
      g,
      [
        [-7, 24],
        [-4, -6],
        [4, -6],
        [7, 24],
      ],
      '#bf9b78',
      '#705b58',
      0.6,
    );
    box(g, -2.8, 11, 5.6, 7, '#ffd79c', 0.8);
    shape(
      g,
      [
        [-7, -6],
        [0, -12],
        [7, -6],
      ],
      '#a9646b',
      '#eee9da',
      1.2,
    );
    for (const blade of windmillBlades(o, time)) {
      const ax = blade.ax - o.x,
        ay = -(blade.ay - o.y),
        bx = blade.bx - o.x,
        by = -(blade.by - o.y);
      const dx = bx - ax,
        dy = by - ay,
        len = Math.hypot(dx, dy),
        nx = (-dy / len) * 2,
        ny = (dx / len) * 2;
      shape(
        g,
        [
          [ax, ay],
          [bx, by],
          [bx + nx, by + ny],
          [ax + nx, ay + ny],
        ],
        '#f1ddac',
        '#ac8454',
        0.7,
      );
      for (let j = 1; j < 4; j++)
        shape(
          g,
          [
            [ax + (dx * j) / 4, ay + (dy * j) / 4],
            [ax + (dx * j) / 4 + nx, ay + (dy * j) / 4 + ny],
          ],
          null,
          '#ad8a5e',
          0.5,
        );
    }
    ellipse(g, 0, 0, 2.5, 2.5, '#eecb79');
    drawStar(g, 0, 0, 1.4, '#fff5c4');
  } else if (o.type === 'snowman') {
    ellipse(g, 0, 5, 8, 1.7, '#354f632a');
    ellipse(g, 0, 0, 6.2, 6, '#dae8ed');
    ellipse(g, -1, -1, 4.8, 4.8, '#f2f3e8');
    ellipse(g, 0, -8, 4.7, 4.8, '#f5f4e8');
    box(g, -5, -4.4, 10, 2, '#be727c', 0.8);
    box(g, 2.5, -3, 2, 5, '#be727c', 0.5);
    box(g, -5.2, -13.2, 10.4, 1.5, '#426775', 0.5);
    box(g, -3, -18, 6, 5, '#426775', 0.7);
    for (const x of [-1.8, 1.8]) ellipse(g, x, -9, 0.55, 0.65, '#485b68');
    shape(
      g,
      [
        [0, -7.8],
        [4, -6.6],
        [0, -6.3],
      ],
      '#da9a64',
    );
    shape(
      g,
      [
        [-5, -3],
        [-10, -8],
        [-12, -8],
      ],
      null,
      '#987357',
      0.8,
    );
    shape(
      g,
      [
        [5, -3],
        [10, -7],
        [12, -7],
      ],
      null,
      '#987357',
      0.8,
    );
    ellipse(g, 0, -0.6, 0.65, 0.75, '#59717b');
    ellipse(g, 0, 2.3, 0.65, 0.75, '#59717b');
  } else if (o.type === 'cannon') {
    ellipse(g, 0, 6, 11, 2.5, '#314d6044');
    box(g, -8, 2, 15, 3, '#93704e', 1);
    for (const x of [-6, 6]) {
      ellipse(g, x, 5, 3.8, 3.8, '#5b5558');
      ellipse(g, x, 5, 2.5, 2.5, '#d3b270');
    }
    g.save();
    g.rotate((-(o.angle || 36) * Math.PI) / 180);
    box(g, -6 - kick * 2, -4, 18, 8, '#477f87', 2, '#e9cf90');
    ellipse(g, 12 - kick * 2, 0, 2, 5.2, '#dfc081');
    ellipse(g, 12 - kick * 2, 0, 1, 3.7, '#263f54');
    drawStar(g, 2, -0.2, 2.6, '#ffebae');
    g.restore();
    const fireAge = state?.firedAt == null ? 99 : time - state.firedAt;
    if (fireAge < 0.5) {
      g.globalAlpha = 1 - fireAge * 2;
      for (let i = 0; i < 5; i++)
        ellipse(
          g,
          12 + fireAge * 30 + i,
          -9 - fireAge * 20 - i * 2,
          1.5 + fireAge * 7,
          1.5 + fireAge * 7,
          '#e8e9d9',
        );
    }
  } else if (o.type === 'updraft') {
    for (let i = 0; i < 8; i++) {
      const age = (time * 0.45 + i / 8) % 1,
        x = Math.sin(age * 10 + i) * 12,
        y = -age * o.height;
      g.globalAlpha = Math.sin(age * Math.PI) * 0.6;
      shape(
        g,
        [
          [x - 5, y + 6],
          [x, y],
          [x + 5, y + 6],
        ],
        null,
        '#b4e5df',
        0.9,
      );
    }
    g.globalAlpha = 1;
    ellipse(g, 0, 0, o.width / 2, 2.2, '#9bd4d077');
    shape(
      g,
      [
        [-o.width / 2, 0],
        [-o.width / 2, -13],
      ],
      null,
      '#9a7d61',
      0.9,
    );
    shape(
      g,
      [
        [-o.width / 2, -13],
        [-o.width / 2 + 7, -11 + Math.sin(time * 5)],
        [-o.width / 2, -9],
      ],
      '#ead49d',
    );
  } else if (o.type === 'giftpile') {
    const boxes = [
      [-7, 4, 7, '#b97883'],
      [1, 4, 8, '#6fa89d'],
      [-3, -3, 7, '#d6b374'],
      [5, -3, 5, '#91aac6'],
    ];
    for (const [x, y, size, color] of boxes) {
      box(g, x, y - size, size, size, color, 0.6, '#eee3be');
      shape(
        g,
        [
          [x + size / 2, y - size],
          [x + size / 2, y],
          [x + size / 2, y - size / 2],
          [x, y - size / 2],
          [x + size, y - size / 2],
        ],
        null,
        '#fff0c7',
        0.8,
      );
      shape(
        g,
        [
          [x + size / 2, y - size],
          [x + size / 2 - 2, y - size - 2],
          [x + size / 2, y - size - 1],
          [x + size / 2 + 2, y - size - 2],
          [x + size / 2, y - size],
        ],
        null,
        '#fff0c7',
        0.7,
      );
    }
  } else if (o.type === 'camel') {
    ellipse(g, 0, 5.5, 13, 2, '#24334733');
    shape(
      g,
      [
        [-5, 0],
        [-5.5, 6],
        [-8, 6],
        [-8, -1],
        [8, -1],
        [9, 6],
        [6.5, 6],
        [6, 0],
      ],
      '#b18b66',
    );
    ellipse(g, 0, -1.5, 10, 5.2, '#d4ae79');
    ellipse(g, -3, -5, 3.8, 4.7, '#d4ae79');
    ellipse(g, 3.5, -5, 3.8, 4.7, '#d4ae79');
    shape(
      g,
      [
        [7, -3],
        [8, -11],
        [11, -15],
        [14, -14],
        [14, -11],
        [11, -10],
        [11, -1],
      ],
      '#d4ae79',
    );
    ellipse(g, 12.5, -13.6, 0.55, 0.55, '#423e48');
    shape(
      g,
      [
        [-8, -4],
        [-5, -9],
        [0, -6.2],
        [4, -9],
        [8, -4],
        [7, -1],
        [-7, -1],
      ],
      '#82c6bf',
      '#e5cc8c',
      0.8,
    );
    drawStar(g, 0, -4, 1.6, '#fff1ba');
  } else if (o.type === 'shepherd') {
    g.translate(0, -5.5);
    ellipse(g, 0, 1.5, 8, 3, '#4d7d88');
    ellipse(g, 0, 0.3, 7.3, 2.7, '#a4ddd0');
    shape(
      g,
      [
        [-6, 1],
        [6, -1],
      ],
      null,
      '#ffe1a0',
      0.6,
    );
    drawStar(g, 0, 0, 2, '#f2c877');
    shape(
      g,
      [
        [12, 1],
        [13, -9],
        [18, -9],
        [21, 1],
      ],
      '#9a6b72',
    );
    ellipse(g, 15.5, -11.3, 2.4, 2.6, '#e6bf94');
    shape(
      g,
      [
        [12, -11],
        [12.7, -14],
        [17.5, -14],
        [19, -8],
      ],
      null,
      '#f3e1b9',
      2,
    );
    shape(
      g,
      [
        [22, 1],
        [22, -14],
        [24, -15],
        [25.5, -13],
      ],
      null,
      '#c79c65',
      0.8,
    );
    ellipse(g, -14, 0, 4.5, 3, '#f4edde');
    ellipse(g, -10.5, -1, 1.6, 2, '#655d64');
    shape(
      g,
      [
        [-17, 1],
        [-17, 4],
        [-13, 1],
        [-13, 4],
      ],
      null,
      '#655d64',
      0.7,
    );
  } else if (o.type === 'bird') {
    const wing = Math.sin(time * 11 + o.phase) * 4;
    shape(
      g,
      [
        [-8, -3 + wing],
        [-3, -1],
        [0, 2],
        [3, -1],
        [8, -3 + wing],
      ],
      null,
      '#f3efd8',
      1.5,
    );
    ellipse(g, 0, 1, 2.6, 1.5, '#f2d99b');
    shape(
      g,
      [
        [-6, 7],
        [0, 8],
        [6, 6],
      ],
      null,
      '#9fded688',
      0.7,
    );
  }
  g.restore();
}

export function starFlightStation(ctx) {
  const k = createOneButtonKit(ctx, {
    id: 'starlight',
    title: '별빛 날리기',
    total: 1,
    instruction: '한 번 눌러 각도를 고르고, 금빛 구간에서 한 번 더 눌러요.',
    buttonLabel: '이 각도로 고정',
  });
  ctx.field.classList.add('star-flight-field');
  const g = k.g,
    world = createBethlehemCourse(ctx.seed ?? 37);
  // A legacy mastery total isn't a distance. Only compare measured runs.
  const bestRaw = ctx.profile?.record?.rawScore;
  const personal = Number.isFinite(bestRaw) && bestRaw >= 0 ? bestRaw / 10 : null;
  const friends = (ctx.profile?.friendMarks || [])
    .filter((v) => v > 0)
    .slice(0, 2)
    .map((v) => v / 10);
  const improved = () =>
    ctx.mode !== 'practice' &&
    body?.stopped &&
    personal != null &&
    starDistancePoints(body) > bestRaw;
  const scoreEl = ctx.field.querySelector('.ob-score');
  const comboEl = ctx.field.querySelector('.ob-combo');
  const instructionEl = ctx.field.querySelector('.ob-instruction');
  const action = ctx.footer.querySelector('button');
  const controls = ctx.element('details', 'sf-angle-controls');
  const angleLabel = ctx.element('label', '', '정밀 각도');
  const slider = ctx.element('input', 'sf-angle-slider');
  slider.type = 'range';
  slider.min = '12';
  slider.max = '78';
  slider.step = '0.1';
  slider.value = '42';
  slider.setAttribute('aria-label', '별을 날릴 각도, 12도부터 78도까지');
  const angleValue = ctx.element('output', '', '42.0°');
  angleLabel.append(slider, angleValue);
  controls.append(ctx.element('summary', '', '정밀 각도 설정'), angleLabel);
  ctx.footer.append(controls);
  const note = ctx.footer.querySelector('.ob-control-note');
  note.textContent = '화면이나 큰 버튼을 누르세요. 키보드는 스페이스 또는 Enter';
  let phase = 'angle',
    angle = 42,
    manualAngle = false,
    phaseTime = 0,
    power = 0;
  let body = null,
    cameraX = -25,
    cameraY = 0,
    zoom = 3.2,
    lastEvent = 0,
    stopAge = 0;
  let flash = 0,
    shake = 0,
    cloudAge = 0,
    slowSpark = 0,
    disposed = false;
  const trail = [],
    particles = [];
  const reduced =
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    globalThis.document?.documentElement?.classList.contains('still');
  const screen = (x, y) => ({ x: (x - cameraX) * zoom, y: 302 - (y - cameraY) * zoom });
  function chooseAngle() {
    angle = clamp(Number(slider.value), 12, 78);
    manualAngle = true;
    angleValue.textContent = angle.toFixed(1) + '°';
    k.setHint('조준 각도 ' + angle.toFixed(1) + '° · 준비되면 큰 버튼을 누르세요.');
  }
  slider.addEventListener('input', chooseAngle);
  ctx.onCleanup(() => {
    disposed = true;
    ctx.field.classList.remove('star-flight-field');
    slider.removeEventListener('input', chooseAngle);
    particles.length = trail.length = 0;
  });
  k.onStart = () => {
    k.setStage('1 · 각도 고르기');
    k.setHint('① 점선 각도에서 한 번  ② 힘이 금빛 별에 닿을 때 한 번 더!');
  };
  function fire() {
    phase = 'flight';
    phaseTime = 0;
    body = launchStar(angle, power);
    k.setStage('3 · 별의 여행');
    k.setButton('별이 멈출 때까지 지켜봐요');
    action.disabled = true;
    instructionEl.textContent = '뒤로 튕기면 거리도 줄어요. 별이 멈춘 곳이 최종 기록이에요.';
    note.textContent = '아기 예수님이 계신 베들레헴까지 ' + destination;
    k.feedback(
      body.overhit
        ? '힘을 너무 줬어요! 삐끗… 그래도 별은 여행을 떠나요.'
        : power >= 0.96
          ? '완벽한 힘! 별을 멀리 보내요!'
          : '출발! 트램펄린·풍차·대포를 만나면 다시 날아요.',
      body.overhit ? 'miss' : power >= 0.96 ? 'perfect' : 'good',
    );
    k.tone(body.overhit ? 55 : 79, 0.28);
    shake = reduced ? 0 : body.overhit ? 0.12 : 0.22;
    const p = screen(body.x, body.y);
    k.burst(p.x, p.y, '#ffe2a1');
  }
  k.onPress = () => {
    if (ctx.canInput?.() === false) return;
    if (phase === 'angle') {
      phase = 'power';
      phaseTime = 0;
      power = 0;
      controls.hidden = true;
      k.setStage('2 · 힘 맞추기');
      k.setButton('지금 날리기');
      instructionEl.textContent = '힘 96~104%가 금빛 구간! 빨강까지 넘기면 삐끗해요.';
      k.setHint('별 표시에 닿는 순간 한 번 더 눌러요.');
      k.tone(67);
    } else if (phase === 'power') fire();
  };
  function effect(e) {
    if (e.kind === 'rest') return;
    if (e.kind === 'arrival') {
      k.setStage('베들레헴 도착');
      k.feedback('아기 예수님께 별빛이 닿았어요!', 'perfect');
      k.tone(72, 0.62);
      k.tone(76, 0.62);
      k.tone(79, 0.72);
      flash = reduced ? 0 : 0.66;
      shake = 0;
      return;
    }
    if (body.arrived) return;
    k.feedback(
      e.text,
      e.kind === 'boost' ? 'perfect' : e.kind === 'slow' || e.kind === 'break' ? 'miss' : 'good',
    );
    if (e.kind === 'bell') {
      k.tone(79, 0.5);
      k.tone(91, 0.4);
    } else if (e.objectType === 'cannon' && e.kind === 'boost') {
      k.tone(48, 0.15);
      k.tone(76, 0.3);
    } else
      k.tone(e.kind === 'boost' ? 81 : e.kind === 'splash' || e.kind === 'break' ? 60 : 70, 0.08);
    flash = e.kind === 'boost' ? 0.25 : 0;
    shake = reduced ? 0 : e.kind === 'boost' ? 0.2 : 0.07;
    if (!reduced)
      for (let i = 0; i < 9; i++)
        particles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(i * 2.4) * (7 + i),
          vy: Math.sin(i * 2.4) * 9 + 6,
          life: 0.7,
          color:
            e.kind === 'splash'
              ? '#98dce5'
              : e.kind === 'slow' || e.objectType === 'snowman'
                ? '#e0eeeb'
                : '#ffe4a3',
        });
  }
  function finish() {
    k.score = starDistancePoints(body);
    k.progress(1);
    k.finish(
      body.arrived
        ? '아기 예수님께 별빛을 전했어요!'
        : '별이 ' + labelDistance(body) + ' 지점에 멈췄어요',
      [
        ...(improved() ? [['개인 최고 경신', labelDistance(body)]] : []),
        ...(personal == null ? [] : [['내 개인 최고', metres.format(personal) + 'm']]),
        ['종합 숙련점 만점', '1,200m'],
        ['베들레헴 도착 목표', '1,700m'],
        ...(body.arrived ? [['목적지', '베들레헴 구유 도착']] : []),
        [
          '선택한 각도 · 힘',
          angle.toFixed(1) +
            '° · ' +
            Math.round(power * 100) +
            '%' +
            (body.overhit ? ' (힘 초과)' : ''),
        ],
        ['통통 튄 횟수', body.bounces + '회'],
        ['속도를 얻은 횟수', body.boosts + '회'],
        ['기록 환산', '멈춘 거리 0.1m당 1점'],
      ],
    );
  }
  function observe() {
    phase = 'observe';
    stopAge = 0;
    flash = shake = 0;
    cameraX = body.x - (body.arrived ? 422 : 286) / zoom;
    cameraY = groundHeight(body.x);
    k.setButton('최종 기록 · ' + labelDistance(body));
    if (improved()) {
      k.burst(286, 164);
      k.tone(88, 0.24);
    }
    k.setStage(body.arrived ? '구유 앞에 도착!' : improved() ? '개인 최고 경신!' : '별이 멈춘 곳');
    k.feedback(
      improved()
        ? '개인 최고 경신! ' + labelDistance(body)
        : body.arrived
          ? '아기 예수님의 탄생을 함께 기뻐해요!'
          : '여기서 별이 멈췄어요.',
      'perfect',
    );
    if (body.arrived) {
      instructionEl.textContent = '별이 아기 예수님 위에 머물렀어요. 마태복음 2:9';
      k.tone(84, 0.76);
      k.tone(79, 0.81);
      k.burst(422, 110);
      k.burst(271, 172);
      k.burst(560, 168);
    } else k.tone(72, 0.26);
  }
  function sky() {
    const grad = g.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#172640');
    grad.addColorStop(0.62, '#435974');
    grad.addColorStop(1, '#8296a5');
    g.fillStyle = grad;
    g.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 58; i++) {
      const x = ((((i * 137.71 - cameraX * 0.07) % 670) + 670) % 670) - 15;
      const y = 12 + ((i * 71.9) % 175);
      g.globalAlpha = 0.3 + 0.28 * Math.sin(i + cloudAge * 1.5);
      ellipse(g, x, y, i % 8 === 0 ? 1.5 : 0.75, i % 8 === 0 ? 1.5 : 0.75, '#fff0ca');
    }
    g.globalAlpha = 1;
    ellipse(g, 545, 66, 26, 26, '#f3e4b5');
    ellipse(g, 554, 57, 23, 23, '#203149');
    for (let layer = 0; layer < 3; layer++) {
      const base = 240 + layer * 22,
        par = 0.14 + layer * 0.17;
      const points = [[0, 360]];
      for (let x = -20; x <= 660; x += 12)
        points.push([
          x,
          base -
            Math.sin((x + cameraX * par) / (105 - layer * 20)) * (26 - layer * 5) -
            Math.cos((x + cameraX * par) / 43) * 12,
        ]);
      points.push([660, 360]);
      shape(g, points, ['#50677d', '#6b8295', '#8da0af'][layer]);
    }
    // The lit village moves more slowly than the foreground trees.
    for (let i = 0; i < 25; i++) {
      const x = ((((i * 32 - cameraX * 0.19) % 800) + 800) % 800) - 80;
      const y = 255 + Math.sin(i * 0.76) * 12;
      const h = i % 7 === 0 ? 40 : 14 + (i % 3) * 6;
      const w = i % 7 === 0 ? 17 : 26;
      box(g, x, y - h, w, h + 18, '#475f77', 1);
      shape(
        g,
        [
          [x - 3, y - h],
          [x + w / 2, y - h - (i % 7 === 0 ? 25 : 10)],
          [x + w + 3, y - h],
        ],
        '#d1dce1',
      );
      for (let r = 0; r < 2; r++) {
        box(g, x + 4 + r * (w - 11), y - h + 5, 3, 5, (r + i) % 3 === 1 ? '#96a4b2' : '#ffda89', 1);
      }
      if (i % 7 === 0) drawStar(g, x + w / 2, y - h - 28, 4, '#fff3ac');
    }
    for (let i = 0; i < 16; i++) {
      const x = ((((i * 91 - cameraX * 0.3) % 740) + 740) % 740) - 40;
      const y = 268 + Math.sin(i * 2) * 12;
      if (i % 4 === 1) {
        box(g, x - 10, y - 17, 20, 20, '#536a7d', 1);
        shape(
          g,
          [
            [x - 15, y - 17],
            [x, y - 30],
            [x + 15, y - 17],
          ],
          '#b7c7cd',
        );
        box(g, x - 2, y - 12, 4, 6, '#e2c98f', 0.5);
      } else fir(g, x, y, 30 + (i % 3) * 8, '#5c7984');
    }
  }
  function land() {
    const points = [[-4, 370]];
    for (let sx = -4; sx <= 648; sx += 6) {
      const x = cameraX + sx / zoom;
      points.push([sx, screen(x, groundHeight(x)).y]);
    }
    points.push([648, 370]);
    shape(g, points, '#b3c7d2');
    shape(g, points.slice(1, -1), null, '#f3f2e4', 5.5);
    for (let sx = -30; sx < 680; sx += 27) {
      const x = cameraX + sx / zoom,
        y = screen(x, groundHeight(x)).y;
      shape(
        g,
        [
          [sx, y + 11],
          [sx + 7, y + 9],
          [sx + 12, y + 11],
        ],
        null,
        '#eef0e288',
        1,
      );
    }
    const all = nearStarObjects(world, cameraX + 320 / zoom, 400 / zoom + 100);
    for (const o of all) {
      if (!['river', 'ice'].includes(o.type)) continue;
      const start = o.x - o.width / 2,
        end = o.x + o.width / 2,
        patch = [];
      for (let x = start; x <= end; x += 2)
        patch.push([screen(x, 0).x, screen(x, groundHeight(x)).y - 1]);
      for (let x = end; x >= start; x -= 2)
        patch.push([screen(x, 0).x, screen(x, groundHeight(x)).y + 12]);
      shape(g, patch, o.type === 'river' ? '#548fa4' : '#a2dce3');
      for (let x = start + 4; x < end; x += 11) {
        const p = screen(x, groundHeight(x));
        shape(
          g,
          [
            [p.x - 7, p.y + 4],
            [p.x + 7, p.y + (o.type === 'river' ? 4 + Math.sin(cloudAge * 3 + x) : 1)],
          ],
          null,
          '#d6f2eb',
          1.4,
        );
      }
      const p = screen(o.x, groundHeight(o.x));
      text(g, o.type === 'river' ? '강 · 감속' : '얼음 · 미끄럼', p.x, p.y + 25, 10, '#254961');
    }
    for (const o of all) {
      if (['river', 'ice'].includes(o.type)) continue;
      const position = objectPosition(o, body?.time || 0),
        p = screen(position.x, position.y);
      if (p.x < -90 || p.x > 730) continue;
      drawStarCourseObject(
        g,
        o,
        p.x,
        p.y,
        zoom,
        body?.time || cloudAge,
        body?.objectStates.get(o.id),
      );
      const cue = COURSE_CUES[o.type];
      if (cue && !body?.stopped && zoom >= 1.25 && !body?.objectStates.get(o.id)?.destroyed) {
        const labelY = p.y - cue[2] * zoom;
        const labelWidth = Math.max(51, cue[0].length * 10 + 15);
        if (labelY > 74 && labelY < 320) {
          box(
            g,
            p.x - labelWidth / 2,
            labelY - 8,
            labelWidth,
            17,
            '#203b50e6',
            5,
            cue[3] ? '#d8bd7d' : '#8da9b5',
          );
          text(g, cue[0], p.x, labelY, 10, cue[3] ? '#ffe4a3' : '#dce9ea');
        }
      }
      if (o.type === 'spring' || o.type === 'shepherd' || o.type === 'camel') {
        const markerY = p.y - (o.type === 'camel' ? 19 : 14) * zoom;
        drawStar(g, p.x, markerY, 4.5 + Math.sin(cloudAge * 3 + o.x) * 0.6, '#ffe4a0');
      }
    }
    const first = Math.ceil((cameraX - STAR_START_X) / 100) * 100;
    for (
      let m = Math.max(100, first);
      m < Math.min(STAR_FINISH_METRES, cameraX + 640 / zoom - STAR_START_X);
      m += 100
    ) {
      const p = screen(m + STAR_START_X, groundHeight(m + STAR_START_X));
      shape(
        g,
        [
          [p.x, p.y],
          [p.x, p.y - 15],
        ],
        null,
        '#8c7769',
        1.5,
      );
      box(g, p.x - 17, p.y - 26, 34, 14, '#eee1bf', 3);
      text(g, m + 'm', p.x, p.y - 19, 9, '#5a5963');
    }
    const foot = screen(world.finishX, groundHeight(world.finishX));
    if (foot.x < 860) {
      const k = zoom / 3.2;
      drawManger(g, foot, k, cloudAge, !!body?.arrived, reduced);
      if (!body?.arrived && foot.x < 620) {
        box(g, foot.x - 88, foot.y + 5, 176, 23, '#703a30', 8, '#f9d888');
        text(g, '베들레헴  ·  ' + destination, foot.x, foot.y + 17, 15, '#ffe8ae');
      }
    }
  }
  function launcher() {
    const p = screen(STAR_START_X, 0);
    drawAvatarAt(g, ctx.profile, p.x - 31, p.y + 3, 0.72, 0, 'right');
    shape(
      g,
      [
        [p.x, p.y - 7],
        [p.x, p.y - 31],
        [p.x - 12, p.y - 45],
      ],
      null,
      '#725e55',
      6,
    );
    shape(
      g,
      [
        [p.x, p.y - 31],
        [p.x + 12, p.y - 45],
      ],
      null,
      '#725e55',
      6,
    );
    const star = screen(STAR_START_X, 8);
    shape(
      g,
      [
        [p.x - 12, p.y - 45],
        [star.x - 7, star.y],
        [p.x + 12, p.y - 45],
      ],
      null,
      '#e9ca88',
      2.2,
    );
    if (!body) {
      drawStar(g, star.x, star.y, 10, '#ffdf85');
      const a = (angle * Math.PI) / 180,
        preview = launchStar(angle, phase === 'power' ? power : 0.78);
      for (let i = 1; i <= 15; i++) {
        const t = i * 0.103;
        const x = STAR_START_X + preview.vx * t;
        const y = 8 + preview.vy * t - 9 * t * t;
        if (y < groundHeight(x)) break;
        const dot = screen(x, y);
        const pulse = !reduced && i === 1 + (Math.floor(phaseTime * 10) % 15);
        ellipse(g, dot.x, dot.y, 4.9, 4.9, '#302a465f');
        ellipse(g, dot.x, dot.y, 3.5, 3.5, preview.overhit ? '#ffa492' : '#fff1be');
        if (pulse) drawStar(g, dot.x, dot.y, 8, '#ffe48a');
      }
      const arrowX = star.x + Math.cos(a) * 42,
        arrowY = star.y - Math.sin(a) * 42;
      shape(
        g,
        [
          [star.x, star.y],
          [arrowX, arrowY],
        ],
        null,
        '#ffe8b6',
        2.5,
      );
      shape(
        g,
        [
          [arrowX, arrowY],
          [arrowX - 13 * Math.cos(a + 0.39), arrowY + 13 * Math.sin(a + 0.39)],
          [arrowX - 13 * Math.cos(a - 0.39), arrowY + 13 * Math.sin(a - 0.39)],
        ],
        '#ffe8b6',
      );
      box(g, star.x - 12, star.y + 17, 79, 29, '#1a304d', 9);
      text(g, angle.toFixed(1) + '°', star.x + 27, star.y + 32, 19, '#fff1c2');
    }
  }
  function hud() {
    if (body?.stopped) return;
    box(g, 16, 14, 164, 50, '#18283fdd', 10, '#ffffff20');
    text(
      g,
      body ? labelDistance(body) : angle.toFixed(1) + '°',
      30,
      45,
      23,
      '#fff0c4',
      'left',
      800,
    );
    text(
      g,
      body ? (body.vx < -0.5 ? '현재 거리  ←' : '현재 거리') : '발사 각도',
      30,
      25,
      14,
      '#bbccda',
      'left',
    );
    if (phase === 'angle' && k.started) {
      box(g, 190, 15, 432, 49, '#233c53ee', 10);
      text(g, '① 각도 선택', 211, 39, 19, '#fff1ad', 'left');
      text(g, '→  ②', 322, 39, 19, '#bdd3cf', 'left');
      box(g, 383, 32, 88, 14, '#80c7c0', 4);
      box(g, 471, 32, 17, 14, '#fcd665');
      box(g, 488, 32, 22, 14, '#e97f82', 2);
      drawStar(g, 480, 39, 12, '#fff9be');
      const cursor = reduced ? 480 : 383 + Math.abs(Math.sin(phaseTime * 1.8)) * 115;
      box(g, cursor - 2, 28, 4, 22, '#ffffff', 2);
      text(g, '힘 맞추기', 522, 39, 19, '#f6e9cb', 'left');
    }
    if (phase === 'power') {
      const ready = power >= 0.96 && power <= 1.04;
      box(g, 158, 71, 460, 103, '#18283ff2', 13, ready ? '#ffe28e' : '#f1dba455');
      text(
        g,
        (ready ? '지금!  ' : power > 1.04 ? '힘 초과!  ' : '힘  ') + Math.round(power * 100) + '%',
        387,
        95,
        25,
        power > 1.04 ? '#ffa3a0' : '#ffecb6',
      );
      const x = 176,
        y = 117,
        w = 420;
      box(g, x, y, w, 22, '#3e5368', 5);
      box(g, x + (w * 0.96) / 1.22, y, (w * 0.08) / 1.22, 22, '#ffdf83', 1);
      box(g, x + (w * 1.04) / 1.22, y, (w * 0.18) / 1.22, 22, '#aa5d63', 1);
      box(
        g,
        x,
        y + 6,
        (w * Math.min(power, 1.22)) / 1.22,
        10,
        power > 1.04 ? '#ff9190' : '#a7dfc9',
        3,
      );
      shape(
        g,
        [
          [x + (w * power) / 1.22, y - 4],
          [x + (w * power) / 1.22, y + 26],
        ],
        null,
        '#fff4ce',
        5,
      );
      drawStar(g, x + w / 1.22, y - 13, 11, '#ffe392');
      text(g, '96–104%', x + w * 0.792, y + 40, 16, '#ffdc86');
      text(g, '초과', x + w - 24, y + 40, 16, '#ffabab');
    }
    if (body) {
      box(g, 183, 15, 207, 40, '#18283fbb', 9);
      text(
        g,
        `${Math.round(Math.hypot(body.vx, body.vy))}m/s · 통통 ${body.bounces} · 가속 ${body.boosts}`,
        286,
        35,
        13,
        '#d9e8e8',
      );
      const ahead = world.objects.find(
        (o) => o.x > body.x + 7 && COURSE_CUES[o.type] && !body.objectStates.get(o.id)?.destroyed,
      );
      if (ahead) {
        const cue = COURSE_CUES[ahead.type];
        box(g, 402, 15, 222, 49, '#18283fe8', 9, cue[3] ? '#d4bc7c80' : '#b5cbd055');
        text(
          g,
          '앞으로 ' + Math.max(0, Math.round(ahead.x - body.x)) + 'm · ' + cue[0],
          414,
          30,
          12,
          cue[3] ? '#ffe4a3' : '#e0ebec',
          'left',
        );
        text(g, cue[1], 414, 48, 11, '#b9d6dc', 'left');
      } else {
        box(g, 402, 15, 222, 49, '#643539ed', 10, '#f5d49c');
        text(
          g,
          body.arrived
            ? '베들레헴에 도착했어요!'
            : '구유까지 ' + Math.ceil(world.finishX - body.x) + 'm',
          513,
          40,
          17,
          '#ffecb6',
        );
      }
      const y = 344;
      box(g, 20, y - 3, 600, 7, '#3c5264aa', 4);
      const chartRange = STAR_FINISH_METRES;
      const starX = 20 + clamp(starDistancePoints(body) / (chartRange * 10), 0, 1) * 600;
      box(g, 20, y - 3, Math.max(1, starX - 20), 7, '#edcf87', 4);
      for (const [i, value] of friends.entries()) {
        const mark = 20 + clamp(value / chartRange, 0, 1) * 600;
        const h = i ? 17 : 28;
        shape(
          g,
          [
            [mark, y],
            [mark, y - h],
            [mark - 10, y - h + 4],
            [mark, y - h + 8],
          ],
          '#caafff',
          '#d9c6ff',
          1.5,
        );
      }
      if (personal != null && personal <= chartRange) {
        const mark = 20 + (personal / chartRange) * 600;
        shape(
          g,
          [
            [mark, y + 7],
            [mark, y - 12],
          ],
          null,
          '#9ff6ea',
          4,
        );
      }
      drawStar(g, starX, y, 7, '#fff1bd');
      box(g, 468, 311, 156, 24, '#273853dc', 8);
      text(g, '베들레헴 ' + destination, 546, 324, 14, '#fff1bc');
    }
  }
  function paint() {
    if (!g || disposed) return;
    g.save();
    if (shake > 0)
      g.translate(Math.sin(cloudAge * 70) * shake * 9, Math.cos(cloudAge * 58) * shake * 7);
    sky();
    land();
    if (cameraX < 70) launcher();
    for (const p of trail) {
      const s = screen(p.x, p.y);
      g.globalAlpha = p.life * 0.6;
      ellipse(g, s.x, s.y, 2.5 + p.life * 2.5, 2.5 + p.life * 2.5, '#ffe3a0');
    }
    for (const p of particles) {
      const s = screen(p.x, p.y);
      g.globalAlpha = Math.min(1, p.life * 2);
      drawStar(g, s.x, s.y, 2.4, p.color);
    }
    g.globalAlpha = 1;
    if (body) {
      const p = screen(body.x, body.y);
      if (!reduced && Math.hypot(body.vx, body.vy) > 48 && !body.stopped) {
        for (let i = 0; i < 5; i++) {
          const age = (cloudAge * 4 + i / 5) % 1,
            offset = (i - 2) * 9;
          g.globalAlpha = (1 - age) * 0.35;
          shape(
            g,
            [
              [p.x - 16 - age * 38, p.y + offset],
              [p.x - 37 - age * 38, p.y + offset],
            ],
            null,
            '#fff1c7',
            1.2,
          );
        }
        g.globalAlpha = 1;
      }
      const ground = screen(body.x, groundHeight(body.x));
      ellipse(
        g,
        ground.x,
        ground.y + 1,
        Math.max(7, 13 - (ground.y - p.y) * 0.035),
        2.3,
        '#3c536544',
      );
      g.save();
      g.translate(p.x, p.y);
      g.rotate(body.rotation);
      g.shadowColor = '#ffe4a7';
      g.shadowBlur = reduced ? 0 : 16;
      drawStar(g, 0, 0, Math.max(11, body.r * zoom * 1.55), '#ffe4a4');
      g.shadowBlur = 0;
      drawStar(g, -1.2, -1.3, Math.max(4.5, body.r * zoom * 0.75), '#fff8d9');
      g.restore();
      if (body.stopped) {
        const x = body.arrived ? 150 : p.x;
        const y = body.arrived ? 149 : Math.max(84, p.y - 120);
        box(g, x - 122, y - 53, 244, 106, '#192a43ee', 16, '#fbd88f');
        text(g, body.arrived ? '베들레헴 도착!' : '별이 멈춘 곳', x, y - 25, 20, '#ffefc2');
        text(g, labelDistance(body), x, y + 16, 36, '#ffe3a0', 'center', 800);
        const ring = 21 + (reduced ? 0 : 3 * Math.sin(stopAge * 9));
        g.beginPath();
        g.arc(p.x, p.y, ring, 0, TAU);
        g.strokeStyle = '#673c41';
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = '#ffe899';
        g.lineWidth = 2.8;
        g.stroke();
        shape(
          g,
          body.arrived
            ? [
                [x + 56, y + 53],
                [x + 91, p.y],
                [p.x - ring - 4, p.y],
              ]
            : [
                [x, y + 53],
                [p.x, p.y - ring - 3],
              ],
          null,
          '#ffda83',
          3,
        );
        if (body.arrived) {
          text(g, '아기 예수님께 별빛을 전했어요', 320, 39, 26, '#ffedbb');
        }
      }
    }
    if (flash > 0) {
      g.fillStyle = `rgba(255,225,150,${flash * 0.19})`;
      g.fillRect(0, 0, 640, 360);
    }
    hud();
    k.paintEffects();
    g.restore();
  }
  if (ctx.autoStart) k.begin();
  paint();
  const update = (dt) => {
    if (!k.step(dt)) {
      paint();
      return;
    }
    const d = Math.min(dt, 0.25);
    cloudAge += d;
    phaseTime += d;
    flash = Math.max(0, flash - d);
    shake = Math.max(0, shake - d);
    if (phase === 'angle') {
      if (!manualAngle) {
        angle = 45 + Math.sin(phaseTime * 0.65 - 0.09) * 33;
        slider.value = angle.toFixed(1);
        angleValue.textContent = angle.toFixed(1) + '°';
      }
      scoreEl.textContent = angle.toFixed(1) + '°';
      comboEl.textContent = manualAngle ? '정밀 조준 고정' : '자동 조준';
    } else if (phase === 'power') {
      power = Math.min(1.22, phaseTime * 0.31);
      if (power >= 0.81 && slowSpark === 0) {
        slowSpark = 1;
        k.tone(72, 0.09);
        k.setHint('곧 금빛이에요. 준비하세요!');
      }
      if (power >= 0.96 && power <= 1.04 && slowSpark < 2) {
        slowSpark = 2;
        k.tone(84, 0.14);
        k.setHint('지금 눌러요!');
      }
      scoreEl.textContent = Math.round(power * 100) + '%';
      comboEl.textContent =
        power > 1.04
          ? '빨강 · 힘이 너무 강해요!'
          : power >= 0.96
            ? '금빛 · 지금!'
            : '금빛 구간을 기다려요';
      if (power > 1.04 && slowSpark < 3) {
        slowSpark = 3;
        k.setHint('힘을 너무 줬어요. 별이 짧게 날아가요.');
        k.tone(55, 0.1);
      }
      if (phaseTime > 4.2) fire();
    } else if (phase === 'flight') {
      advanceStarView(body, world, d, phaseTime);
      const localGround = groundHeight(body.x);
      const desiredZoom = clamp(218 / Math.max(68, body.y - localGround + 20), 0.55, 3.2);
      zoom += (desiredZoom - zoom) * (1 - Math.exp(-d * 3));
      cameraY += (localGround - cameraY) * (1 - Math.exp(-d * 4));
      const desiredX = Math.max(
        -25,
        body.x - (body.arrived ? 422 : body.vx > 55 ? 185 : 210) / zoom,
      );
      cameraX += (desiredX - cameraX) * (1 - Math.exp(-d * 11));
      // Keep the star visible through fast rebounds and tall jumps.
      cameraX = clamp(cameraX, body.x - 465 / zoom, body.x - 61 / zoom);
      cameraY = clamp(cameraY, body.y - 218 / zoom, body.y + 6 / zoom);
      if (!reduced && !body.stopped) trail.push({ x: body.x, y: body.y, life: 0.9 });
      for (const e of body.events)
        if (e.id > lastEvent) {
          lastEvent = e.id;
          effect(e);
        }
      for (const p of trail) p.life -= d;
      while (trail[0]?.life <= 0) trail.shift();
      for (const p of particles) {
        p.life -= d;
        p.x += p.vx * d;
        p.y += p.vy * d;
        p.vy -= 12 * d;
      }
      for (let i = particles.length - 1; i >= 0; i--)
        if (particles[i].life <= 0) particles.splice(i, 1);
      scoreEl.textContent = labelDistance(body);
      comboEl.textContent =
        '각도 ' +
        angle.toFixed(1) +
        '° · 힘 ' +
        Math.round(power * 100) +
        '%' +
        (personal == null ? '' : ' · 내 개인 최고 ' + metres.format(personal) + 'm') +
        (friends.length
          ? ctx.official
            ? ' · 보라 깃발은 친구 공식 기록'
            : ' · 보라 깃발은 친구 개인 기록'
          : '');
      if (body.stopped) observe();
      k.canvas.setAttribute(
        'aria-label',
        (body.arrived ? '베들레헴 도착. ' : '') +
          (body.stopped ? '별이 멈춘 거리 ' : '현재 거리 ') +
          metres.format(starDistancePoints(body) / 10) +
          '미터, 튕김 ' +
          body.bounces +
          '회, 가속 ' +
          body.boosts +
          '회.',
      );
    } else if (phase === 'observe') {
      stopAge += d;
      if (stopAge + 1e-9 >= STAR_OBSERVE_SECONDS) {
        phase = 'done';
        finish();
        return;
      }
    }
    paint();
  };
  update.settle = () => {
    if (phase === 'flight') {
      // Finish only a star already in flight, using the same fixed-step trajectory.
      for (let n = 0; !body.stopped && n < 1200; n++)
        advanceStarView(body, world, 1 / 10, (phaseTime += 0.1));
      if (body.stopped) observe();
    }
    return phase === 'observe';
  };
  return update;
}
export const starFlightStations = { starlight: starFlightStation };
