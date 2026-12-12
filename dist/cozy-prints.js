// Small procedural prints. The boards include baked pools of light and contact
// shadows so even low-power devices don't need a shadow map per window.
import { SANCTUARY_PEWS } from './sanctuary-layout.js';

const tau = Math.PI * 2;
const gold = '#ffcb7f';
const cream = '#ffefc7';

function pigment(seed) {
  let n = seed;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function line(c, points, stroke, width, fill) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  if (fill) {
    c.fillStyle = fill;
    c.closePath();
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function wash(c, x, y, w, h, color) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, -1, -1, 2, 2, g);
  c.restore();
}
function sparkle(c, x, y, radius, color, n = 8) {
  const points = Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n;
    const size = radius * (i % 2 ? 0.29 : i % 4 ? 0.67 : 1);
    return [x + Math.cos(a) * size, y + Math.sin(a) * size];
  });
  line(c, points, null, 0, color);
}
function caption(c, x, y, text, size, color, type = 'serif') {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px ' + type;
  c.textAlign = 'center';
  c.fillText(text, x, y);
}
function snowflake(c, x, y, size, color) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6);
    line(
      c,
      [
        [0, 0],
        [0, 1],
      ],
      color,
      0.07,
    );
    line(
      c,
      [
        [-0.29, 0.5],
        [0, 0.78],
        [0.29, 0.5],
      ],
      color,
      0.07,
    );
  }
  c.restore();
}

// The floor origin and visitor feet share the room's normalized coordinate system.
export function floorPrint(c, church, W, D, far, near) {
  const rand = pigment(127);
  const w = W / 2;
  const tones = church
    ? ['#9a5542', '#ad6040', '#b86949', '#a96149', '#98503b']
    : ['#b76e49', '#b06a47', '#ac6649', '#a75e40', '#c5794d'];
  c.scale(c.canvas.width / W, c.canvas.height / (near - far));
  c.translate(w, -far);
  rect(c, -w, far, W, near - far, '#673932');
  const plank = church ? 0.39 : 0.32;
  for (let x = -w; x < w; x += plank) {
    for (let y = far - rand() * 4, length; y < near; y += length) {
      length = rand() * 1.6 + 2.65;
      rect(c, x, y, plank - 0.016, length - 0.015, tones[Math.floor(rand() * tones.length)]);
      rect(c, x + 0.012, y, 0.02, length - 0.028, '#ffde9c40');
      for (let k = 0; k < 5; k++) {
        const px = x + rand() * plank * 0.92;
        const py = y + rand() * length;
        const dy = rand() * (length + y - py);
        line(
          c,
          [
            [px, py],
            [px + 0.011, py + dy / 2],
            [px, py + dy],
          ],
          k % 2 ? '#571e271e' : '#f5b17935',
          0.016,
        );
      }
    }
  }

  const carpet = (x, y, width, height) => {
    rect(c, x - 0.035, y, width + 0.07, height, '#451d269a');
    rect(c, x, y, width, height, '#72213a');
    const edge = church ? '#dba067' : '#ffd18a';
    c.strokeStyle = edge;
    c.lineWidth = 0.025;
    for (const margin of [0.06, 0.21])
      c.strokeRect(x + margin, y + margin, width - margin * 2, height - margin * 2);
    rect(c, x + 0.25, y + 0.25, width - 0.5, height - 0.5, '#a42940');
    for (const s of [x + 0.14, x + width - 0.14]) {
      for (let i = y + 0.15; i < y + height - 0.12; i += 0.24) sparkle(c, s, i, 0.07, edge, 4);
    }
    for (let i = y + 0.7; i < y + height - 0.5; i += 0.87) {
      for (const offset of [-0.54, 0, 0.54])
        snowflake(c, x + width / 2 + offset, i + 0.13, 0.14, '#fed59862');
    }
  };
  if (church) {
    carpet(-1.83, -2.91, 3.66, 13.67);
    for (const pew of SANCTUARY_PEWS) {
      const x = (pew.x - 0.5) * W;
      const y = (pew.y - 0.5) * D;
      const half = (W * (pew.right - pew.left)) / 2;
      wash(c, x, y, half + 1, 0.96, '#2b1025d0');
      rect(c, x - half, y - 0.44, half * 2, 0.69, '#3017204f');
      for (const s of [-1, 1]) wash(c, x + s * (half - 0.08), y, 0.5, 0.56, '#351225d0');
    }
    for (const sign of [-1, 1]) {
      for (const y of [-0.72, 3.38, 7.47]) {
        wash(c, 8.7 * sign, y, 4.4, 2.4, '#ffb55e99');
        wash(c, 8.8 * sign, y - 0.65, 2.7, 0.82, '#95ccff66');
        wash(c, 8.8 * sign, y + 0.3, 2.6, 0.45, '#ffd56c70');
      }
      wash(c, 5.6 * sign, 8.25, 3.2, 0.78, '#481222c8');
      wash(c, 8.4 * sign, 9.9, 1.5, 1.3, '#321327c3');
    }
    wash(c, 0, -2.87, 12, 3.7, '#ffbe5866');
    wash(c, 0, -2.9, 17, 0.48, '#431522bc');
  } else {
    carpet(-2.45, 2.7, 4.9, 4.5);
    for (const x of [-3.8, 3.8]) {
      wash(c, x, 4.98, 1.85, 1.6, '#301827b9');
      wash(c, x, 4.98, 0.9, 0.8, '#301827b9');
      for (const dx of [-1.07, 1.07]) wash(c, x + dx, 4.9, 0.54, 0.58, '#39162498');
    }
    wash(c, -5.5, 1.65, 4.1, 5.1, '#ff9b3adc');
    wash(c, 0, 1.3, 7.4, 2.6, '#ffb35286');
    wash(c, 6.3, 1.2, 2.6, 2.6, '#51ece982');
    wash(c, 0, 1.2, 9.7, 0.82, '#451524ab');
  }
  for (const sign of [-1, 1]) wash(c, sign * w, 4.5, 2.1, 14, '#351626ba');
  wash(c, 0, near, W, 1.5, '#32172966');
}

function paneOutline(c, top = 10, edge = 8) {
  c.beginPath();
  c.moveTo(edge, 504);
  c.lineTo(edge, 204);
  c.quadraticCurveTo(edge, 86, 128, top);
  c.quadraticCurveTo(256 - edge, 86, 256 - edge, 204);
  c.lineTo(256 - edge, 504);
  c.closePath();
}

// Individual lancets can share a single small texture across the six side bays.
export function windowPrint(c, church) {
  const rand = pigment(84);
  if (church) {
    paneOutline(c, 0, 0);
    c.fillStyle = '#592e31';
    c.fill();
    paneOutline(c);
    c.strokeStyle = '#de9447';
    c.lineWidth = 9;
    c.stroke();
    paneOutline(c, 22, 17);
    c.clip();
    rect(c, 0, 0, 256, 512, '#43324e');
    const colors = ['#21699b', '#5bc7d7', '#304181', '#7db6d7', '#1c909e', '#8463a8'];
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 6; j++) {
        const x = j * 48 + (i % 2 ? 28 : 4);
        const y = 34 + 62 * i;
        const fill = colors[Math.floor(rand() * colors.length)];
        line(
          c,
          [
            [x - 23, y],
            [x, y - 60],
            [x + 23, y],
            [x, y + 60],
          ],
          '#4a3044',
          3,
          fill,
        );
      }
    for (const x of [32, 224]) {
      rect(c, x - 7, 128, 14, 388, '#622738');
      rect(c, x - 4, 128, 8, 388, '#ffc65a');
      for (let i = 0; i < 4; i++) {
        dot(c, x, 215 + i * 82, 13, '#45213e');
        dot(c, x, 215 + i * 82, 8, '#ff7651');
      }
    }
    dot(c, 128, 226, 87, '#3e3247');
    dot(c, 128, 226, 81, '#ffa34e');
    dot(c, 128, 226, 73, '#a34149');
    dot(c, 128, 226, 60, '#192957');
    line(
      c,
      [
        [128, 89],
        [141, 211],
        [210, 226],
        [140, 240],
        [128, 449],
        [116, 240],
        [45, 226],
        [115, 211],
      ],
      '#67353a',
      6,
      '#ffbb54',
    );
    sparkle(c, 128, 226, 95, '#ffffbf');
    for (const y of [63, 464]) sparkle(c, 128, y, 22, cream);
    for (const x of [68, 188]) for (const y of [128, 345, 420]) sparkle(c, x, y, 13, '#fff7c3');
    wash(c, 128, 226, 130, 248, '#ffbf535c');
  } else {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#20284b');
    sky.addColorStop(1, '#579ccc');
    rect(c, 0, 0, 256, 512, sky);
    dot(c, 65, 106, 31, '#ffedc2');
    wash(c, 65, 106, 91, 99, '#fff6b971');
    for (let i = 0; i < 6; i++) {
      const x = i * 55;
      const base = 438 + rand() * 76;
      const top = 186 + rand() * 100;
      for (let layer = 0; layer < 3; layer++) {
        const y = top + ((base - top) * layer) / 4;
        line(
          c,
          [
            [x - 58, y + 143],
            [x, y],
            [x + 58, y + 143],
          ],
          null,
          0,
          '#205076',
        );
        line(
          c,
          [
            [x - 42, y + 105],
            [x, y],
            [x + 42, y + 105],
          ],
          null,
          0,
          '#abd8f4',
        );
      }
    }
    for (let i = 0; i < 83; i++) dot(c, rand() * 256, rand() * 512, rand() * 4, '#f1fbffbd');
    for (const y of [6, 247, 500]) rect(c, 0, y, 256, 12, '#562838');
    for (const x of [4, 123, 246]) rect(c, x, 0, 10, 512, '#562838');
    wash(c, 10, 443, 280, 145, '#ffc16796');
  }
}

export function menuPrint(c) {
  rect(c, 0, 0, 640, 312, '#15463e');
  c.strokeStyle = '#bfae7b';
  c.lineWidth = 2;
  c.strokeRect(12, 12, 616, 288);
  c.strokeRect(19, 19, 602, 274);
  caption(c, 320, 85, 'Cocoa & Joy', 59, cream, 'Georgia, serif');
  for (const x of [88, 552]) snowflake(c, x, 63, 24, gold);
  caption(c, 320, 129, '오늘의 코코아', 25, gold, 'sans-serif');
  caption(c, 320, 263, '따뜻한 한 잔을 받아 가세요', 22, cream, 'sans-serif');
  for (const x of [180, 320, 460]) {
    line(
      c,
      [
        [x - 30, 183],
        [x - 24, 221],
        [x + 24, 221],
        [x + 30, 183],
        [x - 30, 183],
      ],
      cream,
      5,
    );
    c.beginPath();
    c.arc(x + 30, 198, 12, -1.6, 1.9);
    c.stroke();
    sparkle(c, x, 202, 13, gold);
    for (const off of [-4, 8]) {
      line(
        c,
        [
          [x + off, 174],
          [x + off - 3, 164],
          [x + off + 3, 157],
          [x + off, 149],
        ],
        cream,
        3,
      );
    }
  }
}

export function joyPrint(c, kind) {
  const title = { card: 'Merry Christmas', gallery: 'Bethlehem', arcade: 'PLAY' }[kind];
  const w = c.canvas.width,
    h = c.canvas.height;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, kind === 'card' ? '#7b1534' : '#132447');
  sky.addColorStop(1, kind === 'card' ? '#e75149' : '#3295b0');
  rect(c, 0, 0, w, h, sky);
  const rand = pigment(781);
  for (let i = 0; i < 65; i++) dot(c, rand() * w, rand() * h, rand() * 3.5, '#fffad3');
  const banner = kind === 'arcade';
  if (banner) {
    sparkle(c, w / 2, h * 0.38, 73, '#fff286');
    sparkle(c, w / 2, h * 0.38, 47, '#ffbd35');
    for (const x of [45, w - 45]) snowflake(c, x, h * 0.4, 24, '#83fff2');
  } else {
    for (let i = 0; i < 8; i++) {
      const x = i * 72,
        y = 187 + rand() * 55;
      line(
        c,
        [
          [x - 67, h],
          [x, y - 66],
          [x + 67, h],
        ],
        null,
        0,
        '#094250',
      );
      line(
        c,
        [
          [x - 40, y],
          [x, y - 66],
          [x + 40, y],
        ],
        null,
        0,
        '#e2edec',
      );
    }
    sparkle(c, w * 0.5, 129, 47, '#ffe592');
    line(
      c,
      [
        [0, 243],
        [w * 0.67, 217],
        [w, 240],
        [w, h],
        [0, h],
      ],
      null,
      0,
      '#d4e8f2',
    );
  }
  caption(c, w / 2, banner ? h * 0.86 : 71, title, banner ? 49 : 42, cream);
}
