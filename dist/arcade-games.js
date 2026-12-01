import { arcadeMastery } from './score-rules.js';
// The festival stations share a shell, with independent active clocks and original arcade scores.
export const ARCADE_GAMES = [
  {
    id: 'snowball',
    title: '눈덩이 명사수',
    category: '눈덩이 놀이',
    accent: '#91ccd9',
    ref: '누가복음 2:10',
    source: 'https://ebible.org/engwebp/LUK02.htm#V10',
    subtitle: '겨울 축제의 움직이는 표적 한가운데를 맞혀요.',
    description:
      '60초 동안 눈사람·펭귄·루돌프를 터치해요. 과녁 한가운데는 1.5배, 얼음 표적은 두 번! 산타는 지나가게 해 주세요.',
    story:
      '천사가 목자들에게 모든 백성에게 전할 큰 기쁨의 소식을 들려주었어요. 기쁜 성탄을 함께 즐기는 눈덩이 놀이예요.',
  },
  {
    id: 'tower',
    title: '선물탑 쌓기',
    category: '균형 놀이',
    accent: '#dca18f',
    ref: '마태복음 2:11',
    source: 'https://ebible.org/engwebp/MAT02.htm#V11',
    subtitle: '리본을 맞춰 선물탑을 오로라 위까지 쌓아요.',
    description:
      '75초 안에 상자가 겹치는 순간 눌러요. 어긋난 부분은 떨어지고, 퍼펙트 세 번마다 너비를 회복해요. 상자를 놓치면 지금까지 쌓은 탑이 완성돼요.',
    story:
      '예물함을 열어 아기 예수님께 귀한 선물을 드린 동방박사들을 떠올리며, 마을의 성탄 선물을 쌓아요.',
  },
  {
    id: 'preparation',
    title: '동방박사의 예물 준비',
    category: '예물 분류',
    accent: '#d4b579',
    ref: '마태복음 2:11',
    source: 'https://ebible.org/engwebp/MAT02.htm#V11',
    subtitle: '별빛 공방에서 황금·유향·몰약을 정성껏 준비해요.',
    description:
      '60초 동안 맨 앞 예물의 글자와 기호를 보고 같은 보관함을 눌러요. 파손된 포장은 다시 포장하고, 모래시계가 붙은 예물은 먼저 서둘러요.',
    story:
      '동방박사들이 아기 예수님께 드린 세 가지 예물은 황금과 유향과 몰약이에요. 예물을 준비하는 작은 공방을 상상하며 그 이름을 기억해요.',
  },
].map((g) => ({ ...g, image: 'art/game-' + g.id + '.svg', label: g.category }));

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
const packages = [
  { name: '황금', sign: '●', color: '#eac56e', dark: '#5d432a' },
  { name: '유향', sign: '★', color: '#96c6b0', dark: '#28564d' },
  { name: '몰약', sign: '◆', color: '#b1b9ed', dark: '#45466b' },
];
const targetKinds = {
  snow: { name: '눈사람', value: 100, r: 19 },
  penguin: { name: '펭귄', value: 150, r: 17 },
  deer: { name: '루돌프', value: 200, r: 19 },
  gold: { name: '황금 눈사람', value: 500, r: 14 },
  ice: { name: '얼음 눈사람', value: 250, r: 20 },
  santa: { name: '산타', value: -200, r: 21 },
};
const sphere =
  '<circle cy="1" r="15" fill="#d9e6e5"/><circle cx="-3" cy="-2" r="12.5" fill="#f7f4e8"/><circle cy="-15" r="10" fill="#eef0e6"/><circle cx="-4" cy="-17" r="1.4" fill="#444951"/><circle cx="4" cy="-17" r="1.4" fill="#444951"/><path d="m0-15 9 2-9 1Z" fill="#d58b57"/>';
const ring =
  '<circle cy="1" r="8.4" fill="#b46366" stroke="#fae7bd" stroke-width="1.5"/><circle cy="1" r="5" fill="#f5d6a8"/><circle cy="1" r="2.9" fill="#a35461"/>';
const atlas =
  '<defs>' +
  '<linearGradient id="aa-sky" x2=".25" y2="1"><stop stop-color="#193a52"/><stop offset=".65" stop-color="#526f83"/><stop offset="1" stop-color="#bd9e9b"/></linearGradient>' +
  '<linearGradient id="aa-wood" x2="0" y2="1"><stop stop-color="#b98d71"/><stop offset=".4" stop-color="#855d57"/><stop offset="1" stop-color="#58464e"/></linearGradient>' +
  '<linearGradient id="aa-warm" x2="1" y2="1"><stop stop-color="#344c58"/><stop offset=".57" stop-color="#677175"/><stop offset="1" stop-color="#9b7068"/></linearGradient>' +
  '<linearGradient id="aa-aurora" x2=".8" y2="1"><stop stop-color="#78d7af" stop-opacity=".1"/><stop offset=".5" stop-color="#89d5b9" stop-opacity=".78"/><stop offset="1" stop-color="#b9a1d4" stop-opacity=".08"/></linearGradient>' +
  '<radialGradient id="aa-light"><stop stop-color="#ffe4a1" stop-opacity=".76"/><stop offset="1" stop-color="#f0ba72" stop-opacity="0"/></radialGradient>' +
  '<g id="aa-star">' +
  star +
  '</g>' +
  '<g id="aa-pine"><path d="M-2 0v-7h5v7Z" fill="#715c61"/><path d="m-13-5 13-24 14 24Z" fill="#487371"/><path d="m-10-13 10-19 10 19-8-3-4 3-3-2Z" fill="#93b2ac"/><path d="m-7-21 7-15 7 15-5-2-4 3Z" fill="#d7dfd4"/></g>' +
  '<g id="aa-house"><path d="M-16 0v-20h32V0Z" fill="#a9897e"/><path d="m-22-17 20-18 23 19-6 2L-2-27l-15 14Z" fill="#e4dfd3"/><path d="M-16-20-2-32l13 11Z" fill="#8f6c70"/><path d="M-10-15h6v8h-6zm13 0h6v8H3Z" fill="#fbd18a"/><path d="M-1 0v-7q2-5 5 0v7Z" fill="#655661"/></g>' +
  '<g id="aa-lamp"><ellipse cy="-17" rx="18" ry="19" fill="url(#aa-light)"/><path d="M0 0v-13" stroke="#665253" stroke-width="2.5"/><path d="m-5-20 5-5 5 5-2 8h-6Z" fill="#c59b70"/><path d="M-3-19h6l-1 5h-4Z" fill="#ffe6a6"/></g>' +
  '<g id="aa-snow">' +
  sphere +
  '<path d="M-11-22 8-25l3 4-21 3Z" fill="#775e68"/><path d="M-7-23v-8l11-1 3 8Z" fill="#695968"/><path d="m-9-10 18-2 1 4-6 1 3 8-5 1-4-8-8 1Z" fill="#81a69c"/>' +
  ring +
  '</g>' +
  '<g id="aa-gold"><path d="m-16 3 3-18 14-11 12 14 3 14-15 12Z" fill="#e4ac53"/><circle cy="-13" r="10" fill="#f1ce77"/><path d="m-9-22-3-8 7 3 4-7 4 7 7-5-2 10Z" fill="#ffdf86" stroke="#d09f4f"/><path d="m-4-13 1-2m6 2 1-2" stroke="#67515a" stroke-width="2"/><path d="m0-12 7 1-7 2Z" fill="#c78151"/>' +
  ring +
  use('star', 13, -12, 0.48) +
  '</g>' +
  '<g id="aa-ice"><path d="m-19 4 5-18 10-6 17 8 7 15-9 11-20-1Z" fill="#99d1df"/><path d="m-15-12 11-9 16 8-9 4-14 5Z" fill="#d4edf0"/><path d="m-9-22 4-9 11-2 7 11-7 11-12-3Z" fill="#b9e1e7"/><path d="m-5-24 1-1m7 0 1-1" stroke="#416271" stroke-width="2"/><path d="m0-21 8 2-7 1Z" fill="#d59b75"/>' +
  ring +
  '</g>' +
  '<g id="aa-penguin"><path d="M-11-13q-1-10 9-12 12-2 15 14l4 17-6-3q-2 10-13 10-11-1-12-10l-5 3Z" fill="#42596a"/><ellipse cy="0" rx="10" ry="13" fill="#e7e5d8"/><path d="m-4-14 8 0-4 4Z" fill="#e8ac65"/><circle cx="-5" cy="-16" r="1.5" fill="#f9edd0"/><circle cx="5" cy="-16" r="1.5" fill="#f9edd0"/><path d="m-12 11 9-1 2 4-11 1m15-5 8 1 1 3-10-1Z" fill="#cf9866"/><path d="m-11-8 21-2 1 4-22 2Z" fill="#c97a73"/>' +
  ring +
  '</g>' +
  '<g id="aa-deer"><path d="m-9-18-8-7 4 13m21-8 10-5-6 13Z" fill="#b78468"/><path d="m-8-20-1-10-5-5m4 8 5-6m11 11 3-10 4-4m-3 8 6-3" fill="none" stroke="#ddbd8c" stroke-linecap="round" stroke-width="3"/><ellipse cy="0" rx="14" ry="16" fill="#c99d76"/><ellipse cy="-13" rx="13" ry="11" fill="#d2a67e"/><circle cx="-5" cy="-16" r="1.4" fill="#57464c"/><circle cx="5" cy="-16" r="1.4" fill="#57464c"/><circle cy="-10" r="4.3" fill="#bd5b61"/>' +
  ring +
  '</g>' +
  '<g id="aa-santa"><path d="M-16 15q-2-16 6-24h17q9 6 10 23Z" fill="#bf6868"/><path d="M-16 8h33v7h-32Z" fill="#e4ddce"/><circle cy="-13" r="12" fill="#e7b398"/><path d="M-12-13q1 7 7 5l4-2 5 2 8-5q1 15-14 18-10-7-10-18Z" fill="#f2e9d9"/><path d="m-13-22 9-11q11-4 18 9l4 4-8-1-1-3-20 5Z" fill="#c66766"/><path d="m-11-19 20-4 2 4-21 4Z" fill="#f1e6cf"/><circle cx="17" cy="-19" r="3" fill="#f1e6cf"/><path d="M-5-15h1m8-1h1" stroke="#554951" stroke-width="2"/></g>' +
  '<g id="aa-gear"><path d="m-3-12 6 0 1 3 4 2 3-1 3 5-3 3v3l2 3-4 4-4-1-4 1-2 3-5-2v-3l-4-3-3 1-2-5 3-3 1-4-1-3 5-3 3 1Z" fill="#bd9e78"/><circle r="5.3" fill="#605b61"/></g>' +
  '</defs>';

function sky() {
  let out =
    '<rect width="360" height="320" fill="url(#aa-sky)"/><path d="M0 112 43 78 75 92 126 57 167 84 223 48 271 78 317 55 360 74v85H0Z" fill="#546a7a"/><path d="m193 68 30-20 27 17-18-5-7 4-8-3Z" fill="#acb6b8"/><circle cx="294" cy="38" r="17" fill="#eee0b2"/>';
  for (let i = 0; i < 39; i++)
    out += use('star', (i * 91 + 11) % 359, 7 + ((i * 41) % 78), i % 7 ? 0.13 : 0.35);
  for (let i = 0; i < 24; i++)
    out += use('pine', i * 17 - 9, 124 + ((i * 13) % 19), 0.74 + (i % 4) * 0.14);
  return out;
}
function winterRange() {
  let out = sky() + '<path d="M0 137q90-25 176-4 91 18 184-7v180H0Z" fill="#b7c9cd"/>';
  for (const [x, y, size] of [
    [22, 123, 0.6],
    [59, 127, 0.66],
    [246, 120, 0.65],
    [337, 131, 0.84],
  ])
    out += use('house', x, y, size);
  for (const y of [119, 178, 240])
    out +=
      '<path d="M0 ' +
      (y + 14) +
      'q39-3 76 0t82 0 84 0 118 0v8H0Z" fill="#e1e7de"/><path d="M0 ' +
      (y + 20) +
      'h360v17H0Z" fill="url(#aa-wood)"/><path d="M0 ' +
      (y + 24) +
      'h360" stroke="#d6ab86" stroke-width="1.5"/>';
  out +=
    '<path d="M0 0h360v23q-14 8-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0-15 9-30 0Z" fill="#e2c5a0"/>';
  for (let x = 0; x < 360; x += 60)
    out += '<path d="m' + x + ' 0 30 0v23q-15 9-30 0Z" fill="#bb7473"/>';
  out +=
    '<path d="M-2 29q79 36 181 3 87 30 183-5" fill="none" stroke="#5f625e" stroke-width="1.6"/>';
  for (let i = 0; i < 12; i++) {
    const x = 11 + i * 30,
      y = i < 6 ? 33 + Math.sin((i + 0.3) * 0.57) * 12 : 31 + Math.sin((i - 5.5) * 0.55) * 14;
    out +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="6" fill="url(#aa-light)"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="1.8" fill="#ffe3a1"/>';
  }
  return (
    out +
    '<g transform="translate(180 266)"><ellipse cy="-2" rx="21" ry="9" fill="#8d685b"/><circle cx="-11" cy="-8" r="6" fill="#e6eddf"/><circle cx="9" cy="-9" r="7" fill="#f2f0e4"/><circle cy="-13" r="6.5" fill="#f9f4e7"/><path d="m-22-4 44-1-4 13h-36Z" fill="#a87561"/><path d="M-21-3h42" stroke="#deaf82" stroke-width="3"/></g>'
  );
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
    '<path d="M0 177q76-38 172-6 75 23 188-20v169H0Z" fill="' +
    (zone >= 2 ? '#718398' : '#91aaaa') +
    '"/><path d="M0 211q105-38 208-5 81 24 152 7v107H0Z" fill="' +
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
  return out + use('lamp', 25, 240, 0.9) + use('lamp', 330, 235, 1.1);
}
function workshop() {
  let out =
    '<rect width="360" height="235" fill="url(#aa-warm)"/><path d="M0 25 51 0h13L0 34Zm360 13L293 0h-16l83 48Z" fill="#574e55"/><path d="M0 18h360m-360 2h360" stroke="#ab9080" stroke-width="3"/><path d="M0 147h360v88H0Z" fill="#7e655a"/>';
  for (let i = 0; i < 4; i++) {
    const x = 13 + i * 96;
    out +=
      '<path d="M' +
      x +
      ' 145V74a27 27 0 0 1 54 0v71Z" fill="#465363" stroke="#b19a80" stroke-width="4"/><path d="M' +
      (x + 27) +
      ' 49v93m-26-43h52" stroke="#a98b75" stroke-width="2"/>' +
      use('star', x + 17, 78, 0.43);
  }
  out +=
    '<path d="M10 29v49q13 10 16-1V34" fill="none" stroke="#baa486" stroke-width="5"/><path d="M305 133v-31l18-11V52h25" fill="none" stroke="#b49a7c" stroke-width="6"/><path d="M17 132h322" stroke="#b09a7e" stroke-width="7"/>';
  for (const [x, y] of [
    [31, 123],
    [322, 117],
  ])
    out +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><g class="arc-gear">' +
      use('gear', 0, 0, 1.1) +
      '</g></g>';
  return (
    out +
    '<g class="arc-steam" fill="none" stroke="#e3d7bb" stroke-width="2.3" opacity=".55" stroke-linecap="round"><path d="M321 77q-7-7-2-14t-2-14"/><path d="M328 79q5-7 0-12t1-11"/></g><rect x="5" y="174" width="350" height="29" rx="14" fill="#493d44" stroke="#c3a483" stroke-width="3"/><rect x="13" y="180" width="334" height="13" rx="6.5" fill="#77736f"/><path class="arc-belt" d="M15 186h329" stroke="#b4ab91" stroke-width="7" stroke-dasharray="4 12"/><path d="M59 204v28m240-28v28" stroke="#604e4f" stroke-width="9"/>'
  );
}

function randomSource(seed) {
  let state = (Number(seed) || 317) >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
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
  const random = randomSource(ctx.seed);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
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
    if (!paused && !document.hidden) clock += (now - stamp) / 1000;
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
    if (document.hidden) pause();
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
  function burst(x, y, label, color, large = false) {
    if (reduced) return;
    const root = svg('g', { transform: 'translate(' + x + ' ' + y + ')', class: 'arc-burst' });
    for (let i = 0; i < (large ? 12 : 6); i++) {
      const angle = i * 2.39996,
        dist = ((i % 3) + 2) * (large ? 8 : 5);
      const p = svg(
        i % 3 ? 'circle' : 'path',
        i % 3
          ? { r: i % 2 ? 2 : 3, fill: color }
          : { d: 'm0-4 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z', fill: color },
      );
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
  function local(event) {
    const matrix = screen.getScreenCTM?.();
    if (matrix && typeof DOMPoint !== 'undefined')
      return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const rect = screen.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 360,
      y: ((event.clientY - rect.top) / rect.height) * height,
    };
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
    random,
    reduced,
    time,
    tone,
    beat,
    hud,
    listen,
    setLine,
    putEffect,
    burst,
    local,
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

const snowBags = [
  ['snow', 'snow', 'snow'],
  ['penguin', 'snow', 'ice', 'snow', 'penguin'],
  ['deer', 'snow', 'gold', 'penguin', 'ice', 'santa'],
  ['gold', 'deer', 'ice', 'penguin', 'santa', 'gold', 'snow', 'deer'],
];
const snowIntervals = [1.34, 0.99, 0.73, 0.53];
const comboMultiplier = (n) => (n >= 30 ? 2.5 : n >= 20 ? 2 : n >= 10 ? 1.5 : n >= 5 ? 1.25 : 1);
function touchButton(view, label, action, style) {
  let down = -Infinity;
  const button = view.button(
    label,
    (e) => {
      if (e?.detail === 0 || performance.now() - down > 1000) action();
    },
    style,
  );
  view.listen(button, 'pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    down = performance.now();
    action();
  });
  return button;
}
function snowball(ctx) {
  const v = stationView(ctx, 'snowball', 264, winterRange(), 60);
  const schedule = [];
  for (let phase = 0; phase < 4; phase++)
    for (
      let n = 0, at = phase * 15 + 0.05;
      at < (phase + 1) * 15;
      at = phase * 15 + 0.05 + ++n * snowIntervals[phase]
    ) {
      schedule.push({
        at,
        phase,
        type: snowBags[phase][n % snowBags[phase].length],
        serial: schedule.length,
        lane: Math.floor(v.random() * 5),
        row: (n + phase) % 3,
        side: v.random() < 0.5 ? -1 : 1,
        offset: v.random() * Math.PI,
      });
    }
  const targets = [],
    held = new Set();
  let index = 0,
    lastFire = -1,
    points = 0,
    combo = 0,
    best = 0,
    shots = 0,
    hits = 0,
    centers = 0,
    phase = -1,
    prevTime = 0;
  const cursor = { x: 180, y: 172 };
  const cross = svg('path', {
    d: 'M-13 0h7m12 0h7M0-13v7m0 12v7',
    fill: 'none',
    stroke: '#ffe5a2',
    'stroke-width': 2,
    visibility: 'hidden',
  });
  v.effects.append(cross);
  const instructions = v.element(
    'span',
    'arc-instruction',
    '화면 터치 · 방향키로 조준하고 Space로 던지기',
  );
  v.controls.append(instructions);
  function place(p, t) {
    const age = t - p.at,
      period = age / p.life;
    let x = 43 + p.lane * 68;
    if (p.type === 'penguin')
      x = clamp(x + Math.sin(age * (p.phase === 3 ? 5.1 : 3.8) + p.offset) * 38, 24, 336);
    if (p.type === 'deer') x = p.side < 0 ? 337 - period * 315 : 23 + period * 315;
    const y =
      [110, 170, 232][p.row] -
      Math.sin(Math.max(0, age) * 7) * (p.type === 'deer' && !v.reduced ? 2 : 0);
    return { x, y };
  }
  function remove(p) {
    p.node.remove();
    const i = targets.indexOf(p);
    if (i >= 0) targets.splice(i, 1);
  }
  function refresh(t) {
    for (const p of targets.slice()) if (t - p.at >= p.life) remove(p);
    while (index < schedule.length && schedule[index].at <= t) {
      const p = schedule[index++];
      p.life =
        (p.type === 'gold'
          ? 1.26
          : p.type === 'deer'
            ? 2.25
            : p.type === 'santa'
              ? 2.1
              : p.type === 'ice'
                ? 3.0
                : 2.55) * (p.phase === 3 ? 0.87 : 1);
      if (t - p.at >= p.life) continue;
      if (targets.length >= 5) remove(targets[0]);
      p.node = svg('g', { 'data-target': p.type, 'data-serial': p.serial });
      const shape = svg('g', { class: 'arc-pop' }),
        scale = targetKinds[p.type].r / 16;
      shape.innerHTML =
        '<ellipse cy="18" rx="14" ry="3" fill="#4e5365" opacity=".26"/>' + use(p.type, 0, 0, scale);
      p.node.append(shape);
      v.world.append(p.node);
      targets.push(p);
    }
    for (const p of targets) {
      const pos = place(p, t);
      p.x = pos.x;
      p.y = pos.y;
      p.node.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')');
    }
  }
  function shoot(x, y) {
    if (!v.active) return;
    const t = v.time();
    if (t >= 60 || t - lastFire < 0.22 - 1e-7) return;
    lastFire = t;
    shots++;
    // Judge the visible poses at pointer-down. The arcing projectile never delays the hit.
    let hit,
      quality = Infinity;
    for (const p of targets) {
      if (t - p.at >= p.life) continue;
      const r = targetKinds[p.type].r;
      const d = Math.hypot((x - p.x) / (r + 4), (y - (p.y - r * 0.35)) / (r * 1.44));
      if (d < 1 && d < quality) {
        hit = p;
        quality = d;
      }
    }
    if (!v.reduced) {
      const arc = 'M180 265Q' + (180 + x) / 2 + ' ' + (y - 44) + ' ' + x + ' ' + y;
      const trace = svg('path', {
        d: arc,
        fill: 'none',
        stroke: '#fff5d7',
        'stroke-width': 2.5,
        'stroke-linecap': 'round',
        pathLength: 1,
        class: 'arc-flight',
      });
      v.putEffect(trace, 260);
      const ball = svg('circle', {
        r: 4.2,
        fill: '#fffaf1',
        stroke: '#b9cdd1',
        'stroke-width': 1,
        class: 'arc-flying-snowball',
        style: 'offset-path:path("' + arc + '");',
      });
      v.putEffect(ball, 220);
    }
    if (!hit || hit.type === 'santa') {
      const delta = hit ? -200 : -25;
      points += delta;
      combo = 0;
      if (hit) remove(hit);
      v.setLine(hit ? '산타가 손을 흔들어요 · −200' : '눈밭에 퐁 · −25', 'miss');
      v.tone(165, 0.13, 'triangle');
      v.burst(x, y, String(delta), '#f8b6a3');
    } else {
      hits++;
      combo++;
      best = Math.max(best, combo);
      const center =
        Math.hypot(x - hit.x, y - (hit.y + targetKinds[hit.type].r / 16)) <=
        targetKinds[hit.type].r * 0.47;
      if (center) centers++;
      if (hit.type === 'ice' && !hit.cracked) {
        hit.cracked = true;
        hit.node.append(
          svg('path', {
            d: 'm-4-21 4 9-5 7 7 3-5 12m-2-14-7-2',
            fill: 'none',
            stroke: '#477f97',
            'stroke-width': 2.4,
          }),
        );
        v.setLine('얼음에 금이 갔어요 · 한 번 더!');
        v.burst(hit.x, hit.y, '', '#b9ebed');
      } else {
        const gain = Math.round(
          targetKinds[hit.type].value * comboMultiplier(combo) * (center ? 1.5 : 1),
        );
        points += gain;
        const gold = hit.type === 'gold';
        v.setLine(
          (center ? '중앙 명중! ' : '명중! ') + targetKinds[hit.type].name + ' +' + nice(gain),
          gold ? 'gold' : 'hit',
        );
        if (!v.reduced) {
          const drop = svg('g', { transform: 'translate(' + hit.x + ' ' + hit.y + ')' });
          drop.innerHTML =
            '<g class="arc-knock">' + use(hit.type, 0, 0, targetKinds[hit.type].r / 16) + '</g>';
          v.putEffect(drop, 220);
        }
        remove(hit);
        v.burst(x, y, '+' + gain, gold ? '#ffe394' : '#fff4d9', gold);
      }
      v.tone(420 * Math.pow(1.055, Math.min(18, combo)), 0.12, 'sine');
    }
    v.hud(points, combo + '콤보 · ×' + comboMultiplier(combo), t);
  }
  v.listen(v.screen, 'pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    const p = v.local(e);
    shoot(p.x, p.y);
  });
  v.listen(window, 'keydown', (e) => {
    if (
      !v.active ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) ||
      e.target?.closest?.('button,input,summary')
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === 'Space') shoot(cursor.x, cursor.y);
    else cross.setAttribute('visibility', 'visible');
  });
  v.listen(window, 'keyup', (e) => held.delete(e.code));
  v.listen(window, 'blur', () => held.clear());
  return v.run((t) => {
    const delta = Math.min(0.2, t - prevTime);
    prevTime = t;
    refresh(t);
    const speed = 178;
    cursor.x = clamp(
      cursor.x + (Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))) * speed * delta,
      5,
      355,
    );
    cursor.y = clamp(
      cursor.y + (Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'))) * speed * delta,
      35,
      253,
    );
    cross.setAttribute('transform', 'translate(' + cursor.x + ' ' + cursor.y + ')');
    const nextPhase = Math.min(3, Math.floor(t / 15));
    if (phase !== nextPhase) {
      phase = nextPhase;
      v.setLine(
        [
          '첫 눈사람의 빨간 과녁을 노려요.',
          '펭귄과 얼음 표적이 찾아왔어요.',
          '황금 눈사람 등장! 산타는 지나가게 해요.',
          '마지막 구간 · 황금 표적을 놓치지 마세요.',
        ][phase],
      );
      ctx.progress?.('겨울 사격장', phase + 1, 4);
    }
    v.hud(points, combo + '콤보 · ×' + comboMultiplier(combo), t);
    v.beat(t, t >= 55);
    if (t >= 60)
      v.finish(
        points,
        '마을 사격장의 불이 반짝여요',
        [
          ['최고 콤보', best + '회'],
          ['명중률', (shots ? Math.round((hits / shots) * 100) : 0) + '%'],
          ['중앙 명중', centers + '회'],
        ],
        { bestCombo: best, hits, shots, centerHits: centers },
        60,
      );
  });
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
  const base = svg('g', { transform: 'translate(116 252)' });
  base.innerHTML = ribbonBox(baseWidth, 14, 1);
  towerGroup.append(base, guide, moving);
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
  const themes = ['크리스마스 마을', '눈 덮인 전나무 숲', '오로라 하늘', '산타의 밤하늘'];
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
    const nextZone = Math.min(3, Math.floor(n / 10));
    if (nextZone !== zone) {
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
    const scroll = Math.max(0, (n - 7) * floorHeight);
    towerGroup.setAttribute('transform', 'translate(0 ' + scroll + ')');
    v.hud(points, n + 1 + '층 도전 · ' + streak + '연속', t);
  }
  function closeTower(t, missed) {
    if (ending !== null) return;
    ending = t;
    zoomAt = performance.now();
    v.freeze(t);
    moving.setAttribute('visibility', 'hidden');
    guide.setAttribute('visibility', 'hidden');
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
    if (!v.active || ending !== null) return;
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
    const perfect = Math.abs(drift) <= clamp(width * 0.072, 2.5, 7);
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
    points += gain;
    previous = { x: nextX, w: nextW };
    const row = svg('g', {
      transform: 'translate(' + nextX.toFixed(2) + ' ' + lower(n) + ')',
      'data-floor-box': n,
    });
    row.innerHTML = '<g class="arc-land">' + ribbonBox(nextW, 14, n) + '</g>';
    towerGroup.append(row);
    towerGroup.append(guide, moving);
    const bonus = perfect && streak % 3 === 0 && old.w < baseWidth ? ' · 너비 회복' : '';
    v.setLine(
      perfect
        ? 'PERFECT · ' + streak + '연속 +' + gain + bonus
        : '착지 +100 · 너비 ' + Math.round((nextW / baseWidth) * 100) + '%',
      perfect ? 'gold' : 'hit',
    );
    v.tone(
      (perfect ? 440 : 247) * Math.pow(1.09, Math.min(streak, 12)),
      perfect ? 0.15 : 0.09,
      perfect ? 'sine' : 'triangle',
    );
    v.burst(
      nextX + nextW / 2,
      lower(n) + Math.max(0, (n - 7) * floorHeight),
      perfect ? 'PERFECT' : '+' + gain,
      streak && streak % 10 === 0 ? '#ffe5a3' : '#f8e7d2',
      streak > 0 && streak % 10 === 0,
    );
    ctx.progress?.(themes[Math.min(3, Math.floor(n / 10))], n, (Math.floor(n / 10) + 1) * 10);
    setNext(t);
    draw(t);
  }
  const button = touchButton(v, '선물 내려놓기', drop, 'ctg-action arc-drop');
  v.controls.append(button);
  v.listen(v.screen, 'pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    drop();
  });
  v.listen(window, 'keydown', (e) => {
    if (
      e.code !== 'Space' ||
      e.target?.closest?.('input,summary') ||
      (e.target?.closest?.('button') && e.target !== button)
    )
      return;
    e.preventDefault();
    if (!e.repeat) drop();
  });
  setNext(0);
  v.setLine('리본 중앙이 겹치는 순간, 화면이나 Space를 누르세요.');
  ctx.progress?.(themes[0], 0, 10);
  return v.run((t) => {
    if (ending !== null) {
      if (performance.now() - zoomAt >= (v.reduced ? 180 : 900))
        v.finish(
          points,
          n + '층 성탄 선물탑을 쌓았어요',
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
}

const factoryIntervals = [1.5, 1.2, 0.95, 0.75];
const factoryBags = [
  ['normal', 'normal', 'normal'],
  ['normal', 'special', 'large', 'normal', 'normal'],
  ['urgent', 'large', 'repair', 'normal', 'special', 'normal'],
  ['special', 'repair', 'urgent', 'normal', 'large', 'urgent', 'repair', 'normal'],
];
const giftValues = { normal: 100, special: 300, urgent: 200, repair: 150, large: 100 };
const giftNames = {
  normal: '예물',
  special: '별 봉인',
  urgent: '긴급',
  repair: '재포장',
  large: '큰 상자',
};
function parcel(p, mini = false) {
  const box = packages[p.label],
    w = p.kind === 'large' ? 61 : 51,
    h = mini ? 27 : 40,
    palette = giftColors[p.wrap % giftColors.length];
  let art = ribbonBox(w, h, p.wrap);
  if (p.kind === 'repair')
    art +=
      '<path d="m' +
      (w - 8) +
      '-3-5 9 4 6-8 9m-23 1 9 4 5-5" stroke="#634b48" stroke-width="2.8" fill="none"/>';
  const y = mini ? 5 : 9,
    font = mini ? 8 : 10;
  art +=
    '<rect x="4" y="' +
    y +
    '" width="' +
    (w - 8) +
    '" height="' +
    (mini ? 14 : 21) +
    '" rx="3" fill="' +
    box.color +
    '" stroke="' +
    palette[2] +
    '" stroke-width="1"/><text x="' +
    w / 2 +
    '" y="' +
    (y + (mini ? 10 : 14)) +
    '" text-anchor="middle" font-size="' +
    font +
    '" font-weight="800" fill="' +
    box.dark +
    '">' +
    box.sign +
    ' ' +
    box.name +
    '</text>';
  if (p.kind !== 'normal') {
    const tag =
      p.kind === 'urgent' ? '⌛' : p.kind === 'repair' ? '↺' : p.kind === 'special' ? '✦' : '▣';
    art +=
      '<circle cx="' +
      (w - 3) +
      '" cy="0" r="' +
      (mini ? 6 : 8) +
      '" fill="' +
      (p.kind === 'repair' ? '#e8bc9b' : p.kind === 'urgent' ? '#e7a7a2' : '#ead291') +
      '"/><text x="' +
      (w - 3) +
      '" y="3" text-anchor="middle" fill="#59434d" font-size="' +
      (mini ? 8 : 10) +
      '" font-weight="800">' +
      tag +
      '</text>';
  }
  return art;
}
function preparation(ctx) {
  const v = stationView(ctx, 'preparation', 219, workshop(), 60);
  const shipping = [];
  for (let phase = 0; phase < 4; phase++) {
    const interval = factoryIntervals[phase];
    for (
      let i = 0, at = phase * 15;
      at < (phase + 1) * 15 - 0.02;
      at = phase * 15 + ++i * interval
    ) {
      const bag = factoryBags[phase],
        kind = bag[i % bag.length],
        label = Math.floor(v.random() * 3);
      shipping.push({
        id: shipping.length,
        at,
        phase,
        kind,
        label,
        wrap: Math.floor(v.random() * giftColors.length),
        due: at + interval * (kind === 'urgent' ? 0.59 : 0.94),
      });
    }
  }
  const activeLabel = v.element('div', 'arc-front-label'),
    caption = v.element('div', 'arc-belt-caption', '다음 예물');
  const progress = v.element('div', 'arc-deadline');
  progress.setAttribute('aria-hidden', 'true');
  const fill = v.element('i');
  progress.append(fill);
  if (v.panel.insertBefore) v.panel.insertBefore(activeLabel, v.line);
  else v.panel.append(activeLabel);
  activeLabel.append(caption, progress);
  const forecast = v.element('div', 'arc-forecast');
  if (v.panel.insertBefore) v.panel.insertBefore(forecast, v.line);
  else v.panel.append(forecast);
  const belt = svg('g'),
    rack = svg('g');
  v.world.append(belt, rack);
  let index = 0,
    score = 0,
    combo = 0,
    best = 0,
    sorted = 0,
    missed = 0,
    errors = 0,
    lastAction = -1,
    lastReady = -1,
    lastPhase = -1,
    prevSlot = '';
  const options = [];
  const keys = ['A / ←', 'S / ↓', 'D / →', 'Space'];
  const held = new Set();
  function mark(button, state) {
    button.setAttribute('data-flash', state);
  }
  for (let i = 0; i < 4; i++) {
    const p = packages[i];
    const button = touchButton(v, '', () => handle(i), 'arc-sort');
    button.setAttribute('aria-label', p ? p.name + ' 보관함' : '파손 포장 다시 포장');
    button.setAttribute('data-sort', i);
    button.append(
      v.element('strong', '', p ? p.sign + ' ' + p.name : '↺ 재포장'),
      v.element('span', '', keys[i]),
    );
    options.push(button);
    v.controls.append(button);
  }
  const keyIndex = {
    KeyA: 0,
    ArrowLeft: 0,
    KeyS: 1,
    ArrowDown: 1,
    KeyD: 2,
    ArrowRight: 2,
    Space: 3,
  };
  v.listen(window, 'keydown', (e) => {
    if (
      !(e.code in keyIndex) ||
      !v.active ||
      e.target?.closest?.('input,textarea,summary') ||
      (e.target?.closest?.('button') && e.code === 'Space' && !options.includes(e.target))
    )
      return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    held.add(e.code);
    handle(keyIndex[e.code]);
  });
  v.listen(window, 'keyup', (e) => held.delete(e.code));
  v.listen(window, 'blur', () => held.clear());
  function markFront(t) {
    let p = shipping[index];
    while (p && t >= p.due) {
      score = Math.max(0, score - 25);
      missed++;
      combo = 0;
      index++;
      v.setLine('예물이 지나갔어요 · −25', 'miss');
      p = shipping[index];
    }
    return p;
  }
  function draw(t) {
    const p = markFront(t),
      ready = p && p.at <= t;
    const key = p?.id + ':' + Boolean(ready);
    if (prevSlot !== key) {
      prevSlot = key;
      let markup = '';
      const upcoming = shipping.slice(index + (ready ? 1 : 0), index + (ready ? 4 : 3));
      upcoming.forEach((next, i) => {
        const x = 142 + i * 69;
        markup +=
          '<g transform="translate(' + x + ' 150) scale(.78)">' + parcel(next, true) + '</g>';
      });
      rack.innerHTML = markup;
      forecast.replaceChildren();
      if (upcoming.length) {
        forecast.append(v.element('span', 'arc-next-title', '다음'));
        for (const next of upcoming) {
          const item = packages[next.label],
            tag = next.kind === 'repair' ? '↺ 재포장' : item.sign + ' ' + item.name;
          const chip = v.element(
            'span',
            'arc-next-chip',
            tag + (next.kind === 'urgent' ? ' ⌛' : ''),
          );
          chip.setAttribute('data-label', next.kind === 'repair' ? 'repair' : next.label);
          forecast.append(chip);
        }
      }
      belt.innerHTML = ready ? '<g class="arc-arrive">' + parcel(p) + '</g>' : '';
      belt.setAttribute('data-active', ready ? p.id : '');
      belt.setAttribute('data-kind', ready ? p.kind : '');
      belt.setAttribute('data-label', ready ? p.label : '');
      if (ready) {
        caption.textContent =
          '처리할 예물 · ' +
          (p.kind === 'repair'
            ? '파손 포장 → 재포장'
            : packages[p.label].sign +
              ' ' +
              packages[p.label].name +
              (p.kind === 'normal' ? '' : ' · ' + giftNames[p.kind]));
      } else caption.textContent = p ? '다음 예물이 오고 있어요' : '마지막 배송을 마쳤어요';
    }
    if (p && ready) {
      const portion = clamp((t - p.at) / (p.due - p.at), 0, 1);
      belt.setAttribute(
        'transform',
        'translate(' +
          (62 - portion * 14).toFixed(1) +
          ' ' +
          (119 + Math.sin(portion * 4) * 1.4).toFixed(1) +
          ') scale(1.4)',
      );
      fill.setAttribute('style', 'width:' + Math.round((1 - portion) * 100) + '%');
      fill.setAttribute('data-urgent', String(p.kind === 'urgent'));
    } else fill.setAttribute('style', 'width:0%');
    if (t - lastAction > 0.23 && lastReady !== -1) {
      options.forEach((b) => mark(b, ''));
      lastReady = -1;
    }
    const phase = Math.min(3, Math.floor(t / 15));
    if (lastPhase !== phase) {
      lastPhase = phase;
      ctx.progress?.('예물 포장 공방', phase + 1, 4);
      v.panel.setAttribute('data-rush', String(phase === 3));
    }
    v.hud(score, combo + '연속 · ' + sorted + '개', t);
  }
  function handle(direction) {
    if (!v.active) return;
    const t = v.time();
    if (t >= 60 || t - lastAction < 0.115) return;
    const p = markFront(t);
    if (!p || p.at > t) return;
    const correct = direction === (p.kind === 'repair' ? 3 : p.label);
    lastAction = t;
    lastReady = p.id;
    index++;
    if (correct) {
      const gain = giftValues[p.kind] + Math.min(combo * 10, 50);
      score += gain;
      combo++;
      best = Math.max(best, combo);
      sorted++;
      v.setLine(
        (p.kind === 'repair' ? '새 포장 완성' : packages[p.label].name + ' 보관 완료') +
          ' +' +
          gain,
        'hit',
      );
      v.tone(410 * Math.pow(1.065, Math.min(combo, 12)), 0.105, 'sine');
      mark(options[direction], 'yes');
      if (!v.reduced) {
        const flight = svg('g', { transform: 'translate(63 135)' });
        const dest = direction === 3 ? 205 : [32, 135, 236][direction];
        flight.innerHTML =
          '<g class="arc-deliver" style="--dx:' + (dest - 63) + 'px">' + parcel(p, true) + '</g>';
        v.putEffect(flight, 410);
      }
      v.burst(
        76,
        136,
        '+' + gain,
        p.kind === 'special' ? '#ffe18d' : '#e8e4c4',
        p.kind === 'special',
      );
    } else {
      score = Math.max(0, score - 50);
      combo = 0;
      errors++;
      v.setLine(
        (p.kind === 'repair'
          ? '파손된 포장은 ↺ 재포장'
          : '라벨은 ' + packages[p.label].sign + ' ' + packages[p.label].name) + ' · −50',
        'miss',
      );
      mark(options[direction], 'no');
      v.tone(175, 0.12, 'triangle');
      v.burst(75, 135, '−50', '#efb3a4');
    }
    draw(t);
  }
  v.setLine('맨 앞 예물의 라벨을 보고 같은 보관함을 눌러요.');
  return v.run((t) => {
    draw(t);
    v.beat(t, t >= 45);
    if (t >= 60)
      v.finish(
        score,
        '세 예물의 포장을 마쳤어요',
        [
          ['정확한 처리', sorted + '개'],
          ['최고 연속', best + '회'],
          ['오분류 / 미처리', errors + ' / ' + missed],
        ],
        { sorted, bestCombo: best, errors, missed },
        60,
      );
  });
}

export const arcadeStations = { snowball, tower, preparation };
