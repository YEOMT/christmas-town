import { drawAvatar } from './avatar.js';
import { landscape } from './journey-art.js';
import { paintDice } from './journey-art-dice.js';
import { grad, glow, ellipse as oval, polygon, rect, text, star, line } from './party-paint.js';
import { rewardKind } from './journey-tiles.js';
export { rewardKind } from './journey-tiles.js';

// The travel map is a loop, not a sequence of competing finish lines.
// All layouts keep node zero at the front. Geometry is in percentage points.
const loops = [
  [
    [50, 86],
    [29, 84],
    [16, 73],
    [11, 56],
    [20, 42],
    [34, 34],
    [50, 32],
    [67, 35],
    [81, 41],
    [90, 55],
    [84, 73],
    [70, 84],
  ],
  [
    [50, 86],
    [31, 86],
    [14, 78],
    [12, 60],
    [14, 43],
    [31, 38],
    [50, 31],
    [69, 38],
    [86, 43],
    [88, 60],
    [86, 78],
    [69, 86],
  ],
  [
    [50, 86],
    [31, 82],
    [14, 77],
    [9, 58],
    [19, 43],
    [31, 32],
    [50, 34],
    [68, 39],
    [84, 41],
    [91, 57],
    [83, 71],
    [70, 81],
  ],
  [
    [50, 86],
    [30, 87],
    [17, 74],
    [14, 55],
    [21, 40],
    [35, 36],
    [50, 31],
    [68, 33],
    [86, 44],
    [85, 61],
    [88, 79],
    [70, 84],
  ],
  [
    [50, 86],
    [30, 80],
    [12, 78],
    [10, 60],
    [16, 43],
    [33, 36],
    [50, 31],
    [66, 35],
    [81, 42],
    [89, 57],
    [85, 75],
    [69, 86],
  ],
  [
    [50, 86],
    [30, 84],
    [15, 75],
    [9, 55],
    [17, 37],
    [33, 39],
    [50, 32],
    [67, 38],
    [83, 40],
    [91, 56],
    [86, 74],
    [70, 82],
  ],
];
const label = { gift: '선물', bell: '종', gold: '황금별', star: '별빛' };
const prizes = { gift: '6~18', bell: '12', gold: '20', star: '10' };
const colors = {
  bell: '#268f81',
  gold: '#ef9f2f',
  star: '#417fb7',
  gift: '#c44757',
  gate: '#f9da97',
};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, t) => a + (b - a) * t;
const tau = 2 * Math.PI;
function gem(g, kind) {
  if (kind === 'gate') {
    polygon(
      g,
      [
        [-13, 0],
        [0, -10],
        [13, 0],
        [0, 10],
      ],
      '#864d42',
    );
    star(g, 0, 0, 9, '#fff6ca');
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
function route(end) {
  const d = end <= 6 ? 1 : -1;
  return Array.from({ length: Math.min(end, 12 - end) + 1 }, (_, i) => (12 + i * d) % 12);
}
function candidates(o) {
  if (!o?.die || o.node || o.die === 6) return [];
  return [o.die, 12 - o.die];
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
    compact ? 16 : 14,
    '#142036',
  );
  if (!compact) text(g, team.name || '', -w + 35, 10, 15, '#fff9ed');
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
    k = Math.min(band / 656, tall / 493);
    points = loops[model.round - 1].map(([x, y]) => [
      (x - 50) * band * 0.01 + w * 0.5,
      (y - 50) * tall * 0.01 + h * 0.5,
    ]);
    landscape(bg, w, h, model.round, read ? (model.verseIndex ?? model.round) : null);
    if (!read) rail(bg, [...points, points[0]], k);
    buttons(true);
    launch();
  }
  function buttons(force = false) {
    const items = read ? [] : candidates(model.paths?.[model.focus]);
    const key = [model.round, model.focus, ...items].join('/');
    if (key === buttonKey && !force) return;
    buttonKey = key;
    choices.replaceChildren();
    for (const n of items) {
      const [x, y] = points[n];
      const b = document.createElement('button');
      b.className = 'journey-pick';
      const r = Math.max(46, 74 * k);
      b.type = 'button';
      const kind = rewardKind(model.round, n);
      const left = n <= 6;
      const size = Math.min(28, Math.max(13, 15 * k));
      const labelWidth = (kind === 'gift' ? 5.5 : 4.3) * size;
      // A sign directly under a tile can cover another team on the steep
      // sides of the loop. Tuck it inside the track on those two bends.
      const steps = Math.min(n, 12 - n);
      const direction = left ? 1 : -1;
      const side = steps === 3 || steps === 4;
      const offset = side
        ? 37 * k + labelWidth / 2
        : steps === 1
          ? -Math.min(24, k * 21)
          : steps === 5
            ? -Math.min(12, 10 * k)
            : 0;
      const margin = labelWidth / 2 + 4;
      const tx = clamp(x + direction * offset, margin, w - margin) - x;
      const ty = side ? (steps === 4 ? 14 * k : 0) : Math.min(y + 36 * k + size, h - size - 3) - y;
      b.style.cssText = 'width:' + r + 'px;height:' + r + 'px;left:' + x + 'px;top:' + y + 'px';
      const sign = document.createElement('span');
      sign.className = 'journey-sign ' + (left ? 'left' : 'right');
      sign.style.cssText =
        'font-size:' + size + 'px;left:calc(50% + ' + tx + 'px);top:calc(50% + ' + ty + 'px)';
      sign.textContent = (left ? '← ' : '') + '+' + prizes[kind] + (left ? '' : ' →');
      b.append(sign);
      b.setAttribute(
        'aria-label',
        (left ? '왼쪽' : '오른쪽') + ' 길 · ' + label[kind] + ' ' + prizes[kind] + '점',
      );
      b.onclick = () => {
        if (!disposed && candidates(model.paths?.[model.focus]).includes(n)) model.onChoose?.(n);
      };
      choices.append(b);
    }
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
                  (p?.reward ? ' · ' + p.reward + '점' : '')
                );
              })
              .join(', '),
    );
    teams.forEach(({ id }, i) => {
      const current = model.paths[id] || {};
      let e = events.get(id);
      if (!e || current.die !== e.die) {
        const roll = current.die && !fresh && !still ? t + 85 * i : -1e5;
        e = { die: current.die, roll, rolled: roll < 0 };
      }
      if (e.node !== current.node) {
        e.node = current.node;
        e.walk = current.node && !fresh && !still ? Math.max(t + i * 91, e.roll + 1170) : -1e5;
        e.stop = e.walk + Math.min(current.node || 0, 12 - (current.node || 0)) * 285;
      }
      if (e.reward !== current.reward) {
        e.reward = current.reward;
        e.prize = current.reward && !fresh && !still ? Math.max(t, e.stop || 0) : -1e5;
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
    g.drawImage(backdrop, 0, 0, w, h);
    const { teams, paths, round, focus, sound } = model;
    let fast = !!intro;
    if (!read) {
      const target = paths[focus || model.viewerTeam];
      const hot = candidates(target);
      const waiting = target ? hot : teams.flatMap((team) => candidates(paths[team.id]));
      for (const n of new Set(waiting)) {
        const track = route(n);
        if (hot.length || waiting.length === 2)
          rail(
            g,
            track.map((i) => points[i]),
            k,
            n <= 6 ? 1 : -1,
          );
      }
      for (const [n, [x, y]] of points.entries()) {
        const selected = waiting.includes(n);
        const wave = selected && animate ? Math.sin(t * 0.006) * 0.07 : 0;
        const size = k * (n === 0 ? 1.26 : selected ? 1.21 + wave : 1) * clamp(0.64 / k, 1, 1.1);
        tile(g, x, y, size, rewardKind(round, n), selected);
        if (hot.includes(n)) {
          const a = y - size * 29 - k * wave * 30;
          polygon(
            g,
            [
              [x - 8 * k, a - 12 * k],
              [x + 8 * k, a - 12 * k],
              [x, a],
            ],
            '#fff7b4',
            '#e5722f',
            k * 1.4,
          );
        }
      }
      const groups = points.map(() => []);
      const poses = teams.map((team, i) => {
        const e = events.get(team.id);
        const n = e.node || 0;
        const track = route(n);
        const at = !n
          ? 0
          : !animate
            ? track.length - 1
            : clamp((t - e.walk) / 285, 0, track.length - 1);
        const j = Math.floor(at),
          q = at - j,
          r = ease(q);
        const [x, y] = points[track[j]],
          [u, v] = points[track[j + 1] ?? n];
        const px = lerp(x, u, r) + 2 * r * (1 - r) * (v - y) * (n > 6 ? -0.085 : 0.085),
          py = lerp(y, v, r) + 2 * r * (1 - r) * (x - u) * (n > 6 ? -0.085 : 0.085);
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
        if (!moving) groups[at ? n : 0].push(z);
        else fast = true;
        return z;
      });
      // Keep team feet and number plates separate even when all four converge.
      for (const group of groups)
        group.forEach((z, i) => {
          z.count = group.length;
          const offset = i - (group.length - 1) / 2;
          const gap = (z.at ? 40 : 48) * k;
          const margin = ((group.length - 1) * gap) / 2 + 25 * k;
          z.px = clamp(z.px, margin, w - margin) + offset * gap;
          if (hot.includes(z.n)) z.py -= 32 * k;
          if (z.at) z.py = Math.max(z.py, 0.15 * h + 64 * k);
          if (z.at && group.length > 1) z.py += k * (Math.abs(offset) - 0.5) * 7;
        });
      poses.sort((a, b) => a.py - b.py);
      for (const { team, i, e, px, py, moving, q, dir, count, at } of poses) {
        const color = team.color || '#43718f';
        const s = k * (at ? (count > 2 ? 0.82 : 0.94) : 1.08) * clamp(0.66 / k, 1, 1.21);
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
        if (e.reward && e.node) {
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
            text(g, '+' + e.reward, x, y, 15 * k, '#ffe493');
            g.restore();
          }
        }
      }
      if (poses.some(({ e }) => e.reward && t >= e.prize && rewardKind(round, e.node) === 'bell')) {
        for (const side of [-1, 1]) {
          for (let j = 1; j <= 15; j += 3) {
            const x = j * 8 * k,
              y = (42 - 0.0013 * (j * 8) ** 2) * k;
            glow(g, side < 0 ? x : w - x, y, 24 * k, '#ffd355cb', '#ffda7100');
            star(g, side < 0 ? x : w - x, y, 8 * k, '#fff2c9');
          }
        }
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
          drift = ease(clamp((elapsed - 1040) / 355));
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
          oval(g, x - r * 1.14, y + r * 1.17, r * 0.56, r * 0.56, color);
          text(g, tag, x - 1.14 * r, y + 1.17 * r, r * 0.76, '#152137');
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
  return { update, destroy };
}
