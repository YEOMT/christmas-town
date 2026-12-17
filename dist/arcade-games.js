import { arcadeMastery } from './score-rules.js';
// The festival stations share a shell, with independent active clocks and original arcade scores.
export const ARCADE_GAMES = [
  {
    id: 'tower',
    title: '선물탑 쌓기',
    category: '선물 공방',
    rule: '75초 · 층별 점수와 연속 퍼펙트 보너스',
    accent: '#dca18f',
    ref: '마태복음 2:11',
    source: 'https://ebible.org/engwebp/MAT02.htm#V11',
    subtitle: '리본을 맞춰 선물탑을 오로라 위까지 쌓아요.',
    description:
      '75초 안에 상자가 겹치는 순간 눌러요. 어긋난 부분은 떨어지고, 퍼펙트 세 번마다 너비를 회복해요. 상자를 놓치면 지금까지 쌓은 탑이 완성돼요.',
    story:
      '예물함을 열어 아기 예수님께 귀한 선물을 드린 동방박사들을 떠올리며, 마을의 성탄 선물을 쌓아요.',
  },
];

const NS = 'http://www.w3.org/2000/svg';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const nice = (n) => Math.round(n).toLocaleString('ko-KR');
const svg = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};
const use = (name, x, y, s = 1) =>
  '<use href="#aa-' + name + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')"/>';
const star = '<path d="m0-7 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe29b"/>';
const giftColors = [
  ['#ce796c', '#e59980', '#a35e60', '#f1c58b'],
  ['#669b91', '#93b5a4', '#4c7776', '#efcc9b'],
  ['#9887ad', '#b7a3c2', '#706286', '#ebc182'],
  ['#bc986e', '#d1ab80', '#957052', '#d2e1c4'],
  ['#7f9bb8', '#9ab5c8', '#667b97', '#ebc3aa'],
];
const atlas =
  '<defs>' +
  '<linearGradient id="aa-sky" x2=".25" y2="1"><stop stop-color="#193a52"/><stop offset=".65" stop-color="#526f83"/><stop offset="1" stop-color="#bd9e9b"/></linearGradient>' +
  '<linearGradient id="aa-aurora" x2=".8" y2="1"><stop stop-color="#78d7af" stop-opacity=".1"/><stop offset=".5" stop-color="#89d5b9" stop-opacity=".78"/><stop offset="1" stop-color="#b9a1d4" stop-opacity=".08"/></linearGradient>' +
  '<radialGradient id="aa-light"><stop stop-color="#ffe4a1" stop-opacity=".76"/><stop offset="1" stop-color="#f0ba72" stop-opacity="0"/></radialGradient>' +
  '<g id="aa-star">' +
  star +
  '</g>' +
  '<g id="aa-pine"><path d="M-2 0v-7h5v7Z" fill="#715c61"/><path d="m-13-5 13-24 14 24Z" fill="#487371"/><path d="m-10-13 10-19 10 19-8-3-4 3-3-2Z" fill="#93b2ac"/><path d="m-7-21 7-15 7 15-5-2-4 3Z" fill="#d7dfd4"/></g>' +
  '<g id="aa-house"><path d="M-16 0v-20h32V0Z" fill="#a9897e"/><path d="m-22-17 20-18 23 19-6 2L-2-27l-15 14Z" fill="#e4dfd3"/><path d="M-16-20-2-32l13 11Z" fill="#8f6c70"/><path d="M-10-15h6v8h-6zm13 0h6v8H3Z" fill="#fbd18a"/><path d="M-1 0v-7q2-5 5 0v7Z" fill="#655661"/></g>' +
  '<g id="aa-lamp"><ellipse cy="-17" rx="18" ry="19" fill="url(#aa-light)"/><path d="M0 0v-13" stroke="#665253" stroke-width="2.5"/><path d="m-5-20 5-5 5 5-2 8h-6Z" fill="#c59b70"/><path d="M-3-19h6l-1 5h-4Z" fill="#ffe6a6"/></g>' +
  '</defs>';

function sky() {
  let out =
    '<rect x="-600" width="1560" height="320" fill="url(#aa-sky)"/><path d="M-600 100 -470 65 -407 81 -322 57 -216 105 -134 73 -98 99 -67 77 0 112 43 78 75 92 126 57 167 84 223 48 271 78 317 55 360 74 398 48 480 89 541 61 612 87 710 69 856 90 960 66V167H-600Z" fill="#546a7a"/><path d="m193 68 30-20 27 17-18-5-7 4-8-3Z" fill="#acb6b8"/><circle cx="294" cy="38" r="17" fill="#eee0b2"/>';
  for (let i = 0; i < 39; i++)
    out += use('star', (i * 91 + 11) % 359, 7 + ((i * 41) % 78), i % 7 ? 0.13 : 0.35);
  for (let i = -8; i < 10; i++) {
    if (i >= 0 && i < 4) continue;
    for (let z = 0; z < 6; z++)
      out += use(
        'star',
        i * 90 + z * 13,
        9 + ((z * 13 + Math.abs(i) * 42) % 58),
        z % 3 ? 0.13 : 0.32,
      );
  }
  for (let i = -35; i < 58; i++)
    out += use('pine', i * 17 - 9, 124 + (((i + 38) * 13) % 19), 0.74 + ((i + 36) % 4) * 0.14);
  return out;
}
function towerBackground(zone) {
  let out = sky();
  if (zone >= 2)
    out +=
      '<path d="M-28 73Q57 5 100 40t91-13q50-47 86-10t99-17v30q-45 51-92 23-34-28-78 11-61 39-94 4-36-34-123 30Z" fill="url(#aa-aurora)"/>';
  if (zone === 3)
    out +=
      '<path d="m221 83 14 0q5-2 5-7m-18 1q-2-6 2-10l6 3 6 2 2 2-4 3Z" fill="#d1aaa1"/><path d="m241 77 20-13m-2-1 4-4m-4 4 7 1" fill="none" stroke="#dfbf9e" stroke-width="1.6"/>';
  out +=
    '<path d="M-600 149 Q-433 162 -265 142 T0 177q76-38 172-6 75 23 188-20Q476 183 624 150T960 182V320H-600Z" fill="' +
    (zone >= 2 ? '#718398' : '#91aaaa') +
    '"/><path d="M-600 209 Q-364 222 -218 193T0 211q105-38 208-5 81 24 152 7Q455 176 568 194T960 172V320H-600Z" fill="' +
    (zone >= 2 ? '#9099ac' : '#c7d5cf') +
    '"/>';
  if (!zone) {
    for (const [x, y, s] of [
      [22, 196, 0.9],
      [61, 187, 0.81],
      [107, 210, 0.83],
      [258, 181, 0.79],
      [307, 204, 1],
      [346, 194, 0.76],
    ])
      out += use('house', x, y, s);
  } else
    for (let i = 0; i < 20; i++)
      out += use('pine', i * 20 - 7, 182 + ((i * 21) % 72), 0.92 + (i % 4) * 0.22);
  for (const side of [-1, 1]) {
    for (let i = 1; i < 8; i++) {
      const x = 180 + (173 + i * 57) * side;
      const y = 190 + Math.sin(i * 3.2 + side) * 30;
      out += use(i % 3 === 1 ? 'house' : 'pine', x, y, 1 + 0.17 * (i % 4));
      if (i % 3 === 2) out += use('lamp', x + 19 * side, y + 21, 1.25);
    }
  }
  return out + use('lamp', 25, 240, 0.9) + use('lamp', 330, 235, 1.1);
}
function stationView(ctx, id, height, background, limit) {
  const { field, footer, element, button, onCleanup } = ctx;
  field.classList.add('arc-field');
  const panel = element('div', 'arc-panel arc-' + id);
  const readout = element('div', 'arc-readout');
  const score = element('strong', 'arc-score', '0점'),
    combo = element('span', 'arc-combo'),
    timer = element('span', 'arc-time', limit + '초');
  timer.setAttribute('aria-label', '남은 시간');
  readout.append(score, combo, timer);
  const deck = element('div', 'arc-deck');
  const screen = svg('svg', {
    viewBox: '0 0 360 ' + height,
    role: 'img',
    'aria-label': ARCADE_GAMES.find((g) => g.id === id).title + ' 놀이 화면',
    tabindex: '0',
  });
  screen.innerHTML = atlas;
  const back = svg('g');
  back.innerHTML = background;
  const world = svg('g');
  const effects = svg('g', { 'aria-hidden': 'true', 'pointer-events': 'none' });
  screen.append(back, world, effects);
  const overlay = element('div', 'arc-pause');
  const wake = button('이어서 놀기', () => resume(), 'ctg-action');
  overlay.append(element('strong', '', '잠시 쉬는 중'), wake);
  overlay.hidden = true;
  deck.append(screen, overlay);
  const line = element('div', 'arc-feedback', '');
  line.setAttribute('role', 'status');
  panel.append(readout, deck, line);
  field.append(panel);
  const controls = element('div', 'arc-controls');
  footer.append(controls);

  const reduced =
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    globalThis.document?.documentElement?.classList.contains('still');
  const listeners = [];
  let clock = 0,
    stamp = performance.now(),
    paused = false,
    over = false,
    frozen = null,
    audio = null,
    lastCue = -1;
  const particles = [];
  function listen(target, type, fn, opts) {
    target?.addEventListener?.(type, fn, opts);
    listeners.push(() => target?.removeEventListener?.(type, fn, opts));
  }
  function time() {
    if (over || frozen !== null) return frozen ?? clock;
    const now = performance.now();
    if (!paused && !document.hidden && ctx.canInput?.() !== false) clock += (now - stamp) / 1000;
    stamp = now;
    return Math.min(clock, limit);
  }
  function resume() {
    if (!paused || over || document.hidden) return;
    paused = false;
    overlay.hidden = true;
    panel.removeAttribute?.('data-paused');
    stamp = performance.now();
    screen.focus?.({ preventScroll: true });
  }
  function pause() {
    if (paused || over) return;
    // rAF may already be suspended when the visibility event arrives.
    stamp = performance.now();
    paused = true;
    overlay.hidden = false;
    panel.setAttribute('data-paused', 'true');
    wake.focus?.({ preventScroll: true });
  }
  listen(document, 'visibilitychange', () => {
    if (document.hidden && ctx.canInput?.() !== false) pause();
  });
  function setLine(message, tone = '') {
    line.textContent = message;
    line.setAttribute('data-tone', tone);
  }
  function hud(n, streak, t) {
    const seconds = Math.max(0, Math.ceil(limit - t));
    if (score.textContent !== nice(n) + '점') score.textContent = nice(n) + '점';
    if (combo.textContent !== streak) combo.textContent = streak;
    if (timer.textContent !== seconds + '초') timer.textContent = seconds + '초';
    timer.setAttribute('data-last', String(seconds <= 5));
  }
  function tone(hz, span = 0.09, voice = 'sine', volume = 0.06) {
    try {
      const enabled =
        ctx.effectsEnabled?.() ?? localStorage.getItem('christmas-town:effects') !== 'off';
      if (!enabled || paused || over) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      // The browser unlocks this context on the first intentional interaction.
      if (!audio) {
        audio = new Audio();
        audio.resume().catch(() => {});
      }
      if (audio.state !== 'running') return;
      const o = audio.createOscillator(),
        g = audio.createGain(),
        now = audio.currentTime;
      o.type = voice;
      o.frequency.setValueAtTime(hz, now);
      o.frequency.exponentialRampToValueAtTime(hz * 0.985, now + span);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(volume, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + span);
      o.connect(g);
      g.connect(audio.destination);
      o.start(now);
      o.stop(now + span + 0.015);
    } catch {}
  }
  function beat(t, urgent) {
    if (!urgent || !audio || paused) return;
    const tick = Math.floor(t / (limit - t < 5 ? 0.4 : 0.7));
    if (tick !== lastCue) {
      lastCue = tick;
      tone(tick % 2 ? 392 : 494, 0.048, 'triangle', 0.027);
    }
  }
  function putEffect(node, ttl) {
    effects.append(node);
    particles.push({ node, until: performance.now() + ttl });
  }
  function clearEffects() {
    const now = performance.now();
    for (let i = particles.length - 1; i >= 0; i--)
      if (particles[i].until <= now) {
        particles[i].node.remove();
        particles.splice(i, 1);
      }
  }
  function burst(x, y, label, color, large = false, ribbons = false) {
    if (reduced) return;
    const root = svg('g', { transform: 'translate(' + x + ' ' + y + ')', class: 'arc-burst' });
    for (let i = 0; i < (large ? 12 : 6); i++) {
      const angle = i * 2.39996,
        dist = ((i % 3) + 2) * (large ? 8 : 5);
      const p =
        ribbons && i % 2
          ? svg('path', {
              d: 'M0 0Q-7-7-6-2T0 0Q7-7 6-2T0 0L3 5 0 3 -3 5Z',
              fill: ['#fff0af', '#ff7f86', '#95ffdc'][i % 3],
              stroke: '#8e495c',
              'stroke-width': 0.48,
            })
          : svg('path', { d: 'm0-4 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z', fill: color });
      p.setAttribute(
        'style',
        '--dx:' + Math.cos(angle) * dist + 'px;--dy:' + (Math.sin(angle) * dist - 7) + 'px',
      );
      root.append(p);
    }
    if (label) {
      const text = svg('text', {
        x: 0,
        y: -14,
        fill: color,
        'text-anchor': 'middle',
        class: 'arc-float',
      });
      text.textContent = label;
      root.append(text);
    }
    putEffect(root, 680);
  }
  function finish(raw, headline, rows, metrics = {}, seconds = time()) {
    if (over) return;
    over = true;
    frozen = seconds;
    const recap = element('div', 'arc-recap');
    for (const [label, value] of rows) {
      const piece = element('div');
      piece.append(element('span', '', label), element('strong', '', String(value)));
      recap.append(piece);
    }
    ctx.finish(arcadeMastery(id, raw), headline, recap, seconds, { ...metrics, rawScore: raw });
  }
  function run(tick) {
    const update = () => {
      if (over || paused || document.hidden) return;
      clearEffects();
      tick(time());
    };
    update.startClock = () => {
      stamp = performance.now();
    };
    update.rankSeconds = () => Math.round((frozen ?? time()) * 10) / 10;
    update();
    return update;
  }
  if (onCleanup)
    onCleanup(() => {
      over = true;
      listeners.forEach((off) => off());
      audio?.close().catch(() => {});
    });
  return {
    panel,
    line,
    screen,
    back,
    world,
    effects,
    controls,
    button,
    element,

    reduced,
    time,
    tone,
    beat,
    hud,
    listen,
    setLine,
    putEffect,
    burst,

    finish,
    run,
    get active() {
      return !over && !paused && !document.hidden;
    },
    freeze: (t) => {
      frozen = t;
    },
    pause,
  };
}

function touchButton(view, label, action, style) {
  const button = view.button(
    label,
    (e) => {
      if (e?.detail === 0 && !e?.pointerType) action();
    },
    style,
  );
  view.listen(button, 'pointerdown', (e) => {
    if (e.button > 0 || e.isPrimary === false) return;
    e.preventDefault();

    action();
  });
  return button;
}
function ribbonBox(width, height, palette) {
  const [side, top, edge, ribbon] = giftColors[palette % giftColors.length],
    mid = width / 2,
    band = Math.max(2, Math.min(7, width * 0.13)),
    lip = Math.min(4, width * 0.1);
  let art =
    '<rect width="' +
    width +
    '" height="' +
    height +
    '" rx="1.3" fill="' +
    side +
    '"/><path d="m0 0 ' +
    lip +
    '-4h' +
    Math.max(0, width - lip) +
    'l-' +
    lip +
    ' 4Z" fill="' +
    top +
    '"/><path d="m' +
    width +
    ' 0 ' +
    lip +
    '-4v' +
    height +
    'l-' +
    lip +
    ' 4Z" fill="' +
    edge +
    '"/><path d="M0 2h' +
    width +
    '" stroke="' +
    top +
    '" stroke-width="2"/><path d="M' +
    (mid - band / 2) +
    ' 0h' +
    band +
    'v' +
    height +
    'h-' +
    band +
    'Z" fill="' +
    ribbon +
    '"/>';
  if (width > 25)
    art +=
      '<path d="m' +
      (mid - 1) +
      '-1q-12-11-13-4 0 5 13 4Zm2 0q13-10 12-4-2 5-12 4Z" fill="none" stroke="' +
      ribbon +
      '" stroke-width="2" stroke-linejoin="round"/>';
  if (width > 41)
    for (let x = 9; x < width - 4; x += 16)
      if (Math.abs(x - mid) > 8)
        art +=
          '<path d="m' + x + ' 8 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z" fill="' + top + '" opacity=".8"/>';
  return art;
}
const towerSpeed = (n) =>
  n <= 5 ? 120 : n <= 10 ? 160 : n <= 20 ? 200 : n <= 30 ? 260 : Math.min(380, 320 + (n - 31) * 4);
function tower(ctx) {
  const v = stationView(ctx, 'tower', 280, towerBackground(0), 75),
    baseWidth = 128,
    floorHeight = 15;
  const towerGroup = svg('g'),
    moving = svg('g', { 'data-moving-box': 'true' }),
    guide = svg('path', {
      fill: 'none',
      stroke: '#ffe0a1',
      'stroke-width': 1.5,
      'stroke-dasharray': '3 4',
      opacity: '.8',
    });
  const centre = svg('line', { stroke: '#ffeeac', 'stroke-width': 1.1, 'stroke-dasharray': '2 2' });
  const landing = svg('path', {
    fill: '#fff1ac',
    stroke: '#543647',
    'stroke-width': 1.35,
    'stroke-linejoin': 'round',
  });
  const overlapBar = svg('path', {
    stroke: '#9affea',
    'stroke-width': 3,
    'stroke-linecap': 'round',
    'aria-hidden': 'true',
  });
  const aim = svg('g', { 'aria-hidden': 'true' });
  const pointer = svg('path', { stroke: '#3e3245', 'stroke-width': 1.6 });
  aim.append(pointer);
  const tolerance = () => clamp(width * 0.072, 2.5, 7);
  const base = svg('g', { transform: 'translate(116 252)' });
  base.innerHTML = ribbonBox(baseWidth, 14, 0);
  towerGroup.append(base, guide, centre, landing, overlapBar, moving, aim);
  v.world.append(towerGroup);
  let previous = { x: 116, w: baseWidth },
    start = 0,
    width = baseWidth,
    n = 0,
    points = 0,
    streak = 0,
    best = 0,
    perfects = 0,
    zone = 0,
    ending = null,
    zoomAt = 0,
    lastDrop = -1;
  const prior = ctx.profile?.record?.rawScore;
  const isRecord = () => ctx.mode !== 'practice' && Number.isFinite(prior) && points > prior;
  const themes = ['크리스마스 마을', '눈 덮인 전나무 숲', '오로라 하늘', '별이 빛나는 밤하늘'];
  const lower = (n) => 252 - n * floorHeight;
  function boxX(t) {
    const route = 344 - width,
      phase = ((t - start) * towerSpeed(n + 1)) % (route * 2);
    const distance = phase <= route ? phase : 2 * route - phase;
    return n % 2 === 0 ? 8 + distance : 352 - width - distance;
  }
  function setNext(t) {
    start = t;
    width = previous.w;
    moving.innerHTML = ribbonBox(width, 14, n + 1);
    guide.setAttribute('d', 'M' + previous.x + ' ' + (lower(n) - 3) + 'v-28m' + width + ' 28v-28');
    landing.setAttribute('d', 'M' + previous.x + ' ' + lower(n) + 'l4 -4h' + width + 'l-4 4Z');
    for (const key of ['x1', 'x2']) centre.setAttribute(key, previous.x + previous.w / 2);
    centre.setAttribute('y1', lower(n) - 31);
    centre.setAttribute('y2', lower(n) + 11);
    const nextZone = Math.min(3, Math.floor(n / 10));
    if (nextZone !== zone) {
      v.burst(180, 55, themes[nextZone], '#fff1bf', true);
      v.tone(1046, 0.25, 'triangle', 0.03);
      zone = nextZone;
      v.back.innerHTML = towerBackground(zone);
    }
  }
  function draw(t) {
    const x = boxX(t),
      y = lower(n + 1) - 5;
    moving.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y + ')');
    moving.setAttribute('data-width', width.toFixed(2));
    moving.setAttribute('data-floor', n + 1);
    const centred = Math.abs(x - previous.x) <= tolerance();
    const linedUp = Math.abs(x - previous.x) < width;
    // The marker changes shape as well as colour. No audio is needed to tell
    // when an overlapping box becomes a perfect landing.
    landing.setAttribute('fill', centred ? '#fffbd9' : linedUp ? '#ffda75' : '#ad817b');
    const contactStart = Math.max(x, previous.x),
      contactEnd = Math.min(x + width, previous.x + previous.w);
    overlapBar.setAttribute(
      'd',
      contactEnd > contactStart ? 'M' + contactStart + ' ' + lower(n) + 'H' + contactEnd : '',
    );
    overlapBar.setAttribute('stroke', centred ? '#fffbd9' : '#9affea');
    aim.setAttribute('transform', 'translate(' + (x + width / 2).toFixed(2) + ' ' + (y - 8) + ')');
    pointer.setAttribute('fill', centred ? '#fff099' : linedUp ? '#a4fbe5' : '#f99788');
    pointer.setAttribute(
      'd',
      centred ? 'M0-17 3-12 9-11 5-6 6 0 0-3-6 0-5-6-9-11-3-12Z' : 'M-6-10H6L0-3Z',
    );
    const scroll = Math.max(0, (n - 7) * floorHeight);
    towerGroup.setAttribute('transform', 'translate(0 ' + scroll + ')');
    v.hud(
      points,
      n +
        '층 완성' +
        (streak ? ' · ' + streak + '연속' : ' · ' + Math.round((100 * width) / baseWidth) + '%'),
      t,
    );
  }
  function closeTower(t, missed) {
    if (ending !== null) return;
    ending = t;
    zoomAt = performance.now();
    v.freeze(t);
    moving.setAttribute('visibility', 'hidden');
    aim.setAttribute('visibility', 'hidden');
    landing.setAttribute('visibility', 'hidden');
    overlapBar.setAttribute('visibility', 'hidden');
    guide.setAttribute('visibility', 'hidden');
    centre.setAttribute('visibility', 'hidden');
    const fullTop = lower(n) - 15,
      range = 265 - fullTop,
      scale = Math.min(1, 224 / Math.max(1, range));
    towerGroup.setAttribute('class', v.reduced ? '' : 'arc-panorama');
    towerGroup.setAttribute(
      'transform',
      'translate(' + (180 - 180 * scale) + ' ' + (258 - 266 * scale) + ') scale(' + scale + ')',
    );
    v.setLine(
      missed
        ? '상자가 눈밭으로 내려앉았어요 · ' + n + '층 완성!'
        : '종이 울렸어요 · ' + n + '층 완성!',
    );
    v.tone(missed ? 196 : 784, 0.23, 'triangle');
  }
  function drop() {
    if (!v.active || ending !== null || ctx.canInput?.() === false) return;
    const t = v.time();
    if (t >= 75) {
      closeTower(75, false);
      return;
    }
    if (t - lastDrop < 0.105) return;
    lastDrop = t;
    const x = boxX(t),
      old = previous,
      drift = x - old.x;
    const perfect = Math.abs(drift) <= tolerance();
    const left = Math.max(old.x, x),
      right = Math.min(old.x + old.w, x + width),
      overlap = right - left;
    if (overlap <= 0) {
      v.burst(x + width / 2, lower(n + 1) + Math.max(0, (n - 7) * floorHeight), '', '#eab3a2');
      closeTower(t, true);
      return;
    }
    n++;
    let nextX = perfect ? old.x : left,
      nextW = perfect ? old.w : overlap,
      gain = perfect ? 150 : 100;
    if (perfect) {
      streak++;
      perfects++;
      best = Math.max(best, streak);
      if (streak % 3 === 0) {
        const recovered = Math.min(baseWidth - nextW, 10);
        nextW += recovered;
        nextX = clamp(nextX - recovered / 2, 8, 352 - nextW);
      }
      if (streak % 10 === 0) gain += 400;
      else if (streak % 5 === 0) gain += 200;
    } else {
      streak = 0;
      if (!v.reduced) {
        const fragment = svg('g', {
          transform:
            'translate(' +
            (drift < 0 ? x : right) +
            ' ' +
            (lower(n) + Math.max(0, (n - 8) * floorHeight)) +
            ')',
        });
        fragment.innerHTML =
          '<g class="arc-cut ' +
          (drift < 0 ? 'arc-cut-left' : '') +
          '">' +
          ribbonBox(width - overlap, 14, n) +
          '</g>';
        v.putEffect(fragment, 600);
      }
    }
    const before = isRecord();
    points += gain;
    const firstRecord = !before && isRecord();
    previous = { x: nextX, w: nextW };
    const row = svg('g', {
      transform: 'translate(' + nextX.toFixed(2) + ' ' + lower(n) + ')',
      'data-floor-box': n,
    });
    row.innerHTML = '<g class="arc-land">' + ribbonBox(nextW, 14, n) + '</g>';
    towerGroup.append(row);
    if (nextW > old.w) {
      // Tint exactly the regained intervals, including one-sided growth at either boundary.
      const strips = svg('g', { 'data-recovery': nextW - old.w });
      for (const [x, w] of [
        [0, old.x - nextX],
        [old.x + old.w - nextX, nextX + nextW - old.x - old.w],
      ]) {
        if (w > 0) strips.append(svg('rect', { x, y: 0, width: w, height: 14, fill: '#ffe098' }));
      }
      row.append(strips);
    }
    if (!v.reduced) {
      v.back.setAttribute('transform', 'translate(0 ' + (n % 10) * 1.6 + ') scale(1.07)');
      v.back.setAttribute('style', 'transform-origin:50% 100%;transition:transform .35s ease-out');
    }
    towerGroup.append(guide, centre, landing, overlapBar, moving, aim);
    const bonus =
      perfect && streak % 3 === 0 && old.w < baseWidth
        ? ' · 너비 회복!'
        : perfect && nextW < baseWidth
          ? ' · 회복까지 ' + (3 - (streak % 3)) + '번'
          : '';
    v.setLine(
      (firstRecord ? '개인 최고 경신! · ' : '') +
        (perfect
          ? '정중앙! · ' + streak + '연속 +' + gain + bonus
          : '착지 +100 · 너비 ' + Math.round((nextW / baseWidth) * 100) + '%'),
      perfect ? 'gold' : 'hit',
    );
    v.tone(
      perfect
        ? [392, 440, 494, 523, 587, 659, 740, 784, 880, 988, 1047, 1175][Math.min(streak, 12) - 1]
        : 247,
      perfect ? 0.15 : 0.09,
      perfect ? 'sine' : 'triangle',
    );
    v.burst(
      nextX + nextW / 2,
      lower(n) + Math.max(0, (n - 7) * floorHeight),
      perfect ? '정중앙! +' + gain : '+' + gain,
      streak && streak % 10 === 0 ? '#ffe5a3' : '#f8e7d2',
      perfect && streak % 3 === 0,
      perfect,
    );
    ctx.progress?.(themes[Math.min(3, Math.floor(n / 10))], n, (Math.floor(n / 10) + 1) * 10);
    setNext(t);
    draw(t);
  }
  const button = touchButton(v, '선물 내려놓기', drop, 'ctg-action arc-drop');
  v.controls.append(button);
  v.listen(v.screen, 'pointerdown', (e) => {
    if (e.button > 0 || e.isPrimary === false) return;
    e.preventDefault();
    drop();
  });
  v.listen(window, 'keydown', (e) => {
    if (
      !['Space', 'Enter'].includes(e.code) ||
      e.target?.closest?.('input,summary') ||
      (e.target?.closest?.('button') && e.target !== button)
    )
      return;
    e.preventDefault();
    if (!e.repeat) drop();
  });
  setNext(0);
  v.setLine('두 리본이 겹칠 때 한 번 누르세요.');
  ctx.progress?.(themes[0], 0, 10);
  const update = v.run((t) => {
    if (ending !== null) {
      // A challenge must have been open for at least one second before submission.
      const revealMs = Math.max(
        v.reduced ? 180 : 900,
        ctx.mode === 'challenge' ? 1050 - ending * 1000 : 0,
      );
      if (performance.now() - zoomAt >= revealMs)
        v.finish(
          points,
          (isRecord() ? '개인 최고 경신! · ' : '') + n + '층 성탄 선물탑을 쌓았어요',
          [
            ['탑 높이', n + '층'],
            ['퍼펙트', perfects + '회'],
            ['최고 연속', best + '회'],
          ],
          { floors: n, perfects, bestCombo: best },
          ending,
        );
    } else if (t >= 75) closeTower(75, false);
    else {
      draw(t);
      v.beat(t, t >= 70);
    }
  });
  update.settle = () => {
    closeTower(Math.min(75, v.time()), false);
    return true;
  };
  return update;
}

export const arcadeStations = { tower };
