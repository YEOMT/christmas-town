import { drawAvatar } from './avatar.js';
import { arcadeMastery } from './score-rules.js';

const TILE = 30,
  COLS = 12,
  ROWS = 9,
  WIDTH = COLS * TILE,
  HEIGHT = ROWS * TILE;
const EDGE = 8,
  SKY = 29,
  FRAME_W = WIDTH + EDGE * 2,
  FRAME_H = HEIGHT + SKY + 4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const spot = ([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
const sheepNames = ['솜이', '보리', '구름'];
const symbols = { sun: '해', moon: '달', leaf: '잎', star: '별', flower: '꽃', wave: '물결' };

const maps = {
  gifts: [
    {
      name: '금빛 야시장',
      region: '예루살렘 별빛 시장',
      theme: 'market',
      item: '황금',
      clue: '해 무늬 상점의 황금',
      marks: ['sun', 'moon', 'flower'],
      story: '동방박사들은 왕으로 나신 이를 찾으며 길을 나섰어요.',
      ref: '마태복음 2:1–2',
      from: [0, 7],
      to: [11, 1],
      stands: [
        [2, 2],
        [7, 3],
        [10, 6],
      ],
      tokens: [
        [1, 1],
        [5, 5],
        [9, 1],
      ],
      patrol: [
        [1, 4],
        [10, 4],
      ],
      tiles: [
        '............',
        '...HH..HH...',
        '...HH.......',
        '.....XX..X..',
        '............',
        '..XX..H..H..',
        '..XX..H.....',
        '......X..XX.',
        '............',
      ],
    },
    {
      name: '향료 뜰의 별',
      region: '향기로운 안뜰',
      theme: 'court',
      item: '유향',
      clue: '별 무늬 향료상의 유향',
      marks: ['star', 'leaf', 'wave'],
      story: '별은 박사들 앞에서 길을 이끌었어요. 박사들은 별을 보고 크게 기뻐했어요.',
      ref: '마태복음 2:9–10',
      from: [0, 7],
      to: [11, 1],
      stands: [
        [2, 1],
        [6, 4],
        [10, 6],
      ],
      tokens: [
        [1, 3],
        [5, 1],
        [9, 7],
      ],
      patrol: [
        [3, 3],
        [9, 3],
        [9, 5],
        [3, 5],
      ],
      tiles: [
        '............',
        '...HH..HH...',
        '...HH..HH...',
        '............',
        '.WW....X....',
        '.WW.........',
        '....HH..X...',
        '....HH..X...',
        '............',
      ],
    },
    {
      name: '집 앞에 모인 예물',
      region: '베들레헴 골목',
      theme: 'house',
      item: '몰약',
      clue: '잎 무늬 약방의 몰약',
      marks: ['leaf', 'moon', 'sun'],
      story:
        '동방박사들은 집에 들어가 아기와 어머니 마리아를 뵙고 경배했어요. 모아 온 예물을 함께 드려요.',
      ref: '마태복음 2:11',
      from: [0, 7],
      to: [10, 1],
      stands: [
        [1, 1],
        [7, 2],
        [10, 6],
      ],
      tokens: [
        [3, 2],
        [8, 5],
        [1, 7],
      ],
      patrol: [
        [2, 4],
        [9, 4],
        [9, 6],
        [5, 6],
      ],
      tiles: [
        '.........HH.',
        '..HH..X.....',
        '......X.H...',
        '.HH.....H...',
        '............',
        '...HH.......',
        '...HH..XX...',
        '.......XX...',
        '............',
      ],
    },
  ],
  stars: [
    {
      name: '밤 들판의 부름',
      region: '목자들의 들판',
      theme: 'meadow',
      clue: '양 가까이에서 호루라기로 셋을 불러요.',
      story: '목자들은 밤에 들에서 양 떼를 지켰어요. 천사가 구주 탄생의 기쁜 소식을 전했어요.',
      ref: '누가복음 2:8–11',
      from: [0, 7],
      to: [10, 1],
      homes: [
        [1, 4],
        [5, 7],
        [8, 3],
      ],
      tokens: [
        [3, 6],
        [7, 5],
        [9, 2],
      ],
      clover: [
        [4, 5],
        [7, 3],
      ],
      gate: [6, 4],
      patrol: [
        [1, 2],
        [5, 2],
      ],
      tiles: [
        '............',
        '...TT.T.....',
        '......F.....',
        '..TT..F.....',
        '......G.....',
        '...T..F..TT.',
        '.WW...F..TT.',
        '.WW.........',
        '............',
      ],
    },
    {
      name: '시냇길의 울타리',
      region: '은빛 시냇가',
      theme: 'brook',
      clue: '시냇다리의 빗장을 열면 양들이 따라와요.',
      story: '목자들은 베들레헴으로 가서 주께서 알리신 일을 보기로 했어요.',
      ref: '누가복음 2:15',
      from: [0, 7],
      to: [10, 2],
      homes: [
        [1, 7],
        [2, 7],
        [8, 6],
      ],
      tokens: [
        [2, 3],
        [6, 2],
        [9, 7],
      ],
      clover: [
        [3, 3],
        [7, 6],
      ],
      gate: [5, 4],
      patrol: [
        [6, 5],
        [10, 5],
      ],
      tiles: [
        '............',
        '...T.W..TT..',
        '...T.W......',
        '.....W......',
        '.....G..T...',
        '.TT..W......',
        '.TT..W...TT.',
        '.....W......',
        '............',
      ],
    },
    {
      name: '구유 곁 마지막 우리',
      region: '베들레헴 언덕',
      theme: 'fold',
      clue: '세 마리를 집 곁 우리 안에 들여보내요.',
      story: '목자들은 마리아와 요셉과 구유에 누인 아기를 찾아보고 들은 소식을 전했어요.',
      ref: '누가복음 2:16–17',
      from: [0, 7],
      to: [10, 2],
      homes: [
        [1, 7],
        [1, 6],
        [7, 2],
      ],
      tokens: [
        [2, 5],
        [6, 1],
        [9, 5],
      ],
      clover: [
        [3, 5],
        [8, 2],
      ],
      gate: [5, 3],
      patrol: [
        [6, 5],
        [10, 5],
        [10, 7],
        [6, 7],
      ],
      tiles: [
        '.........HH.',
        '...T.F...HH.',
        '...T.F......',
        '.....G..T...',
        '.TT..F..T...',
        '.....F......',
        '..WW.F..TT..',
        '..WW........',
        '............',
      ],
    },
  ],
};

function random(seed) {
  let value = (Number(seed) || 1) >>> 0;
  return () => (value = (Math.imul(1664525, value) + 1013904223) >>> 0) / 4294967296;
}
function direction(x, y, old) {
  if (Math.abs(x) + Math.abs(y) < 0.01) return old;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'back' : 'front';
}
function cell(p) {
  return (
    clamp(Math.floor(p.y / TILE), 0, ROWS - 1) * COLS + clamp(Math.floor(p.x / TILE), 0, COLS - 1)
  );
}
const center = (i) => spot([i % COLS, Math.floor(i / COLS)]);
function tileOpen(level, i) {
  if (i < 0 || i >= ROWS * COLS) return false;
  const char = level.map.tiles[Math.floor(i / COLS)][i % COLS];
  return char === '.' || (char === 'G' && level.gateOpen);
}
function valid(level, p, radius = 3.5) {
  if (p.x < radius || p.y < radius || p.x > WIDTH - radius || p.y > HEIGHT - radius) return false;
  return [
    [-radius, -radius],
    [radius, -radius],
    [-radius, radius],
    [radius, radius],
  ].every(([x, y]) => tileOpen(level, cell({ x: p.x + x, y: p.y + y })));
}
function lineOpen(level, a, b) {
  const n = Math.ceil(distance(a, b) / 3.2);
  for (let j = 1; j <= n; j++) {
    const t = j / n;
    if (!valid(level, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
  }
  return true;
}
function route(level, from, to) {
  if (valid(level, to) && lineOpen(level, from, to)) return [to];
  const start = cell(from),
    previous = new Int16Array(COLS * ROWS).fill(-1),
    queue = [start];
  previous[start] = start;
  let end = start,
    shortest = distance(from, to);
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head],
      d = distance(center(i), to);
    if (d < shortest) {
      shortest = d;
      end = i;
    }
    if (i === cell(to) && tileOpen(level, i)) {
      end = i;
      break;
    }
    const col = i % COLS,
      row = Math.floor(i / COLS);
    for (const j of [
      col ? i - 1 : -1,
      col < COLS - 1 ? i + 1 : -1,
      row ? i - COLS : -1,
      row < ROWS - 1 ? i + COLS : -1,
    ]) {
      if (tileOpen(level, j) && previous[j] === -1) {
        previous[j] = i;
        queue.push(j);
      }
    }
  }
  const raw = [];
  for (let i = end; i !== start; i = previous[i]) raw.push(center(i));
  raw.reverse();
  if (valid(level, to) && lineOpen(level, raw.at(-1) || from, to)) raw.push(to);
  else if (!raw.length && valid(level, center(end))) raw.push(center(end));
  const path = [];
  let here = from,
    at = 0;
  while (at < raw.length) {
    let next = at;
    while (next + 1 < raw.length && lineOpen(level, here, raw[next + 1])) next++;
    path.push(raw[next]);
    here = raw[next];
    at = next + 1;
  }
  return path;
}
function walk(actor, path, speed, dt) {
  let allowance = speed * dt,
    moved = 0;
  while (path.length && allowance > 0) {
    const target = path[0],
      dx = target.x - actor.x,
      dy = target.y - actor.y,
      d = Math.hypot(dx, dy);
    if (d < 0.03) {
      path.shift();
      continue;
    }
    const step = Math.min(allowance, d);
    actor.direction = direction(dx, dy, actor.direction);
    actor.x += (dx * step) / d;
    actor.y += (dy * step) / d;
    moved += step;
    allowance -= step;
    if (step === d) path.shift();
  }
  return moved;
}

export function createFieldRun(id, seed = 1, notify = () => {}) {
  const gifts = id === 'gifts',
    rng = random(seed),
    s = { id, phase: 'ready', stage: 0, seconds: 0, bank: 0, records: [], level: null };
  let l;
  function startStage(n) {
    const map = maps[id][n],
      player = { ...spot(map.from), direction: 'right', gait: 0 },
      exit = spot(map.to);
    l = s.level = {
      map,
      player,
      exit,
      tokens: map.tokens.map((p, i) => ({ ...spot(p), i, taken: false })),
      stands: [],
      sheep: [],
      clover: (map.clover || []).map(spot),
      gate: map.gate ? spot(map.gate) : null,
      gateOpen: false,
      patrol: map.patrol.map(spot),
      guard: { ...spot(map.patrol[0]), direction: 'right' },
      patrolIndex: 1,
      guardPath: [],
      path: [],
      intent: null,
      age: 0,
      steps: 0,
      grace: 0,
      cooldown: 0,
      boost: 0,
      cargo: false,
      wrong: 0,
      bumps: 0,
      losses: 0,
      chain: 0,
      chainPoints: 0,
      lastToken: -100,
      emptyCalls: 0,
      fx: [],
      message: map.clue,
    };
    if (gifts) {
      const marks = [...map.marks];
      for (let i = marks.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [marks[i], marks[j]] = [marks[j], marks[i]];
      }
      l.stands = map.stands.map((p, i) => ({ ...spot(p), i, mark: marks[i], checked: false }));
    } else {
      l.sheep = map.homes.map((p, i) => ({
        ...spot(p),
        i,
        name: sheepNames[i],
        mode: n && i < 2 ? 'follow' : 'lost',
        direction: 'right',
        path: [],
        navIn: 0,
        gait: 0,
        grace: 0,
      }));
    }
    s.stage = n;
    s.phase = 'ready';
  }
  function begin() {
    if (s.phase === 'ready') s.phase = 'playing';
  }
  function feedback(text, p, type = 'good', points = 0) {
    l.message = text;
    l.fx.push({ x: p.x, y: p.y, t: 0.92, type, points });
    if (l.fx.length > 13) l.fx.shift();
    notify({ text, type, points });
  }
  function scoreParts(finished = false) {
    const tokens = l.tokens.filter((t) => t.taken).length,
      collected = gifts ? Number(l.cargo) : l.sheep.filter((k) => k.mode === 'safe').length;
    const base = gifts ? collected * 980 : collected * 330;
    const routeBonus = finished
      ? Math.max(0, Math.round(350 - Math.max(0, l.steps - (gifts ? 470 : 590)) * 0.43))
      : 0;
    const pace = finished
      ? Math.max(0, Math.round(630 - Math.max(0, l.age - (gifts ? 12 : 19)) * 12.7))
      : 0;
    const care = finished
      ? Math.max(0, 450 - l.wrong * 115 - l.bumps * 98 - l.losses * 70 - l.emptyCalls * 12)
      : 0;
    return {
      base,
      delivery: finished ? 710 : 0,
      stars: tokens * 185,
      chain: l.chainPoints,
      route: routeBonus,
      pace,
      care,
    };
  }
  function livePoints() {
    return s.bank + Object.values(scoreParts()).reduce((a, b) => a + b, 0);
  }
  function complete() {
    if (s.phase !== 'playing') return;
    const parts = scoreParts(true),
      points = Object.values(parts).reduce((a, b) => a + b, 0);
    s.bank += points;
    s.records.push({
      name: l.map.name,
      points,
      parts,
      seconds: l.age,
      stars: l.tokens.filter((t) => t.taken).length,
      misses: l.wrong + l.bumps + l.losses,
      meters: Math.round(l.steps),
      count: gifts ? Number(l.cargo) : l.sheep.filter((k) => k.mode === 'safe').length,
    });
    s.phase = s.stage === 2 ? 'done' : 'between';
    feedback(
      gifts
        ? s.stage === 2
          ? '세 예물을 드렸어요!'
          : '예물을 실었어요!'
        : '세 마리 모두 우리에 도착!',
      l.exit,
      'clear',
      points,
    );
  }
  function nextStage() {
    if (s.phase === 'between') startStage(s.stage + 1);
  }
  function tokenCheck() {
    for (const t of l.tokens)
      if (!t.taken && distance(t, l.player) < 15) {
        t.taken = true;
        l.chain = s.seconds - l.lastToken <= 5.5 ? l.chain + 1 : 1;
        l.lastToken = s.seconds;
        const chain = (l.chain - 1) * 65;
        l.chainPoints += chain;
        feedback(
          '별 조각 ' +
            l.tokens.filter((v) => v.taken).length +
            '/3' +
            (l.chain > 1 ? ' · ' + l.chain + '연속' : ''),
          t,
          'star',
          185 + chain,
        );
      }
  }
  function whistle() {
    if (l.cooldown > 0) {
      feedback('호루라기 준비 중 · ' + l.cooldown.toFixed(1) + '초', l.player, 'info');
      return;
    }
    l.cooldown = 1.25;
    l.boost = 2.65;
    const nearby = l.sheep.filter(
      (a) => a.mode !== 'safe' && distance(a, l.player) < 79 && lineOpen(l, l.player, a),
    );
    if (!nearby.length) {
      l.emptyCalls++;
      feedback('양 가까이에서 불러요.', l.player, 'info');
      return;
    }
    for (const a of nearby) {
      a.mode = 'follow';
      a.grace = 2.9;
      a.navIn = 0;
    }
    feedback(nearby.map((a) => a.name).join('·') + '가 따라와요.', l.player, 'whistle');
  }
  function openGate() {
    l.gateOpen = true;
    for (const a of l.sheep) a.navIn = 0;
    feedback('빗장을 열었어요 · 지름길 개방', l.gate, 'gate');
  }
  function act(target) {
    if (!['ready', 'playing'].includes(s.phase)) return;
    begin();
    const p = l.player;
    if (l.gate && !l.gateOpen && distance(p, l.gate) < 44 && (target === 'gate' || !target)) {
      openGate();
      return;
    }
    if (gifts) {
      const stand = l.stands.find(
        (v) => distance(p, v) < 25 && (!target || target === 'stand' + v.i),
      );
      if (stand && !l.cargo) {
        if (stand.mark === l.map.marks[0]) {
          l.cargo = true;
          feedback(
            l.map.item +
              '을 찾았어요! ' +
              (s.stage === 2 ? '집으로 가서 드려요.' : '출발 문으로 가져가요.'),
            stand,
            'gift',
            980,
          );
        } else if (!stand.checked) {
          l.wrong++;
          feedback(symbols[stand.mark] + ' 무늬예요. ' + l.map.clue + '을 찾아요.', stand, 'miss');
        } else feedback('확인한 상점이에요. ' + l.map.clue, stand, 'info');
        stand.checked = true;
        return;
      }
      if (distance(p, l.exit) < 28) {
        if (l.cargo) complete();
        else feedback(l.map.clue + '을 먼저 찾아요.', l.exit, 'info');
      } else if (!l.cargo) feedback(l.map.clue + '을 찾아요.', p, 'info');
    } else if (target !== 'exit') {
      whistle();
    }
  }
  function markers() {
    return [
      ...(gifts
        ? l.stands.map((v) => ({ ...v, key: 'stand' + v.i, label: symbols[v.mark] + ' 무늬 상점' }))
        : l.sheep
            .filter((v) => v.mode !== 'safe')
            .map((v) => ({ ...v, key: 'sheep' + v.i, label: v.name }))),
      ...(!l.gateOpen && l.gate ? [{ ...l.gate, key: 'gate', label: '울타리 빗장' }] : []),
      ...l.tokens
        .filter((t) => !t.taken)
        .map((t) => ({ ...t, key: 'star' + t.i, label: '별 조각 ' + (t.i + 1) })),
      {
        ...l.exit,
        key: 'exit',
        label: gifts ? (s.stage === 2 ? '예물을 드릴 집' : '예물 출발 문') : '양 우리',
      },
    ];
  }
  function seek(point, key) {
    if (!['ready', 'playing'].includes(s.phase)) return;
    begin();
    const targets = markers();
    const inkDistance = (v) => {
      const lift = v.key.startsWith('stand')
        ? 13
        : v.key === 'exit' && gifts && s.stage === 2
          ? 10
          : 4;
      return Math.hypot(point.x - v.x, (point.y - v.y + lift) * (lift > 4 ? 0.76 : 1));
    };
    const target = key
      ? targets.find((v) => v.key === key)
      : targets
          .filter((v) => inkDistance(v) < 17.5)
          .sort((a, b) => inkDistance(a) - inkDistance(b))[0];
    let to = target || point;
    l.intent = target?.key || null;
    if (target?.key === 'gate' && !l.gateOpen) {
      const c = cell(l.gate);
      to =
        [c - 1, c + 1, c - COLS, c + COLS]
          .filter((i) => tileOpen(l, i))
          .map(center)
          .filter((v) => {
            const path = route(l, l.player, v);
            return path.length && distance(path.at(-1), v) < 1;
          })
          .sort((a, b) => distance(a, l.player) - distance(b, l.player))[0] || l.player;
    }
    l.path = route(l, l.player, to);
  }
  function followSheep(dt) {
    const nearFold = distance(l.player, l.exit) < 34;
    for (const a of l.sheep) {
      if (a.mode !== 'follow') continue;
      a.grace = Math.max(0, a.grace - dt);
      if (
        !nearFold &&
        a.grace === 0 &&
        l.boost <= 0 &&
        distance(a, l.player) > 27 &&
        l.clover.some((v) => distance(v, a) < 17)
      ) {
        a.mode = 'graze';
        l.losses++;
        feedback(a.name + '가 풀밭에 멈췄어요. 가까이서 불러요.', a, 'clover');
        continue;
      }
      const offset = [
        [-9, 7],
        [7, 7],
        [0, 15],
      ][a.i];
      let to = nearFold
        ? { x: l.exit.x + offset[0], y: l.exit.y + offset[1] - 7 }
        : { x: l.player.x + offset[0], y: l.player.y + offset[1] };
      if (!valid(l, to)) to = nearFold ? l.exit : l.player;
      a.navIn -= dt;
      if (a.navIn <= 0) {
        a.path = route(l, a, to);
        a.navIn = 0.2 + a.i * 0.025;
      }
      const moved = walk(a, a.path, l.boost > 0 ? 83 : 58 + a.i * 1.7, dt);
      a.gait += moved * 0.21;
      if (nearFold && distance(a, l.exit) < 18) {
        a.mode = 'safe';
        a.path = [];
        feedback(
          a.name + ' 도착 · ' + l.sheep.filter((v) => v.mode === 'safe').length + '/3',
          a,
          'sheep',
          330,
        );
      }
    }
    if (l.sheep.every((a) => a.mode === 'safe')) complete();
  }
  function tick(dt, axis = { x: 0, y: 0 }) {
    if (s.phase === 'ready' && (axis.x || axis.y)) begin();
    if (s.phase !== 'playing') return;
    l.age += dt;
    s.seconds += dt;
    l.cooldown = Math.max(0, l.cooldown - dt);
    l.boost = Math.max(0, l.boost - dt);
    l.grace = Math.max(0, l.grace - dt);
    const startSteps = l.steps;
    if (axis.x || axis.y) {
      l.path = [];
      l.intent = null;
      const mag = Math.hypot(axis.x, axis.y),
        dx = (axis.x / mag) * 75 * dt,
        dy = (axis.y / mag) * 75 * dt;
      const before = { ...l.player };
      const horizontal = { x: l.player.x + dx, y: l.player.y };
      if (valid(l, horizontal)) l.player.x = horizontal.x;
      const vertical = { x: l.player.x, y: l.player.y + dy };
      if (valid(l, vertical)) l.player.y = vertical.y;
      const d = distance(before, l.player);
      l.steps += d;
      l.player.gait += d * 0.21;
      l.player.direction = direction(dx, dy, l.player.direction);
    } else {
      const d = walk(l.player, l.path, 75, dt);
      l.steps += d;
      l.player.gait += d * 0.21;
      if (!l.path.length && l.intent) {
        const key = l.intent;
        l.intent = null;
        if (!key.startsWith('star')) act(key);
      }
    }
    l.player.walking = l.steps > startSteps + 0.004;
    if (s.phase !== 'playing') return;
    tokenCheck();
    if (!l.guardPath.length) {
      const target = l.patrol[l.patrolIndex];
      l.guardPath = route(l, l.guard, target);
      if (distance(l.guard, target) < 1) {
        l.patrolIndex = (l.patrolIndex + 1) % l.patrol.length;
        l.guardPath = route(l, l.guard, l.patrol[l.patrolIndex]);
      }
    }
    walk(l.guard, l.guardPath, (gifts ? 35 : 26) + s.stage * 3, dt);
    if (!l.grace && distance(l.player, l.guard) < 14) {
      l.bumps++;
      l.grace = 2.8;
      l.lastToken = -100;
      l.chain = 0;
      feedback(
        gifts ? '낙타가 지나가요 · 연속 별이 끊겼어요.' : '거위가 길을 건너요 · 잠시 길을 내줘요.',
        l.guard,
        'miss',
      );
    }
    if (!gifts) followSheep(dt);
    l.fx.forEach((f) => (f.t -= dt));
    l.fx = l.fx.filter((f) => f.t > 0);
  }
  startStage(0);
  return { s, begin, seek, act, markers, nextStage, livePoints, tick };
}

const palettes = {
  market: ['#d9bd9b', '#bca082', '#905969', '#e1b584', '#d4ba98'],
  court: ['#cdc2a5', '#a5a693', '#597f76', '#cfab80', '#d8c4a2'],
  house: ['#d0b4a4', '#ac93a0', '#80647d', '#d2a183', '#ddc2a1'],
  meadow: ['#adc5a2', '#7ba58e', '#668879', '#bab991', '#d0cb9e'],
  brook: ['#a4bfac', '#71a196', '#6d9181', '#b6bf9d', '#cfcea6'],
  fold: ['#b8be9f', '#88a083', '#8b7e75', '#b5ae90', '#d5c79d'],
};
function poly(c, pts, fill, edge, weight = 1) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = weight;
    c.stroke();
  }
}
function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
function box(c, x, y, w, h, r, fill, edge) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 0.85;
    c.stroke();
  }
}
function stroke(c, x, y, xx, yy, col, w = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function sprite(c, x, y, scale, draw) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  draw();
  c.restore();
}
function star(c, x, y, r, fill = '#ffde89') {
  const p = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4,
      rr = i % 2 ? r * 0.28 : r;
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  });
  poly(c, p, fill);
}
function glow(c, x, y, r) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,234,155,.74)');
  g.addColorStop(1, 'rgba(255,213,121,0)');
  oval(c, x, y, r, r, g);
}
function text(c, t, x, y, size = 8, col = '#493e49') {
  c.fillStyle = col;
  c.font = '700 ' + size + 'px Pretendard, system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t, x, y);
}
function tree(c, x, y, s = 1) {
  sprite(c, x, y, s, () => {
    oval(c, 2, 2, 13, 4, '#445e5438');
    box(c, -2, -13, 4, 16, 1, '#846b50');
    for (const [xx, yy, r, hue] of [
      [0, -19, 11, '#52786b'],
      [-6, -13, 8, '#6d9274'],
      [7, -15, 8, '#688570'],
      [-2, -22, 8, '#789a77'],
    ])
      oval(c, xx, yy, r, r * 0.84, hue);
    for (const [xx, yy] of [
      [-6, -23],
      [-3, -25],
      [4, -21],
      [-8, -16],
    ])
      stroke(c, xx, yy, xx + 3, yy - 1, '#9ab18c', 0.9);
  });
}
function house(c, x, y, w, h, palette) {
  c.save();
  c.translate(x, y);
  poly(
    c,
    [
      [3, 6],
      [w - 3, 6],
      [w + 2, h - 3],
      [w - 5, h + 2],
      [4, h],
    ],
    '#65584f47',
  );
  box(c, 2, 5, w - 4, h - 7, 2, '#c69f7e', '#997963');
  const ridge = h * 0.33;
  poly(
    c,
    [
      [1, ridge + 6],
      [w * 0.2, 1],
      [w * 0.82, 0],
      [w - 1, ridge + 4],
      [w - 4, ridge + 7],
      [3, ridge + 10],
    ],
    palette[2],
    '#8f756e',
    0.8,
  );
  poly(
    c,
    [
      [w * 0.2, 1],
      [w * 0.82, 0],
      [w * 0.75, 4],
      [w * 0.19, 5],
    ],
    '#d5b491',
  );
  for (let i = 7; i < w - 5; i += 5.7) {
    stroke(c, i, ridge + 6, i + 2.5, 6, palette[3], 0.7);
    stroke(c, i + 1.3, ridge + 4, i + 3, 6, '#674e5a66', 0.65);
  }
  box(c, w * 0.46, h - 14, 8, 12, 3, '#826759');
  box(c, w * 0.47, h - 12, 4, 10, 1, '#6d5953');
  if (w > 38) {
    box(c, 7, h - 17, 9, 6, 1, '#8d705d');
    box(c, 8, h - 16, 6, 4, 1, '#f6ce87');
    stroke(c, 11, h - 16, 11, h - 12, '#90735c', 0.7);
  }
  const lampX = w * 0.46 + 10;
  glow(c, lampX, h - 11, 4.7);
  box(c, lampX - 1.25, h - 12.9, 2.5, 3.6, 0.4, '#f1c878', '#856b51');
  box(c, w * 0.47 - 1, h - 3.6, 11, 1.8, 0.65, '#ad8466');
  for (let i = 5; i < w - 2; i += 10) stroke(c, i, h - 4, i + 3, h - 4, '#af8f78', 0.7);
  c.restore();
}
function horizonArt(map) {
  const cv = document.createElement('canvas');
  cv.width = FRAME_W * 2;
  cv.height = FRAME_H * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  const farm = !!map.homes,
    pal = palettes[map.theme],
    g = c.createLinearGradient(0, 0, 0, SKY + 3);
  g.addColorStop(0, farm ? '#445d74' : '#575670');
  g.addColorStop(1, farm ? '#aab1a1' : '#cfab92');
  c.fillStyle = pal[1];
  c.fillRect(0, 0, FRAME_W, FRAME_H);
  c.fillStyle = g;
  c.fillRect(0, 0, FRAME_W, SKY + 2);
  for (let i = 0; i < 24; i++) {
    const x = (i * 67 + 20) % FRAME_W,
      y = (i * 13 + 2) % 21;
    if (i % 4) oval(c, x, y, 0.65, 0.65, '#fff1d0aa');
    else star(c, x, y, 1.5, '#ffedc4');
  }
  glow(c, FRAME_W - 51, 8, 5);
  star(c, FRAME_W - 51, 8, 3.1);
  poly(
    c,
    [
      [0, 22],
      [29, 15],
      [42, 18],
      [70, 11],
      [92, 19],
      [128, 13],
      [148, 18],
      [174, 11],
      [209, 21],
      [238, 14],
      [268, 19],
      [304, 12],
      [333, 17],
      [353, 13],
      [FRAME_W, 18],
      [FRAME_W, SKY],
      [0, SKY],
    ],
    farm ? '#778d88' : '#95848b',
  );
  if (farm) {
    for (let i = 0; i < 18; i++) {
      const x = i * 21 - 3,
        h = 4 + ((i * 7) % 9);
      poly(
        c,
        [
          [x, SKY],
          [x + 3.3, SKY - h],
          [x + 6.3, SKY],
        ],
        '#678279',
      );
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const x = i * 17 - 5,
        h = 4 + ((i * 7) % 10);
      box(c, x, SKY - h, 15, h + 2, 1, '#97857e');
      if (i % 3 === 0)
        poly(
          c,
          [
            [x - 1, SKY - h],
            [x + 6, SKY - h - 4],
            [x + 17, SKY - h],
          ],
          '#8b7377',
        );
      if (i % 2 === 0) box(c, x + 5, SKY - 5, 2, 2, 1, '#e3c392');
    }
  }
  return cv;
}
function floorArt(map) {
  const cv = document.createElement('canvas');
  cv.width = WIDTH * 2;
  cv.height = HEIGHT * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const pal = palettes[map.theme],
    farm = !!map.homes,
    g = c.createLinearGradient(0, 0, WIDTH, HEIGHT);
  g.addColorStop(0, pal[0]);
  g.addColorStop(1, pal[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  const rand = random(336 + map.name.length * 21);
  for (let i = 0; i < 390; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (farm) {
      stroke(c, x, y, x - 1.7, y - 2.1, '#74998566', 0.7);
      stroke(c, x, y, x + 1.7, y - 3.5, '#b6c5a37d', 0.8);
      if (i % 19 === 0) {
        oval(c, x + 1, y - 2, 1.4, 1.1, '#f0d5ad');
        oval(c, x + 2, y - 1.2, 0.85, 0.7, '#c19f75');
      }
    } else {
      stroke(c, x, y, x + 2 + rand() * 3, y - 0.3, '#9d8b783e', 0.75);
      if (i % 4 === 0) oval(c, x + 3, y + 1, 1.5, 0.65, '#e1cba780');
    }
  }
  const dim = { map, gateOpen: false };
  const walkpath = route(dim, spot(map.from), spot(map.to));
  c.beginPath();
  c.moveTo(spot(map.from).x, spot(map.from).y);
  for (const v of walkpath) c.lineTo(v.x, v.y);
  c.strokeStyle = farm ? '#d3c89a99' : '#e1caa180';
  c.lineWidth = farm ? 19 : 24;
  c.stroke();
  const houseSeen = new Set();
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const type = map.tiles[row][col],
        x = col * TILE,
        y = row * TILE,
        i = row * COLS + col;
      if (type === 'H' && !houseSeen.has(i)) {
        let w = 1,
          h = 1;
        while (col + w < COLS && map.tiles[row][col + w] === 'H' && !houseSeen.has(i + w)) w++;
        while (
          row + h < ROWS &&
          Array.from(
            { length: w },
            (_, j) => map.tiles[row + h][col + j] === 'H' && !houseSeen.has(i + h * COLS + j),
          ).every(Boolean)
        )
          h++;
        for (let yy = 0; yy < h; yy++)
          for (let xx = 0; xx < w; xx++) houseSeen.add(i + yy * COLS + xx);
        house(c, x, y, w * TILE, h * TILE, pal);
      } else if (type === 'T') {
        tree(c, x + 16, y + 24, 0.97);
        tree(c, x + 5, y + 27, 0.53);
      } else if (type === 'X') {
        box(c, x + 2, y + 5, 25, 21, 2, '#9b795d', '#8e7059');
        box(c, x + 4, y + 2, 24, 12, 2, pal[2]);
        for (let j = 0; j < 3; j++)
          poly(
            c,
            [
              [x + 5 + 8 * j, y + 2],
              [x + 9 + 8 * j, y + 2],
              [x + 8 + 8 * j, y + 14],
              [x + 4 + 8 * j, y + 14],
            ],
            '#d6bc95',
          );
        box(c, x + 3, y + 15, 23, 4, 1, '#d1a77b');
        for (const n of [7, 13, 19]) {
          oval(c, x + n, y + 16, 2.4, 2.1, (col + row) % 2 ? '#a85e53' : '#7a8d71');
          oval(c, x + n - 0.6, y + 15.3, 0.7, 0.5, '#dfb18a');
        }
        stroke(c, x + 4, y + 21, x + 25, y + 21, '#b99169', 0.85);
      } else if (type === 'F') {
        box(c, x + 12, y, 5, 30, 1, '#ae8b66');
        stroke(c, x + 13, y, x + 13, y + 30, '#d6b181', 1.1);
        for (const yy of [3, 25]) {
          box(c, x + 10, y + yy - 2, 9, 5, 1.4, '#9b7e60');
          stroke(c, x + 11, y + yy - 1, x + 17, y + yy - 1, '#c7a278', 0.9);
        }
      } else if (type === 'W') {
        c.fillStyle = '#81a9ad';
        c.fillRect(x, y, TILE, TILE);
        for (let j = 0; j < 4; j++)
          stroke(
            c,
            x + 3 + ((j * 9) % 15),
            y + 4 + j * 6,
            x + 8 + ((j * 9) % 15),
            y + 4 + j * 6,
            '#b6c9bc',
            0.9,
          );
        for (const [dc, dr, ax, ay, bx, by] of [
          [-1, 0, 0, 0, 0, 30],
          [1, 0, 30, 0, 30, 30],
          [0, -1, 0, 0, 30, 0],
          [0, 1, 0, 30, 30, 30],
        ]) {
          if (map.tiles[row + dr]?.[col + dc] !== 'W')
            stroke(c, x + ax, y + ay, x + bx, y + by, '#a8b69a', 2.8);
        }
      }
    }
  for (const a of map.clover || []) {
    const p = spot(a);
    oval(c, p.x, p.y, 14, 8, '#8ba077');
    for (let j = 0; j < 6; j++) {
      const xx = p.x - 10 + ((j * 7) % 19),
        yy = p.y - 4 + ((j * 3) % 8);
      for (const m of [0, 2, 4])
        oval(c, xx + Math.cos(m) * 1.8, yy + Math.sin(m) * 1.4, 1.8, 1.4, '#648969');
    }
  }
  const dusk = c.createRadialGradient(
    WIDTH * 0.5,
    HEIGHT * 0.54,
    92,
    WIDTH * 0.5,
    HEIGHT * 0.54,
    218,
  );
  dusk.addColorStop(0, 'rgba(66,62,82,0)');
  dusk.addColorStop(1, 'rgba(65,59,80,.135)');
  c.fillStyle = dusk;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  return cv;
}
function markArt(c, mark, x, y) {
  sprite(c, x, y, 1, () => {
    if (mark === 'sun') {
      oval(c, 0, 0, 2.2, 2.2, '#ffe4a9');
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4;
        stroke(
          c,
          Math.cos(t) * 3.3,
          Math.sin(t) * 3.3,
          Math.cos(t) * 4.6,
          Math.sin(t) * 4.6,
          '#ffdfa0',
          0.9,
        );
      }
    } else if (mark === 'star') star(c, 0, 0, 5, '#fff0bd');
    else if (mark === 'moon') {
      oval(c, 0, 0, 4, 4, '#fce8b5');
      oval(c, 1.9, -1.6, 3.6, 3.6, '#696f83');
    } else if (mark === 'leaf') {
      poly(
        c,
        [
          [-4, 4],
          [-3, -1],
          [1, -4],
          [5, -4],
          [3, 1],
          [-1, 3],
        ],
        '#e3deb0',
      );
      stroke(c, -4, 4, 2, -2, '#8f9b74', 0.7);
    } else if (mark === 'flower') {
      for (let i = 0; i < 5; i++) {
        const t = (i * Math.PI * 2) / 5;
        oval(c, Math.cos(t) * 2.4, Math.sin(t) * 2.4, 2, 1.8, '#efc7bc');
      }
      oval(c, 0, 0, 1.7, 1.7, '#f5df96');
    } else
      for (const yy of [-2.2, 1.2]) {
        c.beginPath();
        c.moveTo(-4, yy);
        c.quadraticCurveTo(-2, yy - 3, 0, yy);
        c.quadraticCurveTo(2, yy + 2, 4, yy);
        c.strokeStyle = '#d7eeea';
        c.lineWidth = 1.25;
        c.stroke();
      }
  });
}
function stall(c, p, taken) {
  sprite(c, p.x, p.y, 1, () => {
    oval(c, 1, 4, 14, 4, '#6a675747');
    box(c, -10, -7, 20, 11, 2, '#a77d5d');
    stroke(c, -10, -5, -10, -17, '#876b55', 1.55);
    stroke(c, 10, -5, 10, -17, '#876b55', 1.55);
    poly(
      c,
      [
        [-13, -12],
        [-9, -20],
        [9, -20],
        [13, -12],
      ],
      taken ? '#9f9c8c' : '#916e76',
    );
    for (const x of [-8, 0, 8])
      poly(
        c,
        [
          [x - 2, -20],
          [x + 1, -20],
          [x + 2, -12],
          [x - 2, -12],
        ],
        '#ddbf96',
      );
    box(c, -12, -13, 24, 3, 1, '#b78d77');
    box(c, -11, -4, 22, 3, 1, '#d2a678');
    for (const x of [-6, 0, 6]) oval(c, x, -5.2, 2.2, 2.4, taken ? '#b4a385' : '#dfbd79');
    box(c, -6, -29, 12, 12, 3, '#696f83', '#ecdaac');
    markArt(c, p.mark, 0, -23);
    if (p.checked) text(c, '✓', 0, 1, 6, '#eff0c5');
  });
}
function animal(c, a, gait, sheep = true, goose = false) {
  const side = a.direction === 'left' ? -1 : 1;
  sprite(c, a.x, a.y, 1, () => {
    c.scale(side, 1);
    oval(c, 0, 2, 10, 3, '#52625642');
    if (sheep) {
      const wool = ['#fff0cf', '#e8cfab', '#d9dce0'][a.i],
        face = ['#7a6763', '#7e6860', '#777685'][a.i];
      for (const [x, phase] of [
        [-6, 0],
        [4, 2],
      ])
        stroke(c, x, -4, x + Math.sin(gait + phase) * 1.2, 1.3, face, 2.2);
      for (const [x, y, r] of [
        [-5, -8, 4.5],
        [0, -10, 5.3],
        [5, -8, 4.5],
        [0, -6.7, 6],
        [-6.7, -5.8, 3.6],
      ])
        oval(c, x, y, r, r * 0.84, wool);
      oval(c, 8, -8.6, 4.2, 4, face);
      oval(c, 6.8, -11.8, 2.3, 1.7, face);
      oval(c, 9.4, -9.4, 0.72, 0.72, '#fff3d5');
      stroke(c, 5.1, -8, 5.8, -5.6, ['#b47470', '#758aab', '#99a17a'][a.i], 1.3);
      if (a.mode === 'graze' || a.mode === 'lost')
        text(c, a.mode === 'graze' ? '♣' : '♪', 0, -18, 8, '#475d59');
    } else if (goose) {
      oval(c, -1, -5, 7, 4.3, '#f5e8d1');
      oval(c, 5, -10, 2.8, 4.3, '#eee1c7');
      oval(c, 6.3, -13, 3.2, 2.8, '#efe3ce');
      poly(
        c,
        [
          [8, -13],
          [12, -12],
          [8, -11],
        ],
        '#c48a54',
      );
      oval(c, 7, -13.8, 0.6, 0.6, '#66595a');
      stroke(c, -1, -1, -2, 1, '#c78756', 1.2);
    } else {
      for (const x of [-8, 5]) stroke(c, x, -8, x + Math.sin(gait + x) * 1.6, 2, '#9c7355', 2);
      poly(
        c,
        [
          [-11, -7],
          [-9, -13],
          [-6, -12],
          [-3, -18],
          [0, -13],
          [3, -16],
          [7, -12],
          [10, -17],
          [11, -23],
          [15, -23],
          [17, -20],
          [14, -18],
          [13, -13],
          [10, -7],
          [6, -4],
          [-7, -4],
        ],
        '#cb9967',
        '#9c795d',
        0.8,
      );
      box(c, -5, -12, 11, 6, 1.2, '#9c6470');
      stroke(c, -4, -10, 5, -10, '#e1bf89', 1);
      oval(c, 14, -21, 0.65, 0.65, '#594a4c');
      stroke(c, -9, -10, -14, -6, '#a47e5c', 1);
    }
  });
}
function drawLevel(c, base, game, profile, quiet, peers = []) {
  const { s } = game,
    l = s.level,
    gifts = s.id === 'gifts',
    pulse = quiet ? 0 : Math.sin(s.seconds * 4);
  c.drawImage(base, 0, 0, WIDTH, HEIGHT);
  const exit = l.exit;
  sprite(c, exit.x, exit.y, 1, () => {
    oval(c, 0, 1, 20, 11, gifts ? '#ffe09f80' : '#cbe0aa99');
    c.beginPath();
    c.ellipse(0, 1, 18, 10, 0, 0, Math.PI * 2);
    c.setLineDash([3, 2]);
    c.strokeStyle = '#fbf0c6';
    c.lineWidth = 1.5;
    c.stroke();
    c.setLineDash([]);
    if (gifts && s.stage === 2) {
      house(c, -14, -21, 27, 23, palettes.house);
      star(c, 0, -26 + pulse * 0.5, 5);
    } else if (gifts) {
      for (const x of [-12, 12]) {
        stroke(c, x, 1, x, -14, '#98775b', 2);
        poly(
          c,
          [
            [x, -15],
            [x + 7, -13],
            [x, -9],
          ],
          '#b46f74',
        );
      }
      star(c, 0, -10, 4.7);
    } else {
      for (const x of [-15, -8, 8, 15]) stroke(c, x, -7, x, -14, '#97795f', 2);
      stroke(c, -16, -11, 16, -11, '#c6a67c', 2.1);
      star(c, 1, -17, 3.4);
    }
  });
  if (l.gate)
    sprite(c, l.gate.x, l.gate.y, 1, () => {
      for (const yy of [-13, 13]) box(c, -3, yy - 2, 6, 5, 1, '#977854', '#d2b689');
      if (l.gateOpen) {
        stroke(c, 0, -13, 13, -13, '#b48a61', 3);
        stroke(c, 0, 13, 13, 13, '#b48a61', 3);
      } else {
        box(c, -2.8, -13, 5.6, 26, 1, '#9c8061');
        stroke(c, -2, -11, 2, 11, '#d8b681', 1.6);
        box(c, -7, -4, 14, 8, 2, '#73685e');
        text(c, '빗장', 0, 0, 6, '#f7e7bd');
      }
    });
  for (const p of l.tokens)
    if (!p.taken) {
      const bob = quiet ? 0 : Math.sin(s.seconds * 3 + p.i) * 1.3;
      oval(c, p.x, p.y + 1, 4, 1.7, '#77694c48');
      glow(c, p.x, p.y - 6, 8);
      star(c, p.x, p.y - 6 + bob, 5, '#fff2b5');
      star(c, p.x, p.y - 6 + bob, 2.3, '#dfae5d');
    }
  if (l.path.length) {
    const t = l.path.at(-1);
    c.beginPath();
    c.ellipse(t.x, t.y, 6, 3.5, 0, 0, Math.PI * 2);
    c.strokeStyle = '#fff3cc';
    c.lineWidth = 1.3;
    c.stroke();
  }
  const entities = [
    ...l.stands.map((a) => ({ y: a.y, draw: () => stall(c, a, l.cargo) })),
    ...l.sheep.map((a) => ({ y: a.y, draw: () => animal(c, a, quiet ? 0 : a.gait) })),
    { y: l.guard.y, draw: () => animal(c, l.guard, quiet ? 0 : s.seconds * 7, false, !gifts) },
    {
      y: l.player.y,
      draw: () => {
        c.beginPath();
        c.ellipse(l.player.x, l.player.y, 7, 3.1, 0, 0, Math.PI * 2);
        c.strokeStyle = '#fff2ba';
        c.lineWidth = 1.15;
        c.stroke();
        drawAvatar(c, profile || {}, l.player.x, l.player.y, 0.415, {
          direction: l.player.direction,
          time: quiet ? 0 : s.seconds,
          step: quiet || !l.player.walking ? 0 : l.player.gait,
          shadow: true,
        });
        if (l.cargo) star(c, l.player.x + 8, l.player.y - 16, 3.1, '#ffe6ab');
      },
    },
  ];
  for (const friend of peers) {
    const g = friend.game;
    if (g?.stage !== s.stage || !Number.isFinite(g.x) || !Number.isFinite(g.y)) continue;
    const x = g.x * WIDTH,
      y = g.y * HEIGHT;
    entities.push({
      y,
      draw: () => {
        c.save();
        c.globalAlpha = 0.65;
        drawAvatar(c, friend, x, y, 0.32, {
          direction: g.direction || 'front',
          time: 0,
          shadow: false,
        });
        c.restore();
      },
    });
  }
  entities.sort((a, b) => a.y - b.y).forEach((v) => v.draw());
  for (const f of l.fx) {
    const life = f.t / 0.92;
    c.save();
    c.globalAlpha = Math.min(1, life * 2);
    if (!quiet) {
      c.beginPath();
      c.ellipse(
        f.x,
        f.y,
        4 + (1 - life) * (f.type === 'whistle' ? 32 : 12),
        2 + (1 - life) * (f.type === 'whistle' ? 14 : 5),
        0,
        0,
        Math.PI * 2,
      );
      c.strokeStyle = f.type === 'miss' ? '#dc9b91' : '#fce4a0';
      c.lineWidth = 1.1;
      c.stroke();
      if (f.points)
        for (let i = 0; i < 4; i++) {
          const ang = i * 1.67 + 0.7;
          star(
            c,
            f.x + Math.cos(ang) * (5 + 7 * (1 - life)),
            f.y - 7 + Math.sin(ang) * 6 - 7 * (1 - life),
            1.2,
            '#fff1b2',
          );
        }
    }
    if (f.points) {
      const y = f.y - 24 - (quiet ? 0 : (1 - life) * 9);
      box(c, f.x - 13, y - 4.5, 26, 9, 4, '#536052');
      text(c, '+' + f.points, f.x, y, 7, '#ffe9af');
    }
    c.restore();
  }
}

function fieldStation(id, ctx) {
  const { element, button, field, footer, onCleanup } = ctx,
    gifts = id === 'gifts';
  field.classList.add('cf-field');
  footer.classList.add('cf-footer');
  const panel = element('div', 'cf-mapbook'),
    head = element('div', 'cf-map-heading'),
    title = element('strong', 'cf-place'),
    score = element('span', 'cf-points');
  const objective = element('p', 'cf-objective'),
    canvas = document.createElement('canvas');
  canvas.width = FRAME_W * 2;
  canvas.height = FRAME_H * 2;
  canvas.className = 'cf-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  let zoomed = false;
  const view = { scale: 1, x: 0, y: 0 };
  const zoomButton = button(
    '확대',
    () => {
      zoomed = !zoomed;
      zoomButton.textContent = zoomed ? '전체' : '확대';
      zoomButton.setAttribute('aria-pressed', String(zoomed));
      reframe(1, true);
      draw();
    },
    'cf-zoom',
  );
  zoomButton.setAttribute('aria-label', '캐릭터를 따라 지도를 확대');
  zoomButton.setAttribute('aria-pressed', 'false');
  head.append(title, score, zoomButton);
  panel.append(head, objective, canvas);
  field.append(panel);
  const c = canvas.getContext('2d'),
    services = [],
    keys = new Set(),
    touch = new Map();
  const quiet = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  let closed = false,
    done = false,
    background,
    horizon,
    rendered = -1,
    controlsKey = '',
    hudKey = '',
    audio,
    lastScore = -1,
    lastMoveAt = -1,
    lastMove = '',
    intermission = null;
  function listen(el, event, fn, opts) {
    el.addEventListener(event, fn, opts);
    services.push(() => el.removeEventListener(event, fn, opts));
  }
  function wake() {
    if (ctx.effectsEnabled?.() === false) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        audio ||= new Audio();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
      }
    } catch {}
  }
  function chime(type) {
    if (!audio || audio.state !== 'running' || ctx.effectsEnabled?.() === false) return;
    const pitches =
      type === 'miss'
        ? [247, 196]
        : type === 'whistle'
          ? [698, 932]
          : type === 'clear'
            ? [523, 659, 784]
            : type === 'info'
              ? []
              : [659, 880];
    try {
      pitches.forEach((n, i) => {
        const start = audio.currentTime + i * 0.065,
          osc = audio.createOscillator(),
          gain = audio.createGain();
        osc.type = type === 'whistle' ? 'sine' : 'triangle';
        osc.frequency.value = n;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.011);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.17);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(start);
        osc.stop(start + 0.18);
      });
    } catch {}
  }
  const game = createFieldRun(id, ctx.seed, (event) => {
    ctx.announce?.(event.text, 3.2);
    chime(event.type);
  });
  const { s } = game;
  const pad = element('div', 'cf-pad'),
    directionKeys = [
      ['ArrowLeft', '←', '왼쪽', -1, 0],
      ['ArrowUp', '↑', '위', 0, -1],
      ['ArrowDown', '↓', '아래', 0, 1],
      ['ArrowRight', '→', '오른쪽', 1, 0],
    ];
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', '이동 방향');
  function nudge(dx, dy) {
    const p = s.level.player;
    game.seek({ x: p.x + dx * 19, y: p.y + dy * 19 }, 'ground');
  }
  for (const [code, glyph, label, x, y] of directionKeys) {
    const b = button(
      glyph,
      (e) => {
        if (!e?.detail) nudge(x, y);
      },
      'cf-direction',
    );
    b.setAttribute('aria-label', label + (y ? '로 이동' : '으로 이동'));
    pad.append(b);
    listen(b, 'pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      wake();
      touch.set(e.pointerId, { code, at: s.seconds, x, y });
      game.begin();
    });
    const release = (e) => {
      const t = touch.get(e.pointerId);
      touch.delete(e.pointerId);
      if (e.type === 'pointerup' && t && s.seconds - t.at < 0.08) nudge(t.x, t.y);
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      listen(b, event, release);
  }
  const action = button(
    gifts ? '살펴보기' : '호루라기',
    () => {
      wake();
      game.act();
      renderUI();
    },
    'cf-action',
  );
  const bar = element('div', 'cf-control-row');
  bar.append(pad, action);
  footer.append(bar);
  const details = element('details', 'cf-guide'),
    summary = element('summary', '', '길 안내');
  const nav = element('div', 'cf-landmarks'),
    help = element(
      'p',
      'cf-help',
      '목적지를 누르면 길을 찾아 걸어요. 방향키·WASD로 이동하고 E로 행동해요.',
    );
  details.append(summary, help, nav);
  footer.append(details);
  const axes = {
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
  };
  function keydown(e) {
    if (closed || !['ready', 'playing'].includes(s.phase) || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (axes[e.code]) {
      e.preventDefault();
      keys.add(e.code);
      game.begin();
    } else if (
      e.code === 'KeyE' ||
      (e.code === 'Space' && (e.target === canvas || e.target === document.body))
    ) {
      e.preventDefault();
      if (!e.repeat) {
        wake();
        game.act();
        renderUI();
      }
    }
  }
  listen(window, 'keydown', keydown);
  listen(window, 'keyup', (e) => keys.delete(e.code));
  function clear() {
    keys.clear();
    touch.clear();
  }
  listen(window, 'blur', clear);
  if (document.addEventListener) listen(document, 'visibilitychange', clear);
  listen(canvas, 'pointerdown', (e) => {
    if (e.button != null && e.button !== 0) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    e.preventDefault();
    wake();
    canvas.focus({ preventScroll: true });
    game.seek({
      x: clamp(view.x + (((e.clientX - r.left) * FRAME_W) / r.width - EDGE) / view.scale, 0, WIDTH),
      y: clamp(view.y + (((e.clientY - r.top) * FRAME_H) / r.height - SKY) / view.scale, 0, HEIGHT),
    });
  });
  function landmarks() {
    nav.replaceChildren();
    for (const mark of game.markers()) {
      const b = button(
        mark.label,
        () => {
          wake();
          game.seek(mark, mark.key);
          details.open = false;
          canvas.focus({ preventScroll: true });
        },
        'cf-mark',
      );
      b.dataset.fieldTarget = mark.key;
      nav.append(b);
    }
  }
  function renderUI() {
    const l = s.level;
    if (rendered !== s.stage) {
      rendered = s.stage;
      background = floorArt(l.map);
      horizon = horizonArt(l.map);
      controlsKey = '';
      hudKey = '';
      reframe(1, true);
      title.textContent = s.stage + 1 + ' / 3 · ' + l.map.name;
      canvas.setAttribute(
        'aria-label',
        l.map.region + '. ' + l.map.clue + '. 아래 길 안내에서도 목적지를 선택할 수 있어요.',
      );
    }
    const count = gifts ? Number(l.cargo) : l.sheep.filter((a) => a.mode === 'safe').length;
    const controlSignature = [
      s.stage,
      l.gateOpen,
      l.tokens.map((t) => +t.taken).join(''),
      l.sheep.map((a) => (a.mode === 'safe' ? 1 : 0)).join(''),
    ].join('|');
    if (controlsKey !== controlSignature) {
      controlsKey = controlSignature;
      landmarks();
    }
    const sig = [
      s.stage,
      count,
      l.gateOpen,
      ...l.sheep.map((v) => v.mode),
      l.tokens.filter((t) => t.taken).length,
    ].join('|');
    if (sig !== hudKey) {
      hudKey = sig;
      const caption = gifts
        ? l.cargo
          ? s.stage === 2
            ? '세 예물을 들고 별 아래 집으로 가요.'
            : l.map.item + ' 확보 · 출발 문으로 가요.'
          : l.map.clue + '을 찾아요.'
        : l.sheep
            .map(
              (a) =>
                a.name +
                ' ' +
                { lost: '찾기', follow: '동행', graze: '풀밭', safe: '도착' }[a.mode],
            )
            .join(' · ');
      objective.textContent = caption;
      ctx.progress?.(
        gifts ? '찾은 예물' : '우리에 든 양',
        gifts ? s.stage + count : s.stage * 3 + count,
        gifts ? 3 : 9,
      );
    }
    const points = s.phase === 'between' || s.phase === 'done' ? s.bank : game.livePoints();
    if (lastScore !== points) {
      score.textContent = points.toLocaleString('ko-KR') + '점';
      lastScore = points;
    }
    const gateNear = l.gate && !l.gateOpen && distance(l.player, l.gate) < 44;
    const label = gateNear
      ? '빗장 열기'
      : gifts
        ? l.cargo
          ? '예물 전하기'
          : '살펴보기'
        : l.cooldown > 0.03
          ? '호루라기 ' + l.cooldown.toFixed(1) + '초'
          : '호루라기';
    if (action.textContent !== label) action.textContent = label;
    if (s.phase === 'between' && !intermission) {
      clear();
      details.open = false;
      const record = s.records.at(-1);
      intermission = element('section', 'cf-intermission');
      intermission.setAttribute('aria-label', '구간 완료');
      const card = element('div', 'cf-arrival');
      card.append(
        element('small', '', l.map.ref),
        element('strong', '', l.map.name + ' 완료'),
        element('p', '', l.map.story),
        element(
          'span',
          '',
          record.points.toLocaleString('ko-KR') + '점 · 별 ' + record.stars + '/3',
        ),
      );
      const onward = button(
        s.stage + 2 + '구간으로 가기',
        () => {
          intermission.remove();
          intermission = null;
          game.nextStage();
          ctx.announce?.(s.level.map.clue, 5);
          renderUI();
          draw();
          canvas.focus({ preventScroll: true });
        },
        'cf-next',
      );
      card.append(onward);
      intermission.append(card);
      panel.append(intermission);
      onward.focus({ preventScroll: true });
    }
    if (s.phase === 'done' && !done) {
      done = true;
      clear();
      const recap = element('details', 'ctg-picture-recap');
      recap.append(element('summary', '', '세 구간 기록과 말씀'));
      for (const [i, r] of s.records.entries()) {
        const part = element('div', 'ctg-picture-page'),
          copy = element('div'),
          m = maps[id][i];
        copy.append(
          element('strong', '', r.name + ' · ' + r.points.toLocaleString('ko-KR') + '점'),
          element(
            'p',
            '',
            '별 ' +
              r.stars +
              '/3 · 연속 보너스 ' +
              r.parts.chain +
              '점 · 경로 ' +
              r.parts.route +
              '점 · 시간 ' +
              r.parts.pace +
              '점 · ' +
              (gifts ? '탐색' : '돌봄') +
              ' ' +
              r.parts.care +
              '점',
          ),
          element('p', '', m.ref + ' · ' + m.story),
        );
        part.append(copy);
        recap.append(part);
      }
      ctx.finish(
        arcadeMastery(id, s.bank),
        gifts ? '황금과 유향과 몰약을 드렸어요' : '세 마리 양과 베들레헴에 왔어요',
        recap,
        s.seconds,
        { rawScore: s.bank },
      );
    }
  }
  function reframe(dt, immediate = false) {
    view.scale = zoomed ? 1.48 : 1;
    const w = WIDTH / view.scale,
      h = HEIGHT / view.scale,
      p = s.level.player;
    const x = clamp(p.x - w / 2, 0, WIDTH - w),
      y = clamp(p.y - h * 0.54, 0, HEIGHT - h);
    const t = quiet || immediate ? 1 : 1 - Math.exp(-10 * dt);
    view.x += (x - view.x) * t;
    view.y += (y - view.y) * t;
  }
  function draw() {
    if (!c || closed || done) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.drawImage(horizon, 0, 0, FRAME_W, FRAME_H);
    c.save();
    if (zoomed) {
      c.beginPath();
      c.rect(EDGE, SKY, WIDTH, HEIGHT);
      c.clip();
    }
    c.setTransform(
      2 * view.scale,
      0,
      0,
      2 * view.scale,
      2 * (EDGE - view.scale * view.x),
      2 * (SKY - view.scale * view.y),
    );
    c.lineCap = 'round';
    c.lineJoin = 'round';
    drawLevel(
      c,
      background,
      game,
      ctx.profile,
      quiet,
      ctx.mode === 'official' ? ctx.fieldPeers?.() || [] : [],
    );
    c.restore();
  }
  function update(delta) {
    if (closed || done || document.hidden) return;
    const active = [...keys, ...Array.from(touch.values(), (a) => a.code)];
    const vec = active.reduce(
      (a, code) => ({ x: a.x + (axes[code]?.[0] || 0), y: a.y + (axes[code]?.[1] || 0) }),
      { x: 0, y: 0 },
    );
    const dt = clamp(delta || 0, 0, 0.25),
      n = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < n; i++) game.tick(dt / n, vec);
    if (ctx.mode === 'official' && s.phase === 'playing' && s.seconds - lastMoveAt >= 0.18) {
      const p = s.level.player,
        signature = [s.stage, Math.round(p.x), Math.round(p.y), p.direction].join('/');
      if (signature !== lastMove) {
        lastMove = signature;
        ctx.fieldMove?.({
          stage: s.stage,
          x: p.x / WIDTH,
          y: p.y / HEIGHT,
          direction: p.direction,
        });
      }
      lastMoveAt = s.seconds;
    }
    reframe(dt);
    renderUI();
    draw();
  }
  onCleanup?.(() => {
    closed = true;
    clear();
    services.splice(0).forEach((f) => f());
    if (audio) audio.close().catch(() => {});
  });
  renderUI();
  draw();
  ctx.announce?.(s.level.map.clue, 5);
  update.rankSeconds = () => s.seconds;
  return update;
}
export const classicFieldStations = {
  gifts: (ctx) => fieldStation('gifts', ctx),
  stars: (ctx) => fieldStation('stars', ctx),
};
