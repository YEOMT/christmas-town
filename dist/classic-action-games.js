import { drawAvatar } from './avatar.js';
import { arcadeMastery } from './score-rules.js';

const svgNS = 'http://www.w3.org/2000/svg';
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, value);
  return n;
};
const use = (id, x, y, scale = 1) =>
  '<use href="#ca-' + id + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')"/>';
const number = (n) => Math.round(n).toLocaleString('ko-KR');
const starPath = 'm0-8 2.2 5.8L8 0 2.2 2.2 0 8-2.2 2.2-8 0l5.8-2.2Z';
const star = '<path d="' + starPath + '" fill="#ffe7a7"/>';
const colorBell = ['#94c8c0', '#e0b371', '#bd9ec9', '#de9b98'];
const names = ['도', '미', '솔', '라'],
  frequencies = [261.63, 329.63, 392, 440];

function actionView(ctx, id) {
  const { element, button, field, footer } = ctx;
  field.classList.add('ca-field');
  const body = element('div', 'ca-body ca-' + id),
    bar = element('div', 'ca-bar');
  const scoreNode = element('strong', 'ca-score', '0점'),
    info = element('span', 'ca-info');
  bar.append(scoreNode, info);
  const deck = element('div', 'ca-deck'),
    overlay = element('div', 'ca-overlay'),
    status = element('div', 'ca-status');
  const resume = button(
    '이어서 놀기',
    () => {
      if (paused && !document.hidden) {
        paused = false;
        overlay.hidden = true;
        stamp = performance.now();
        onResume?.();
      }
    },
    'ctg-action',
  );
  overlay.append(element('strong', '', '잠시 쉬는 중'), resume);
  overlay.hidden = true;
  deck.append(overlay);
  status.setAttribute('role', 'status');
  body.append(bar, deck, status);
  field.append(body);
  const controls = element('div', 'ca-controls');
  footer.append(controls);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let time = 0,
    stamp = performance.now(),
    paused = false,
    closed = false,
    audio = null,
    onPause,
    onResume;
  const cleanups = [];
  function listen(target, type, fn, options) {
    target?.addEventListener?.(type, fn, options);
    cleanups.push(() => target?.removeEventListener?.(type, fn, options));
  }
  function pause() {
    if (closed || paused) return;
    paused = true;
    overlay.hidden = false;
    stamp = performance.now();
    onPause?.();
    resume.focus?.({ preventScroll: true });
  }
  function now() {
    const current = performance.now(),
      delta = Math.max(0, (current - stamp) / 1000);
    stamp = current;
    if (!closed && !paused && !document.hidden) {
      if (delta > 1.75) pause();
      else time += delta;
    }
    return time;
  }
  listen(document, 'visibilitychange', () => {
    if (document.hidden) pause();
  });
  function setBar(score, detail) {
    const points = number(score) + '점';
    if (points !== scoreNode.textContent) scoreNode.textContent = points;
    if (detail !== info.textContent) info.textContent = detail;
  }
  function say(message, tone = '') {
    status.textContent = message;
    status.setAttribute('data-tone', tone);
  }
  function note(hz, duration = 0.12, kind = 'sine', volume = 0.065) {
    if (closed || paused || ctx.effectsEnabled?.() === false) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ??= new Audio();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      if (audio.state !== 'running') return;
      const tones =
        kind === 'bell'
          ? [
              [1, volume],
              [2.01, volume * 0.29],
              [3.08, volume * 0.1],
            ]
          : [[1, volume]];
      for (const [factor, gain] of tones) {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime;
        o.type = kind === 'bell' ? 'sine' : kind;
        o.frequency.value = hz * factor;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duration / factor);
        o.connect(g);
        g.connect(audio.destination);
        o.start(t);
        o.stop(t + duration / factor + 0.03);
      }
    } catch {}
  }
  function finish(raw, summary, seconds, rows, metrics) {
    if (closed) return;
    closed = true;
    const recap = element('div', 'ca-recap');
    for (const [label, value] of rows) {
      const cell = element('div');
      cell.append(element('span', '', label), element('strong', '', String(value)));
      recap.append(cell);
    }
    ctx.finish(arcadeMastery(id, raw), summary, recap, Math.max(0.1, seconds), {
      ...metrics,
      rawScore: raw,
    });
  }
  ctx.onCleanup?.(() => {
    closed = true;
    cleanups.forEach((fn) => fn());
    if (audio) audio.close().catch(() => {});
  });
  function run(fn, seconds) {
    const update = () => {
      if (!closed && !paused && !document.hidden) {
        const t = now();
        if (!paused) fn(t);
      }
    };
    update.rankSeconds = seconds;
    update();
    return update;
  }
  return {
    body,
    bar,
    deck,
    overlay,
    info,
    status,
    controls,
    element,
    button,
    reduced,
    listen,
    note,
    say,
    now,
    run,
    finish,
    setBar,
    active: () => !closed && !paused && !document.hidden,
    whenPaused: (pauseFn, resumeFn) => {
      onPause = pauseFn;
      onResume = resumeFn;
    },
  };
}

const districts = [
  {
    name: '예루살렘 장터',
    sub: '상자 사이로',
    sky: '#314c65',
    haze: '#c79486',
    hills: '#847b87',
    earth: '#ad8880',
    path: '#eac6a0',
    speed: 144,
  },
  {
    name: '야자수 바람 고개',
    sub: '바람을 타고',
    sky: '#285267',
    haze: '#b79698',
    hills: '#68828e',
    earth: '#9c8586',
    path: '#dbcaac',
    speed: 158,
  },
  {
    name: '베들레헴 별빛길',
    sub: '낮은 문 아래로',
    sky: '#373e65',
    haze: '#b594ac',
    hills: '#78758f',
    earth: '#9f818b',
    path: '#e3c9b5',
    speed: 171,
  },
];
const COURSE = 4140,
  ground = 204,
  lens = 96;
const hazards = [
  ['crate', 271, 25, 17],
  ['rock', 515, 30, 19],
  ['gap', 748, 50, 0],
  ['crate', 1014, 35, 24],
  ['rock', 1248, 33, 24],
  ['gap', 1510, 63, 0],
  ['rock', 1762, 36, 28],
  ['gap', 2015, 77, 0],
  ['crate', 2249, 34, 27],
  ['gap', 2495, 73, 0],
  ['gate', 2800, 68, 22],
  ['crate', 3030, 31, 29],
  ['gap', 3295, 79, 0],
  ['gate', 3555, 69, 24],
  ['rock', 3842, 35, 27],
].map(([kind, x, w, h], i) => ({ kind, x, w, h, i }));
const forks = [164, 630, 1147, 1410, 1895, 2405, 2680, 3180, 3725];
const platforms = [
  { x: 583, w: 96, h: 33 },
  { x: 1848, w: 107, h: 39 },
  { x: 3129, w: 103, h: 34 },
];
const windZones = [
  [1458, 1608],
  [1962, 2113],
  [2438, 2592],
];
const defs =
  '<defs>' +
  '<g id="ca-star">' +
  star +
  '</g><g id="ca-chip"><path d="m0-8 8 4v8l-8 4-8-4v-8Z" fill="#bbd2da" stroke="#f0f2dd"/><path d="m0-5 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#628497"/></g>' +
  '<radialGradient id="ca-glow"><stop stop-color="#ffda8c" stop-opacity=".8"/><stop offset="1" stop-color="#ffc779" stop-opacity="0"/></radialGradient>' +
  '<g id="ca-palm"><ellipse rx="16" ry="3" fill="#655e67" opacity=".25"/><path d="m-3 0 3-36 5-1-2 37Z" fill="#8c7366"/><path d="M3-33q-15-22-29-10 14-1 28 12-19-6-25 8 13-9 24-7-4 6-5 16 7-11 10-15 13-3 23 5-5-14-20-11 11-13 24-7-8-15-23 6 4-12 15-17-17 2-19 23Z" fill="#648b7e"/><path d="M3-33q-9-16-22-13m24 12q9-13 21-11" fill="none" stroke="#a0b49a" stroke-width="2"/></g>' +
  '<g id="ca-house"><ellipse rx="21" ry="4" fill="#776773" opacity=".3"/><path d="M-18 0v-27l24-6 15 6v25L5 3Z" fill="#bd9786"/><path d="M5 3v-28l16-2v25Z" fill="#9c7a7a"/><path d="m-21-28 27-9 19 8-18 7Z" fill="#d4b399"/><path d="M-11-19h6v7h-6Zm19-1h5v6H8Z" fill="#f7d697"/><path d="M-3 1v-9q3-9 7-1V2Z" fill="#77616a"/></g>' +
  '<g id="ca-shop"><path d="M-19 0v-31m37 31v-30" stroke="#917767" stroke-width="3"/><path d="m-23-29 9-10h30l8 10Z" fill="#c6977c"/><path d="M-23-29h47v6q-4 3-8 0-4 3-8 0-4 3-8 0-4 3-8 0-4 3-8 0-3 2-7 0Z" fill="#ead2a2"/><path d="M-17-29h7v8h-7zm15 0h8v8h-8zm16 0h7v8h-7Z" fill="#bc7777"/><path d="M-20-9h40V0h-40Z" fill="#a88167"/><path d="m-15-10 2-5 5-1 2 6m5 0v-7h6v7m2 0 2-6h5l2 6" fill="#d6b27a"/></g>' +
  '<g id="ca-lamp"><ellipse cy="-19" rx="18" ry="21" fill="url(#ca-glow)"/><path d="M0 0v-13" stroke="#7f6669" stroke-width="2"/><path d="m-5-24 5-5 5 5-1 10h-8Z" fill="#b38a67"/><path d="M-3-22h6l-1 6h-4Z" fill="#ffe2a0"/></g>' +
  '<g id="ca-camel"><path d="M-23-15q-3-8 2-13 7 0 9-8t10-1l4 4q4-7 10-1l3 4q6-3 8-11l3-8 5-1 3 3 6 1 2 3-5 3-7-1-5 15-7 9q-10 8-23 5Z" fill="#dca572"/><path d="m-13-33 15 1 5 8-4 8-15-3-4-7Z" fill="#b46f71"/><path d="m-10-29 12 1 2 4-13-1Z" fill="#e9c27e"/><circle cx="31" cy="-46" r="1.1" fill="#4f4149"/><path d="m29-40-9 8-13 4" fill="none" stroke="#ab735e" stroke-width="1.4"/></g>' +
  '</defs>';
function skyline(zone) {
  const d = districts[zone];
  let out =
    '<defs><linearGradient id="ca-rsky" x2="0" y2="1"><stop stop-color="' +
    d.sky +
    '"/><stop offset="1" stop-color="' +
    d.haze +
    '"/></linearGradient></defs><rect width="420" height="260" fill="url(#ca-rsky)"/><ellipse cx="335" cy="43" rx="28" ry="25" fill="url(#ca-glow)"/>' +
    use('star', 335, 43, 1.05);
  for (let i = 0; i < 45; i++)
    out += use('star', (i * 97 + 28) % 420, 8 + ((i * 43) % 85), i % 7 ? 0.14 : 0.35);
  return (
    out +
    '<path d="M0 133 39 101 73 116 118 83 161 108 209 75 246 103 298 81 343 110 385 76 420 94v83H0Z" fill="' +
    d.hills +
    '"/><path d="M0 157q46-33 105-15 52 12 100-10 56-24 103-3t112 9v53H0Z" fill="' +
    d.haze +
    '"/>'
  );
}
function horizon(zone) {
  let art = '';
  for (let i = 0; i < 14; i++) {
    const x = i * 37 - 16,
      y = 176 + ((i * 13) % 11),
      scale = 0.45 + (i % 4) * 0.12;
    const shape =
      zone === 0
        ? i % 3
          ? 'house'
          : 'shop'
        : zone === 1
          ? i % 5
            ? 'palm'
            : 'house'
          : i % 4
            ? 'house'
            : 'lamp';
    art += use(shape, x, y, scale);
  }
  return art;
}
function obstacleArt(o) {
  const x = o.x,
    w = o.w,
    h = o.h;
  if (o.kind === 'gap')
    return (
      '<path d="M' +
      x +
      ' ' +
      ground +
      'h' +
      w +
      'l-7 12-9 8-8 18-9 14-9-20-11-11Z" fill="#564e69"/><path d="m' +
      x +
      ' ' +
      ground +
      ' 11 6 8 17-9-7Z" fill="#927b86"/><path d="m' +
      (x + w - 2) +
      ' ' +
      ground +
      '-7 14-8 6 5-14Z" fill="#ac9193"/>'
    );
  if (o.kind === 'gate')
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      ground +
      ')"><path d="M2 0v-79m' +
      (w - 4) +
      ' 79v-79" stroke="#8e736d" stroke-width="4"/><path d="M-3-81h' +
      (w + 5) +
      'v6H-3Z" fill="#b69477"/><path d="M2-74q' +
      w / 2 +
      ' 10 ' +
      (w - 4) +
      ' 0" fill="none" stroke="#d7b979" stroke-width="2"/>' +
      [0.19, 0.5, 0.81]
        .map(
          (f) =>
            '<g transform="translate(' +
            w * f +
            ' -66)"><circle r="7" fill="url(#ca-glow)"/><path d="m-3-4 3-3 4 4-1 5h-5Z" fill="#f0cc86"/></g>',
        )
        .join('') +
      '<path d="m' +
      w * 0.46 +
      '-55 4 5 4-5" fill="none" stroke="#f8dc9c" stroke-width="2"/></g>'
    );
  if (o.kind === 'rock')
    return (
      '<path d="m' +
      x +
      ' ' +
      ground +
      ' 4-' +
      Math.round(h * 0.56) +
      ' ' +
      Math.round(w * 0.34) +
      '-' +
      Math.round(h * 0.44) +
      ' ' +
      Math.round(w * 0.41) +
      ' 4 ' +
      Math.round(w * 0.22) +
      ' ' +
      (h - 4) +
      'Z" fill="#8d838e"/><path d="m' +
      x +
      ' ' +
      ground +
      ' 4-' +
      Math.round(h * 0.56) +
      ' ' +
      Math.round(w * 0.34) +
      '-' +
      Math.round(h * 0.44) +
      ' -3 ' +
      (h - 5) +
      'Z" fill="#b5a9a5"/>'
    );
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    (ground - h) +
    ')"><path d="M0 0h' +
    w +
    'v' +
    h +
    'H0Z" fill="#ae8065" stroke="#876560" stroke-width="1.6"/><path d="m1 1 ' +
    (w - 2) +
    ' ' +
    (h - 2) +
    'm0-' +
    (h - 2) +
    'L1 ' +
    (h - 1) +
    '" stroke="#d0a27a" stroke-width="3"/><path d="M2 4h' +
    (w - 4) +
    '" stroke="#dcba92" stroke-width="2"/></g>'
  );
}

function race(ctx) {
  const v = actionView(ctx, 'race'),
    screen = svg('svg', {
      viewBox: '0 0 420 245',
      role: 'img',
      'aria-label': '별빛 낙타 경주 코스',
      tabindex: '0',
    });
  screen.innerHTML = defs;
  v.deck.append(screen);
  v.deck.append(v.overlay);
  const sky = svg('g'),
    far = svg('g'),
    camera = svg('g'),
    track = svg('g', { 'data-course': 'race' }),
    people = svg('g'),
    actor = svg('g', { 'data-runner': 'self' }),
    fx = svg('g');
  screen.append(sky, far, camera);
  camera.append(track, people, actor, fx);
  let scenery = '';
  for (let j = 0; j < 3; j++) {
    const start = j * 1380,
      d = districts[j];
    scenery +=
      '<path d="M' +
      (start - (j ? 0 : 170)) +
      ' ' +
      ground +
      'h' +
      (1380 + (j ? 0 : 170) + (j === 2 ? 280 : 0)) +
      'v74H' +
      (start - (j ? 0 : 170)) +
      'Z" fill="' +
      d.earth +
      '"/><path d="M' +
      (start - (j ? 0 : 170)) +
      ' ' +
      ground +
      'h' +
      (1380 + (j ? 0 : 170) + (j === 2 ? 280 : 0)) +
      '" stroke="' +
      d.path +
      '" stroke-width="6"/>';
    for (let i = 0; i < 18; i++) {
      const x = start + i * 81 - 10;
      scenery += use(
        j === 0 ? (i % 3 ? 'shop' : 'palm') : j === 1 ? 'palm' : i % 3 ? 'house' : 'lamp',
        x,
        197 - (i % 4) * 2,
        0.45 + (i % 3) * 0.13,
      );
    }
    for (let i = 0; i < 46; i++)
      scenery +=
        '<path d="m' +
        (start + i * 30 + 2) +
        ' ' +
        (219 + ((i * 11) % 27)) +
        ' 7-3 7 1-9 3Z" fill="' +
        d.path +
        '" opacity=".35"/>';
  }
  for (const [a, b] of windZones) {
    for (let k = 0; k < 3; k++)
      scenery +=
        '<path d="m' +
        (a + (b - a) * (0.2 + k * 0.26)) +
        ' 180q12-6 12-21m-4 6 4-6 4 5" fill="none" stroke="#c7e2d7" opacity=".85" stroke-width="2" stroke-linecap="round"/>';
  }
  for (const p of platforms) {
    scenery +=
      '<path d="M' +
      p.x +
      ' ' +
      (ground - p.h) +
      'h' +
      p.w +
      'l-4 6h-' +
      (p.w - 6) +
      'Z" fill="#bc9475"/><path d="M' +
      (p.x + 9) +
      ' ' +
      (ground - p.h + 4) +
      'v' +
      (p.h - 4) +
      'm' +
      (p.w - 20) +
      ' 0v-' +
      (p.h - 4) +
      '" stroke="#9b7a6d" stroke-width="3"/>';
  }
  scenery +=
    hazards.map(obstacleArt).join('') +
    use('house', COURSE + 15, ground, 1.7) +
    use('star', COURSE + 15, ground - 79, 1.4);
  track.innerHTML = scenery;
  const runs = hazards.map((o) => ({ ...o, cleared: false, failed: false, margin: Infinity }));
  const tokens = forks.map((x) => {
    const node = svg('g', { transform: 'translate(' + x + ' ' + ground + ')', 'data-pair': x });
    node.innerHTML =
      '<path d="M0-56v32" stroke="#fff0b4" stroke-dasharray="2 4" opacity=".6"/><circle cy="-65" r="13" fill="url(#ca-glow)"/>' +
      use('star', 0, -65, 1.22) +
      use('chip', 0, -13, 0.81);
    track.append(node);
    return { x, node, taken: false };
  });
  const portraitCache = new Map();
  function portrait(p = {}) {
    const signature = JSON.stringify([
      p.id,
      p.species,
      p.fur,
      p.marking,
      p.color,
      p.trim,
      p.skin,
      p.hat,
      p.coat,
      p.hair,
      p.hairStyle,
      p.accessory,
    ]);
    if (portraitCache.has(signature)) return portraitCache.get(signature);
    const canvas = document.createElement('canvas');
    canvas.width = 146;
    canvas.height = 196;
    const context = canvas.getContext?.('2d');
    let image =
      '<circle cx="-3" cy="-38" r="6.5" fill="#e0b39a"/><path d="m-10-33 10-1 4 14-17 1Z" fill="#9990ab"/><path d="m-10-40 2-6 8-2 5 6Z" fill="#e5c79b"/>';
    if (context) {
      drawAvatar(context, p, 73, 180, 2, {
        direction: 'right',
        step: 0,
        seated: true,
        shadow: false,
        detail: true,
      });
      image =
        '<image href="' +
        canvas.toDataURL('image/png') +
        '" x="-21" y="-74" width="39" height="54"/>';
    }
    portraitCache.set(signature, image);
    return image;
  }
  const legs = [
    [-16, -16],
    [-8, -14],
    [8, -15],
    [15, -17],
  ].map(([a, b], i) => {
    const anchor = svg('g', { transform: 'translate(' + a + ' ' + b + ')' }),
      leg = svg('path', {
        d: 'M0 0 2 9 1 16l4 1-1 2h-6l1-10-3-8Z',
        fill: i % 2 ? '#bc8866' : '#aa755f',
      });
    anchor.append(leg);
    actor.append(anchor);
    return leg;
  });
  const rider = svg('g');
  rider.innerHTML = use('camel', 0, 0, 1) + portrait(ctx.profile);
  actor.append(rider);
  const dust = [];
  function puff(text, color = '#f5d99f', big = false) {
    if (v.reduced) return;
    const node = svg('g', { transform: 'translate(' + lens + ' ' + (ground - state.h - 18) + ')' });
    let p = '';
    for (let i = 0; i < (big ? 10 : 5); i++) {
      const a = i * 2.399;
      p +=
        '<circle class="ca-spray" r="' +
        (1 + (i % 3)) +
        '" fill="' +
        color +
        '" style="--dx:' +
        Math.cos(a) * 22 +
        'px;--dy:' +
        (Math.sin(a) * 18 - 8) +
        'px"/>';
    }
    node.innerHTML = p;
    if (text) {
      const label = svg('text', { class: 'ca-rise', y: -39, 'text-anchor': 'middle', fill: color });
      label.textContent = text;
      node.append(label);
    }
    fx.append(node);
    dust.push({ node, until: simTime + 0.62 });
  }
  const state = {
    x: 0,
    h: 0,
    vy: 0,
    held: false,
    buffer: 0,
    coyote: 0.1,
    waiting: 0,
    grace: 0,
    checkpoint: 0,
    knocks: 0,
    streak: 0,
    bestStreak: 0,
    points: 0,
    near: 0,
    high: 0,
    low: 0,
    skips: 0,
  };
  let simTime = 0,
    zone = -1,
    activeTrouble = null,
    lastReport = -1,
    shake = 0,
    ended = false,
    lastPhase = -1,
    lastProgress = -1;
  const resumeUntil = 110;
  const activePeers = new Map();
  const safe = v.button(
    '안전길로 우회 · −160',
    () => {
      if (!activeTrouble || !v.active() || ended) return;
      sync(v.now());
      if (ended || !activeTrouble) return;
      const o = activeTrouble;
      o.cleared = true;
      state.points = Math.max(0, state.points - 160);
      state.streak = 0;
      state.skips++;
      state.x = o.x + o.w + 19;
      state.checkpoint = state.x;
      state.h = 0;
      state.vy = 0;
      state.waiting = 0.24;
      state.buffer = 0;
      state.held = false;
      state.grace = 0.24;
      activeTrouble = null;
      safe.hidden = true;
      v.say('안전길로 돌아왔어요 · 다음 장애물에 도전하세요.');
      render();
    },
    'ca-safety',
  );
  safe.hidden = true;
  let pointerStamp = -Infinity;
  const jump = v.button(
    '낙타 점프',
    (e) => {
      if (e.detail === 0 || performance.now() - pointerStamp > 850) {
        press();
        state.held = false;
      }
    },
    'ctg-action ca-jump',
  );
  v.controls.append(jump, safe);
  function press() {
    if (!v.active() || ended) return;
    sync(v.now());
    if (ended) return;
    state.buffer = 0.15;
    state.held = true;
  }
  function release() {
    if (!v.active() || ended) return;
    sync(v.now());
    state.held = false;
  }
  for (const node of [screen, jump]) {
    v.listen(node, 'pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      pointerStamp = performance.now();
      node.setPointerCapture?.(e.pointerId);
      press();
    });
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
      v.listen(node, kind, release);
  }
  const jumpKeys = ['Space', 'ArrowUp', 'KeyW'];
  v.listen(window, 'keydown', (e) => {
    if (
      !jumpKeys.includes(e.code) ||
      !v.active() ||
      e.target?.closest?.('input,select,summary') ||
      (e.target?.closest?.('button') && e.target !== jump)
    )
      return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  v.listen(window, 'keyup', (e) => {
    if (jumpKeys.includes(e.code)) release();
  });
  v.whenPaused(() => {
    state.held = false;
    state.buffer = 0;
  });
  function collision(o) {
    state.knocks++;
    state.points = Math.max(0, state.points - 80);
    state.streak = 0;
    o.failed = true;
    o.margin = Infinity;
    puff('다시!', '#edb5a8', true);
    shake = 0.28;
    state.x = Math.max(state.checkpoint, o.x - 115);
    state.h = 0;
    state.vy = 0;
    state.buffer = 0;
    state.held = false;
    state.coyote = 0.1;
    state.waiting = 0.42;
    state.grace = 0.2;
    activeTrouble = o;
    safe.hidden = false;
    v.say(
      o.kind === 'gap'
        ? '골짜기 직전에 길게 눌러요. 안전길로 우회할 수도 있어요.'
        : o.kind === 'gate'
          ? '등불 문은 점프하지 않고 지나가요.'
          : '상자와 바위가 가까워지면 점프하세요. 잠시 뒤 다시 출발해요.',
      'miss',
    );
    v.note(196, 0.13, 'triangle');
  }
  function finish(reached) {
    if (ended) return;
    ended = true;
    if (reached) state.points += 600;
    const clear = runs.filter((o) => o.cleared && !o.failed).length;
    v.finish(
      state.points,
      reached ? '별이 머문 집에 도착했어요' : '별빛길 경주를 마쳤어요',
      Math.min(simTime, resumeUntil),
      [
        ['첫 통과', clear + ' / ' + runs.length],
        ['금별 / 은별', state.high + ' / ' + state.low],
        ['아슬아슬 통과', state.near + '회'],
        ['최고 연속', state.bestStreak + '회'],
      ],
      {
        clean: clear,
        near: state.near,
        highStars: state.high,
        lowStars: state.low,
        collisions: state.knocks,
        skips: state.skips,
      },
    );
  }
  function step(dt) {
    simTime += dt;
    if (simTime >= resumeUntil) {
      finish(false);
      return;
    }
    state.waiting = Math.max(0, state.waiting - dt);
    state.grace = Math.max(0, state.grace - dt);
    shake = Math.max(0, shake - dt);
    if (state.waiting) return;
    const d = Math.min(2, Math.floor(state.x / 1380)),
      speed = districts[d].speed;
    const wasX = state.x,
      wasH = state.h;
    state.x += speed * dt;
    const pit = runs.find((o) => o.kind === 'gap' && state.x > o.x + 3 && state.x < o.x + o.w - 5);
    const ledge = platforms.find(
      (p) => state.x >= p.x - 2 && state.x <= p.x + p.w + 2 && wasH >= p.h - 0.7,
    );
    const floor = ledge?.h ?? (pit ? -200 : 0);
    const grounded = state.h <= floor + 0.03 && state.h >= floor - 4 && state.vy <= 0.01;
    state.coyote = grounded ? 0.11 : Math.max(0, state.coyote - dt);
    if (state.buffer > 0 && (grounded || state.coyote > 0)) {
      state.vy = 292;
      state.h = Math.max(floor + 0.07, state.h + 0.07);
      state.buffer = 0;
      state.coyote = 0;
      v.note(315, 0.072, 'triangle', 0.045);
    }
    state.buffer = Math.max(0, state.buffer - dt);
    const wind =
      windZones.some(([a, b]) => state.x >= a && state.x <= b) && state.held && state.h > 3;
    const gravity = state.held ? (Math.abs(state.vy) < 52 ? 545 : state.vy > 0 ? 620 : 865) : 1055;
    state.vy -= (gravity - (wind ? 115 : 0)) * dt;
    state.h += state.vy * dt;
    if (state.vy <= 0 && state.h < floor && wasH >= floor - 16) {
      if (wasH - floor > 1.1 && state.vy < -170) {
        shake = Math.max(shake, 0.08);
        puff('', '#d8c1a8');
      }
      state.h = floor;
      state.vy = 0;
    }
    for (const o of runs) {
      if (o.cleared || state.x < o.x - 3 || wasX > o.x + o.w + 13) continue;
      const inside = state.x >= o.x + 2 && state.x <= o.x + o.w - 3;
      if (inside) {
        const clearance =
          o.kind === 'gate' ? o.h - state.h : o.kind === 'gap' ? state.h + 9 : state.h - o.h;
        o.margin = Math.min(o.margin, clearance);
        if (
          !state.grace &&
          ((o.kind === 'gap' && state.h < -10) ||
            (o.kind === 'gate' && state.h > o.h) ||
            (o.kind !== 'gap' && o.kind !== 'gate' && state.h < o.h - 1))
        ) {
          collision(o);
          return;
        }
      }
      if (state.x > o.x + o.w + 8) {
        o.cleared = true;
        state.checkpoint = state.x;
        const close = !o.failed && o.margin <= 11;
        state.streak = o.failed ? 0 : state.streak + 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const gain = o.failed ? 180 : 420 + Math.min(200, state.streak * 40) + (close ? 160 : 0);
        state.points += gain;
        if (close) state.near++;
        if (activeTrouble === o) {
          activeTrouble = null;
          safe.hidden = true;
        }
        v.say(
          (close ? '아슬아슬!' : o.failed ? '다시 통과!' : '깔끔한 통과!') +
            ' +' +
            number(gain) +
            ' · ' +
            state.streak +
            '연속',
          'hit',
        );
        puff(close ? '아슬아슬' : '+' + gain, close ? '#ffe4a0' : '#e3e6d1', close);
        v.note(445 + state.streak * 19, 0.12, 'sine', 0.045);
      }
    }
    for (const gift of tokens) {
      if (gift.taken || Math.abs(state.x - gift.x) > 13) continue;
      const center = state.h + 13,
        high = Math.abs(center - 65) < 16,
        low = Math.abs(center - 13) < 12;
      if (!high && !low) continue;
      gift.taken = true;
      gift.node.setAttribute('opacity', '.23');
      const gain = high ? 260 : 120;
      state.points += gain;
      if (high) state.high++;
      else state.low++;
      puff(high ? '금별' : '은별');
      v.note(high ? 880 : 660, 0.12);
      v.say((high ? '높은 길의 금별' : '낮은 길의 은별') + ' +' + gain, 'hit');
    }
    if (state.x >= COURSE) finish(true);
  }
  function sync(t) {
    while (!ended && simTime + 1 / 120 <= t + 0.0000001) step(1 / 120);
  }
  function renderPeers() {
    if (!ctx.official || !ctx.racePeers) return;
    const present = new Set();
    for (const p of ctx.racePeers()) {
      const x = lens + p.game.x * COURSE - state.x;
      if (x < -38 || x > 458) continue;
      present.add(p.id);
      let figure = activePeers.get(p.id);
      if (!figure) {
        figure = svg('g', { opacity: '.7' });
        figure.innerHTML =
          use('camel', 0, 0, 0.83) + '<g transform="scale(.83)">' + portrait(p) + '</g>';
        const label = svg('text', { class: 'ca-peer-name', y: -62, 'text-anchor': 'middle' });
        label.textContent = p.name;
        figure.append(label);
        people.append(figure);
        activePeers.set(p.id, figure);
      }
      figure.setAttribute(
        'transform',
        'translate(' + x.toFixed(1) + ' ' + (ground - 7 - p.game.y * 120).toFixed(1) + ')',
      );
    }
    for (const [key, figure] of activePeers)
      if (!present.has(key)) {
        figure.remove();
        activePeers.delete(key);
      }
  }
  function render() {
    if (ended) return;
    const district = Math.min(2, Math.floor(state.x / 1380));
    if (zone !== district) {
      zone = district;
      sky.innerHTML = skyline(zone);
      far.innerHTML = horizon(zone);
      v.say(
        [
          '상자 앞에서 점프! 금별과 은별 중 한 길을 골라요.',
          '바람 화살표 위에서 길게 누르면 더 멀리 날아요.',
          '낮은 등불 문에서는 땅을 달리고, 골짜기에서는 길게 뛰어요.',
        ][zone],
      );
    }
    for (let i = dust.length - 1; i >= 0; i--)
      if (dust[i].until < simTime) {
        dust[i].node.remove();
        dust.splice(i, 1);
      }
    far.setAttribute(
      'transform',
      'translate(' + (v.reduced ? 0 : -((state.x * 0.19) % 37)).toFixed(1) + ' 0)',
    );
    track.setAttribute('transform', 'translate(' + (lens - state.x).toFixed(2) + ' 0)');
    const bob = v.reduced || state.h > 1 ? 0 : Math.abs(Math.sin(simTime * 11)) * 0.9;
    actor.setAttribute(
      'transform',
      'translate(' + lens + ' ' + (ground - state.h - bob).toFixed(1) + ')',
    );
    legs.forEach((n, i) =>
      n.setAttribute(
        'transform',
        'rotate(' +
          (v.reduced
            ? 0
            : state.h > 2
              ? i % 2
                ? 22
                : -17
              : Math.sin(simTime * 14 + i * 2.1) * 15
          ).toFixed(1) +
          ')',
      ),
    );
    const impulse = v.reduced ? 0 : shake * Math.sin(simTime * 99) * 7;
    camera.setAttribute('transform', 'translate(' + impulse.toFixed(2) + ' 0)');
    renderPeers();
    const pct = Math.floor((state.x / COURSE) * 100);
    v.setBar(
      state.points,
      '금별 ' + state.high + ' · 은별 ' + state.low + ' · ' + state.streak + '연속',
    );
    if (lastPhase !== zone || pct >= lastProgress + 3) {
      ctx.progress?.(districts[zone].name, pct, 100);
      lastProgress = pct;
      lastPhase = zone;
    }
    if (ctx.official && simTime - lastReport >= 0.18) {
      lastReport = simTime;
      ctx.raceMove?.({
        x: clamp(state.x / COURSE, 0, 1),
        y: clamp(state.h / 120, 0, 1),
        progress: pct,
      });
    }
  }
  return v.run(
    (t) => {
      sync(t);
      render();
    },
    () => simTime,
  );
}

const verses = [
  [
    '들판에 울린 부름',
    '세 음이 울린 순서대로 답해요.',
    '누가복음 2:8–9',
    '밤에 들판에서 양 떼를 지키던 목자들에게 주의 천사가 나타났어요.',
  ],
  [
    '기쁜 소식의 메아리',
    '첫 음을 누른 뒤, 다음 음은 박자선에 맞춰요.',
    '누가복음 2:10–11',
    '천사는 목자들에게 큰 기쁨을 전하며 구주 그리스도께서 태어나셨다고 알렸어요.',
  ],
  [
    '하늘의 화답',
    '들은 순서를 거꾸로 되짚어 마지막 음부터 연주해요.',
    '누가복음 2:13–14',
    '하늘의 군대가 천사와 함께 하나님을 찬송했어요.',
  ],
  [
    '베들레헴의 합주',
    '들은 순서대로 연주하고, 별표 음은 조금 길게 울려요.',
    '누가복음 2:20',
    '목자들은 듣고 본 일로 하나님께 영광을 돌리며 돌아갔어요.',
  ],
];
const melodies = [
  [
    [0, 1, 2],
    [1, 2, 2, 0],
    [2, 0, 3, 1, 2],
    [0, 2, 1, 3, 2, 0],
  ],
  [
    [2, 1, 0],
    [0, 2, 1, 3],
    [1, 3, 0, 2, 1],
    [2, 1, 0, 2, 3, 1],
  ],
  [
    [0, 2, 3],
    [2, 1, 3, 2],
    [3, 1, 2, 0, 3],
    [1, 0, 2, 3, 1, 0],
  ],
];
const rhythms = [
  [1, 1, 1],
  [1, 0.75, 1.25, 1],
  [1, 1.25, 0.75, 1, 1],
  [1.5, 0.75, 1, 1.5, 0.75, 1],
];
const tempos = [0.69, 0.65, 0.62, 0.59];
const bellIcon = (i) => {
  const c = colorBell[i];
  return (
    '<svg viewBox="0 0 70 79" aria-hidden="true"><path d="M34 0v10m-5 3q-2-11 7-9 7 2 2 12" fill="none" stroke="#ecd5a0" stroke-width="3"/><g class="ca-swing"><circle cx="35" cy="64" r="6" fill="#f3d594"/><path d="M8 59q9-8 10-16l3-16q3-13 14-13 14 0 17 14l3 16q1 8 8 15l-3 5H11Z" fill="' +
    c +
    '"/><path d="M36 15q12 1 15 14l4 16 8 13-9-1-8-7-3-25Z" fill="#493f59" opacity=".19"/><path d="M25 39q2-11 6-15" stroke="#fff1ca" stroke-width="3" stroke-linecap="round"/><path d="M13 58q23-6 45 0" stroke="#eed1a0" stroke-width="2" fill="none"/><ellipse cx="35" cy="61" rx="25" ry="4.7" fill="#ead0a2"/><ellipse cx="35" cy="62" rx="20" ry="2.4" fill="#997f71"/><circle cx="35" cy="66" r="3.5" fill="#f0cf8f"/></g></svg>'
  );
};
function carillon() {
  let art =
    '<svg viewBox="0 0 420 170" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ca-music-sky" x2="0" y2="1"><stop stop-color="#263e56"/><stop offset="1" stop-color="#9d8291"/></linearGradient></defs><rect width="420" height="170" fill="url(#ca-music-sky)"/>';
  for (let i = 0; i < 35; i++)
    art +=
      '<circle cx="' +
      ((i * 83 + 7) % 420) +
      '" cy="' +
      (12 + ((i * 73) % 86)) +
      '" r="' +
      (i % 5 ? 0.8 : 1.7) +
      '" fill="#eedcb4"/>';
  art +=
    '<path d="M0 127 31 103l24 13 37-26 34 27 47-37 38 29 55-28 40 28 28-21 45 24 41-24v83H0Z" fill="#6c7587"/><path d="M0 142q93-32 176-7 77 16 154-11 44-13 90 1v45H0Z" fill="#9aa8a6"/>';
  for (let i = 0; i < 4; i++) {
    const x = 12 + i * 101;
    art +=
      '<path d="M' +
      x +
      ' 158V58q2-36 43-46 45 14 47 46v100" fill="none" stroke="#584e5c" stroke-width="9"/><path d="M' +
      (x + 1) +
      ' 151V59q2-32 42-42 40 10 45 42v93" fill="none" stroke="#aa9489" stroke-width="2"/>';
  }
  return (
    art +
    '<path d="M0 157h420v13H0Z" fill="#7c696b"/><path d="M0 157h420" stroke="#c5b396" stroke-width="3"/></svg>'
  );
}
function bells(ctx) {
  const v = actionView(ctx, 'bells'),
    theme = melodies[Math.abs(Number(ctx.seed) || 0) % melodies.length];
  const tower = v.element('div', 'ca-carillon'),
    windowArt = v.element('div', 'ca-arches');
  windowArt.innerHTML = carillon();
  tower.append(windowArt);
  const instrument = v.element('div', 'ca-instrument');
  tower.append(instrument);
  v.deck.append(tower, v.overlay);
  const sheet = v.element('div', 'ca-sheet'),
    caption = v.element('strong', 'ca-sheet-caption'),
    rail = v.element('div', 'ca-phrase');
  const meter = v.element('div', 'ca-meter'),
    marker = v.element('i', 'ca-needle'),
    beatBand = v.element('span', 'ca-band');
  meter.setAttribute('aria-hidden', 'true');
  meter.append(beatBand, marker);
  sheet.append(caption, rail, meter);
  v.body.append(sheet);
  const reflection = v.element('div', 'ca-reflection'),
    reference = v.element('strong'),
    reading = v.element('p'),
    next = v.button('다음 악절 듣기', () => startListen(false), 'ctg-action');
  reflection.append(reference, reading, next);
  reflection.hidden = true;
  v.body.append(reflection);
  let level = 0,
    phase = 'listen',
    sequence = [],
    beats = [],
    answer = [],
    answerBeats = [],
    pos = 0,
    demoIndex = 0,
    nextCue = 0,
    streak = 0,
    longest = 0,
    score = 0,
    misses = 0,
    replays = 0,
    hints = 0,
    accurate = 0,
    accents = 0,
    roundErrors = 0,
    roundHelp = 0,
    completed = 0;
  let accumulated = 0,
    opened = null,
    previousOn = null,
    pending = null,
    armed = false,
    lastInput = -1,
    heldKey = null,
    lastBeat = -1,
    ended = false;
  const pads = [],
    litUntil = [0, 0, 0, 0],
    touchAt = [-Infinity, -Infinity, -Infinity, -Infinity],
    hinted = new Set();
  const replay = v.button(
    '악절 다시 듣기 · −200',
    () => {
      if (phase !== 'answer' || pending || !v.active()) return;
      score = Math.max(0, score - 200);
      replays++;
      roundHelp++;
      streak = 0;
      startListen(true);
    },
    'ca-quiet',
  );
  const hint = v.button(
    '한 음 힌트 · −150',
    () => {
      if (phase !== 'answer' || pending || !v.active()) return;
      if (!hinted.has(pos)) {
        hinted.add(pos);
        hints++;
        roundHelp++;
        score = Math.max(0, score - 150);
        streak = 0;
      }
      light(answer[pos], v.now(), 0.58);
      v.say('다음 음은 ' + names[answer[pos]] + '예요. 같은 종을 울려요.');
      showHUD();
    },
    'ca-quiet',
  );
  const accentButton = v.button(
    '★ 강박 예약',
    () => {
      if (phase !== 'answer' || level !== 3 || !v.active()) return;
      armed = !armed;
      accentButton.setAttribute('aria-pressed', String(armed));
      v.say(armed ? '다음 별표 음을 한 번 누르면 길게 울려요.' : '별표 음을 직접 길게 눌러요.');
    },
    'ca-quiet',
  );
  v.controls.append(replay, hint, accentButton);
  const resultTime = () => accumulated + (opened === null ? 0 : Math.max(0, v.now() - opened));
  function marked(i) {
    return level === 3 && (i === 0 || i === 3);
  }
  function showHUD() {
    v.setBar(score, streak + '음 연속 · ' + completed + ' / 18음');
    ctx.progress?.(verses[level][0], level + 1, 4);
    replay.disabled = hint.disabled = phase !== 'answer' || Boolean(pending);
    accentButton.hidden = level !== 3 || phase !== 'answer';
    accentButton.setAttribute('aria-pressed', String(armed));
    meter.hidden = phase !== 'answer' || level === 0;
    v.body.setAttribute('data-phase', phase);
    v.body.setAttribute('data-phrase', level + 1);
  }
  function light(i, t, span = 0.35) {
    litUntil[i] = Math.max(litUntil[i], t + span);
    pads[i].setAttribute('data-lit', 'true');
    v.note(frequencies[i], span + 0.16, 'bell', 0.08);
  }
  function writeRail() {
    rail.replaceChildren();
    answer.forEach((n, i) => {
      const mark = v.element(
        'span',
        'ca-note-mark',
        i < pos ? names[n] : marked(i) ? '★' : String(i + 1),
      );
      mark.setAttribute(
        'data-state',
        i < pos ? 'done' : phase === 'answer' && i === pos ? 'now' : 'wait',
      );
      mark.setAttribute(
        'aria-label',
        i + 1 + '번째 ' + (i < pos ? names[n] : marked(i) ? '강박' : '음'),
      );
      rail.append(mark);
    });
  }
  function startListen(isReplay) {
    if (ended || !v.active() || (!isReplay && phase === 'answer')) return;
    const t = v.now();
    reflection.hidden = true;
    if (!isReplay) {
      sequence = theme[level];
      beats = rhythms[level];
      answer = level === 2 ? sequence.slice().reverse() : sequence.slice();
      answerBeats = level === 2 ? beats.slice(0, -1).reverse().concat(1) : beats.slice();
      pos = 0;
      roundErrors = 0;
      roundHelp = 0;
      hinted.clear();
    }
    if (opened === null) opened = t;
    phase = 'listen';
    demoIndex = 0;
    nextCue = t + 0.5;
    previousOn = null;
    pending = null;
    armed = false;
    heldKey = null;
    caption.textContent = level + 1 + '악절 · ' + verses[level][0];
    v.say((isReplay ? '같은 악절을 다시 들어요. ' : '') + verses[level][1]);
    writeRail();
    showHUD();
  }
  function interlude(t) {
    accumulated += Math.max(0, t - opened);
    opened = null;
    phase = 'reading';
    const clearBonus = roundErrors || roundHelp ? 150 : 380;
    score += clearBonus;
    v.say(
      '악절 완성! +' + clearBonus + (roundErrors || roundHelp ? '' : ' · 한 번에 화답했어요.'),
      'hit',
    );
    showHUD();
    reference.textContent = verses[level][2];
    reading.textContent = verses[level][3];
    if (level === 3) {
      ended = true;
      v.finish(
        score,
        '네 악절이 성탄의 화음이 되었어요',
        accumulated,
        [
          ['맞춘 음', completed + ' / 18'],
          ['정확한 박자', accurate + '회'],
          ['길게 울린 강박', accents + ' / 2'],
          ['힌트 / 다시 듣기', hints + ' / ' + replays],
        ],
        {
          notes: completed,
          perfectBeats: accurate,
          accents,
          hints,
          replays,
          misses,
          bestCombo: longest,
        },
      );
      return;
    }
    level++;
    reflection.hidden = false;
    next.textContent = level + 1 + '악절 듣기';
    next.focus?.({ preventScroll: true });
  }
  function complete(on, off, strong) {
    const first = previousOn === null,
      ideal = first ? 0 : tempos[level] * answerBeats[pos - 1];
    const error = first ? 0 : Math.abs(on - previousOn - ideal);
    const precise = level > 0 && !first && error <= 0.15;
    const rhythm = level === 0 ? 100 : first ? 110 : precise ? 190 : error <= 0.34 ? 105 : 35;
    if (precise) accurate++;
    const emphasized = marked(pos) && strong;
    if (emphasized) accents++;
    streak++;
    longest = Math.max(longest, streak);
    const gain = 350 + Math.min(150, streak * 15) + rhythm + (emphasized ? 140 : 0);
    score += gain;
    completed++;
    pos++;
    previousOn = on;
    pending = null;
    heldKey = null;
    lastBeat = -1;
    const verdict = emphasized
      ? '강박이 울려요'
      : precise
        ? '박자까지 정확해요'
        : level > 0 && !first && error > 0.34
          ? '음을 맞혔어요'
          : '좋은 화답';
    v.say(verdict + ' · +' + number(gain), 'hit');
    writeRail();
    showHUD();
    if (pos >= answer.length) interlude(off);
  }
  function press(i, source, shortcut = false) {
    if (!v.active() || phase !== 'answer' || pending || ended) return;
    const t = v.now();
    if (t - lastInput < 0.105) return;
    lastInput = t;
    light(i, t, 0.28);
    if (i !== answer[pos]) {
      score = Math.max(0, score - 110);
      streak = 0;
      misses++;
      roundErrors++;
      v.say('다른 음이 울렸어요 · 같은 자리를 다시 연주해요. −110', 'miss');
      showHUD();
      return;
    }
    if (marked(pos) && !armed && !shortcut) {
      pending = { i, on: t, source };
      heldKey = source;
      litUntil[i] = t + 1.5;
      v.say('★ 종을 조금 더 길게 울리세요.');
      showHUD();
      return;
    }
    const strong = marked(pos) && (armed || shortcut);
    if (strong) armed = false;
    complete(t, t, strong);
  }
  function release(source) {
    if (!pending || pending.source !== source || !v.active()) return;
    const t = v.now(),
      held = pending;
    litUntil[held.i] = t + 0.12;
    complete(held.on, t, t - held.on >= 0.28);
  }
  for (let i = 0; i < 4; i++) {
    const b = v.button(
      '',
      (e) => {
        if (e.detail === 0 || performance.now() - touchAt[i] > 1000) {
          press(i, 'assist-' + i);
          release('assist-' + i);
        }
      },
      'ca-bell-key',
    );
    b.setAttribute('data-bell', i);
    b.setAttribute('aria-label', names[i] + ' 종 · 숫자 ' + (i + 1));
    b.innerHTML = bellIcon(i);
    b.append(v.element('strong', '', names[i]), v.element('small', '', String(i + 1)));
    pads.push(b);
    instrument.append(b);
    v.listen(b, 'pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      touchAt[i] = performance.now();
      b.setPointerCapture?.(e.pointerId);
      press(i, 'p' + e.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      v.listen(b, type, (e) => release('p' + e.pointerId));
  }
  v.listen(window, 'keydown', (e) => {
    if (!v.active() || !/^Digit[1-4]$/.test(e.code) || e.target?.closest?.('input,select,textarea'))
      return;
    e.preventDefault();
    if (!e.repeat) press(Number(e.code.slice(-1)) - 1, e.code, e.shiftKey);
  });
  v.listen(window, 'keyup', (e) => release(e.code));
  v.whenPaused(() => {
    if (pending) {
      litUntil[pending.i] = 0;
      pending = null;
      heldKey = null;
      showHUD();
    }
  });
  startListen(false);
  return v.run((t) => {
    for (let i = 0; i < 4; i++) pads[i].setAttribute('data-lit', String(t < litUntil[i]));
    if (phase === 'listen') {
      while (demoIndex < sequence.length && t >= nextCue) {
        const i = demoIndex,
          n = sequence[i],
          long = level === 3 && marked(i);
        light(n, t, long ? 0.58 : 0.36);
        v.say(i + 1 + '번째 · ' + names[n] + (long ? ' ★ 길게' : ''));
        nextCue += tempos[level] * beats[i];
        demoIndex++;
      }
      if (demoIndex === sequence.length && t >= nextCue + 0.14) {
        phase = 'answer';
        caption.textContent =
          level === 2 ? '마지막 음부터 거꾸로' : '내 차례 · ' + verses[level][0];
        v.say(verses[level][1]);
        writeRail();
        showHUD();
      }
    } else if (phase === 'answer') {
      if (pending && t - pending.on >= 0.36) {
        const p = pending;
        litUntil[p.i] = t + 0.22;
        complete(p.on, t, true);
        return;
      }
      if (previousOn !== null && level > 0) {
        const ratio = clamp((t - previousOn) / (tempos[level] * answerBeats[pos - 1]), 0, 1.33);
        marker.setAttribute('style', 'left:' + Math.round(ratio * 74) + '%');
        if (ratio >= 1 && lastBeat !== pos) {
          lastBeat = pos;
          v.note(620, 0.045, 'sine', 0.025);
        }
      } else marker.setAttribute('style', 'left:0%');
    }
  }, resultTime);
}

export const classicActionStations = { race, bells };
