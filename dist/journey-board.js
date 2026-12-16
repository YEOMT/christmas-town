import { drawAvatar } from './avatar.js';
import { landscape } from './journey-art.js';
import { paintDice } from './journey-art-dice.js';
import { grad, glow, ellipse as oval, polygon, rect, text, star, line } from './party-paint.js';
import { rewardKind } from './journey-tiles.js';
export { rewardKind } from './journey-tiles.js';

// One continuous clockwise road. All eras use these same landmarks.
export const circuit = [
  [50, 87],
  [37, 90],
  [25, 86],
  [14, 78],
  [8, 66],
  [8, 52],
  [14, 40],
  [24, 32],
  [34, 26],
  [44, 28],
  [54, 25],
  [65, 27],
  [76, 31],
  [86, 39],
  [92, 51],
  [92, 64],
  [86, 76],
  [78, 84],
  [68, 88],
  [62, 76],
];
const colors = {
  shortcut: '#5a3a99',
  start: '#295472',
  star: '#127c83',
  gold: '#bf6219',
  gift: '#b32f57',
  minus5: '#bb3f49',
  minus10: '#932c58',
  steal: '#75449c',
  shield: '#3a70c2',
  gamble: '#603e88',
  express: '#197991',
  share: '#258468',
};
function gateway(g, x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  glow(g, 0, -31, 84, '#ffcd80bb', '#ffc04400');
  const brass = grad(g, -40, 0, 40, 0, ['#a84d20', '#ffd973', '#fff7cb', '#df8734']);
  for (const side of [-1, 1]) {
    const u = side * 40;
    rect(g, u - 6, -61, 12, 68, 3, '#733540', '#ffd273', 2);
    rect(g, u - 4, -61, 5, 63, 1, '#ea9150');
    for (const top of [-58, -43, -10, 0]) rect(g, u - 9, top, 18, 6, 2, brass);
    oval(g, u, -67, 6, 9, '#fff4af');
    glow(g, u, -67, 17, '#ffe8a8', '#ffd27400');
  }
  g.beginPath();
  g.moveTo(-40, -52);
  g.quadraticCurveTo(0, -99, 40, -52);
  g.lineWidth = 10;
  g.strokeStyle = '#743041';
  g.stroke();
  g.strokeStyle = '#ffdd82';
  g.lineWidth = 6;
  g.stroke();
  star(g, 0, -82, 13, '#fff1a2');
  const gw = Math.max(39, 19 / k);
  rect(g, -gw, -73, gw * 2, 26, 8, '#8d273d', '#ffe28b', 2.6);
  text(g, 'START', 0, -60, Math.max(17, 10 / k), '#fff8df');
  for (let i = -4; i < 4; i++)
    for (let j = 0; j < 2; j++)
      rect(g, i * 8, 17 + j * 6, 8, 6, 0, (i + j) % 2 ? '#fffaf2' : '#252940');
  for (const x of [-55, -65])
    polygon(
      g,
      [
        [x, 2],
        [x + 7, -5],
        [x + 7, 0],
        [x + 14, 0],
        [x + 14, 5],
        [x + 7, 5],
        [x + 7, 10],
      ],
      '#fff5ab',
      '#814526',
      1,
    );
  g.restore();
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, t) => a + (b - a) * t;
const tau = 2 * Math.PI;
function gem(g, kind) {
  if (kind === 'shortcut') {
    g.save();
    g.strokeStyle = '#fff1cf';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 8, 10, Math.PI, Math.PI * 2);
    g.stroke();
    g.restore();
    star(g, 0, -7, 7, '#ffdc62');
  } else if (kind === 'shield') {
    polygon(
      g,
      [
        [0, -12],
        [12, -7],
        [10, 5],
        [0, 13],
        [-10, 5],
        [-12, -7],
      ],
      '#8edbff',
      '#fffae4',
      2,
    );
    star(g, 0, 0, 7, '#fff6a9');
  } else if (kind === 'express') {
    for (const x of [-8, 2])
      polygon(
        g,
        [
          [x - 6, -10],
          [x + 1, -10],
          [x + 9, 0],
          [x + 1, 10],
          [x - 6, 10],
          [x + 2, 0],
        ],
        '#eafffa',
      );
  } else if (kind === 'steal') {
    for (const d of [-1, 1])
      polygon(
        g,
        [
          [-9, 3],
          [4, 3],
          [4, 0],
          [12, 6],
          [4, 12],
          [4, 9],
          [-9, 9],
        ].map(([x, y]) => [x * d, y * d]),
        '#ffe8ac',
      );
  } else if (kind === 'share') {
    for (const x of [-5, 5]) oval(g, x, -3, 7, 7, '#ffa0aa');
    polygon(
      g,
      [
        [-11, 0],
        [11, 0],
        [0, 12],
      ],
      '#ffa0aa',
    );
    star(g, 0, 0, 5, '#fff7cd');
  } else if (kind === 'gamble' || kind.startsWith('minus')) {
    text(
      g,
      kind === 'gamble' ? '?' : kind === 'minus5' ? '−5' : '−10',
      0,
      0,
      kind === 'gamble' ? 27 : kind === 'minus5' ? 21 : 17,
      '#fff4ce',
    );
  } else if (kind === 'start') {
    star(g, 0, 0, 15, '#fff2a5');
  } else if (kind === 'gift') {
    rect(g, -10, -5, 20, 16, 1, '#ffc154');
    rect(g, -10, -5, 9, 15, 1, '#fff8c1');
    rect(g, -12, -6, 24, 5, 1, '#fff4df');
    rect(g, -2, -6, 4, 17, 0.7, '#d63947');
    for (const s of [-1, 1]) {
      oval(g, s * 4, -8, 6, 3.7, '#ffbf5b', -s * 0.62);
      oval(g, s * 4, -8, 3.3, 1.3, '#ae302e', -s * 0.62);
    }
    oval(g, 0, -6, 2.7, 2.7, '#fff2c9');
  } else if (kind === 'bell') {
    oval(g, 0, 9, 3, 3, '#ffe791');
    oval(g, 0, -9, 3, 3, '#ffb955');
    g.fillStyle = grad(g, -8, -4, 9, 0, ['#fffac5', '#ffd268', '#dd7d29']);
    g.fill(new Path2D('M-11 7Q-8 5 -8 -1A8 8 0 0 1 8 -1Q8 5 11 7Z'));
    rect(g, -12, 5, 24, 3, 1.5, '#ffe993');
    line(
      g,
      [
        [-5, -1],
        [-4, -4],
      ],
      '#fff9b9',
      2,
    );
  } else if (kind !== 'gate') {
    const vertices = [];
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        r = i % 2 ? 6.8 : 14;
      vertices.push([r * Math.sin(a), -r * Math.cos(a)]);
    }
    polygon(g, vertices, '#ffdd64', '#fff6cf', 1.35);
    for (let i = 0; i < 10; i += 2)
      polygon(g, [vertices[i], vertices[i + 1], [0, 0]], kind === 'gold' ? '#fc9226' : '#ffbd37');
  }
}
function tile(g, x, y, k, kind, selected = false) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  oval(g, 2, 7, 32, 21, '#38213c66');
  const gold = kind === 'gold';
  if (gold || selected) glow(g, 0, 0, 48, '#ffce68d9', '#ffb34900');
  oval(g, 0, 4, 28, 21, '#8a4a37');
  oval(g, 0, 2, 28, 21, '#f8b047');
  oval(g, 0, -1, 28, 21, '#fff7c9');
  oval(g, 0, -1, 25, 18, colors[kind]);
  oval(g, 0, 1, 23.5, 16, '#45142c35');
  if (selected) {
    g.strokeStyle = '#fffacf';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(0, -1, 32, 26, 0, 0, tau);
    g.stroke();
  }
  if (gold) {
    for (let i = 0; i < 6; i++)
      star(g, Math.sin(i * 1.047) * 21, Math.cos(i * 1.047) * 15, 2.5, '#fffcec');
  }
  gem(g, kind);
  g.restore();
}
function rail(g, pts, k, direction = 0) {
  const active = direction !== 0;
  const bend = (direction || 1) * 0.085;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = new Path2D();
  path.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i - 1],
      [u, v] = pts[i];
    path.quadraticCurveTo((x + u) / 2 + (v - y) * bend, (y + v) / 2 + (x - u) * bend, u, v);
  }
  if (!active) {
    g.save();
    g.translate(0, k * 7);
    g.lineWidth = k * 29;
    g.strokeStyle = '#2a1c3f77';
    g.stroke(path);
    g.restore();
  }
  for (const [size, col] of active
    ? [
        [22, direction === 1 ? '#cd5543' : '#166677'],
        [18, direction === 1 ? '#ffeb91' : '#d8fbf7'],
        [12, direction === 1 ? '#ef9042' : '#3bbaba'],
      ]
    : [
        [30, '#754037'],
        [26, '#ffe6a4'],
        [22, '#de9f62'],
        [19, '#ffc57e'],
      ]) {
    g.strokeStyle = col;
    g.lineWidth = size * k;
    g.stroke(path);
  }
  g.lineWidth = active ? k * 4 : k * 18;
  g.setLineDash(active ? [4 * k, 9 * k] : [1 * k, 11 * k]);
  g.lineCap = active ? 'round' : 'butt';
  g.strokeStyle = active ? '#fffce7' : '#b66c497e';
  g.stroke(path);
  g.restore();
}
// A single cubic centre line drives both the inlaid road and every rider.
export function bridgePoint(points, t) {
  const [x, y] = points[8],
    [a, b] = points[14],
    m = 1 - t;
  return [x + (a - x) * (t * t * (3 - 2 * t)), y + (b - y) * (1 - m * m * m + 1.14 * t * m * m)];
}
function bridge(g, points, k, lit) {
  g.save();
  const path = Array.from({ length: 49 }, (_, i) => bridgePoint(points, i / 48));
  g.beginPath();
  for (const [x, y] of path) g.lineTo(x, y);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [w, c] of [
    [33, '#241e48b0'],
    [28, lit ? '#fffad6' : '#ffce87'],
    [22, lit ? '#8566ca' : '#463872'],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w * k;
    g.stroke();
  }
  g.setLineDash([2 * k, 9 * k]);
  g.lineWidth = k * 2;
  g.strokeStyle = '#a89bea';
  g.stroke();
  g.setLineDash([]);
  for (const n of [0.17, 0.32, 0.5, 0.68, 0.84]) {
    const [x, y] = bridgePoint(points, n),
      [u, v] = bridgePoint(points, n + 0.01);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(v - y, u - x));
    g.scale(k, k);
    if (n === 0.5) star(g, 0, 0, 9, '#fff1a6');
    else
      polygon(
        g,
        [
          [-5, -6],
          [0, -6],
          [6, 0],
          [0, 6],
          [-5, 6],
          [0, 0],
        ],
        '#ffed9a',
      );
    g.restore();
  }
  g.restore();
}
export function route(from, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => (from + i) % 20);
}
function boardChime(audio, kind) {
  if (!audio || audio.state !== 'running') return;
  const notes = kind === 'bell' ? [660, 990, 1320] : kind === 'reward' ? [740, 988] : [228, 155];
  notes.forEach((f, i) => {
    const o = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + i * 0.08;
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(gain);
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.028, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.33);
    o.start(t);
    o.stop(t + 0.35);
  });
}
const teamNumber = (team, i) => (/^t[0-3]$/.test(team.id) ? Number(team.id[1]) + 1 : i + 1);
function numberedBase(g, x, y, k, color, number, own) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (own) {
    glow(g, 0, 0, 47, '#ffdd67ee', '#ffd03400');
    oval(g, 0, 1, 24, 12.5, '#ffef8b');
    oval(g, 0, 1, 22, 11, '#ffa640');
  }
  oval(g, 1, 4, 21, 9, '#30133868');
  oval(g, 0, 1, 18.5, 9, '#562c3c');
  oval(g, 0, -2, 18.5, 9, '#ffefb9');
  oval(g, 0, -2, 16, 7, color);
  rect(g, -11, -1, 22, 20, 6, '#161e37', '#fff5dc', 1.5);
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.strokeStyle = '#38233ba0';
  g.font = 'bold 17px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText(number, 0, 10);
  g.fillStyle = '#fff';
  g.fillText(number, 0, 10);
  g.restore();
}
// The colour and number link each token with its die, even on a projector.
// The compact plates fit all four teams on a 320px screen.
function dieDock(w, h, k, i, count) {
  const scale = Math.min((w * 0.94) / (146 * count), h / 455, Math.max(k, 0.95));
  const compact = scale < 0.86;
  const s = compact ? Math.min((w * 0.91) / (96 * count), h / 360, 0.95) : scale;
  const slot = (compact ? 96 : 146) * s;
  const x = w * 0.5 + (i - (count - 1) / 2) * slot;
  const y = Math.max(35 * s, Math.min(0.092 * h, 47 * s));
  return { x, y, s, compact, targetX: x + s * (compact ? 14 : 38) };
}
function dockPlate(g, dock, team, number, own, alpha) {
  const { x, y, s, compact } = dock;
  const w = compact ? 43 : 68;
  const color = team.color || '#43718f';
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.scale(s, s);
  rect(g, -w, -25, w * 2, 54, 15, '#11142f62');
  rect(g, -w, -26, w * 2, 50, 14, '#17243bed', own ? '#fff4b2' : color, own ? 4 : 2);
  rect(g, -w + 7, compact ? -12 : -19, compact ? 22 : 56, compact ? 23 : 16, 7, color);
  text(
    g,
    number + (compact ? '' : '팀'),
    -w + (compact ? 18 : 35),
    compact ? 0 : -10,
    compact ? Math.max(16, 10 / s) : 14,
    '#142036',
  );
  if (!compact) text(g, [...(team.name || '')].slice(0, 4).join(''), -w + 35, 10, 15, '#fff9ed');
  g.restore();
}

export function mountBoard(container) {
  const holder = document.createElement('div');
  holder.className = 'journey-land';
  const canvas = document.createElement('canvas');
  const choices = document.createElement('div');
  canvas.setAttribute('role', 'img');
  holder.append(canvas, choices);
  container.append(holder);
  const g = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  const bg = backdrop.getContext('2d');
  let w = 0,
    h = 0,
    dpr = 1,
    k = 1,
    points = [],
    read = false,
    still = false,
    updateAt = 0,
    start = 0,
    animation = null,
    oldKey = '',
    buttonKey = '',
    model = null,
    disposed = false,
    audio = null;
  let events = new Map();
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  function primeSound() {
    if (!model?.sound || read) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audio) audio = new AC();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {}
  }
  window.addEventListener('pointerdown', primeSound);
  window.addEventListener('keydown', primeSound);
  function backdropKey() {
    return [model.round, model.scene, model.verseIndex, w, h, dpr].join('/');
  }
  function resize() {
    if (!model || disposed) return;
    const box = holder.getBoundingClientRect();
    if (!box.width || !box.height) return;
    w = Math.round(box.width);
    h = Math.round(box.height);
    // Antialias thin paths at 100% desktop zoom too. Bound backing-store
    // memory on high-DPI tablets and large projectors.
    dpr = Math.min(
      Math.max(window.devicePixelRatio || 1, 1.5),
      2.5,
      3000 / Math.max(w, h),
      Math.sqrt(3000000 / (w * h)),
    );
    if (oldKey === backdropKey()) return;
    oldKey = backdropKey();
    canvas.width = backdrop.width = Math.round(w * dpr);
    canvas.height = backdrop.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Use the extra width in a very wide layout for hills and miniature towns.
    const band = Math.min(w, 2.2 * h);
    const tall = Math.min(h, 1.025 * w);
    k = Math.min(band / 725, tall / 508);
    points = circuit.map(([x, y]) => [
      (x - 50) * band * 0.01 + w * 0.5,
      (y - 50) * tall * 0.01 + h * 0.5,
    ]);
    landscape(bg, w, h, model.round, read ? (model.verseIndex ?? model.round) : null);
    if (!read) {
      // Gilded timber crossing on the eastern bend.
      for (let n = 13; n < 16; n++) {
        const [x, y] = points[n],
          [u, v] = points[n + 1];
        bg.save();
        bg.translate(x, y);
        bg.rotate(Math.atan2(v - y, u - x));
        const len = Math.hypot(u - x, v - y);
        for (let a = 0; a < len; a += 10 * k) {
          rect(bg, a, -21 * k, 9.5 * k, 46 * k, k, '#854632', '#f2be7c', k);
          for (const side of [-1, 1]) oval(bg, a, side * 21 * k, 2 * k, 2 * k, '#ffe6a4');
        }
        bg.restore();
      }
      bridge(bg, points, k, false);
      rail(bg, [...points, points[0]], k);
    }
    buttons(true);
    launch();
  }
  let magnify = false;
  function buttons() {
    if (read) {
      choices.replaceChildren();
      return;
    }
    if (choices.childElementCount) return;
    const b = document.createElement('button');
    b.className = 'journey-zoom';
    b.type = 'button';
    b.textContent = '＋';
    b.setAttribute('aria-label', '우리 팀 확대');
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      magnify = !magnify;
      b.textContent = magnify ? '−' : '＋';
      b.setAttribute('aria-pressed', String(magnify));
      b.setAttribute('aria-label', magnify ? '전체 보기' : '우리 팀 확대');
      launch();
    };
    choices.append(b);
  }
  function update(next) {
    if (disposed) return;
    const t = performance.now();
    const round = clamp(Math.trunc(next.round) || 1, 1, 6);
    const fresh = !model || round !== model.round || model.scene !== next.scene;
    read = next.scene === 'verse';
    still = !!next.reduced || pref.matches || document.documentElement.classList.contains('still');
    if (fresh) {
      events = new Map();
      start = t;
    }
    const teams = (next.teams || []).filter(Boolean);
    model = { ...next, round, teams, paths: next.paths || {} };
    canvas.setAttribute(
      'aria-label',
      read
        ? '말씀 풍경'
        : '여정 ' +
            round +
            '. ' +
            teams
              .map((team, i) => {
                const p = model.paths[team.id];
                return (
                  teamNumber(team, i) +
                  '팀 ' +
                  team.name +
                  (p?.die ? ' ' + p.die + '칸' : '') +
                  (p?.reward ? ' · ' + p.reward + '점' : '') +
                  (p?.granted ? ' · 다음 장 지름길 선택 가능' : '') +
                  (p?.shortcutUsed ? ' · 별빛 다리 이용' : '')
                );
              })
              .join(', '),
    );
    teams.forEach(({ id }, i) => {
      const current = model.paths[id] || {};
      let e = events.get(id);
      if (!e || current.die !== e.die || current.rollId !== e.rollId) {
        const roll = current.die && !fresh && !still ? t + 165 * i : -1e5;
        e = {
          die: current.die,
          rollId: current.rollId,
          roll,
          rolled: roll < 0,
          track: current.travelTrace || route(current.from ?? 0, current.steps ?? current.die ?? 0),
          shortcut: current.shortcutUsed,
          from: current.from ?? 0,
          steps: current.steps ?? current.die ?? 0,
        };
      }
      if (e.node !== current.node) {
        e.node = current.node;
        e.walk = current.node != null && !fresh && !still ? e.roll + 1545 : -1e5;
        const extra = e.shortcut ? 535 : 0;
        e.stop = e.walk + e.steps * 255 + extra;
        const crossing = e.track.indexOf(0, 1);
        if (crossing > 0) e.cross = e.walk + crossing * 255 + extra;
      }
      if (e.reward !== current.reward) {
        e.reward = current.reward;
        e.prize = current.reward != null && !fresh && !still ? Math.max(t, e.stop || 0) : -1e5;
        e.paid = e.prize < 0;
      }
      events.set(id, e);
    });
    resize();
    if (w && points.length) buttons();
    launch();
  }
  function frame(t) {
    animation = null;
    if (disposed || !w || !model || !points.length) return;
    const life = t - start;
    if (document.hidden) return;
    const animate = !still && !read;
    const intro = animate && !model.focus ? 1 - ease(clamp(life / 740)) : 0;
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.scale(1 + intro * 0.08, 1 + intro * 0.08);
    g.translate(-w * 0.5, -h * 0.5);
    if (magnify && !read) {
      const p = model.paths[model.viewerTeam || model.teams[0]?.id];
      const [x, y] = points[p?.node ?? p?.from ?? 0];
      g.translate(clamp(w * 0.5 - x * 2.1, -1.1 * w, 0), clamp(h * 0.5 - y * 2.1, -1.1 * h, 0));
      g.scale(2.1, 2.1);
    }
    g.drawImage(backdrop, 0, 0, w, h);
    const { teams, paths, round, focus, sound } = model;
    let fast = !!intro;
    if (!read) {
      if (teams.some((v) => v.shortcutReady || paths[v.id]?.shortcutUsed))
        bridge(g, points, k, true);
      const hot = teams.map((v) => paths[v.id]?.node).filter((n) => n != null);
      for (const [n, [x, y]] of points.entries()) {
        const size = k * (n === 0 ? 1.1 : 1);
        tile(g, x, y, size, rewardKind(round, n), hot.includes(n));
        if (n === 0) gateway(g, x, y, k);
      }
      const [mx, my] = bridgePoint(points, 0.5);
      const label = teams.some((v) => v.shortcutReady && !paths[v.id]?.die)
        ? '일반길 또는 지름길 선택'
        : '8 → 14  별빛 다리';
      const font = Math.max(11, 15 * k),
        width = font * (label.length * 0.86 + 1);
      rect(
        g,
        mx - width / 2,
        my + 14 * k,
        width,
        font * 1.65,
        font * 0.7,
        '#272147',
        '#ffdf91',
        1.5 * k,
      );
      text(g, label, mx, my + 14 * k + font * 0.83, font, '#ffedb9');
      for (const n of [8, 14]) {
        const [x, y] = points[n];
        const yy = y + (n === 8 ? 1 : -1) * 30 * k;
        oval(g, x + 16 * k, yy, Math.max(10, 13 * k), Math.max(8, 10 * k), '#201e45');
        text(g, '' + n, x + 16 * k, yy, Math.max(11, 14 * k), '#ffe492');
      }
      const groups = points.map(() => []);
      const poses = teams.map((team, i) => {
        const e = events.get(team.id);
        const n = e.node ?? e.from;
        const track = e.track;
        const elapsed = t - (e.walk ?? 0);
        const at = animate
          ? clamp(
              e.shortcut
                ? elapsed < 790
                  ? elapsed / 790
                  : 1 + (elapsed - 790) / 255
                : elapsed / 255,
              0,
              track.length - 1,
            )
          : track.length - 1;
        if (animate && e.cross && t >= e.cross && t < e.cross + 1500) {
          if (!e.rang && sound && audio) boardChime(audio, 'bell');
          e.rang = true;
          const progress = (t - e.cross) / 1500;
          g.save();
          g.globalAlpha = 1 - progress ** 3;
          for (let j = 0; j < 21; j++)
            star(
              g,
              points[0][0] + Math.sin(j * 5) * k * (30 + progress * 76),
              points[0][1] - k * (12 + (j % 5) * 12 + 98 * progress),
              k * 4,
              '#fff2a3',
            );
          const size = Math.max(12, 17 * k);
          rect(
            g,
            w / 2 - 5 * size,
            h * 0.52 - size,
            10 * size,
            2 * size,
            size,
            '#643122',
            '#ffdd79',
            2,
          );
          text(g, '한 바퀴 완주 +20', w / 2, h * 0.52, size, '#ffec95');
          g.restore();
        }
        const j = Math.floor(at),
          q = at - j,
          r = ease(q);
        const [x, y] = points[track[j]],
          [u, v] = points[track[j + 1] ?? n];
        const [px, py] =
          e.shortcut && j === 0
            ? bridgePoint(points, r)
            : [
                lerp(x, u, r) + 2 * r * (1 - r) * (v - y) * 0.085,
                lerp(y, v, r) + 2 * r * (1 - r) * (x - u) * 0.085,
              ];
        const moving = at > 0 && at < track.length - 1;
        if (
          n &&
          !moving &&
          at > 0 &&
          t - (e.stop || 0) < 85 &&
          animate &&
          sound &&
          audio &&
          !e.arrived
        ) {
          boardChime(audio, 'dice');
          e.arrived = true;
        }
        const z = {
          team,
          i,
          e,
          px,
          py,
          r,
          q,
          moving,
          n,
          at,
          offset: 0,
          dir: u > x ? 'right' : 'left',
        };
        if (!moving) groups[at ? n : e.from].push(z);
        else fast = true;
        return z;
      });
      // Keep team feet and number plates separate even when all four converge.
      for (const group of groups)
        group.forEach((z, i) => {
          z.count = group.length;
          const offset = i - (group.length - 1) / 2;
          const gap = 35 * k;
          const margin = ((group.length - 1) * gap) / 2 + 21 * k;
          z.px = clamp(z.px, margin, w - margin) + offset * gap;
          z.py += k * (group.length > 1 ? 11 + Math.abs(offset) * 3 : 3);
        });
      poses.sort((a, b) => a.py - b.py);
      for (const { team, i, e, px, py, moving, q, dir, count, at } of poses) {
        const color = team.color || '#43718f';
        const s = k * (count > 2 ? 0.77 : 0.93) * clamp(0.66 / k, 1, 1.21);
        const bob = moving ? k * 11 * Math.sin(Math.PI * q) : 0;
        numberedBase(
          g,
          px,
          py - bob,
          Math.max(s, Math.min(0.71, k * 1.19)),
          color,
          teamNumber(team, i),
          team.id === (model.viewerTeam || focus),
        );
        const celebrate = e.reward && t >= e.prize && t < e.prize + 1000 && !still;
        drawAvatar(g, team.look || {}, px, py - bob - 4 * s, s * 0.84, {
          shadow: false,
          direction: moving ? dir : 'front',
          time: still ? 0 : t * 0.001 + i,
          step: moving ? t * 0.02 : 0,
          emotion: celebrate ? 'joy' : '',
        });
        if (e.reward && e.node != null) {
          const dt = t - e.prize;
          if (dt >= 0 && animate && !e.paid) {
            if (sound && audio)
              boardChime(audio, rewardKind(round, e.node) === 'bell' ? 'bell' : 'reward');
            e.paid = true;
          }
          if (dt >= 0 && dt < 1450 && animate) {
            fast = true;
            const u = dt / 1450,
              v = ease(u);
            const kind = rewardKind(round, e.node);
            if (kind === 'gift') {
              g.save();
              g.translate(px, py - 21 * k);
              g.scale(k * 1.6, k * 1.6);
              g.globalAlpha = 1 - ease(clamp((u - 0.25) * 3.5));
              rect(g, -12, -5, 24, 17, 3, '#c54754');
              rect(g, -2, -5, 4, 17, 1, '#fff3bf');
              g.translate(-10, -8);
              g.rotate(-1.12 * ease(clamp(u * 4)));
              rect(g, -3, -4, 26, 7, 2, '#ffd78c');
              rect(g, 8, -4, 4, 7, 1, '#fff4cc');
              g.restore();
            }
            const flight = ease(clamp((u - 0.2) * 1.28));
            if (flight > 0) {
              const sx = lerp(px, dieDock(w, h, k, i, teams.length).x, flight);
              const sy =
                lerp(py - 34 * k, points[6][1] * 0.285, flight) -
                Math.sin(flight * Math.PI) * 50 * k;
              glow(g, sx, sy, 32 * k, '#ffd348db', '#ffc63b00');
              star(g, sx, sy, 16 * k, '#fff1b5', 5, flight * 5);
            }
            g.save();
            g.globalAlpha = clamp(4 * (1 - u));
            for (let j = 0; j < 8; j++) {
              const a = (j * tau) / 8 + u * 1.58;
              star(
                g,
                px + k * 44 * Math.cos(a) * Math.sqrt(v),
                py - 30 * k + k * 34 * Math.sin(a) * Math.sqrt(v),
                k * 7 * (1 - u),
                '#ffea92',
              );
            }
            const x = clamp(px, 25 * k, w - 25 * k),
              y = Math.max(20 * k, py - k * (64 + 45 * v));
            rect(g, x - 22 * k, y - 13 * k, 44 * k, 26 * k, 12 * k, '#39243e', '#ffd66b', k * 1.8);
            text(
              g,
              (e.reward > 0 ? '+' : '') + e.reward,
              x,
              y,
              Math.max(10, 15 * k),
              e.reward < 0 ? '#ffafab' : '#ffe493',
            );
            g.restore();
          }
        }
      }

      // Keep the bridge destination visible. Share one callout when several
      // teams land together, with a pointer in each team's colour.
      const arrivals = groups[8].filter(({ team, at }) => at && paths[team.id]?.granted);
      if (arrivals.length) {
        const [x, y] = points[8];
        const size = Math.max(10, 14 * k);
        const half = size * 4.15;
        const cx = Math.max(x - w * 0.045, w * 0.195 + half);
        const top = y + Math.max(20, 57 * k);
        const ink = '#232044';
        const gold = '#ffdc88';
        for (const { team, px, py } of arrivals) {
          const tail = clamp(px, cx - half + size, cx + half - size);
          polygon(
            g,
            [
              [tail - size * 0.62, top + 1],
              [px, py + 15 * k],
              [tail + size * 0.62, top + 1],
            ],
            team.color || gold,
            gold,
            Math.max(1, k),
          );
        }
        rect(
          g,
          cx - half,
          top,
          half * 2,
          size * 3.15,
          size * 0.82,
          ink,
          gold,
          Math.max(1, k * 1.6),
        );
        text(g, '다음 장', cx, top + size * 0.93, size, gold);
        text(g, '지름길 선택 가능', cx, top + size * 2.19, size, '#fffdf1');
      }

      for (const { team, i, e } of poses) {
        if (!e.die) continue;
        const elapsed = animate ? t - e.roll : 1e6;
        if (elapsed < 0) {
          fast = true;
          continue;
        }
        if (elapsed >= 610 && !e.rolled) {
          e.rolled = true;
          if (sound && audio) boardChime(audio, 'dice');
        }
        const spin = clamp(elapsed / 845),
          drift = ease(clamp((elapsed - 1545) / 355));
        const color = team.color || '#487e90';
        const dock = dieDock(w, h, k, i, teams.length);
        const x = lerp(w * 0.5 + k * (i - (teams.length - 1) * 0.5) * 134, dock.targetX, drift);
        const y = lerp(h * 0.575, dock.y - 1.2 * dock.s, drift);
        const r = lerp(k * 37, 17 * dock.s, drift);
        if (drift < 1) fast = true;
        const tag = teamNumber(team, i);
        if (drift < 1) {
          g.save();
          g.globalAlpha = 1 - drift;
          rect(
            g,
            x - 1.69 * r,
            y - 0.84 * r,
            3.38 * r,
            2.58 * r,
            r * 0.66,
            '#201b35d9',
            color,
            r * 0.14,
          );
          oval(g, x - r * 1.38, y + r * 1.43, r * 0.48, r * 0.48, color);
          text(g, tag, x - r * 1.38, y + r * 1.43, r * 0.65, '#152137');
          g.restore();
        }
        if (drift > 0)
          dockPlate(g, dock, team, tag, team.id === (model.viewerTeam || focus), drift);
        paintDice(g, x, y, r, e.die, spin, color);
      }
    }
    if (!still && !read) {
      for (let i = 0; i < 22; i++) {
        const x = w * ((i * 0.237 + 1 + Math.sin(i + t * 0.00022) * 0.015) % 1),
          y = h * ((i * 0.47 + t * 0.000043) % 1);
        const r = k * (0.8 + (i % 4) * 0.32);
        oval(g, x, y, r, r, '#fff1c477');
      }
    }
    g.restore();
    // Idle frames only run at 16 Hz. No hidden jobs behind the gameplay modal.
    if (animate) {
      function tick(now) {
        if (now - updateAt < (fast ? 13 : 61)) {
          animation = requestAnimationFrame(tick);
          return;
        }
        updateAt = now;
        frame(now);
      }
      animation = requestAnimationFrame(tick);
    }
  }
  function launch() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    if (w && model) frame(performance.now());
  }
  function destroy() {
    disposed = true;
    if (animation !== null) cancelAnimationFrame(animation);
    observer.disconnect();
    document.removeEventListener('visibilitychange', launch);
    window.removeEventListener('pointerdown', primeSound);
    window.removeEventListener('keydown', primeSound);
    audio?.close().catch(() => {});
    holder.remove();
    canvas.width = backdrop.width = 1;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(holder);
  document.addEventListener('visibilitychange', launch);
  return {
    update,
    destroy,
    moving: () => !still && Array.from(events.values()).some((e) => e.stop > performance.now()),
  };
}
