import { roads, pinewoods, riverX } from './winter-map.js';
import { goals } from './scene-navigation.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';
export const places = [
  ['journey', '✦', '언약의 여정', '#ffe3a7'],
  ['church', '✝', '교회', '#fff7d7'],
  ['tree', '▲', '트리', '#87ebc0'],
  ['tower', '▥', '선물 공방', '#ecb5ff'],
  ['gifts', '◆', '예물', '#ffb788'],
  ['starlight', '★', '베들레헴 언덕', '#ffdb68'],
  ['ski', '❄', '눈길 스키', '#9be1ff'],
  ['bowling', '●', '펭귄 볼링', '#ebceff'],
  ['reaction', 'ϟ', '번개 두더지', '#ffd48c'],
  ['cafe', '♨', '카페', '#fff4ec'],
  ['market', '♨', '군고구마', '#ffce84'],
  ['pasture', '♣', '목자 들판', '#a6dbc4'],
  ['tent', '△', '캠프', '#ffc092'],
  ['bridge', '═', '다리', '#afdfff'],
];

// Space labels away from adjacent destinations, keep their pins on the
// actual approaches. Both the full label and the pin are tappable.
const labels = {
  journey: [367, 152],
  ski: [203, 112],
  reaction: [552, 142],
  starlight: [406, 47],
  tent: [76, 217],
  pasture: [610, 73],
  church: [232, 226],
  tree: [409, 242],
  cafe: [650, 250],
  market: [79, 290],
  tower: [136, 353],
  gifts: [512, 327],
  bowling: [527, 409],
  bridge: [343, 434],
};
const labelBounds = new WeakMap();
export function mapPlaceAt(c, x, y) {
  const target = labelBounds
    .get(c)
    ?.find((p) => Math.abs(x - p.x) <= p.w && Math.abs(y - p.y) <= p.h);
  return target?.id ?? null;
}
// Both renderers also pick against the rectangle they drew.
let miniLayout;
export function miniRect(w, h) {
  const compact = w < 600 || h < 420;
  const host = document.getElementById('host-btn');
  const docked = !!host && !host.hidden && h >= 420;
  if (miniLayout?.w !== w || miniLayout.h !== h || miniLayout.docked !== docked) {
    const header = document.querySelector('.town-hud');
    const safe = header ? getComputedStyle(header) : null;
    const width = compact ? 100 : 142,
      height = compact ? 73 : 98;
    const x = w - width - Math.max(12, parseFloat(safe?.paddingRight) || 0);
    const y = Math.ceil(
      Math.max(
        docked ? 134 : h < 420 ? 63 : 78,
        (docked ? host : header)?.getBoundingClientRect().bottom + 7 || 0,
      ),
    );
    miniLayout = { w, h, docked, rect: { x, y, width, height } };
  }
  return miniLayout.rect;
}

function terrain(c, w, h) {
  const sky = c.createLinearGradient(0, 0, w * 0.38, h);
  sky.addColorStop(0, '#284560');
  sky.addColorStop(1, '#172a47');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 1; i < 115; i++) {
    c.fillStyle = i % 5 ? '#e7f8ff4a' : '#ffeab56b';
    c.fillRect((i * 203) % w, (i * 313.7) % h, (i % 3) + 1, (i % 3) + 1);
  }
  for (const [u, v, s] of pinewoods) {
    const x = (u * w) / 3600,
      y = (v * h) / 2300;
    c.fillStyle = '#123043';
    c.fillRect(x - 2, y - 1, 4, 7);
    for (const [dy, r, ink] of [
      [0, 11, '#357776'],
      [-5, 8, '#70a9aa'],
      [-11, 5, '#bee5ec'],
    ]) {
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(x - r * s, y + dy * s);
      c.lineTo(x, y + (dy - r * 1.68) * s);
      c.lineTo(x + r * s, y + dy * s);
      c.closePath();
      c.fill();
    }
  }
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let v = 1630; v < 2410; v += 15) c.lineTo((riverX(v) * w) / 3600, (v * h) / 2300);
  for (const [thick, color] of [
    [45, '#91ceec66'],
    [35, '#286291'],
    [29, '#357cb3'],
  ]) {
    c.lineWidth = thick;
    c.strokeStyle = color;
    c.stroke();
  }
}
function atlasSigns(c, w, h, journeyOpen) {
  const areas = [];
  labelBounds.set(c, areas);
  c.save();
  c.font = '800 25px Pretendard, "Malgun Gothic", sans-serif';
  for (const [id, mark, title, color] of places) {
    const p = goals.plaza.get(id).at,
      px = p.x * w,
      py = p.y * h;
    const [u, v] = labels[id],
      x = (u * w) / 760,
      y = (v * h) / 488;
    const bright = id === 'journey' && journeyOpen,
      stroke = bright ? '#ffe497' : color;
    c.lineWidth = 2.4;
    c.strokeStyle = stroke;
    c.beginPath();
    c.moveTo(x, y);
    // Leave a clear line past the nearby mole game label.
    if (id === 'pasture') {
      c.lineTo(w * 0.865, y);
      c.lineTo(w * 0.865, py);
    }
    c.lineTo(px, py);
    c.stroke();
    c.fillStyle = '#162139';
    c.beginPath();
    c.arc(px, py, 6.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const caption = mark + ' ' + title;
    const r = Math.min(100, c.measureText(caption).width / 2 + 13);
    c.beginPath();
    c.roundRect(x - r, y - 22, r * 2, 44, 15);
    c.fillStyle = bright ? '#ffe29c' : '#112139';
    c.fill();
    c.stroke();
    c.fillStyle = bright ? '#4a2b19' : stroke;
    c.fillText(caption, x, y + 1, r * 2 - 16);
    areas.push({ id, x: x / w, y: y / h, w: (r + 4) / w, h: 25 / h });
  }
  c.restore();
}

export function drawMap(
  c,
  x,
  y,
  w,
  h,
  me,
  people,
  yaw = 0,
  found = new Set(),
  large = false,
  journeyOpen = false,
) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#162941e8';
  c.strokeStyle = '#e8d8ba';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(0, 0, w, h, 12);
  c.fill();
  c.stroke();
  c.clip();
  if (large) terrain(c, w, h);
  c.strokeStyle = '#b8c9dc88';
  c.lineWidth = large ? 6 : 1.3;
  c.lineJoin = 'round';
  for (const path of roads) {
    c.beginPath();
    for (const [u, v] of path) c.lineTo((u / 3600) * w, (v / 2300) * h);
    c.stroke();
    if (large) {
      c.save();
      c.lineWidth = 1.9;
      c.setLineDash([3, 8]);
      c.strokeStyle = '#d6e7f8';
      c.stroke();
      c.restore();
    }
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeStyle = '#14233e';
  c.lineWidth = large ? 6 : 2.5;
  c.fillStyle = '#e2edff';
  c.font = large ? 'bold 19px sans-serif' : 'bold 9px sans-serif';
  c.fillText('N', w * 0.92, h * 0.13);
  if (large) atlasSigns(c, w, h, journeyOpen);
  else
    for (const [id, s, , color] of places) {
      const p = goals.plaza.get(id).at;

      const u = p.x * w,
        v = p.y * h;
      const bright = id === 'journey' && journeyOpen;
      c.fillStyle = bright ? '#71ffd7' : color;
      c.font = 'bold 11px sans-serif';
      if (bright) {
        c.save();
        c.strokeStyle = '#72e5b5';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(u, v, 7, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      c.strokeText(s, u, v);
      c.fillText(s, u, v);
    }
  for (const note of RIBBON_LOCATIONS) {
    if (note.area !== 'plaza' || !found.has(note.id)) continue;
    c.font = large ? 'bold 21px sans-serif' : 'bold 10px sans-serif';
    c.fillStyle = '#b5ffcc';
    c.fillText('✓', note.at.x * w, note.at.y * h);
  }
  c.lineWidth = 1;
  for (const p of people) {
    if (p.area !== 'plaza' || p.id === me.id) continue;
    c.fillStyle = '#c1ddff';
    c.beginPath();
    c.arc(p.x * w, p.y * h, large ? 5 : 2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  const k = large ? 2 : 1;
  c.translate(me.x * w, me.y * h);
  c.scale(k, k);
  c.save();
  c.rotate(-yaw);
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, 14, -2.1, -1);
  c.fillStyle = '#ffe6a45c';
  c.fill();
  c.restore();
  c.rotate(({ back: 0, left: -0.5, right: 0.5, front: 1 }[me.direction] || 0) * Math.PI);
  c.beginPath();
  c.moveTo(0, -6);
  c.lineTo(4.5, 4);
  c.lineTo(0, 3);
  c.lineTo(-4.5, 4);
  c.closePath();
  c.fillStyle = '#ff5671';
  c.strokeStyle = 'white';
  c.lineWidth = 1.4;
  c.fill();
  c.stroke();
  c.restore();
}
