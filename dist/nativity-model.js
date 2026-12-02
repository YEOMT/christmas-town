import { createVerseMap, VERSE_WORLD, clampVerseCamera } from './verse-map.js';

export { NATIVITY_LICENSE_NOTICE as NATIVITY_COPYRIGHT } from './nativity-texts.js';
export const NATIVITY_VERSES = Object.freeze(
  [
    {
      id: 'nativity-isa',
      ref: '이사야 9:6',
      title: '평강의 왕',
      book: 'isa',
      chapter: 9,
      verse: 6,
    },
    {
      id: 'nativity-jer',
      ref: '예레미야 23:5',
      title: '의로운 왕',
      book: 'jer',
      chapter: 23,
      verse: 5,
    },
    {
      id: 'nativity-mic',
      ref: '미가 5:2',
      title: '베들레헴에서 오실 왕',
      book: 'mic',
      chapter: 5,
      verse: 2,
    },
    {
      id: 'nativity-mat',
      ref: '마태복음 1:21',
      title: '죄에서 구원하실 예수님',
      book: 'mat',
      chapter: 1,
      verse: 21,
    },
    {
      id: 'nativity-luk',
      ref: '누가복음 2:11',
      title: '구주 그리스도의 탄생',
      book: 'luk',
      chapter: 2,
      verse: 11,
    },
  ].map((v) =>
    Object.freeze({
      ...v,
      source: `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=${v.book}&chap=${v.chapter}&sec=${v.verse}`,
    }),
  ),
);
export const NATIVITY_PIECES = Object.freeze([
  { id: 0, x: 310, y: 376, clue: '별빛 숲길의 큰 전나무 오른쪽' },
  { id: 1, x: 1220, y: 710, clue: '우물 장터의 우물 곁' },
  { id: 2, x: 2190, y: 1080, clue: '목자의 들판 남쪽, 마굿간 옆' },
  { id: 3, x: 335, y: 1080, clue: '숲길 남쪽의 작은 집 뒤편' },
  { id: 4, x: 1980, y: 728, clue: '목자의 들판, 양들이 모인 곳' },
]);
export const freshNativityProgress = () => ({
  version: 1,
  collected: {},
  placed: {},
  readCount: 0,
  complete: false,
  revision: 0,
});
const validId = (id) => Number.isInteger(id) && id >= 0 && id < 5;
export function normalizeNativityProgress(value) {
  const state = freshNativityProgress();
  for (let id = 0; id < 5; id++) {
    if (value?.collected?.[id] === true) state.collected[id] = true;
    if (state.collected[id] && value?.placed?.[id] === true) state.placed[id] = true;
  }
  if (Object.keys(state.placed).length === 5 && Number.isInteger(value?.readCount))
    state.readCount = Math.max(0, Math.min(5, value.readCount));
  state.complete = state.readCount === 5;
  state.revision = Number.isInteger(value?.revision) ? Math.max(0, value.revision) : 0;
  return state;
}
export function nativityPhase(progress) {
  const s = normalizeNativityProgress(progress);
  return s.complete
    ? 'complete'
    : Object.keys(s.placed).length === 5
      ? 'reading'
      : Object.keys(s.collected).length === 5
        ? 'assembly'
        : 'explore';
}
export function canCollectNativityPiece(position, pieceId) {
  const p = NATIVITY_PIECES[pieceId];
  return (
    !!p &&
    Number.isFinite(position?.x) &&
    Number.isFinite(position?.y) &&
    Math.hypot(position.x - p.x, position.y - p.y) <= 100
  );
}
export function applyNativityAction(progress, action, options = {}) {
  const state = normalizeNativityProgress(progress);
  if (!action || typeof action !== 'object') throw Error('퍼즐 동작을 확인해 주세요.');
  const id = action.pieceId;
  if (action.type === 'collect') {
    if (!validId(id)) throw Error('올바른 조각을 골라 주세요.');
    if (options.position && !canCollectNativityPiece(options.position, id))
      throw Error('조각 가까이 걸어가 주세요.');
    if (state.collected[id]) return state;
    state.collected[id] = true;
  } else if (action.type === 'place') {
    if (!validId(id) || action.slot !== id || !state.collected[id])
      throw Error('말씀과 그림을 보고 다시 맞춰 보세요.');
    if (state.placed[id]) return state;
    state.placed[id] = true;
  } else if (action.type === 'read') {
    if (options.canLead === false) throw Error('팀 대표가 낭독 완료를 눌러 주세요.');
    if (Object.keys(state.placed).length !== 5) throw Error('다섯 조각을 먼저 맞춰 주세요.');
    if (!validId(action.index) || action.index > state.readCount)
      throw Error('앞의 말씀부터 함께 읽어 주세요.');
    if (action.index < state.readCount || state.complete) return state;
    state.readCount++;
    state.complete = state.readCount === 5;
  } else throw Error('알 수 없는 퍼즐 동작이에요.');
  state.revision++;
  return state;
}
export function mergeNativityProgress(a, b) {
  a = normalizeNativityProgress(a);
  b = normalizeNativityProgress(b);
  return normalizeNativityProgress({
    collected: { ...a.collected, ...b.collected },
    placed: { ...a.placed, ...b.placed },
    readCount: Math.max(a.readCount, b.readCount),
    revision: Math.max(a.revision, b.revision),
  });
}

export function createNativityWorld() {
  const world = createVerseMap(37);
  world.notes = [];
  world.blockers = world.objects.map((o) => {
    const s = o.scale;
    if (o.type === 'house')
      return { kind: 'rect', x: o.x - 66 * s, y: o.y - 94 * s, w: 132 * s, h: 103 * s };
    const sizes = { tree: [26, 16], well: [45, 22], bush: [50, 19], sheep: [25, 12] };
    const [rx, ry] = sizes[o.type] || [20, 16];
    return { kind: 'ellipse', x: o.x, y: o.y - 4 * s, rx: rx * s, ry: ry * s };
  });
  world.blockers.push({ kind: 'ellipse', x: 760, y: 260, rx: 110, ry: 125, angle: -0.7 });
  return world;
}
export function nativityCanStand(world, x, y, radius = 12) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    x < 22 ||
    y < 26 ||
    x > VERSE_WORLD.width - 22 ||
    y > VERSE_WORLD.height - 22
  )
    return false;
  return !world.blockers.some((b) => {
    if (b.kind === 'rect')
      return (
        x > b.x - radius && x < b.x + b.w + radius && y > b.y - radius && y < b.y + b.h + radius
      );
    const angle = -(b.angle || 0),
      dx = x - b.x,
      dy = y - b.y;
    const px = dx * Math.cos(angle) - dy * Math.sin(angle),
      py = dx * Math.sin(angle) + dy * Math.cos(angle);
    return (px / (b.rx + radius)) ** 2 + (py / (b.ry + radius)) ** 2 < 1;
  });
}
export function moveNativityAvatar(avatar, input, dt, world) {
  const length = Math.hypot(input.x, input.y),
    speed = 220;
  if (!length || !Number.isFinite(dt) || dt <= 0) return { ...avatar, walking: false };
  const duration = Math.min(dt, 0.25),
    dx = (input.x / Math.max(1, length)) * speed * duration,
    dy = (input.y / Math.max(1, length)) * speed * duration;
  const next = { ...avatar },
    count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let i = 0; i < count; i++) {
    if (nativityCanStand(world, next.x + dx / count, next.y)) next.x += dx / count;
    if (nativityCanStand(world, next.x, next.y + dy / count)) next.y += dy / count;
  }
  next.walking = Math.hypot(next.x - avatar.x, next.y - avatar.y) > 0.05;
  next.direction =
    Math.abs(input.x) > Math.abs(input.y)
      ? input.x > 0
        ? 'right'
        : 'left'
      : input.y > 0
        ? 'front'
        : 'back';
  next.step = (avatar.step || 0) + (next.walking ? duration * 8 : 0);
  return next;
}
export function followNativityCamera(camera, avatar, dt) {
  const target = clampVerseCamera({
    x: avatar.x - VERSE_WORLD.viewW / 2,
    y: avatar.y - VERSE_WORLD.viewH * 0.57,
  });
  const blend = 1 - Math.exp(-Math.max(0, dt) * 8);
  return clampVerseCamera({
    x: camera.x + (target.x - camera.x) * blend,
    y: camera.y + (target.y - camera.y) * blend,
  });
}
// Small deterministic A* grid makes touch-to-walk route around houses and the pond.
export function nativityPath(world, from, target) {
  const step = 40,
    cols = 60,
    rows = 33;
  const point = (n) => ({ x: (n % cols) * step + 20, y: Math.floor(n / cols) * step + 20 });
  const cell = (p) =>
    Math.max(0, Math.min(rows - 1, Math.floor(p.y / step))) * cols +
    Math.max(0, Math.min(cols - 1, Math.floor(p.x / step)));
  const start = cell(from);
  let goal = cell(target);
  const openCell = (n) => {
    const p = point(n);
    return nativityCanStand(world, p.x, p.y);
  };
  const clearSegment = (a, b) => {
    const samples = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
    for (let i = 1; i <= samples; i++)
      if (
        !nativityCanStand(
          world,
          a.x + ((b.x - a.x) * i) / samples,
          a.y + ((b.y - a.y) * i) / samples,
        )
      )
        return false;
    return true;
  };
  if (!openCell(goal)) {
    const candidates = Array.from({ length: cols * rows }, (_, n) => n).filter(openCell);
    candidates.sort(
      (a, b) =>
        Math.hypot(point(a).x - target.x, point(a).y - target.y) -
        Math.hypot(point(b).x - target.x, point(b).y - target.y),
    );
    goal = candidates[0];
  }
  const estimate = (n) =>
    Math.abs((n % cols) - (goal % cols)) + Math.abs(Math.floor(n / cols) - Math.floor(goal / cols));
  const open = new Set([start]),
    cost = new Map([[start, 0]]),
    parent = new Map();
  while (open.size) {
    let current = [...open].reduce((a, b) =>
      cost.get(a) + estimate(a) < cost.get(b) + estimate(b) ? a : b,
    );
    if (current === goal) {
      const path = [];
      while (current !== start) {
        path.unshift(point(current));
        current = parent.get(current);
      }
      if (clearSegment(path.at(-1) || from, target)) path.push({ x: target.x, y: target.y });
      return path;
    }
    open.delete(current);
    for (const n of [current - 1, current + 1, current - cols, current + cols]) {
      if (
        n < 0 ||
        n >= cols * rows ||
        Math.abs((n % cols) - (current % cols)) > 1 ||
        !openCell(n) ||
        !clearSegment(current === start ? from : point(current), point(n))
      )
        continue;
      const next = cost.get(current) + 1;
      if (next >= (cost.get(n) ?? Infinity)) continue;
      cost.set(n, next);
      parent.set(n, current);
      open.add(n);
    }
  }
  return [];
}
