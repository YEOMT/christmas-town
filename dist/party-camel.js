import { grad, shade, ellipse, line, polygon, star, drawScenery, clamp } from './party-paint.js';

function curve(g, d, fill, stroke, width = 1) {
  g.beginPath();
  for (const [type, ...p] of d) {
    if (type === 'M') g.moveTo(...p);
    else if (type === 'C') g.bezierCurveTo(...p);
    else if (type === 'Q') g.quadraticCurveTo(...p);
    else g.lineTo(...p);
  }
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function leg(g, hip, phase, air, far, front) {
  const stride = Math.sin(phase),
    lift = Math.max(0, Math.cos(phase));
  const hoofX = hip + ((front ? 1 : -1) * 2 + stride * 11) * (1 - air) + (front ? 10 : -12) * air;
  const hoofY = -1.5 - lift * 7 * (1 - air) - (front ? 13 : 9) * air;
  const kneeX = (hip + hoofX) * 0.5 + (front ? 3.5 : -4.5) + air * (front ? -2 : 4);
  const kneeY = Math.min(-12, hoofY - 10),
    tone = far ? '#a27769' : '#c79370';
  curve(
    g,
    [
      ['M', hip - 4.9, -25],
      ['Q', hip - 4.9, -19, kneeX - 2.6, kneeY + 1],
      ['Q', kneeX - 1.8, kneeY + 5, hoofX - 2, hoofY - 2],
      ['Q', hoofX - 2, hoofY + 1, hoofX + 1, hoofY + 1],
      ['L', hoofX + 4, hoofY - 1],
      ['Q', hoofX + 1.5, hoofY - 3, kneeX + 1.4, kneeY + 1.1],
      ['Q', kneeX + 1.8, kneeY - 3, hip + 5, -24],
    ],
    grad(g, hip - 3, -25, hoofX + 3, hoofY, [shade(tone, 1.06), tone, shade(tone, 0.84)]),
  );
  ellipse(g, hoofX + 1.6, hoofY + 0.7, 4.7, 2.1, far ? '#786365' : '#80655f', -0.04);
  if (!far)
    line(
      g,
      [
        [kneeX - 1.4, kneeY - 1],
        [kneeX + 0.15, kneeY + 1.4],
      ],
      '#e1b18b',
      1,
    );
}
export function drawRaceCamel(g, x, y, time, air, land, reduced) {
  const t = reduced ? 0 : time,
    phase = t * 11.9,
    pulse = reduced ? 0 : Math.sin(phase) * 0.65,
    landing = reduced ? 0 : land;
  g.save();
  g.translate(x, y);
  g.scale(1.32 * (1 + 0.036 * landing), 1.32 * (1 - 0.066 * landing));
  leg(g, -17, phase + Math.PI + 0.31, air, true, false);
  leg(g, 17, phase + Math.PI, air, true, true);
  g.save();
  g.translate(0, pulse * (1 - air));
  const tail = Math.sin(t * 7.1 - 0.7) * 2.4 - air * 3;
  curve(
    g,
    [
      ['M', -28, -34],
      ['C', -36, -32, -36, -18, -40, -17 + tail],
      ['Q', -43, -16 + tail, -45, -20 + tail],
    ],
    null,
    '#ad7b60',
    2.6,
  );
  curve(
    g,
    [
      ['M', -40, -18 + tail],
      ['Q', -45, -16 + tail, -48, -23 + tail],
      ['Q', -41, -26 + tail, -40, -18 + tail],
    ],
    '#85615b',
  );
  leg(g, -21, phase, air, false, false);
  leg(g, 18, phase + 0.59, air, false, true);
  // A single continuous coat silhouette joins the rounded humps and haunches.
  curve(
    g,
    [
      ['M', -31, -23],
      ['C', -38, -31, -34, -40, -25, -41],
      ['Q', -19, -42, -17, -47],
      ['C', -14, -55, -7, -53, -3, -46],
      ['Q', 2, -42, 5, -47],
      ['C', 12, -56, 17, -54, 21, -45],
      ['Q', 24, -40, 28, -41],
      ['L', 31, -37],
      ['Q', 29, -27, 23, -20],
      ['Q', 18, -16, 11, -17],
      ['Q', 0, -12, -12, -16],
      ['Q', -28, -13, -31, -23],
    ],
    grad(g, -20, -52, 4, -13, ['#f1c187', '#ddb07c', '#bd8e70']),
    '#997362',
    0.8,
  );
  curve(
    g,
    [
      ['M', -28, -24],
      ['Q', -20, -17, -10, -19],
      ['Q', -1, -16, 8, -18],
      ['Q', 18, -17, 24, -22],
      ['Q', 17, -14, 3, -16],
      ['Q', -15, -13, -28, -20],
    ],
    '#e5bd91',
  );
  for (const [xx, yy] of [
    [-29, -31],
    [-26, -34],
    [-23, -30],
    [-18, -44],
    [10, -47],
    [16, -44],
  ])
    line(
      g,
      [
        [xx, yy],
        [xx + 2.2, yy - 0.9],
      ],
      '#efc79a',
      0.85,
    );
  // Pendulum-like neck and short soft muzzle anticipate each stride independently of the legs.
  g.save();
  g.translate(18, -32);
  const neck = Math.sin(phase - 0.75) * 0.024 * (1 - air) - air * 0.062 + landing * 0.053;
  g.rotate(neck);
  curve(
    g,
    [
      ['M', -3, 12],
      ['C', 7, 14, 18, 2, 21, -10],
      ['Q', 23, -18, 25, -23],
      ['Q', 28, -27, 35, -25],
      ['Q', 43, -26, 43, -31],
      ['Q', 42, -36, 34, -37],
      ['Q', 29, -43, 24, -41],
      ['Q', 17, -40, 15, -31],
      ['C', 12, -20, 9, -10, 4, -6],
      ['Q', 0, -3, -5, -2],
    ],
    grad(g, 4, -7, 37, -32, ['#bb8b69', '#dcac7d', '#e9ba87']),
    '#a47d67',
    0.75,
  );
  curve(
    g,
    [
      ['M', 15, -30],
      ['Q', 13, -14, 9, -7],
      ['Q', 4, 2, 1, 2],
      ['L', 4, -4],
      ['Q', 9, -9, 11, -22],
    ],
    '#e6b484',
  );
  curve(
    g,
    [
      ['M', 21, -38],
      ['Q', 15, -43, 17, -49],
      ['Q', 24, -47, 25, -40],
    ],
    '#c28e72',
    '#a47764',
    0.7,
  );
  curve(
    g,
    [
      ['M', 20, -40],
      ['L', 18, -46],
      ['Q', 22, -43, 23, -40],
    ],
    '#d7a18d',
  );
  ellipse(g, 36.5, -30.4, 7, 4.6, '#efd0a6', -0.1);
  ellipse(g, 39.4, -32.2, 0.85, 0.65, '#895f55');
  curve(
    g,
    [
      ['M', 37, -28.2],
      ['Q', 40, -27.5, 42, -30],
    ],
    null,
    '#987264',
    0.72,
  );
  const blink = !reduced && time % 4.23 > 4.08;
  if (blink)
    curve(
      g,
      [
        ['M', 25, -33],
        ['Q', 27, -31, 29, -33],
      ],
      null,
      '#62484a',
      1.2,
    );
  else {
    ellipse(g, 27.4, -34.1, 2.3, 2.7, '#5a4546', -0.05);
    ellipse(g, 26.8, -35, 0.86, 0.95, '#fff1d7');
  }
  curve(
    g,
    [
      ['M', 24, -37.1],
      ['Q', 27, -39, 29, -37],
    ],
    null,
    '#9f745d',
    0.9,
  );
  curve(
    g,
    [
      ['M', 19, -39.5],
      ['C', 24, -27, 30, -24, 38, -25],
      ['L', 40, -29],
    ],
    null,
    '#927258',
    1.4,
  );
  ellipse(g, 29, -27, 1.65, 1.65, '#f2cb7a');
  curve(
    g,
    [
      ['M', 28, -27],
      ['Q', 13, -8, -4, -5],
    ],
    null,
    '#846451',
    1.05,
  );
  g.restore();
  // Woven saddle and tassels move against the flank.
  curve(
    g,
    [
      ['M', -24, -38],
      ['Q', -9, -35, 12, -39],
      ['L', 18, -29],
      ['Q', 8, -22, -15, -23],
      ['L', -24, -29],
    ],
    '#96545d',
    '#815561',
    0.8,
  );
  curve(
    g,
    [
      ['M', -23, -35],
      ['Q', -6, -32, 14, -36],
      ['L', 15, -32],
      ['Q', -3, -26, -20, -30],
    ],
    '#639897',
  );
  curve(
    g,
    [
      ['M', -19, -28],
      ['Q', -2, -23, 15, -29],
    ],
    null,
    '#f2d28d',
    1.7,
  );
  for (let i = 0; i < 6; i++) {
    const xx = -16 + i * 5;
    const yy = -28.6 + Math.sin(i * 0.62) * 1.25;
    line(
      g,
      [
        [xx, yy],
        [xx + 1.6, yy + 1.5],
        [xx + 3, yy - 0.4],
      ],
      '#f0c887',
      0.75,
    );
    if (i % 2 === 0) {
      const tip = Math.sin(phase - 0.8 + i) * 1.2;
      line(
        g,
        [
          [xx, yy + 3],
          [xx + tip, yy + 6.5],
        ],
        '#c9a063',
        1.15,
      );
      ellipse(g, xx + tip, yy + 6.5, 1.16, 1.5, '#eacc80');
    }
  }
  g.restore();
  g.restore();
}
export function raceScenery(g, time, stage, reduced) {
  const t = reduced ? 0 : time,
    x = -(stage * 101 + Math.min(62, t * 0.85));
  if (!drawScenery(g, 'race', x, -93, 940, 470)) return;
  // Airborne motes pass the background at two speeds; the foreground trail moves fastest.
  for (let i = 0; i < 18; i++) {
    const px = ((760 + ((i * 137 - t * (7 + (i % 3))) % 710)) % 710) - 20,
      py = 74 + ((i * 37) % 161);
    ellipse(g, px, py, i % 4 === 0 ? 1.65 : 0.78, 0.8, i % 3 ? '#ffdc9d77' : '#e8d0bd66');
  }
  if (stage === 2)
    for (let i = 0; i < 8; i++) {
      const px = (i * 94 + 25 + t * 0.8) % 650;
      star(g, px, 48 + ((i * 37) % 80), 1.2, '#ffeaab');
    }
}
export function camelDust(g, x, base, t, air, landing, reduced) {
  if (reduced) return;
  const power = clamp((1 - air) * 0.72 + landing * 0.85, 0, 1);
  for (let i = 0; i < 11; i++) {
    const phase = (t * 2.9 + i * 0.113) % 1,
      dx = phase * (20 + i * 3),
      rise = Math.sin(phase * Math.PI) * (4 + (i % 4));
    g.globalAlpha = (1 - phase) * power * 0.58;
    ellipse(
      g,
      x - 18 - dx,
      base - 2 - rise,
      1 + phase * 3.2,
      1 + phase * 1.6,
      i % 2 ? '#f5d5a3' : '#d8b284',
    );
  }
  g.globalAlpha = 1;
}
