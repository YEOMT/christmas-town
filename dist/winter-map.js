// Outdoor coordinates use one physical scale. Network positions stay in [0,1].
export const WIDTH = 3600,
  HEIGHT = 2300,
  SPEED = 198;
export const START = { x: 0.477, y: 0.575 };
export const CHURCH_NAME = '행복한제자교회';
export const norm = (x, y) => ({ x: x / WIDTH, y: y / HEIGHT });
export const pixels = (p) => ({ x: p.x * WIDTH, y: p.y * HEIGHT });
// Venue bases are the front edge. Their titles, landings and physical
// footprints drive both renderers and the same navigation graph.
export const festivalVenues = {
  journey: { title: '약속의 여정', x: 1744, y: 875, w: 151, d: 163, approach: 961 },
  ski: { title: '눈길 스키', x: 986, y: 766, w: 88, d: 69, approach: 842 },
  reaction: { title: '번개 두더지', x: 2455, y: 793, w: 95, d: 77, approach: 868 },
  bowling: { title: '스노우 볼링', x: 2340, y: 1628, w: 94, d: 90, approach: 1704 },
};
const venueList = Object.values(festivalVenues);
const venueEntries = Object.entries(festivalVenues);
export function nearbyVenue({ x, y }) {
  for (const [id, v] of venueEntries) {
    const dy = y * HEIGHT - v.y;
    if (dy > 0 && dy < 255 && Math.abs(x * WIDTH - v.x) < v.w + 17) return id;
  }
  return null;
}
export const travelStops = [
  ['tree-pine', '트리 광장', 1717, 1323],
  ['mountain-snow', '베들레헴 언덕', 1840, 444],
  ['tent', '동방박사 캠프', 577, 802],
  ['store', '선물 공방', 765, 1488],
  ['footprints', '목자의 들판', 2852, 789],
  ['waves', '눈꽃다리', 1800, 1836],
  ['church', '교회 앞마당', 1400, 1218],
  ['coffee', '카페 앞길', 2860, 1385],
];
export function region(x, y) {
  for (const venue of venueList)
    if (Math.abs(x - venue.x) < venue.w + 20 && y >= venue.y - venue.d && y < venue.approach + 48)
      return venue.title;
  if (y < 590 && x > 1210 && x < 2490) return '베들레헴 언덕';
  if (y > 1740) return '눈꽃다리';
  if (y < 980 && x < 1020) return '동방박사 캠프';
  if (y < 990 && x > 2540) return '목자의 들판';
  if (x < 1060) return '성탄 장터';
  if (y < 765) return '전나무 숲길';
  if (x > 2570) return '코코아 카페 앞길';
  if (x > 1850 && y < 1030) return '트리 뒤 눈길';
  if (x < 1600 && y < 1340) return CHURCH_NAME + ' 앞마당';
  return '트리 광장';
}
export const roads = [
  [
    [1717, 1323],
    [2020, 1255],
    [2275, 1125],
    [2440, 898],
    [2700, 790],
    [3010, 810],
    [3210, 820],
  ],
  [
    [3010, 810],
    [2720, 555],
    [2370, 492],
    [2120, 440],
    [1840, 444],
    [1510, 474],
    [1120, 562],
    [808, 710],
    [577, 802],
    [336, 910],
    [332, 1240],
    [479, 1430],
    [780, 1489],
    [1120, 1646],
    [1400, 1790],
    [1800, 1845],
    [2100, 1870],
    [2450, 1772],
    [2870, 1600],
    [3070, 1435],
    [3060, 1100],
    [3010, 810],
  ],
  [
    [1800, 2100],
    [1800, 1845],
    [1630, 1550],
    [1717, 1323],
    [1744, 972],
    [1744, 875],
  ],
  [
    [1460, 782],
    [1550, 627],
    [1840, 444],
  ],
  [
    [479, 1430],
    [630, 1260],
    [966, 1230],
    [1250, 1275],
    [1400, 1218],
    [1717, 1323],
    [2090, 1430],
    [2470, 1423],
    [2860, 1385],
    [3070, 1435],
    [3350, 1530],
  ],
  [
    [2275, 1125],
    [2135, 878],
    [1940, 945],
    [1744, 967],
    [1533, 868],
    [1430, 780],
    [1030, 856],
    [966, 1230],
  ],
  [
    [1940, 945],
    [2004, 728],
    [1840, 444],
  ],
  [
    [2340, 1628],
    [2340, 1704],
    [2195, 1845],
  ],
  [
    [765, 1488],
    [1055, 1400],
    [1250, 1275],
  ],
  [
    [2440, 898],
    [2550, 1100],
    [2470, 1423],
  ],
  [
    [590, 810],
    [818, 941],
    [966, 1230],
  ],
  [
    [1120, 1646],
    [915, 1930],
    [615, 2010],
  ],
];
export const buildings = [
  // art, ground X/Y, scale
  ['church', 1380, 1150, 0.77],
  ['pine', 1980, 1166, 0.84],
  ['cafe', 2895, 1300, 1.21],
  ['shop', 748, 1404, 1.06],
  ['house', 1114, 549, 0.8],
  ['house', 3004, 574, 0.73],
  ['house', 255, 1172, 0.84],
  ['house', 3135, 1690, 0.95],
  ['house', 1004, 1994, 0.89],
  ['house', 2650, 2026, 0.68],
  ['house', 2342, 479, 0.72],
  ['house', 550, 1930, 0.85],
  ['house', 3041, 1976, 0.9],
  ['house', 3335, 1104, 0.86],
  ['house', 772, 635, 0.75],
];
export const pinewoods = [];
let seed = 16;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (const [x, y, n, w, h] of [
  [180, 460, 13, 300, 274],
  [1335, 343, 12, 320, 175],
  [740, 423, 13, 435, 160],
  [2520, 319, 12, 470, 150],
  [3325, 477, 10, 339, 296],
  [140, 1610, 8, 166, 560],
  [3460, 1540, 14, 176, 660],
  [1110, 1055, 4, 74, 100],
  [2295, 714, 5, 155, 85],
  [2630, 1068, 3, 65, 94],
  [1125, 1455, 3, 95, 95],
  [2010, 1655, 3, 134, 84],
  [1325, 2057, 6, 234, 90],
  [2500, 1536, 3, 70, 84],
  [547, 1734, 5, 215, 90],
  [782, 1056, 3, 123, 50],
  [3133, 985, 3, 137, 59],
]) {
  for (let i = 0; i < n; i++)
    pinewoods.push([x + (rand() - 0.5) * w, y + (rand() - 0.5) * h, 0.35 + rand() * 0.58]);
}
for (let x = 51; x < 3590; x += 56 + rand() * 55)
  pinewoods.push([x, 2273 + rand() * 100, 0.8 + rand() * 0.56]);
export const riverX = (y) => 1800 + 0.5 * (1900 - y) + Math.sin((y - 1840) / 84) * 35;
// Buildings face south. Their origin on the ground is the front wall, not
// the center of the roof. Leave a quarter metre for the character's boots.
const footprints = { church: [8.2, 5], cafe: [6.5, 4], shop: [5, 3.5], house: [4.3, 3] };
const blockers = buildings
  .filter(([type]) => type !== 'pine')
  .map(([type, x, y]) => {
    const [w, d] = footprints[type];
    return [x, y - d * 24, w * 24 + 12, d * 24 + 12];
  });
for (const { x, y, w, d } of Object.values(festivalVenues))
  blockers.push([x, y - d / 2, w + 12, d / 2 + 12]);
blockers.push(
  [533, 652, 128, 60],
  [652, 713, 63, 26],
  [2758, 643, 95, 52],
  [3060, 721, 75, 26],
  [495, 1319, 71, 39],
  [2250, 1329, 84, 53],
  [2630, 1280, 64, 25],
  [2774, 1634, 101, 18],
  [1722, 384, 61, 18],
  [831, 1773, 58, 28],
  [1280, 1561, 54, 18],
);
for (const [x, y, k] of pinewoods) if (k > 0.55) blockers.push([x, y - 15, 21 * k, 18 * k]);
// A single long tap can test thousands of floor positions. Index the static
// footprints once rather than testing every tree on every step of A*.
const tile = 128,
  across = Math.ceil(WIDTH / tile);
const buckets = Array.from({ length: across * Math.ceil(HEIGHT / tile) }, () => []);
for (const box of blockers) {
  const [x, y, w, h] = box;
  for (let j = Math.max(0, Math.floor((y - h) / tile)); j <= Math.floor((y + h) / tile); j++)
    for (let i = Math.max(0, Math.floor((x - w) / tile)); i <= Math.floor((x + w) / tile); i++)
      buckets[j * across + i]?.push(box);
}
export function clear(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (x < 104 || x > 3496 || y < 346 || y > 2160) return false;
  // Keep the full figure clear of the lowest boughs, including when walking past.
  if ((x - 1980) ** 2 + (y - 1166) ** 2 < 130 ** 2) return false;
  if (y > 1598 && Math.abs(x - riverX(y)) < 105 && (y < 1797 || y > 1910)) return false;
  for (const [cx, cy, w, h] of buckets[Math.floor(y / tile) * across + Math.floor(x / tile)])
    if (Math.abs(cx - x) < w && Math.abs(cy - y) < h) return false;
  return true;
}
export function safePoint(x, y) {
  if (clear(x, y)) return { x, y };
  x = Math.max(110, Math.min(3490, x));
  y = Math.max(350, Math.min(2150, y));
  for (let r = 0; r < 380; r += 9)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        u = x + Math.sin(a) * r,
        v = y + Math.cos(a) * r;
      if (clear(u, v)) return { x: u, y: v };
    }
  return pixels(START);
}
export function canWalk(a, b) {
  const l = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9);
  for (let i = 1; i <= l; i++)
    if (!clear(a.x + ((b.x - a.x) * i) / l, a.y + ((b.y - a.y) * i) / l)) return false;
  return true;
}
// A* with straight-line shortcuts. Only runs on destination changes.
const S = 24,
  cols = 150,
  rows = 96,
  grid = new Int8Array(cols * rows);
const cell = (i) => ({ x: (i % cols) * S, y: Math.floor(i / cols) * S });
function valid(i) {
  if (!grid[i]) {
    const p = cell(i);
    grid[i] = clear(p.x, p.y) ? 1 : -1;
  }
  return grid[i] === 1;
}
function nearest(p) {
  const a = Math.round(p.y / S) * cols + Math.round(p.x / S);
  for (let r = 0; r <= 3; r++)
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const key = a + j * cols + i;
        if (valid(key) && canWalk(p, cell(key))) return key;
      }
  return -1;
}
export function route(a, b) {
  b = safePoint(b.x, b.y);
  if (canWalk(a, b)) return [b];
  const start = nearest(a),
    end = nearest(b);
  if (start < 0 || end < 0) return [];
  const cost = new Float32Array(cols * rows).fill(Infinity),
    prev = new Int32Array(cols * rows).fill(-1),
    closed = new Set();
  const queue = [[start, 0]],
    goal = cell(end);
  cost[start] = 0;
  while (queue.length) {
    let best = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][1] < queue[best][1]) best = i;
    const [u] = queue[best];
    queue[best] = queue[queue.length - 1];
    queue.pop();
    if (closed.has(u)) continue;
    closed.add(u);
    if (u === end) {
      const raw = [b];
      for (let i = u; i !== -1; i = prev[i]) raw.push(cell(i));
      const output = [];
      let point = a;
      for (let j = raw.length - 1; j >= 0; ) {
        let i = 0;
        while (i < j && !canWalk(point, raw[i])) i++;
        point = raw[i];
        output.push(point);
        j = i - 1;
      }
      return output;
    }
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const v = u + j * cols + i;
        if (closed.has(v) || !valid(v)) continue;
        const step = cost[u] + (i * j ? 1.414214 : 1);
        if (step >= cost[v] || !canWalk(cell(u), cell(v))) continue;
        prev[v] = u;
        cost[v] = step;
        const p = cell(v);
        queue.push([v, step + Math.hypot(goal.x - p.x, goal.y - p.y) / S]);
      }
  }
  return [];
}
export const spots = [
  // key, label, centre of artwork, touch radii, approach
  ...Object.entries(festivalVenues).map(([id, { title, x, y, w, d, approach }]) => [
    id,
    title,
    x,
    y - d / 2,
    w,
    d,
    x,
    approach,
  ]),
  ['church', CHURCH_NAME, 1380, 1000, 204, 168, 1400, 1218],
  ['tree', '트리 꾸미기', 1980, 979, 114, 131, 1930, 1318],
  ['gifts', '예물 뽑기', 2250, 1273, 84, 94, 2250, 1390],
  ['cafe', '코코아 카페', 2895, 1176, 164, 150, 2860, 1385],
  ['tower', '선물탑 쌓기', 748, 1290, 147, 138, 766, 1488],
  ['tent', '동방박사 캠프', 550, 652, 196, 132, 577, 802],
  ['starlight', '별빛 날리기', 1939, 343, 82, 75, 1926, 425],
  ['view', '마을 전망대', 1705, 361, 70, 52, 1728, 441],
  ['ranking', '순위 게시판', 2630, 1235, 80, 70, 2630, 1370],
  ['market', '쿠키 가게', 495, 1280, 78, 76, 491, 1381],
  ['post', '우체통', 965, 1302, 42, 54, 960, 1373],
  ['bell', '작은 종', 1124, 512, 78, 40, 1118, 613],
  ['fire', '모닥불', 390, 769, 50, 51, 400, 840],
  ['pasture', '목자의 들판', 2890, 692, 155, 85, 2875, 800],
  ['bench:0', '나무 벤치', 2774, 1627, 112, 42, 2774, 1686],
  ['bench:1', '광장 벤치', 1280, 1552, 74, 44, 1280, 1600],
  ['snowman', '눈사람', 831, 1728, 56, 75, 872, 1810],
  ['bridge', '눈꽃다리', 1795, 1842, 74, 30, 1800, 1842],
  ['lamp', '가로등', 624, 1685, 38, 77, 628, 1760],
  ['pond', '빙판', 1330, 1870, 141, 70, 1330, 1880],
  ['oven', '군고구마', 362, 1150, 62, 40, 425, 1225],
];
export const descriptions = {
  market: [
    '장터의 생강 쿠키',
    '오븐에서 막 꺼낸 별 모양 쿠키예요. 작은 별 하나를 옆 사람에게도 나눠 주세요.',
  ],
  post: [
    '눈 내리는 우체국',
    '우체통에 작은 카드가 남아 있어요. “올해 내 곁에 있어 주어서 고마워. 네가 있어서 따뜻한 겨울이야.”',
  ],
  fire: [
    '목자의 모닥불',
    '손을 녹이는 동안 불씨가 반짝여요. 저 언덕을 지나 동쪽으로 가면 밤을 지키던 목자들의 들판이 나와요.',
  ],
  oven: ['따끈한 군고구마', '노릇하게 구워진 고구마가 장작불 위에서 익고 있어요.'],
};
