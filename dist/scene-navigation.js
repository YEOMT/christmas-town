// Scene geometry is local. Only normalized floor coordinates cross the network.
import {
  START,
  SPEED,
  WIDTH,
  HEIGHT,
  norm,
  pixels,
  spots,
  descriptions,
  route,
  canWalk,
  safePoint,
} from './winter-map.js';
import {
  SANCTUARY_EXHIBITS,
  sanctuaryPath,
  isClearSanctuaryPath,
  isSanctuaryFloor,
  nearestSanctuaryPoint,
  SANCTUARY_SPEED,
} from './sanctuary-nav.js';
import { SANCTUARY_ENTRY, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';
import { CAFE_ENTRY } from './room-core.js';

export const spaces = {
  plaza: { start: START, w: WIDTH / 48, d: HEIGHT / 48, speed: SPEED / 48 },
  church: { start: SANCTUARY_ENTRY, w: 22, d: 22, speed: 22 * SANCTUARY_SPEED },
  cafe: { start: CAFE_ENTRY, w: 17, d: 16, speed: 3 },
};
export const finitePoint = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.y);
const point = ({ x, y }) => ({ x, y });
export function distance(area, a, b) {
  const { w, d } = spaces[area];
  return Math.hypot((b.x - a.x) * w, (b.y - a.y) * d);
}

// A small visibility graph gives the café two routes around each table.
// The rectangles include clearance so the avatar's feet stay off the chairs.
const tables = [0.276, 0.724].map((x) => [x - 0.054, x + 0.054, 0.754, 0.858]);
const corners = tables.flatMap(([l, r, t, b]) =>
  [l, r].flatMap((x) => [t, b].map((y) => ({ x, y }))),
);
function cafeFloor({ x, y }) {
  x = Math.max(0.06, Math.min(0.94, x));
  y = Math.max(0.61, Math.min(0.96, y));
  for (const [l, r, t, b] of tables) {
    if (x <= l || x >= r || y <= t || y >= b) continue;
    const nearest = Math.min(x - l, r - x, y - t, b - y);
    if (nearest === x - l) x = l;
    else if (nearest === r - x) x = r;
    else if (nearest === y - t) y = t;
    else y = b;
  }
  return { x, y };
}
function clearCafe(a, b) {
  if (b.x < 0.06 || b.x > 0.94 || b.y < 0.61 || b.y > 0.96) return false;
  for (const [l, r, t, h] of tables) {
    if (
      Math.min(a.x, b.x) >= r ||
      Math.max(a.x, b.x) <= l ||
      Math.min(a.y, b.y) >= h ||
      Math.max(a.y, b.y) <= t
    )
      continue;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const tx0 = dx ? (l - a.x) / dx : 0,
      tx1 = dx ? (r - a.x) / dx : 1;
    const ty0 = dy ? (t - a.y) / dy : 0,
      ty1 = dy ? (h - a.y) / dy : 1;
    if (
      Math.max(0, Math.min(tx0, tx1), Math.min(ty0, ty1)) <
      Math.min(1, Math.max(tx0, tx1), Math.max(ty0, ty1))
    )
      return false;
  }
  return true;
}
function cafePath(start, end) {
  if (clearCafe(start, end)) return [end];
  const vertices = [point(start), end, ...corners],
    seen = new Set(),
    parent = [];
  const cost = vertices.map((_, i) => (i ? Infinity : 0));
  while (true) {
    let best = Infinity,
      i = -1;
    cost.forEach((c, k) => {
      if (!seen.has(k) && c < best) {
        best = c;
        i = k;
      }
    });
    if (i === -1) return [];
    if (i === 1) {
      const path = [];
      for (let at = i; at !== 0; at = parent[at]) path.unshift(vertices[at]);
      return path;
    }
    seen.add(i);
    vertices.forEach((p, j) => {
      if (seen.has(j) || !clearCafe(vertices[i], p)) return;
      const next = best + distance('cafe', vertices[i], p);
      if (next < cost[j]) {
        cost[j] = next;
        parent[j] = i;
      }
    });
  }
}
export function walkable(area, p) {
  if (!finitePoint(p)) return point(spaces[area].start);
  if (area === 'plaza') {
    const { x, y } = safePoint(p.x * WIDTH, p.y * HEIGHT);
    return norm(x, y);
  }
  if (area === 'church') return point(isSanctuaryFloor(p.x, p.y) ? p : nearestSanctuaryPoint(p));
  return cafeFloor(p);
}
export function direct(area, a, b) {
  if (!finitePoint(a) || !finitePoint(b)) return false;
  if (area === 'plaza') return canWalk(pixels(a), pixels(b));
  return area === 'church' ? isClearSanctuaryPath(a, b) : clearCafe(a, b);
}
export function planPath(area, a, b) {
  if (!finitePoint(a) || !finitePoint(b)) return [];
  if (area === 'plaza') return route(pixels(a), pixels(b)).map(({ x, y }) => norm(x, y));
  if (area === 'church') return sanctuaryPath(a, b).map(point);
  return cafePath(a, cafeFloor(b));
}

const hints = {
  tent: '별자리 지도 옆에는 세 예물의 문양이 새겨져 있어요. 모닥불 곁의 빨간 리본을 찾아보세요.',
  pasture: '들판에 지팡이와 짚단이 놓여 있어요. 목자들이 남긴 빨간 리본도 찾아보세요.',
  snowman: '눈사람 뒤로 눈꽃다리가 보여요. 빨간 리본을 찾아보세요.',
  lamp: '따스한 불빛 아래 빨간 리본이 반짝여요.',
  pond: '고요한 얼음 위에 마을의 불빛이 비쳐요.',
  bridge: '눈 위로 총총 이어지는 발자국이에요. 다리 끝에서 빨간 리본을 찾아보세요.',
};
function plazaTarget([id, label, , , , , x, y]) {
  const at = norm(x, y);
  let kind = id,
    value;
  if (id.startsWith('bench:')) kind = 'rest';
  if (id === 'market') {
    kind = 'treat';
    value = 'potato';
  }
  if (hints[id]) {
    kind = 'hint';
    value = hints[id];
  }
  if (descriptions[id]) {
    kind = 'discovery';
    const [title, text] = descriptions[id];
    value = { title, text };
  }
  return { id, label, kind, value, at };
}
const cafeTargets = [
  ['drink', '음료대', 0.512, 0.641, 'treat'],
  ['games', '오락기', 0.871, 0.637],
  ['chair:0', '왼쪽 테이블', 0.208, 0.806, 'rest'],
  ['chair:1', '오른쪽 테이블', 0.656, 0.806, 'rest'],
  ['hearth', '벽난로', 0.175, 0.679, 'rest'],
  ['book', '말씀 수첩', 0.74, 0.645],
  ['exit', '마을 광장', 0.5, 0.927],
].map(([id, label, x, y, kind = id]) => ({ id, label, kind, at: { x, y } }));
const churchTargets = [
  ...SANCTUARY_EXHIBITS.map(({ id, type: kind, title: label, at, y, text, image }) => {
    if (kind === 'instrument') return { id: 'instrument:' + label, kind, label, at, value: label };
    if (kind === 'discovery') {
      if (id.startsWith('window:')) at = { x: at.x, y };
      return { id, kind, label, at, value: { title: label, text, image } };
    }
    return { id: kind, kind, label, at };
  }),
  { id: 'exit', kind: 'exit', label: '마을 광장', at: SANCTUARY_ENTRY },
  ...SANCTUARY_SEATS.map(({ id, row, side, position, standX: x, standY: y }) => ({
    id: 'seat:' + id,
    kind: 'seat',
    label:
      (side === 'left' ? '왼쪽' : '오른쪽') + ' ' + (row + 1) + '열 ' + (position + 1) + '번 자리',
    at: { x, y },
    value: id,
  })),
];
// Every actionable mesh, sign, keyboard prompt and shortcut shares this table.
// Note targets are separate from exhibits they stand beside.
function destinations(area, objects) {
  const notes = RIBBON_LOCATIONS.filter((n) => n.area === area).map((n) => ({
    id: 'note:' + n.id,
    label: n.title + ' 쪽지',
    kind: 'ribbon',
    at: n.at,
    value: n.id,
  }));
  return new Map([...notes, ...objects].map((o) => [o.id, { ...o, area }]));
}
export const goals = {
  plaza: destinations('plaza', spots.map(plazaTarget)),
  cafe: destinations('cafe', cafeTargets),
  church: destinations('church', churchTargets),
};
export function statusLabel(goal) {
  if (!goal?.id) return '';
  const tail = goal.label.charCodeAt(goal.label.length - 1) - 0xac00;
  const particle = tail >= 0 && tail <= 11171 && tail % 28 && tail % 28 !== 8 ? '으로' : '로';
  return goal.label + particle + ' 이동 중';
}
