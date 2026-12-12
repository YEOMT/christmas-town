// Small panoramic backdrop for the tree closeup. All artwork is procedural.
const tau = 2 * Math.PI;
function oval(c, x, y, w, h, col) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fillStyle = col;
  c.fill();
}
function shape(c, points, col) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = col;
  c.fill();
}
function rectangle(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function light(c, x, y, r, col) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, col);
  glow.addColorStop(1, '#ffbd5000');
  rectangle(c, x - r, y - r, r * 2, r * 2, glow);
}
export function winterNight(c, size) {
  c.save();
  c.scale(size / 500, size / 500);
  const sky = c.createLinearGradient(0, 0, 0, 415);
  for (const [t, col] of [
    [0, '#102443'],
    [0.52, '#394e8b'],
    [0.85, '#a8789a'],
    [1, '#fcbd87'],
  ])
    sky.addColorStop(t, col);
  rectangle(c, 0, 0, 500, 500, sky);
  for (let i = 0; i < 150; i++) {
    const x = (i * 71.557) % 500,
      y = (i * i * 1.146 + 13) % 366,
      r = i % 10 === 0 ? 1.7 : 0.8;
    oval(c, x, y, r, r, '#fff4dbb3');
    if (i % 15 === 0) {
      light(c, x, y, 12, '#ffe5986f');
      rectangle(c, x - 0.5, y - 4, 1, 8, '#fff8d7');
      rectangle(c, x - 3, y - 0.5, 6, 1, '#fff8d7');
    }
  }
  light(c, 409, 129, 76, '#ffe398b0');
  oval(c, 409, 129, 22, 22, '#fff1bf');
  for (let layer = 0; layer < 2; layer++) {
    const points = [[0, 450]];
    for (let i = 0; i <= 500; i += 5)
      points.push([
        i,
        310 + layer * 46 - 46 * Math.sin(0.021 * i + 0.7 + layer) - 21 * Math.cos(0.04 * i + 0.3),
      ]);
    shape(c, [...points, [500, 450]], layer ? '#556799' : '#6171a5');
  }
  for (let i = 0; i < 66; i++) {
    const x = i * 8,
      y = 362 + 28 * Math.sin(i * 0.31),
      h = 24 + ((i * 31) % 45);
    shape(
      c,
      [
        [x - h * 0.24, y],
        [x, y - h],
        [x + h * 0.24, y],
      ],
      i % 2 ? '#314675' : '#3a5580',
    );
  }
  oval(c, 250, 533, 550, 181, '#8ea8d6');
  function house(x, y, s, col, chapel = false) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    rectangle(c, -45, -55, 90, 55, col);
    shape(
      c,
      [
        [-55, -54],
        [0, -102],
        [55, -54],
      ],
      col,
    );
    shape(
      c,
      [
        [-55, -54],
        [0, -102],
        [55, -54],
        [46, -52],
        [0, -90],
        [-46, -52],
      ],
      '#e7edff',
    );
    if (chapel) {
      rectangle(c, -11, -106, 22, 48, '#c38463');
      shape(
        c,
        [
          [-15, -105],
          [0, -140],
          [15, -105],
        ],
        '#264462',
      );
      rectangle(c, -1.6, -160, 3.2, 23, '#fff3ac');
      rectangle(c, -9, -154, 18, 3.2, '#fff3ac');
      light(c, 0, -152, 26, '#ffd670ab');
    }
    for (const px of [-28, 0, 28]) {
      const py = px ? -32 : -67;
      light(c, px, py, 28, '#ffb749aa');
      oval(c, px, py - 5, 6, 6, '#ffd485');
      rectangle(c, px - 6, py - 5, 12, 14, '#ffde87');
      rectangle(c, px - 0.8, py - 11, 1.6, 20, '#995045');
      rectangle(c, px - 6, py - 2, 12, 1.6, '#995045');
    }
    rectangle(c, -8, -28, 16, 28, '#814044');
    for (let i = 0; i <= 12; i++)
      oval(c, -43 + i * 7, -51, 1.7, 1.7, i % 2 ? '#ffdf8e' : '#ff8a56');
    c.restore();
  }
  house(464, 381, 0.84, '#a64841');
  house(384, 360, 0.62, '#99654e');
  house(105, 371, 0.64, '#98544a');
  house(31, 390, 0.92, '#97564b', true);
  oval(c, 119, 512, 405, 126, '#c1d5f6');
  oval(c, 458, 511, 369, 126, '#dce8ff');
  for (const side of [0, 1]) {
    const x = side ? 465 : 36,
      y = 435;
    c.save();
    c.translate(x, y);
    rectangle(c, -2.4, -97, 4.8, 98, '#553444');
    rectangle(c, -6, -13, 12, 16, '#563748');
    rectangle(c, -8, -115, 16, 21, '#673748');
    rectangle(c, -6, -114, 12, 18, '#ffdd96');
    shape(
      c,
      [
        [-13, -115],
        [0, -127],
        [13, -115],
      ],
      '#fff8f2',
    );
    light(c, 0, -103, 64, '#ffc545c8');
    light(c, 0, -100, 25, '#fff997');
    c.restore();
  }
  oval(c, 250, 478, 145, 16, '#7585af52');
  oval(c, 250, 484, 94, 9, '#52648c50');
  c.restore();
}

// The no-WebGL map and editor share the same five tiers in tree-local units.
export function flatEvergreen(c, originX, originY, unit) {
  c.save();
  c.translate(originX, originY);
  c.scale(unit, unit);
  rectangle(c, -0.3, -1.32, 0.6, 1.32, '#743f39');
  rectangle(c, -1, -0.42, 2, 0.42, '#743f39');
  rectangle(c, -1, -0.46, 2, 0.12, '#f8ae43');
  const colors = ['#ffbc43', '#ff605b', '#fff5be', '#f8b444', '#82e8de'];
  for (let j = 0; j < 5; j++) {
    const r = 2.16 - 0.275 * j,
      y = -0.81 - j * 1.18;
    shape(
      c,
      [
        [-r, y],
        [0, y - 2.4],
        [r, y],
      ],
      j % 2 ? '#12604d' : '#105641',
    );
    for (let i = -5; i <= 5; i++) {
      const x = i * r * 0.2;
      shape(
        c,
        [
          [x - r * 0.18, y - 0.1],
          [x * 0.74, y - 1.32],
          [x + r * 0.18, y - 0.1],
          [x, y + 0.15],
        ],
        i % 2 ? '#18634c' : '#207558',
      );
      if ((i + j) % 4 === 0) oval(c, x * 0.9, y - 0.38, 0.26, 0.11, '#eaf4ff');
    }
    for (let i = 0; i < 20; i++) {
      const x = (i - 9.5) * r * 0.11,
        yp = y - 0.22 - 0.16 * Math.cos(i * 0.66 + j * 0.8);
      light(c, x, yp, 0.29, '#ffc251a0');
      oval(c, x, yp, 0.062, 0.062, colors[(i + j) % 5]);
    }
  }
  light(c, 0, -7.96, 1.6, '#ffdb6cdb');
  shape(
    c,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * tau) / 10,
        r = i % 2 ? 0.28 : 0.6;
      return [Math.sin(a) * r, -7.96 - Math.cos(a) * r];
    }),
    '#ffda64',
  );
  c.restore();
}
