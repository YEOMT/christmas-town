import { roads } from './winter-map.js';
import { goals } from './scene-navigation.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';
export const places = [
  ['church', '✝', '교회', '#fff7d7'],
  ['tree', '▲', '트리', '#87ebc0'],
  ['tower', '▥', '선물 공방', '#ecb5ff'],
  ['gifts', '◆', '예물', '#ffb788'],
  ['starlight', '★', '베들레헴 언덕', '#ffdb68'],
  ['cafe', '☕', '카페', '#fff4ec'],
  ['pasture', '♣', '목자 들판', '#a6dbc4'],
  ['tent', '△', '캠프', '#ffc092'],
  ['bridge', '═', '다리', '#afdfff'],
];
export function drawMap(c, x, y, w, h, me, people, yaw = 0, found = new Set(), large = false) {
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
  c.strokeStyle = '#b8c9dc88';
  c.lineWidth = large ? 6 : 1.3;
  c.lineJoin = 'round';
  for (const path of roads) {
    c.beginPath();
    for (const [u, v] of path) c.lineTo((u / 3600) * w, (v / 2300) * h);
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeStyle = '#14233e';
  c.lineWidth = large ? 6 : 2.5;
  c.fillStyle = '#e2edff';
  c.font = large ? 'bold 19px sans-serif' : 'bold 9px sans-serif';
  c.fillText('N', w * 0.92, h * 0.13);
  for (const [id, s, title, color] of places) {
    const p = goals.plaza.get(id).at;
    const label = large ? s + ' ' + title : s;
    const u = p.x * w,
      v = p.y * h;
    c.fillStyle = color;
    c.font = large ? 'bold 21px sans-serif' : 'bold 12px sans-serif';
    const ty = large ? (id === 'gifts' || id === 'tower' || id === 'tree' ? v + 20 : v - 18) : v;
    c.strokeText(label, u, ty);
    c.fillText(label, u, ty);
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
