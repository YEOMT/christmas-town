import { RIBBON_LOCATIONS } from './ribbon-locations.js';

const font = '"Pretendard","Malgun Gothic",sans-serif';
const tau = 2 * Math.PI;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function foldedNote(c, scale, tilt, glow) {
  c.save();
  c.scale(scale, scale);
  c.rotate(tilt);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const poly = (color, points) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
  };
  c.fillStyle = 'rgba(55,24,44,.24)';
  c.beginPath();
  c.ellipse(0, 6, 10, 2.6, 0, 0, tau);
  c.fill();
  c.shadowColor = '#ffda7e';
  c.shadowBlur = 4 + glow * 7;
  c.fillStyle = '#ffedc3';
  c.strokeStyle = '#984536';
  c.lineWidth = 1.15;
  c.beginPath();
  c.roundRect(-10, -5.4, 20, 12.4, 1.9);
  c.fill();
  c.stroke();
  c.shadowBlur = 0;
  poly('#f2c993', [
    [-9.4, 5.8],
    [-1, -1],
    [8.9, 5.9],
  ]);
  poly('#cc835f', [
    [-10, -4.6],
    [0, 3.7],
    [10, -4.6],
  ]);
  poly('#fff9df', [
    [-9.7, -5.1],
    [0, 2],
    [9.7, -5.1],
  ]);
  poly('#b52237', [
    [-1.5, -5.5],
    [1.5, -5.5],
    [1.5, 7.5],
    [-1.5, 7.5],
  ]);
  for (const s of [-1, 1]) {
    poly('#b92139', [
      [0, -4],
      [6 * s, 2],
      [4 * s, 1],
      [3 * s, 3],
    ]);
    c.fillStyle = '#df283c';
    c.strokeStyle = '#961d37';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(0, -4);
    c.bezierCurveTo(8 * s, -15, 11 * s, -1, 0, -4);
    c.fill();
    c.stroke();
    poly('#ff8b72', [
      [1.2 * s, -5.1],
      [4.6 * s, -7.9],
      [5.4 * s, -7],
    ]);
  }
  c.fillStyle = '#f2af52';
  c.beginPath();
  c.arc(0, -4.6, 1.6, 0, tau);
  c.fill();
  c.translate(10, -9);
  c.scale(0.6 + glow * 0.5, 0.6 + glow * 0.5);
  poly('#fff8bb', [
    [0, -5],
    [1, -1],
    [4, 0],
    [1, 1],
    [0, 5],
    [-1, 1],
    [-4, 0],
    [-1, -1],
  ]);
  c.restore();
}

// Draw in CSS pixels so the cue and hit area stay readable at any zoom.
export function createRibbonTrail(area) {
  const all = RIBBON_LOCATIONS.filter((r) => r.area === area).map((r, index) => ({
    ...r,
    kind: 'ribbon',
    type: 'ribbon',
    index,
  }));
  let remaining = all;
  let tip = null;
  return {
    setCollected(ids = []) {
      const found = ids instanceof Set ? ids : new Set(ids);
      remaining = all.filter((r) => !found.has(r.id));
      if (tip && found.has(tip.item.id)) tip = null;
    },
    active(item) {
      return remaining.includes(item);
    },
    hit(p, worldW, worldH) {
      if (
        tip &&
        Math.abs((tip.x - p.x) * worldW) <= tip.width / 2 &&
        Math.abs((tip.y - p.y) * worldH) < 20
      )
        return tip.item;
      const radius = clamp(worldH * 0.034, 23, 32);
      return remaining.find(
        (r) => Math.hypot((p.x - r.x) * worldW, (p.y - r.y) * worldH) <= radius,
      );
    },
    near(p) {
      return remaining.find((r) => Math.hypot((p.x - r.at.x) * 1.74, p.y - r.at.y) <= 0.07);
    },
    draw(c, local, width, worldW, worldH, left, top, time, reduced, keyboard) {
      tip = null;
      const nearby = local.seat == null && this.near(local);
      for (const r of remaining) {
        const x = left + r.x * worldW,
          y = top + r.y * worldH;
        if (x < -26 || x > width + 26) continue;
        const light = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(time * 2.55 + r.index * 1.8);
        const scale = clamp(worldH / 595, 0.93, 1.58) * (r === nearby ? 1.16 : 1);
        const avatarY = top + local.y * worldH;
        const overlaps =
          Math.abs(local.x - r.x) * worldW < 46 &&
          avatarY > y - 12 &&
          avatarY - y < Math.min(worldH * 0.2, 171);
        if (!overlaps || r !== nearby) {
          c.save();
          c.translate(x, y);
          foldedNote(c, scale, r.index % 2 ? 0.19 : -0.21, light);
          c.restore();
        }
        if (r !== nearby) continue;
        c.save();
        const text = keyboard ? 'E · 리본 쪽지 줍기' : '리본 쪽지 줍기';
        c.font = '700 13px ' + font;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const w = Math.ceil(c.measureText(text).width) + 52;
        const cx = clamp(x, w / 2 + 8, width - w / 2 - 8);
        const headroom = clamp(worldH * 0.18, 67, 155) + 50;
        const topY = Math.min(y - 26 - 10 * scale, avatarY - headroom);
        // On the hill and near the top of the chapel leave space for the HUD.
        const cy =
          topY < 101 || (area === 'plaza' && avatarY < 338)
            ? Math.min(c.canvas.height / c.getTransform().d - 22, avatarY + 45)
            : topY;
        tip = { item: r, x: (cx - left) / worldW, y: (cy - top) / worldH, width: w };
        c.fillStyle = '#77333a';
        c.strokeStyle = '#ffdf9b';
        c.lineWidth = 1.3;
        c.beginPath();
        c.roundRect(cx - w / 2, cy - 15, w, 30, 15);
        c.fill();
        c.stroke();
        c.fillStyle = '#fff5ce';
        c.fillText(text, cx + 12, cy + 0.5);
        c.translate(cx - w / 2 + 20, cy + 1);
        foldedNote(c, 0.85, -0.13, light * 0.4);
        c.restore();
      }
    },
  };
}

export function collectRibbon(onInteract, note, player) {
  const { x, y, direction } = player;
  onInteract('ribbon', { id: note.id, position: { x, y, direction } });
}
