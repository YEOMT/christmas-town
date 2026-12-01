import { createOneButtonKit, drawStar, clamp } from './one-button-kit.js';
import { gift } from './one-button-festival.js';

const NAMES = ['황금', '유향', '몰약'];
const COLORS = ['#e6b64f', '#91b9a0', '#bb91bf'];
export const PACKING_SECONDS = 60;
export const packingSpeed = (t) => 160 + 4.8 * clamp(t, 0, PACKING_SECONDS);
export const packingDistance = (t) => 160 * t + 2.4 * t * t;
export function packingItem(index, seed = 0) {
  const offset = Math.abs(Math.trunc(seed)) % 3;
  return { id: index, type: (index + offset) % 3, gold: index % 11 === 7 };
}

// A continuous belt: good timing earns more throughput, not just a faster result screen.
export function packingRushStation(ctx) {
  const k = createOneButtonKit(ctx, {
    id: 'preparation',
    title: '동방박사의 예물 공방',
    total: PACKING_SECONDS,
    instruction: '주문과 같은 예물이 금빛 포장대 한가운데에 오면 눌러요. 점점 빨라져요!',
    buttonLabel: '예물 포장하기',
  });
  const used = new Set(),
    crossed = new Set();
  const seed = Number(ctx.seed) || 0;
  let order = packingItem(0, seed).type,
    packed = 0,
    perfect = 0,
    missed = 0;
  let cooldown = 0,
    pressTime = -10,
    jam = false,
    lastSecond = -1;
  const g = k.g;
  function items() {
    const d = packingDistance(k.time);
    const first = Math.max(0, Math.floor((d - 760) / 190));
    const last = Math.max(first, Math.ceil(d / 190));
    return Array.from({ length: last - first + 1 }, (_, i) => {
      const item = packingItem(first + i, seed);
      return { ...item, x: d - item.id * 190 - 75 };
    }).filter((a) => a.x > -90 && a.x < 750);
  }
  function text(value, x, y, size = 16, color = '#f8ecd5', align = 'center') {
    g.font = `700 ${size}px Pretendard, system-ui, sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(value, x, y);
  }
  function box(x, y, w, h, color, r = 6) {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function paint() {
    if (!g || k.ended) return;
    const t = k.time,
      punch = Math.max(0, 1 - (t - pressTime) / 0.32);
    const fast = t >= 40,
      pace = packingSpeed(t) / 160;
    g.fillStyle = '#33484e';
    g.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 9; i++) {
      box(i * 82 - 10, 0, 5, 234, '#273b40', 0);
      box(i * 82, 75, 78, 2, '#415a5b', 0);
    }
    // Workshop windows, snow and warm lanterns stay behind the moving machine.
    for (const x of [75, 565]) {
      box(x - 36, 42, 72, 90, '#bc9167');
      box(x - 30, 48, 60, 78, '#233952');
      for (let i = 0; i < 7; i++) {
        g.fillStyle = '#d4e4de';
        g.beginPath();
        g.arc(x - 24 + i * 8, 57 + ((i * 17 + t * 5) % 65), 1.3, 0, Math.PI * 2);
        g.fill();
      }
      box(x - 2, 47, 4, 82, '#bc9167', 0);
      box(x - 31, 87, 63, 4, '#bc9167', 0);
    }
    box(174, 16, 292, 97, '#ecddbc', 12);
    text('지금 포장할 예물', 320, 36, 15, '#6c5845');
    gift(g, order, 285, 78, 1.05);
    text(NAMES[order], 337, 75, 23, '#4f493d', 'left');
    text(`${Math.ceil(PACKING_SECONDS - t)}초`, 577, 26, 22, fast ? '#ffda83' : '#edf0e0');
    text(`속도 ×${pace.toFixed(1)}`, 71, 26, 17, '#ffdc8c');
    box(26, 143, 588, 6, '#172e34', 3);
    box(26, 143, 588 * (t / 60), 6, fast ? '#e4ad65' : '#94bfa5', 3);
    // The gold aperture is also the actual scoring window (±58; perfect ±19).
    box(260, 168, 120, 129, jam && punch ? '#c2776d' : '#e1c386', 8);
    box(268, 174, 104, 118, '#43575a', 4);
    box(12, 244, 616, 62, '#71584a', 13);
    box(16, 245, 608, 33, '#263c43', 12);
    for (let i = 0; i < 17; i++) {
      const x = i * 43 + (packingDistance(t) % 43) - 25;
      box(x, 249, 34, 22, '#607775', 4);
      g.strokeStyle = '#82968b';
      g.beginPath();
      g.moveTo(x + 8, 254);
      g.lineTo(x + 16, 260);
      g.lineTo(x + 8, 266);
      g.stroke();
    }
    g.fillStyle = '#ffe0a625';
    g.fillRect(262, 205, 116, 69);
    g.fillStyle = '#ffe0a64a';
    g.fillRect(301, 205, 38, 69);
    for (const item of items()) {
      const y = 237;
      g.fillStyle = '#071f2633';
      g.beginPath();
      g.ellipse(item.x, 246, 35, 7, 0, 0, Math.PI * 2);
      g.fill();
      if (used.has(item.id)) {
        box(item.x - 28, y - 38, 56, 43, COLORS[item.type], 5);
        box(item.x - 3, y - 38, 6, 43, '#fbefd2', 0);
        box(item.x - 28, y - 22, 56, 5, '#fbefd2', 0);
        text('✓', item.x, y - 17, 17, '#fff');
      } else {
        box(item.x - 31, y - 4, 62, 12, '#b18d66', 3);
        gift(g, item.type, item.x, y - 3, 1.12);
        if (item.gold) drawStar(g, item.x + 26, y - 40, 8, '#ffe29a');
      }
    }
    const pressY = 155 + Math.sin(punch * Math.PI) * 38;
    box(311, 116, 18, pressY - 103, '#b6c8bd', 4);
    box(267, pressY, 106, 16, '#e7cea0', 4);
    text('▼', 320, 189, 17, '#ffe5b0');
    text(`포장 ${packed}개`, 35, 326, 17, '#e5e8d7', 'left');
    text(
      fast ? '마지막 질주! 가운데를 노려요' : '다른 예물은 보내고, 주문만 포장!',
      390,
      326,
      16,
      '#f3dba7',
    );
    k.paintEffects();
  }
  k.onStart = () => {
    k.setButton(NAMES[order] + ' 포장하기');
    k.setHint('주문을 확인하고 금빛 포장대를 보세요.');
    paint();
  };
  k.onPress = () => {
    if (k.paused || k.time < cooldown) return;
    cooldown = k.time + 0.3;
    pressTime = k.time;
    jam = false;
    const item = items()
      .filter((a) => !used.has(a.id) && Math.abs(a.x - 320) <= 58)
      .sort((a, b) => Math.abs(a.x - 320) - Math.abs(b.x - 320))[0];
    if (!item || item.type !== order) {
      jam = true;
      cooldown = k.time + 0.5;
      k.award(
        item ? -150 : -60,
        item ? '주문이 달라요 · −150점' : '포장대가 비었어요 · −60점',
        'miss',
      );
      k.tone(53, 0.12);
      paint();
      return;
    }
    used.add(item.id);
    packed++;
    const error = Math.abs(item.x - 320),
      exact = error <= 19;
    if (exact) perfect++;
    const points =
      (exact ? 460 : Math.round(290 + (58 - error) * 2.5)) +
      Math.min(k.combo, 10) * 8 +
      (item.gold ? 150 : 0);
    k.award(
      points,
      `${exact ? '완벽한 포장!' : '포장 완료'}${item.gold ? ' 금빛 리본!' : ''} +${points}`,
      exact ? 'perfect' : 'good',
    );
    k.burst(320, 207, '#ffe0a0');
    order = (order + (packed % 4 === 0 ? 2 : 1)) % 3;
    k.setButton(NAMES[order] + ' 포장하기');
    paint();
  };
  paint();
  return Object.assign(
    (dt) => {
      if (!k.step(Math.min(dt, PACKING_SECONDS - k.time))) return;
      if (k.time >= PACKING_SECONDS - 1e-6) k.time = PACKING_SECONDS;
      for (const item of items()) {
        if (item.x <= 378 || crossed.has(item.id)) continue;
        crossed.add(item.id);
        if (!used.has(item.id) && item.type === order) {
          missed++;
          k.award(-35, '주문을 놓쳤어요 · 다음 예물을 기다려요', 'miss');
        }
      }
      const sec = Math.floor(k.time);
      if (sec !== lastSecond) {
        lastSecond = sec;
        k.progress(sec, PACKING_SECONDS);
        k.setStage(
          `${sec < 20 ? '1 · 차근차근' : sec < 40 ? '2 · 주문이 밀려와요' : '3 · 공방의 마지막 질주'} · ${60 - sec}초`,
        );
      }
      if (k.time >= PACKING_SECONDS - 1e-6) {
        k.finish('동방박사의 예물이 준비됐어요', [
          ['포장한 예물', `${packed}개`],
          ['완벽한 포장', `${perfect}개`],
          ['최고 연속 성공', `${k.bestCombo}회`],
          ['놓친 주문', `${missed}개`],
        ]);
        return;
      }
      paint();
    },
    { rankSeconds: () => k.time },
  );
}
