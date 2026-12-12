// Shared floor, landmarks and walkable aisle graph for every church renderer.
import { GLASS_ROWS as glassRows } from './sanctuary-architecture.js';
import {
  CHAPEL_WIDTH as W,
  CHAPEL_HEIGHT as H,
  STAGE_HEIGHT as STAGE_H,
  SANCTUARY_ENTRY,
  SANCTUARY_PEWS,
  SANCTUARY_SEATS,
} from './sanctuary-layout.js';
// The stage retains its original 1816:866 projection. Navigation and camera
// span the entire nave, both side galleries and the narthex behind the pews.
const FLOOR_Y = 0.376;
const WALK_SPEED = 0.122;
const ASPECT = W / H;
const dist = (a, b) => Math.hypot((a.x - b.x) * ASPECT, a.y - b.y);
const seatSize = (seat) => 1.04 + seat.row * 0.047;

const stageStations = [
  {
    type: 'pulpit',
    title: '설교 강단',
    x: 0.5,
    y: 0.4,
    at: { x: 0.5, y: 0.635 },
    bounds: [0.442, 0.27, 0.558, 0.54],
  },
  {
    type: 'instrument',
    title: '드럼',
    x: 0.244,
    y: 0.425,
    at: { x: 0.245, y: 0.637 },
    bounds: [0.17, 0.309, 0.304, 0.515],
  },
  {
    type: 'instrument',
    title: '통기타',
    x: 0.325,
    y: 0.41,
    at: { x: 0.325, y: 0.637 },
    bounds: [0.305, 0.31, 0.344, 0.508],
  },
  {
    type: 'instrument',
    title: '베이스',
    x: 0.362,
    y: 0.409,
    at: { x: 0.362, y: 0.637 },
    bounds: [0.344, 0.294, 0.38, 0.508],
  },
  {
    type: 'instrument',
    title: '건반',
    x: 0.692,
    y: 0.397,
    at: { x: 0.697, y: 0.638 },
    bounds: [0.637, 0.354, 0.739, 0.511],
  },
];
const stations = stageStations.map(({ bounds: [l, t, r, b], at, x, y, ...rest }) => ({
  ...rest,
  x,
  y: (y * STAGE_H) / H,
  at: { x: at.x, y: (at.y * STAGE_H) / H + 0.013 },
  bounds: [l, (t * STAGE_H) / H, r, (b * STAGE_H) / H],
}));
function exhibit(id, title, x, y, bounds, at, text, image) {
  return { id, type: 'discovery', title, x, y, bounds, at, text, image };
}
stations.push(
  exhibit(
    'manger',
    '베들레헴의 구유',
    0.131,
    0.301,
    [0.067, 0.201, 0.179, 0.37],
    { x: 0.12, y: 0.411 },
    '첫 성탄의 밤, 아기 예수님이 누우신 곳은 가축의 먹이를 담는 구유였어요. 목자들은 천사가 알려 준 그 표적을 찾아와 기쁜 소식을 전했어요.  누가복음 2장 7–17절',
    'art/nativity-puzzle.webp',
  ),
  {
    type: 'candle',
    title: '촛불 밝히기',
    x: 0.877,
    y: 0.313,
    bounds: [0.81, 0.226, 0.951, 0.384],
    at: { x: 0.87, y: 0.409 },
  },
  exhibit(
    'gallery',
    '성탄 사진전',
    0.244,
    0.842,
    [0.164, 0.789, 0.32, 0.888],
    { x: 0.242, y: 0.912 },
    '마을에서 가장 먼저 켜지는 불빛은 종탑의 십자가예요. 늦은 밤에도 길을 잃지 않도록, 눈이 오는 밤에는 더 환하게 빛나요.',
    'art/winter-plaza.jpg',
  ),
  exhibit(
    'card',
    '성탄 카드',
    0.757,
    0.85,
    [0.68, 0.8, 0.836, 0.888],
    { x: 0.756, y: 0.912 },
    '올해 곁을 지켜 준 사람을 한 명 떠올려 보세요. 그 사람에게 전하고 싶은 감사의 말을 담아 성탄 인사를 건네 볼까요?',
  ),
  ...glassRows.flatMap((row, i) => [
    exhibit(
      'window:' + i * 2,
      ['빛의 회랑', '별빛 창가', '소망의 창'][i],
      0.041,
      row - 0.064,
      [0.002, row - 0.139, 0.076, row],
      { x: 0.114, y: row + 0.012 },
      [
        '유리에 새긴 별을 찾아보세요. 동방박사들도 별을 보고 무척 기뻐했어요.  마태복음 2장 10절',
        '유리 조각을 지나온 빛이 발밑에서 여러 빛깔로 만나요. 성탄의 기쁨을 함께 나누고 싶은 친구는 누구인가요?',
        '어둠 속에서 걸어가던 백성이 큰 빛을 보았어요. 오래도록 기다리던 소망을 떠올려 보세요.  이사야 9장 2절',
      ][i],
    ),
    exhibit(
      'window:' + (i * 2 + 1),
      ['고요한 눈길', '교회 마당', '눈 내리는 밤'][i],
      0.959,
      row - 0.064,
      [0.924, row - 0.139, 0.998, row],
      { x: 0.886, y: row + 0.012 },
      [
        '눈 내리는 마을에는 작은 발자국이 이어져요. 처음 성탄 소식을 들은 목자들의 발걸음은 어땠을까요?',
        '밖에는 친구들이 함께 꾸미는 트리가 있어요. 마을에 나가면 나만의 장식을 한 개 걸어 보세요.',
        '유리창 너머에 불이 켜진 집들이 보여요. 오늘 함께하지 못한 소중한 이들에게도 따뜻한 성탄 인사를 보내 주세요.',
      ][i],
    ),
  ]),
);
const door = { type: 'exit', title: '마을 광장', x: 0.5, y: 0.984, at: SANCTUARY_ENTRY };
const footprints = SANCTUARY_PEWS.map((pew) => {
  const size = seatSize(pew);
  return {
    left: pew.left - 0.003 * size,
    right: pew.right + 0.003 * size,
    top: pew.y - 0.022 * size,
    bottom: pew.y + 0.005 * size,
  };
});

footprints.push(
  { left: 0.162, right: 0.32, top: 0.855, bottom: 0.886 },
  { left: 0.68, right: 0.838, top: 0.855, bottom: 0.886 },
  { left: 0.08, right: 0.149, top: 0.923, bottom: 0.976 },
  { left: 0.851, right: 0.92, top: 0.923, bottom: 0.976 },
);
function onFloor(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (x < 0.088 || x > 0.912 || y > 0.984) return false;
  const wall = FLOOR_Y + Math.max(0, Math.abs(x - 0.5) - 0.37) * 0.64;
  if (y < wall) return false;
  return !footprints.some((p) => x > p.left && x < p.right && y > p.top && y < p.bottom);
}

function clearLine(a, b) {
  if (!onFloor(b.x, b.y)) return false;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  for (const p of footprints) {
    if (
      Math.max(a.x, b.x) <= p.left ||
      Math.min(a.x, b.x) >= p.right ||
      Math.max(a.y, b.y) <= p.top ||
      Math.min(a.y, b.y) >= p.bottom
    )
      continue;
    // Exact segment/rectangle overlap also blocks shortcuts through an endpost.
    const tx0 = dx === 0 ? 0 : (p.left - a.x) / dx;
    const tx1 = dx === 0 ? 1 : (p.right - a.x) / dx;
    const ty0 = dy === 0 ? 0 : (p.top - a.y) / dy;
    const ty1 = dy === 0 ? 1 : (p.bottom - a.y) / dy;
    const enter = Math.max(0, Math.min(tx0, tx1), Math.min(ty0, ty1));
    const leave = Math.min(1, Math.max(tx0, tx1), Math.max(ty0, ty1));
    if (enter < leave) return false;
  }
  return true;
}

// Walk between seat rows and along the central aisle. The graph is shared
// across clicks and never rebuilt on animation frames.
const columns = 71,
  rows = 55,
  nodes = [];
function ensureNavigation() {
  if (nodes.length) return;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = 0.089 + (0.822 * col) / (columns - 1),
        y = 0.378 + (0.603 * row) / (rows - 1);
      nodes.push({ id: row * columns + col, x, y, open: onFloor(x, y), edges: [] });
    }
  }
  for (const node of nodes) {
    if (!node.open) continue;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const col = (node.id % columns) + dx,
          row = Math.floor(node.id / columns) + dy;
        if (col < 0 || col >= columns || row < 0 || row >= rows) continue;
        const next = nodes[row * columns + col];
        if (next.open && clearLine(node, next)) node.edges.push(next.id);
      }
    }
  }
}
function nearestNode(p) {
  ensureNavigation();
  let best,
    nearest = Infinity;
  for (const n of nodes) {
    if (!n.open) continue;
    const d = dist(n, p);
    if (d < nearest) {
      nearest = d;
      best = n;
    }
  }
  return best;
}
function pathTo(start, requested) {
  const last = onFloor(requested.x, requested.y) ? requested : nearestNode(requested);
  if (clearLine(start, last)) return [last];
  const begin = nearestNode(start),
    end = nearestNode(last),
    queue = [begin.id];
  const parent = new Int32Array(nodes.length).fill(-1);
  parent[begin.id] = begin.id;
  for (let at = 0; at < queue.length && parent[end.id] === -1; at++) {
    for (const id of nodes[queue[at]].edges) {
      if (parent[id] !== -1) continue;
      parent[id] = queue[at];
      queue.push(id);
    }
  }
  if (parent[end.id] === -1) return [];
  const raw = [last];
  for (let i = end.id; i !== begin.id; i = parent[i]) raw.push(nodes[i]);
  raw.push(begin);
  raw.reverse();
  const waypoints = [];
  let previous = start,
    index = 0;
  while (index < raw.length) {
    let far = index;
    while (far + 1 < raw.length && clearLine(previous, raw[far + 1])) far++;
    waypoints.push(raw[far]);
    previous = raw[far];
    index = far + 1;
  }
  return waypoints;
}

// Keep the same walkability model available for validating room content.
export {
  pathTo as sanctuaryPath,
  onFloor as isSanctuaryFloor,
  clearLine as isClearSanctuaryPath,
  stations as SANCTUARY_EXHIBITS,
  WALK_SPEED as SANCTUARY_SPEED,
};
export { nearestNode as nearestSanctuaryPoint, ASPECT, FLOOR_Y, seatSize, dist, door };
