import { isPerson, modelDefaults, optionsFor, styleSets } from './character-styles.js';
import { paintPreview } from './winter-doll.js';
import { LOOK_OPTIONS, EMOTIONS, normalizeLook, drawAvatar } from './avatar.js';
import { cleanText } from './room-core.js';

const layouts = [
  { tab: '캐릭터', fields: ['species'] },
  { tab: '머리·피부', fields: ['hairStyle', 'hair', 'skin'] },
  { tab: '얼굴', fields: ['eyes', 'frames'] },
  { tab: '의상', fields: ['coat', 'color', 'trim'] },
  { tab: '모자·소품', fields: ['hat', 'accessory'] },
  { tab: '내 코디', fields: ['presets'] },
];
const fieldNames = {
  species: '캐릭터 선택',
  marking: '얼굴 무늬',
  eyes: '눈 모양',
  frames: '안경',
  fur: '털 색깔',
  presets: '겨울 코디 세트',
  hairStyle: '헤어스타일',
  hair: '머리색',
  skin: '피부색',
  coat: '겨울옷',
  color: '옷 색깔',
  trim: '배색',
  hat: '모자',
  accessory: '소품',
};
const colors = new Set(['hair', 'skin', 'color', 'trim', 'fur']);
const commonSets = [
  {
    id: 'carol',
    label: '성탄 합창단',
    look: { hat: 'beret', coat: 'pea', accessory: 'bow', color: '#9d405a', trim: '#f4e9cc' },
  },
  {
    id: 'trail',
    label: '숲길 산책',
    look: {
      hat: 'beanie',
      coat: 'overalls',
      accessory: 'satchel',
      color: '#648d79',
      trim: '#e1b76e',
    },
  },
  {
    id: 'camera',
    label: '별빛 사진사',
    look: {
      hat: 'earmuffs',
      coat: 'cardigan',
      accessory: 'camera',
      color: '#566581',
      trim: '#e5bd6d',
    },
  },
  {
    id: 'cocoa',
    label: '코코아 가게',
    look: { hat: 'headband', coat: 'cape', accessory: 'brooch', color: '#be8a55', trim: '#8cc5ad' },
  },
];
const directions = [
  ['front', '앞모습'],
  ['right', '오른쪽'],
  ['back', '뒷모습'],
  ['left', '왼쪽'],
];
const SVG_NS = 'http://www.w3.org/2000/svg';
const paths = {
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  x: 'm6 6 12 12m0-12L6 18',
  walk: 'M13 5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM8 11l3-4 3 1 2 4 3 1M11 8l-1 6 4 3 1 4M10 14l-3 7',
  shuffle:
    'M3 6h3c4 0 6 12 10 12h4m-3-3 3 3-3 3M3 18h3c1 0 3-2 4-4m4-7c.8-.6 1.5-1 2-1h4m-3-3 3 3-3 3',
  check: 'm5 12 4 4 10-10',
  hanger:
    'M9 6a3 3 0 1 1 4 2.85v2.1l8.2 5.2A1.45 1.45 0 0 1 20.4 19H3.6a1.45 1.45 0 0 1-.8-2.65L12 11',
  smile: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8.5 13.6c1.8 3.3 5.4 3.3 7.1 0M8.7 9.3h.1m6.3 0h.1',
};
function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}
function node(tag, cl = '', label = '') {
  const el = document.createElement(tag);
  if (cl) el.className = cl;
  if (label) el.textContent = label;
  return el;
}
function button(cl, label, action, symbol) {
  const b = node('button', cl);
  b.type = 'button';
  if (symbol) b.append(icon(symbol));
  if (label) b.append(document.createTextNode(label));
  b.addEventListener('click', action);
  return b;
}
function namedIcon(label, symbol, action) {
  const b = button('wardrobe-icon', '', action, symbol);
  b.setAttribute('aria-label', label);
  b.title = label;
  return b;
}
function backdrop(canvas, w, h, dpr) {
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#222e4b');
  g.addColorStop(0.55, '#58637a');
  g.addColorStop(1, '#a4b3c7');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const point = (a, b) => [a * w, b * h];
  const shape = (ink, p) => {
    c.fillStyle = ink;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const circle = (ink, x, y, r) => {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const star = (x, y, r, ink) =>
    shape(ink, [
      [x, y - r],
      [x + r * 0.24, y - r * 0.24],
      [x + r, y],
      [x + r * 0.24, y + r * 0.24],
      [x, y + r],
      [x - r * 0.24, y + r * 0.24],
      [x - r, y],
      [x - r * 0.24, y - r * 0.24],
    ]);
  for (let i = 0; i < 46; i++) {
    const x = (((i * 139 + 18) % 997) / 997) * w,
      y = (((i * 191 + 53) % 557) / 1000) * h;
    if (i % 6 === 0) star(x, y, 2 + (i % 3) * 0.6, '#eadbb1');
    else circle('rgba(243,237,221,.56)', x, y, 0.6 + (i % 3) * 0.22);
  }
  for (const [start, end, height] of [
    [-0.04, 0.38, 0.09],
    [0.64, 1.06, 0.07],
  ]) {
    const count = 6;
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24,
        x = (start + (end - start) * u) * w,
        y = (-0.028 + height * Math.sin(u * Math.PI)) * h;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.lineWidth = 1.2;
    c.strokeStyle = '#6f6e70';
    c.stroke();
    for (let i = 1; i < count; i++) {
      const u = i / count,
        x = (start + (end - start) * u) * w,
        y = (-0.028 + height * Math.sin(u * Math.PI)) * h;
      circle('rgba(249,211,148,.15)', x, y + 2.6, 4.7);
      circle(i % 2 ? '#f5dbad' : '#f1b597', x, y + 2.6, 1.65);
    }
  }
  const moonx = w * 0.79,
    moony = h * 0.18,
    mr = Math.min(w, h) * 0.038;
  const halo = c.createRadialGradient(moonx, moony, mr * 0.2, moonx, moony, mr * 4.8);
  halo.addColorStop(0, '#ffe5ae55');
  halo.addColorStop(1, '#ffe5ae00');
  c.fillStyle = halo;
  c.fillRect(moonx - mr * 5, moony - mr * 5, mr * 10, mr * 10);
  circle('#fff0c7', moonx, moony, mr);
  circle('#f1dcb2', moonx + mr * 0.28, moony - mr * 0.3, mr * 0.16);
  shape('#68768d', [
    [0, h * 0.57],
    point(0.15, 0.43),
    point(0.21, 0.49),
    point(0.33, 0.4),
    point(0.5, 0.55),
    point(0.72, 0.39),
    point(0.9, 0.51),
    point(1, 0.41),
    point(1, 0.77),
    point(0, 0.77),
  ]);
  shape('#a0b1c6', [
    point(0.07, 0.495),
    point(0.15, 0.43),
    point(0.19, 0.469),
    point(0.157, 0.461),
    point(0.135, 0.476),
    point(0.13, 0.46),
  ]);
  shape('#a9bac9', [
    point(0.62, 0.466),
    point(0.72, 0.39),
    point(0.785, 0.448),
    point(0.744, 0.43),
    point(0.731, 0.445),
    point(0.711, 0.418),
    point(0.69, 0.448),
  ]);
  function pine(x, y, hh, shade, snow) {
    c.fillStyle = shade;
    c.fillRect(x - hh * 0.018, y - hh * 0.25, hh * 0.036, hh * 0.25);
    for (let j = 0; j < 3; j++) {
      const t = y - hh * (1 - j * 0.2),
        b = y - hh * (0.53 - j * 0.21),
        a = hh * (0.15 + j * 0.043);
      shape(shade, [
        [x, t],
        [x + a, b],
        [x, b - a * 0.15],
        [x - a, b],
      ]);
      shape(snow, [
        [x, t],
        [x + a * 0.8, b - hh * 0.08],
        [x + a * 0.18, b - hh * 0.12],
        [x, b - hh * 0.1],
        [x - a * 0.51, b - hh * 0.105],
        [x - a * 0.76, b - hh * 0.075],
      ]);
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = ((i + 0.2) * w) / 23;
    pine(x, h * 0.69, (0.14 + (0.1 * ((i * 7) % 11)) / 11) * h, '#50667c', '#8798ad');
  }
  for (const [xp, yp, s] of [
    [0.12, 0.67, 0.8],
    [0.22, 0.63, 0.49],
    [0.78, 0.62, 0.46],
    [0.89, 0.68, 0.82],
  ]) {
    const x = xp * w,
      y = yp * h,
      z = s * Math.min(w, h) * 0.185;
    shape('#876a68', [
      [x - z * 0.43, y],
      [x - z * 0.43, y - z * 0.39],
      [x, y - z * 0.68],
      [x + z * 0.43, y - z * 0.4],
      [x + z * 0.43, y],
    ]);
    shape('#5d5464', [
      [x - z * 0.52, y - z * 0.34],
      [x, y - z * 0.9],
      [x + z * 0.54, y - z * 0.34],
      [x + 0.43 * z, y - z * 0.32],
      [x, y - z * 0.68],
      [x - z * 0.4, y - z * 0.32],
    ]);
    shape('#e2e4e4', [
      [x - z * 0.54, y - z * 0.38],
      [x, y - z * 0.94],
      [x + z * 0.56, y - z * 0.38],
      [x + z * 0.48, y - z * 0.36],
      [x, y - z * 0.78],
      [x - z * 0.45, y - z * 0.36],
    ]);
    c.fillStyle = '#f3cf85';
    c.fillRect(x - z * 0.22, y - z * 0.35, z * 0.17, z * 0.22);
    c.fillRect(x + z * 0.08, y - z * 0.35, z * 0.15, z * 0.22);
  }
  shape('#b5c2d1', [
    point(0, 0.63),
    point(0.18, 0.67),
    point(0.43, 0.64),
    point(0.6, 0.67),
    point(0.83, 0.62),
    point(1, 0.59),
    point(1, 1),
    point(0, 1),
  ]);
  shape('#d0d5de', [
    point(0, 0.73),
    point(0.18, 0.69),
    point(0.33, 0.69),
    point(0.56, 0.76),
    point(0.82, 0.68),
    point(1, 0.68),
    point(1, 1),
    point(0, 1),
  ]);
  pine(-w * 0.008, h * 0.79, h * 0.46, '#536c7a', '#d6dce2');
  pine(w * 1.01, h * 0.79, h * 0.42, '#536b7b', '#dce1e4');
  const wide = Math.min(w * 0.34, h * 0.42),
    cy = h * 0.808;
  const el = (x, y, rx, ry, fill) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  };
  el(w * 0.5, cy + 7, wide * 1.06, wide * 0.17, '#9daec155');
  el(w * 0.5, cy + 4, wide, wide * 0.17, '#b5b4b1');
  el(w * 0.5, cy + 2, wide, wide * 0.17, '#c6af89');
  const snow = c.createLinearGradient(0, cy - wide * 0.18, 0, cy + wide * 0.16);
  snow.addColorStop(0, '#efece3');
  snow.addColorStop(1, '#fff2da');
  el(w * 0.5, cy, wide, wide * 0.17, snow);
  for (const [xp, yp, zp, col] of [
    [0.096, 0.835, 0.065, '#a8676d'],
    [0.151, 0.843, 0.039, '#779c93'],
    [0.905, 0.843, 0.052, '#8e93ac'],
  ]) {
    const x = w * xp,
      y = h * yp,
      z = Math.min(w, h) * zp;
    shape(col, [
      [x - z * 0.49, y - z * 0.55],
      [x + z * 0.12, y - z * 0.76],
      [x + z * 0.48, y - z * 0.55],
      [x + z * 0.48, y - z * 0.04],
      [x - z * 0.1, y + z * 0.12],
      [x - z * 0.49, y - z * 0.06],
    ]);
    shape('#f2d399', [
      [x - z * 0.23, y - z * 0.64],
      [x - z * 0.13, y - z * 0.67],
      [x + z * 0.23, y - z * 0.47],
      [x + z * 0.23, y + z * 0.03],
      [x + z * 0.13, y + z * 0.06],
      [x + z * 0.13, y - z * 0.43],
    ]);
    shape('#f5d9a0', [
      [x - z * 0.09, y - z * 0.57],
      [x - z * 0.28, y - z * 0.84],
      [x - z * 0.07, y - z * 0.82],
      [x + 0.01 * z, y - z * 0.63],
      [x + 0.18 * z, y - z * 0.87],
      [x + 0.28 * z, y - z * 0.8],
      [x + 0.1 * z, y - z * 0.58],
    ]);
  }
  for (let i = 0; i < 24; i++) {
    const x = (((i * 251 + 43) % 997) / 997) * w,
      y = (0.7 + ((i * 31) % 211) / 1000) * h;
    if (Math.abs(x - w * 0.5) > wide * 0.96) star(x, y, 1.5 + (i % 2), '#eef0ee');
  }
}
function sample(canvas, p, key, v) {
  const presets = styleSets(p.species, commonSets);
  const preview = { ...p, [key]: v };
  if (key === 'hairStyle') preview.hat = 'none';
  if (key === 'species') {
    Object.assign(preview, modelDefaults[v], { hat: 'none' });
  }
  if (key === 'marking') preview.hat = 'none';
  if (key === 'presets') Object.assign(preview, presets.find((set) => set.id === v).look);
  const isHead = ['eyes', 'frames', 'hairStyle', 'hat', 'species', 'marking'].includes(key);
  canvas.width = 98;
  canvas.height = 72;
  const c = canvas.getContext('2d');
  const rabbit = preview.species === 'rabbit';
  const s = key === 'presets' ? (rabbit ? 0.82 : 0.94) : isHead ? (rabbit ? 1.18 : 1.52) : 1.48,
    feet = key === 'presets' ? 71 : isHead ? (rabbit ? 103 : 115) : 83;
  drawAvatar(c, preview, 49, feet, s, { detail: true, shadow: false });
}
let active = null;
export function openWardrobe({ profile = {}, first = false, onSave, eventName = '' } = {}) {
  if (active) return active;
  active = runWardrobe(profile, first, onSave, eventName).finally(() => {
    active = null;
  });
  return active;
}
function runWardrobe(profile, first, onSave, eventName) {
  return new Promise((resolve) => {
    const draft = { ...normalizeLook(profile), name: profile.name || '눈꽃별' };
    const fitting = new Map();
    const modal = node('dialog', 'wardrobe-dialog');
    modal.setAttribute('aria-labelledby', 'wardrobe-title');
    const previous = document.activeElement;
    document.body.append(modal);
    const form = node('form', 'wardrobe-shell');
    // Whitespace, IME and empty values share a single accessible error message.
    form.noValidate = true;
    modal.append(form);
    const header = node('header', 'wardrobe-header'),
      badge = node('span', 'wardrobe-emblem');
    badge.append(icon('hanger'));
    const captions = node('div'),
      h2 = node('h2', '', first ? '내 캐릭터 만들기' : '캐릭터 꾸미기');
    h2.id = 'wardrobe-title';
    h2.tabIndex = -1;
    if (first && eventName) {
      captions.append(node('strong', 'wardrobe-event', '행복한제자교회'));
      h2.textContent = cleanText(eventName, 36) + ' 입장';
    }
    captions.append(
      h2,
      node(
        'p',
        '',
        first
          ? '이름과 모습을 정해 주세요. 나중에 바꿀 수 있어요.'
          : '친구의 모습과 겨울 차림을 바꿔 보세요.',
      ),
    );
    header.append(badge, captions);
    if (!first) header.append(namedIcon('꾸미기 닫기', 'x', () => finish(null)));
    form.append(header);
    const main = node('div', 'wardrobe-main'),
      left = node('div', 'wardrobe-model-panel'),
      stage = node('div', 'wardrobe-stage'),
      canvas = node('canvas', 'wardrobe-model');
    canvas.setAttribute('aria-label', '선택한 캐릭터 미리보기');
    stage.append(canvas);
    const rotate = node('div', 'wardrobe-turn'),
      dirLabel = node('span', '', directions[0][1]);
    dirLabel.setAttribute('aria-live', 'polite');
    let direction = 0,
      angle = 0,
      turn = null;
    function spin(v) {
      angle = v;
      direction = ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4;
      dirLabel.textContent = directions[direction][1];
      stale = true;
    }
    dirLabel.title = '앞모습으로 되돌리기';
    dirLabel.setAttribute('role', 'button');
    dirLabel.tabIndex = 0;
    dirLabel.onclick = () => spin(0);
    dirLabel.onkeydown = (e) => {
      if ([' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        spin(0);
      }
    };
    canvas.onpointerdown = (e) => {
      if (turn || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      turn = { id: e.pointerId, start: e.clientX, angle };
    };
    canvas.onpointermove = (e) => {
      if (turn?.id === e.pointerId)
        spin(turn.angle + ((e.clientX - turn.start) / canvas.clientWidth) * 2 * Math.PI);
    };
    canvas.onpointerup =
      canvas.onpointercancel =
      canvas.onlostpointercapture =
        (e) => {
          if (turn?.id === e.pointerId) turn = null;
        };
    const rotateBy = (n) => spin(((direction + n) * Math.PI) / 2);

    rotate.append(
      namedIcon('왼쪽으로 돌려 보기', 'left', () => rotateBy(-1)),
      dirLabel,
      namedIcon('오른쪽으로 돌려 보기', 'right', () => rotateBy(1)),
    );
    stage.append(rotate);
    left.append(stage);
    let walking = false;
    let emotionIndex = -1,
      emotionUntil = 0,
      previousEmotion = '';
    const controls = node('div', 'wardrobe-model-tools');
    const walk = button(
      'wardrobe-model-action',
      '걷기 미리보기',
      () => {
        walking = !walking;
        walk.setAttribute('aria-pressed', String(walking));
        stale = true;
      },
      'walk',
    );
    walk.setAttribute('aria-pressed', 'false');
    const shuffle = button(
      'wardrobe-model-action',
      '무작위 코디',
      () => {
        const extras = isPerson(draft.species)
          ? ['hairStyle', 'hair']
          : draft.species === 'robot'
            ? ['marking', 'hair', 'fur']
            : ['marking', 'fur'];
        for (const k of [
          'hat',
          'coat',
          'accessory',
          'color',
          'trim',
          'eyes',
          'frames',
          ...extras,
        ]) {
          const opts = optionsFor(draft.species, k, LOOK_OPTIONS[k]);
          draft[k] = opts[Math.floor(Math.random() * opts.length)][0];
        }
        renderFields();
        stale = true;
      },
      'shuffle',
    );
    const expression = button(
      'wardrobe-model-action',
      '표정 보기',
      () => {
        emotionIndex = (emotionIndex + 1) % EMOTIONS.length;
        emotionUntil = performance.now() + 2000;
        stale = true;
      },
      'smile',
    );
    controls.append(walk, expression, shuffle);
    left.append(controls);
    main.append(left);
    const right = node('section', 'wardrobe-settings'),
      nameLabel = node('label', 'wardrobe-name');
    nameLabel.append(node('span', '', '마을에서 사용할 이름'));
    const name = node('input');
    name.type = 'text';
    name.maxLength = 16;
    name.required = true;
    name.autocomplete = 'off';
    name.enterKeyHint = 'done';
    name.value = draft.name;
    name.setAttribute('aria-describedby', 'wardrobe-name-feedback');
    const feedback = node('div', 'wardrobe-feedback');
    feedback.hidden = true;
    const error = node('span', '', '이름을 입력해 주세요.');
    error.id = 'wardrobe-name-feedback';
    error.setAttribute('role', 'alert');
    const suggestion = button('wardrobe-suggest', '추천 이름 쓰기', () => {
      name.value = '눈꽃별';
      name.oninput();
    });
    feedback.append(error, suggestion);
    name.oninput = () => {
      name.removeAttribute('aria-invalid');
      feedback.hidden = true;
      draft.name = name.value;
    };
    nameLabel.append(name);
    right.append(nameLabel, feedback);
    const tabs = node('div', 'wardrobe-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '꾸미기 종류');
    const fields = node('div', 'wardrobe-fields');
    fields.id = 'wardrobe-options';
    fields.setAttribute('role', 'tabpanel');
    let tab = 0;
    function selectTab(i, focus = false) {
      tab = i;
      stale = true;
      renderFields();
      right.scrollTop = 0;
      fields.scrollTop = 0;
      if (focus) tabs.children[i].focus();
    }
    layouts.forEach((group, i) => {
      const b = button('', group.tab, () => selectTab(i));
      b.id = 'wardrobe-tab-' + i;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', fields.id);
      b.onkeydown = (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          e.preventDefault();
          selectTab((i + d + layouts.length) % layouts.length, true);
        }
      };
      tabs.append(b);
    });
    right.append(tabs, fields);
    main.append(right);
    form.append(main);
    const footer = node('footer', 'wardrobe-footer');
    const summary = node(
      'span',
      'wardrobe-hint',
      first ? '입장 후에도 다시 꾸밀 수 있어요.' : '변경 사항을 저장해 주세요.',
    );
    summary.setAttribute('role', 'status');
    const submit = node('button', 'wardrobe-submit');
    submit.type = 'submit';
    submit.append(icon('check'), document.createTextNode(first ? '바로 입장' : '내 모습 저장'));
    footer.append(summary);
    if (first)
      footer.append(
        button('wardrobe-edit', '캐릭터 꾸미기', () => {
          modal.classList.add('expanded');
          selectTab(0, true);
          fields.querySelector('button')?.focus();
        }),
      );
    else footer.append(button('wardrobe-edit', '취소', () => finish(null)));
    footer.append(submit);
    form.append(footer);
    function renderFields() {
      fields.replaceChildren();
      for (const [i, b] of Array.from(tabs.children).entries()) {
        b.setAttribute('aria-selected', String(i === tab));
        b.tabIndex = i === tab ? 0 : -1;
      }
      fields.setAttribute('aria-labelledby', 'wardrobe-tab-' + tab);
      const presets = styleSets(draft.species, commonSets);
      const robot = draft.species === 'robot';
      const labels = robot
        ? {
            ...fieldNames,
            marking: '표정 화면',
            fur: '로봇 외장',
            hair: '불빛 색',
            presets: '로봇 코디 세트',
          }
        : fieldNames;
      const sections =
        tab === 1 && !isPerson(draft.species)
          ? robot
            ? ['hair', 'fur']
            : ['marking', 'fur']
          : tab === 2 && robot
            ? ['marking', 'frames']
            : layouts[tab].fields;
      tabs.children[1].textContent = robot
        ? '외장·빛'
        : isPerson(draft.species)
          ? '머리·피부'
          : '털·무늬';
      if (tab === 1 && draft.hat !== 'none')
        fields.append(node('p', 'fitting-note', '지금만 모자를 숨겼어요.'));
      if (tab === 5) {
        const slots = node('div', 'outfit-slots');
        const note = node('p', 'fitting-note', '이 기기에만 저장돼요.');
        for (let i = 1; i <= 3; i++) {
          const key = 'town-outfit-' + i;
          let stored;
          try {
            stored = JSON.parse(localStorage.getItem(key));
          } catch {}
          const row = node('div'),
            caption = node('b');
          function label() {
            caption.textContent =
              i +
              ' · ' +
              (stored
                ? LOOK_OPTIONS.species.find(([s]) => s === normalizeLook(stored).species)[1]
                : '빈칸');
          }
          label();
          const load = button('wardrobe-suggest', '불러오기', () => {
            if (stored) {
              Object.assign(draft, normalizeLook(stored));
              stale = true;
              renderFields();
            }
          });
          load.disabled = !stored;
          const store = button('wardrobe-suggest', '저장', () => {
            try {
              const look = normalizeLook(draft);
              localStorage.setItem(key, JSON.stringify(look));
              stored = look;
              load.disabled = false;
              label();
              note.textContent = i + '번에 저장했어요.';
            } catch {
              note.textContent = '이 브라우저에 저장할 수 없어요.';
            }
          });
          for (const b of [load, store])
            b.setAttribute('aria-label', i + '번 코디 ' + b.textContent);
          row.append(caption, store, load);
          slots.append(row);
        }
        fields.append(
          slots,
          note,
          button('wardrobe-suggest', '처음 모습으로 되돌리기', () => {
            Object.assign(draft, normalizeLook(profile));
            stale = true;
            renderFields();
          }),
        );
      }

      for (const key of sections) {
        const group = node('fieldset', 'wardrobe-group'),
          legend = node('legend', '', labels[key]),
          valueLabel = node('small');
        const isPreset = key === 'presets';
        const options = isPreset
          ? presets.map((set) => [set.id, set.label])
          : optionsFor(draft.species, key, LOOK_OPTIONS[key]).filter(
              ([v]) => key !== 'accessory' || v !== 'glasses',
            );
        const selected = isPreset
          ? presets.find((set) => Object.entries(set.look).every(([k, v]) => draft[k] === v))?.id
          : draft[key];
        const current = options.find((o) => o[0] === selected);
        valueLabel.textContent = current?.[1] || '';
        legend.append(valueLabel);
        group.append(legend);
        const holder = node(
          'div',
          colors.has(key)
            ? 'wardrobe-colors'
            : 'wardrobe-picks' +
                (key === 'species' ? ' wardrobe-species' : '') +
                (isPreset ? ' wardrobe-presets' : ''),
        );
        for (const [value, label] of options) {
          const isColor = colors.has(key);
          const b = button(isColor ? 'wardrobe-swatch' : 'wardrobe-tile', '', () => {
            if (isPreset) Object.assign(draft, presets.find((set) => set.id === value).look);
            else if (key === 'species') {
              if (draft.species === value) return;
              fitting.set(draft.species, normalizeLook(draft));
              Object.assign(
                draft,
                fitting.get(value) || normalizeLook({ species: value, skin: draft.skin }),
              );
              stale = true;
              const y = fields.scrollTop;
              renderFields();
              fields.scrollTop = y;
              fields
                .querySelector('.wardrobe-species [aria-pressed="true"]')
                ?.focus({ preventScroll: true });
              return;
            } else draft[key] = value;
            for (const child of holder.children)
              child.setAttribute('aria-pressed', String(child === b));
            valueLabel.textContent = label;
            stale = true;
            if (isColor || isPreset) {
              fields
                .querySelectorAll('canvas[data-key]')
                .forEach((c) => sample(c, draft, c.dataset.key, c.dataset.value));
            }
          });
          b.setAttribute('aria-label', labels[key] + ' ' + label);
          b.setAttribute('aria-pressed', String(value === selected));
          b.title = label;
          if (isColor) {
            b.style.setProperty('--swatch', value);
            b.append(icon('check'));
          } else {
            const art = node('canvas');
            art.setAttribute('aria-hidden', 'true');
            art.dataset.key = key;
            art.dataset.value = value;
            sample(art, draft, key, value);
            b.append(art, node('span', '', label));
          }
          holder.append(b);
        }
        group.append(holder);
        fields.append(group);
      }
    }
    let closed = false,
      busy = false,
      raf = 0,
      prevStamp = -1,
      stale = true,
      bg = null,
      bgKey = '',
      lastBlink = false;
    const reduced =
      document.documentElement.classList.contains('still') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    const viewport = window.visualViewport;
    function fitKeyboard() {
      if (!viewport || closed) return;
      const top = Math.max(0, viewport.offsetTop);
      const bottom = Math.max(0, window.innerHeight - top - viewport.height);
      modal.style.setProperty('--keyboard-height', Math.floor(viewport.height) + 'px');
      modal.style.top = top + 'px';
      modal.style.bottom = bottom + 'px';
      modal.classList.toggle('wardrobe-small', viewport.height < 450);
      if (document.activeElement === name) name.scrollIntoView({ block: 'nearest' });
    }
    viewport?.addEventListener('resize', fitKeyboard);
    viewport?.addEventListener('scroll', fitKeyboard);
    function draw(stamp) {
      if (closed) return;
      if (!document.hidden && stamp - prevStamp >= 1000 / 22) {
        const w = Math.floor(stage.clientWidth),
          h = Math.floor(stage.clientHeight),
          dpr = Math.min(window.devicePixelRatio || 1, 2),
          dims = [w, h, dpr].join(':');
        const blink = (stamp / 1000) % 5.4 > 5.18 && (stamp / 1000) % 5.4 < 5.34;
        const emotion = stamp < emotionUntil ? EMOTIONS[emotionIndex]?.id : '';
        if (
          w > 0 &&
          h > 0 &&
          (stale ||
            walking ||
            emotion ||
            emotion !== previousEmotion ||
            blink !== lastBlink ||
            bgKey !== dims)
        ) {
          if (bgKey !== dims) {
            bg = document.createElement('canvas');
            backdrop(bg, w, h, dpr);
            canvas.width = bg.width;
            canvas.height = bg.height;
            bgKey = dims;
          }
          const c = canvas.getContext('2d');
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.drawImage(bg, 0, 0);
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          const preview = {
            angle,
            direction: directions[direction][0],
            time: reduced ? 0 : stamp / 1000,
            step: walking ? (stamp / 1000) * 9 : 0,
            walking,
            emotion,
          };
          const display = tab === 1 ? { ...draft, hat: 'none' } : draft;
          const real = paintPreview(c, display, w, h, dpr, preview);
          canvas.dataset.render = real ? '3d' : 'map';
          if (!real)
            drawAvatar(
              c,
              display,
              w * 0.5,
              h * 0.806,
              Math.min(h * (draft.species === 'rabbit' ? 0.00793 : 0.00865), w * 0.015),
              { ...preview, detail: true },
            );
          lastBlink = blink;
          previousEmotion = emotion;
          stale = false;
        }
        prevStamp = stamp;
      }
      raf = requestAnimationFrame(draw);
    }
    function finish(result) {
      if (closed || busy) return;
      closed = true;
      viewport?.removeEventListener('resize', fitKeyboard);
      viewport?.removeEventListener('scroll', fitKeyboard);
      clearTimeout(commitTimer);
      cancelAnimationFrame(raf);
      modal.close();
      modal.remove();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
      resolve(result);
    }
    let composing = false,
      commitRequested = false,
      commitTimer;
    // The keyboard's Enter confirms a syllable first. A deliberate button
    // tap while composing requests just one submit after the final input.
    name.addEventListener('compositionstart', () => {
      composing = true;
    });
    name.addEventListener('compositionend', () => {
      composing = false;
      if (commitRequested) {
        clearTimeout(commitTimer);
        commitTimer = setTimeout(commitName, 0);
      }
    });
    name.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (composing || event.isComposing || event.keyCode === 229))
        event.preventDefault();
    });
    function commitName() {
      if (closed || busy || !commitRequested) return;
      commitRequested = composing = false;
      form.requestSubmit(submit);
    }
    // Keep the virtual keyboard in place between press and release. The
    // ordinary button click still dispatches the native submit event.
    submit.addEventListener('pointerdown', (event) => {
      if (document.activeElement === name && event.isPrimary) event.preventDefault();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy || closed || commitRequested) return;
      if (composing) {
        if (e.submitter !== submit) return;
        commitRequested = true;
        commitTimer = setTimeout(commitName, 220);
        name.blur();
        return;
      }
      const nick = cleanText(name.value, 16);
      if (!nick) {
        name.setAttribute('aria-invalid', 'true');
        feedback.hidden = false;
        name.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: 'nearest' });
        return;
      }
      const result = { ...profile, ...draft, name: nick };
      busy = true;
      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      summary.classList.remove('is-error');
      summary.textContent = first ? '입장 중…' : '저장 중…';
      main.inert = true;
      if (onSave) {
        let timer;
        try {
          const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error('timeout')), 10000);
          });
          const saved = await Promise.race([onSave(result), timeout]);
          if (saved === false || saved?.ok === false) throw Error('save');
        } catch {
          summary.classList.add('is-error');
          summary.textContent = '모습을 저장하지 못했어요. 다시 눌러 주세요.';
          return;
        } finally {
          clearTimeout(timer);
          main.inert = false;
          form.removeAttribute('aria-busy');
          busy = false;
          submit.disabled = false;
        }
      }
      busy = false;
      finish(result);
    });
    modal.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (!first) finish(null);
    });
    renderFields();
    modal.showModal();
    fitKeyboard();
    h2.focus({ preventScroll: true });
    raf = requestAnimationFrame(draw);
  });
}
