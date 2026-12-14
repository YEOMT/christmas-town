// The projected deck and course share their world units with the simulation.
import { radius, lane, deck } from './snow-bowling.js';
const tau = Math.PI * 2;
const cream = '#fff4cf',
  red = '#cb3344',
  gold = '#ffd477',
  navy = '#152943',
  snow = '#fffcf4';
export function snowPainter(canvas, id, lite) {
  const g = canvas.getContext('2d', { alpha: false });
  let h = 800,
    W = 600;
  function paint(c) {
    g.fillStyle = c;
    g.fill();
  }
  function ellipse(x, y, a, b, c) {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, tau);
    paint(c);
  }
  function dot(x, y, r, c) {
    ellipse(x, y, r, r, c);
  }
  function rect(x, y, w, h, c, r = 0) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    paint(c);
  }
  function gradient(y, y2, ...colors) {
    const k = g.createLinearGradient(0, y, 0, y2);
    colors.forEach((c, i) => k.addColorStop(i / (colors.length - 1), c));
    return k;
  }
  function line(c, w, ...pts) {
    g.lineCap = 'round';
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  }
  function poly(c, ...pts) {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    paint(c);
  }
  function draw(x, y, s, f, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(s, s);
    f();
    g.restore();
  }
  function label(text, x, y, size, color = snow, weight = 850) {
    g.font = weight + ' ' + size + 'px Pretendard,"Malgun Gothic",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }
  function glow(x, y, r) {
    if (lite) return;
    const k = g.createRadialGradient(x, y, 0, x, y, r);
    k.addColorStop(0, '#ffde7f9c');
    k.addColorStop(1, '#ffd36b00');
    dot(x, y, r, k);
  }
  function star(x, y, r, c) {
    const points = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        sz = (i % 2 ? 0.47 : 1) * r;
      points.push(x + sz * Math.sin(a), y - sz * Math.cos(a));
    }
    poly(c, ...points);
  }
  function lights(y, t) {
    const at = (i) => y + 29 * Math.abs(Math.sin((i * Math.PI) / 10));
    for (let i = 0; i <= 20; i++) {
      let x = i * 30,
        b = at(i);
      line('#1f3f46', 5, x - 30, at(i - 1), x, b);
      line('#194042', 3, x, b, x, b + 7);
      if (i % 2 === 0) glow(x, b + 10, 20);
      ellipse(x, b + 10, 5, 7, [cream, '#ff7266', '#62d1b8', gold][i % 4]);
    }
  }
  function pine(x, y, s, decor = false) {
    draw(x, y, s, () => {
      ellipse(5, 1, 25, 5, '#31508138');
      rect(-3, -24, 6, 24, '#583634');
      for (let i = 0; i < 3; i++) {
        let a = 24 - i * 4,
          b = -8 - 16 * i;
        poly(i === 0 ? '#183f53' : '#216264', -a, b, 0, b - 36, a, b, 0, b + 6);
        poly('#bed7ec', -a, b - 6, 0, b - 36, a, b - 6, 0, b);
        poly(snow, -a, b - 6, 0, b - 36, 4, b - 23, 0, b - 6, -10, b - 9);
        if (decor) {
          dot(-a * 0.57, b, 2.2, '#ff6161');
          dot(a * 0.31, b + 1, 2.2, gold);
        }
      }
      if (decor) star(0, -77, 6, gold);
    });
  }
  function hut(x, y, s) {
    draw(x, y, s, () => {
      rect(-26, -40, 53, 40, '#914942');
      rect(-22, -65, 8, 25, '#59353b');
      poly('#522f3b', -35, -34, 0, -65, 35, -34);
      poly(snow, -37, -36, 0, -72, 37, -36, 29, -36, 0, -62, -29, -36);
      rect(-18, -26, 13, 14, '#ffbc55', 1);
      line('#9e493b', 1.7, -12, -26, -12, -12);
      line('#9e493b', 1.7, -19, -19, -5, -19);
      rect(6, -28, 13, 28, '#482e38');
      dot(9, -13, 1.4, gold);
      glow(-12, -20, 18);
      dot(0, -45, 4, cream);
    });
  }
  function sky(horizon, t) {
    rect(0, 0, 600, horizon + 2, gradient(0, horizon, '#112448', '#385689', '#efa27c'));
    for (let i = 0; i < 33; i++)
      dot((i * 137) % 600, (i * 19) % (horizon * 0.72), i % 4 ? 1.1 : 2.3, cream);
    glow(458, horizon * 0.36, 60);
    dot(458, horizon * 0.36, 22, cream);
    for (let i = 0; i < 6; i++) {
      const x = i * 130 - 33,
        top = horizon * (i % 2 ? 0.58 : 0.35);
      poly('#405984', x - 160, horizon, x, top, x + 130, horizon);
      poly('#8a9ec4', x - 160, horizon, x, top, x + 14, top + 30, x - 11, top + 23);
      poly(
        '#ffe8d9',
        x - (horizon - top) * 0.87,
        top + (horizon - top) * 0.54,
        x,
        top,
        x + 37,
        top + (horizon - top) * 0.28,
        x + 5,
        top + 14,
        x - 10,
        top + 29,
        x - 10,
        top + 21,
      );
    }
    for (let i = 0; i < 26; i++) pine(i * 24, horizon + 2, 0.32 + (i % 3) * 0.11);
    hut(173, horizon, 0.74);
    hut(369, horizon + 2, 0.83);
    hut(275, horizon, 0.56);
  }
  function flakes(t) {
    if (lite) return;
    for (let i = 1; i < 48; i++)
      dot(
        300 + 295 * Math.sin(i * 93) + 6 * Math.sin(t + i),
        (i * 63 + t * (7 + (i % 7))) % h,
        (i % 4) * 0.8 + 0.5,
        '#ffffff9f',
      );
  }
  function skier(x, y, m, t) {
    const a = m.lean;
    ellipse(x, y + 8, 42, 10, '#5379a959');
    draw(
      x,
      y,
      0.92,
      () => {
        for (const s of [-1, 1]) {
          draw(
            s * 14,
            -8,
            1,
            () => {
              rect(-5, -28, 11, 61, navy, 5);
              rect(-3, -24, 7, 55, red, 4);
              rect(-3, 20, 7, 5, cream);
            },
            a * 0.27,
          );
          line(navy, 13, s * 10, -17, s * 13, 0);
          line('#304359', 3, 25 * s, -25, 35 * s - a * 9, 18);
          ellipse(35 * s - a * 9, 18, 5, 2, navy);
          line(red, 15, s * 14, -37, s * 26, -28);
          dot(27 * s, -27, 7, navy);
        }
        draw(
          0,
          -10,
          1,
          () => {
            rect(-20, -45, 40, 41, '#951a34', 12);
            rect(-19, -44, 38, 34, '#e54746', 11);
            rect(-19, -20, 38, 5, cream);
            poly(gold, 0, -45, -a * 28, -26, -a * 36, -20 + Math.sin(t * 20) * 4, -a * 31, -36);
            rect(-24, -51, 48, 11, gold, 5);
            dot(0, -66, 27, '#482738');
            rect(-28, -73, 56, 11, navy, 5);
            g.beginPath();
            g.arc(0, -68, 28, Math.PI, tau);
            paint(red);
            rect(-30, -79, 60, 12, snow, 6);
            dot(0, -96, 9, snow);
            for (let k = -2; k <= 2; k++) dot(k * 8, -84, 2.1, cream);
          },
          a * 0.28,
        );
      },
      m.slow > 0 ? Math.sin(t * 22) * 0.25 : 0,
    );
  }
  const tracks = [];
  function ski(m, t) {
    const hor = h * 0.24,
      foot = h * 0.82;
    const scale = (z) => 1 / (1 + Math.max(-8, z) * 0.06);
    const X = (x, z) => 300 + (x - m.x * 0.5) * 21.7 * scale(z);
    const Y = (z) => hor + (foot - hor) * scale(z);
    rect(0, hor - 2, W, h, gradient(hor, h, '#adbdd6', '#d8ebfb', '#fff9f0'));
    sky(hor, t);
    for (let s of [-1, 1]) {
      const p = [];
      for (let z = -8; z <= 96; z += 4) p.push(X(s * 9.15, z), Y(z));
      poly('#8aacd9a1', 300 + 300 * s, h, ...p, 300 + 300 * s, hor);
      line('#f0faff', 3, ...p);
    }
    if (tracks.at(-1)?.z > m.z) tracks.length = 0;
    if (!tracks.length || m.z - tracks.at(-1).z > 0.25) tracks.push({ x: m.x, z: m.z });
    while (tracks.length && tracks[0].z < m.z - 10) tracks.shift();
    for (let s of [-1, 1]) {
      const a = [];
      for (const p of tracks) a.push(X(p.x + s * 0.54, p.z - m.z), Y(p.z - m.z));
      if (a.length >= 4) {
        line('#ffffff', 8, ...a);
        line('#7f9cc692', 4, ...a);
      }
    }
    const scene = [];
    for (let n = Math.floor(m.z / 5) - 2; n < Math.floor(m.z / 5) + 14; n++)
      for (let s of [-1, 1])
        scene.push({ kind: 'edge', x: s * (10.5 + Math.cos(n) * 0.5), z: n * 5 });
    for (const o of m.objects) if (o.z - m.z > -8 && o.z - m.z < 65) scene.push(o);
    const me = { z: m.z };
    scene.push(me);
    scene.sort((a, b) => b.z - a.z);
    for (const o of scene) {
      const z = o.z - m.z,
        y = Y(z),
        s = scale(z);
      if (o === me) {
        const x = X(m.x, 0);
        if (!lite)
          for (let i = 0; i < 20; i++) {
            const l = (t * 3 + i / 20) % 1;
            dot(
              x + ((i % 2 ? 14 : -14) - m.lean * l * 36),
              foot + l * 46,
              5.8 * (1 - l),
              '#ffffffdd',
            );
          }
        skier(x, foot, m, t);
        continue;
      }
      const x = X(o.x, z);
      if (o.kind === 'gate') {
        if (z >= 0)
          line('#68bfd0', 5 * s, X(o.x - o.width, z), y, x, y + 4 * s, X(o.x + o.width, z), y);
        for (const d of [-1, 1])
          draw(X(o.x + d * o.width, z), y, s, () => {
            const c = o.pass ? '#03a67a' : o.x > 0 ? red : '#2166bd';
            ellipse(4, 0, 10, 4, '#25458930');
            line('#384962', 5, 0, 0, 0, -56);
            line(c, 4, 0, -25, 0, -56);
            poly(c, 0, -55, d * 26, -51, d * 21, -42, d * 26, -33, 0, -35);
            line('#fff', 3, d * 6, -49, d * 6, -41);
            dot(0, -56, 3, cream);
          });
      } else if (o.kind === 'rock')
        draw(x, y, s, () => {
          ellipse(0, 0, 27, 6, '#45659755');
          poly('#4e6077', -24, -3, -19, -22, 4, -33, 20, -20, 24, -6, 8, 1);
          poly('#8095ae', -22, -7, -19, -22, 4, -33, 11, -23, 1, -9);
          poly(snow, -21, -18, -10, -31, 4, -35, 21, -21, 5, -23, -2, -18, -11, -21);
        });
      else pine(x, y, s * (o.kind === 'pine' ? 1.16 : 1.45), o.kind === 'pine');
    }
    flakes(t);
    if (m.event && m.time - m.event.at < 0.64) {
      const k = m.event.type === 'gate';
      rect(212, h * 0.29, 176, 48, k ? '#087b63df' : '#56364cde', 24);
      label(
        k ? '통과 +60' : m.event.type === 'crash' ? '천천히 복귀' : '아슬아슬!',
        300,
        h * 0.29 + 24,
        25,
      );
    }
  }
  function mole(m, t) {
    const horizon = h * 0.37,
      y = h * 0.65;
    sky(horizon, t);
    rect(0, horizon, 600, h, gradient(horizon, h, '#b7cee4', '#e3f3ff', '#b8d2ed'));
    for (const x of [6, 88, 512, 594]) pine(x, horizon + 48, x < 20 || x > 580 ? 2.4 : 1.5, true);
    for (const x of [24, 520]) {
      rect(x, horizon + 56, 64, 56, red, 5);
      rect(x + 27, horizon + 56, 11, 56, cream);
      rect(x - 4, horizon + 49, 72, 14, gold, 4);
    }
    lights(-4, t);
    const up = m.visible;
    ellipse(301, y + 12, 187, 52, '#6783aa');
    ellipse(300, y + 3, 187, 52, snow);
    ellipse(300, y, 165, 41, '#91acc9');
    ellipse(300, y + 5, 156, 35, '#283854');
    if (up) {
      draw(300, y, 1, () => {
        for (const s of [-1, 1]) {
          dot(s * 70, -114, 25, '#673b3a');
          dot(s * 70, -114, 16, '#ffa48e');
        }
        ellipse(0, -49, 72, 80, '#743e35');
        rect(-85, -68, 170, 32, '#c9313c', 14);
        for (let i = -3; i <= 3; i++) rect(i * 19, -66, 9, 28, gold);
        const fur = gradient(-167, -28, '#b07950', '#804439');
        ellipse(0, -108, 87, 75, fur);
        for (const s of [-1, 1]) {
          ellipse(43 * s, -112, 9, 15, '#241b2a');
          dot(43 * s - 2, -118, 3.5, snow);
          ellipse(59 * s, -87, 15, 8, '#f38772');
          ellipse(19 * s, -81, 29, 22, '#f3c398');
          dot(s * 75, -3, 24, '#995431');
          for (let i = 0; i < 3; i++) ellipse(s * 75 + (i - 1) * 11, 4, 4, 9, cream);
        }
        rect(-10, -73, 20, 15, cream, 4);
        line('#875c4c', 2, 0, -71, 0, -58);
        ellipse(0, -95, 21, 14, '#3d2632');
        ellipse(-6, -100, 7, 3, '#b68277');
        poly(red, -67, -150, -40, -217, 12, -236, 53, -221, 86, -163, 45, -191, 60, -150);
        rect(-76, -177, 151, 30, snow, 14);
        star(0, -161, 13, gold);
        dot(80, -182, 19, cream);
      });
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          line(gold, 9, 300 + s * 106, y - 150 + i * 31, 300 + s * (146 - i * 9), y - 172 + i * 44);
    }
    flakes(t);
    draw(
      470,
      y + 122,
      0.86,
      () => {
        rect(-12, -115, 24, 159, '#6e3342', 10);
        rect(-6, -103, 9, 133, '#e4a86a', 5);
        rect(-59, -146, 118, 59, red, 22);
        for (const s of [-1, 1]) rect(s * 54 - 12, -155, 24, 76, gold, 9);
        star(0, -117, 18, cream);
      },
      m.done ? -0.92 : 0.36,
    );
    label(
      up ? '지금!' : m.done ? '기록 확인' : m.time < 1.1 ? '준비' : '기다려요',
      300,
      Math.max(67, h * 0.13),
      43,
      cream,
    );
  }
  function pin(x, y, s, angle) {
    draw(
      x,
      y,
      s,
      () => {
        g.beginPath();
        g.moveTo(-11, 40);
        g.bezierCurveTo(-15, 30, -24, 6, -15, -7);
        g.bezierCurveTo(-8, -21, -6, -31, -10, -44);
        g.bezierCurveTo(-22, -73, 23, -73, 10, -44);
        g.bezierCurveTo(6, -31, 8, -21, 15, -7);
        g.bezierCurveTo(24, 6, 15, 30, 11, 40);
        g.closePath();
        const sheen = g.createLinearGradient(-20, 0, 20, 0);
        ['#adbbd7', '#ffffff', '#fdf5e6', '#98a4bf'].forEach((c, i) =>
          sheen.addColorStop(i / 3, c),
        );
        paint(sheen);
        g.strokeStyle = '#324464';
        g.lineWidth = 1.8;
        g.stroke();
        g.clip();
        rect(-13, -39, 26, 6, '#ad182f');
        rect(-13, -30, 26, 6, '#df2740');
        ellipse(-7, 1, 5, 10, '#ffffff');
      },
      angle,
    );
  }
  function crystal(x, y, r, b) {
    const sheen = g.createRadialGradient(x - 0.4 * r, y - 0.52 * r, 0.06 * r, x, y, r);
    ['#e8fbff', '#84e5ee', '#347bb0', '#225293', '#14294f'].forEach((c, i) =>
      sheen.addColorStop(i / 4, c),
    );
    dot(x, y, r, sheen);
    draw(x, y, r, () => {
      g.beginPath();
      g.arc(0, 0, 1, 0, tau);
      g.clip();
      g.globalAlpha = 0.5;
      const offset = b
        ? Math.atan2(2 * b.quaternion.x * b.quaternion.w, 1 - 2 * b.quaternion.x ** 2)
        : 0.1;
      for (let i = 0; i < 4; i++) {
        const a = offset + (i * tau) / 4;
        if (Math.cos(a) < 0) continue;
        const l = Math.sin(a);
        g.beginPath();
        g.moveTo(-1, l * 0.72);
        g.quadraticCurveTo(0, l, 1, l * 0.72);
        g.lineWidth = 0.09;
        g.strokeStyle = '#92efff';
        g.stroke();
        star(-0.2, l, 0.22, cream);
      }
      g.globalAlpha = 1;
      ellipse(-0.4, -0.57, 0.26, 0.1, '#ffffff9e');
    });
  }
  function bowl(m, t) {
    const alley = m.alley;
    const scale = (z) => 113 / (1 + 0.086 * z),
      X = (x, z) => 300 + x * scale(z),
      Y = (z) => h * (0.84 - (0.046 * z) / (1 + 0.036 * z));
    const back = Y(14.85);
    rect(0, 0, 600, h, gradient(0, h, '#142238', '#503349', '#132239'));
    for (let x = 0; x < 600; x += 46) {
      rect(x, 0, 44, h * 0.5, '#673944');
      rect(x + 2, 0, 3, h * 0.5, '#874a43');
    }
    for (const x of [40, 125, 475, 560]) {
      rect(x - 30, 22, 60, back - 49, '#341e32', 24);
      rect(x - 24, 28, 48, back - 61, gradient(28, back, '#f39c45', '#ffe38b'), 20);
      line('#82413d', 4, x, 29, x, back - 34);
      line('#82413d', 4, x - 25, back * 0.55, x + 25, back * 0.55);
      glow(x, back * 0.6, 40);
    }
    rect(0, back - 39, 600, 58, '#2f2637');
    rect(0, back - 35, 600, 4, '#aa6146');
    rect(0, back - 21, 600, 4, '#df9853');
    lights(-10, t);
    rect(161, 26, 278, back - 72, '#261829', 12);
    rect(165, 30, 270, back - 80, '#ffb94d', 12);
    rect(168, 33, 264, back - 86, '#172a43', 12);
    const top = (back - 20) / 2;
    if (back > 255) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const px = 300 + s * (32 + i * 11),
            py = 70 - 8 * Math.sin(i * 0.43);
          draw(
            px,
            py,
            1,
            () => ellipse(0, 0, 13, 5, i % 2 ? '#529979' : '#2a7965'),
            s * (i % 2 ? 0.48 : -0.52),
          );
          if (i % 3 === 2) dot(px, py, 4, '#ff6e55');
        }
        star(300 + s * 36, back - 92, 7, cream);
      }
      star(300, 67, 18, gold);
      glow(300, 67, 29);
      for (let i = 0; i < 19; i++) dot(192 + i * 12, back - 72, 2.9, i % 2 ? '#557994' : gold);
      star(300, back - 96, 14, gold);
    }

    for (let i = 0; i < 2; i++) {
      const x = 230 + 140 * i;
      const frame = alley.frames[i] || [];
      const c = alley.frames.length === i + 1 && !alley.done ? gold : snow;
      label(i + 1 + '프레임', x, top - 18, back > 255 ? 25 : 20, c);
      label(
        frame[0] === 10
          ? 'X'
          : (frame[0] ?? '–') +
              '   ' +
              (frame[1] != null && frame[0] + frame[1] === 10 ? '/' : (frame[1] ?? '–')),
        x,
        top + 17,
        back > 255 ? 39 : 30,
        c,
      );
    }
    line('#85544d', 3, 300, top - 30, 300, top + 34);
    if (alley.frames[0][0] === 10) star(194, top + 13, 10, gold);
    rect(0, back, W, h - back, '#453244');
    const depth = (x, z, d) => [X(x, z), Y(z) - d * scale(z)];
    for (let i = 0; i < 20; i++) {
      const x = -lane + lane * 0.1 * i;
      const end = x + lane * 0.1;
      poly(
        i % 2 ? '#e2ae71' : '#d6a069',
        ...depth(x, -4, 0),
        ...depth(x, 14.85, 0),
        ...depth(end, 14.85, 0),
        ...depth(end, -4, 0),
      );
    }
    rect(0, back, 600, h - back, gradient(back, h, '#a6603822', '#fff5bb50', '#90413231'));
    for (const s of [-1, 1]) {
      poly(
        '#243149',
        ...depth(s * lane, -4, 0),
        ...depth(s * lane, 14.85, 0),
        ...depth(s * 2.52, 14.85, 0),
        ...depth(s * 2.52, -4, 0),
      );
      for (const x of [lane, 2.31, 2.52])
        line(
          x === 2.52 ? '#cc7b4f' : '#63718c',
          x === 2.52 ? 11 : 3,
          ...depth(s * x, 14.85, 0),
          ...depth(s * x, -4, 0),
        );
      for (let k = 0; k <= 5; k++) {
        const z = 2.5 * k;
        dot(X(s * 2.55, z), Y(z), 5, cream);
        glow(X(s * 2.55, z), Y(z), 18);
      }
      pine(300 + 253 * s, back + 72, 1.42, true);
    }
    for (let k = -3; k <= 3; k++) {
      const z = 5 - Math.abs(k) * 0.43,
        x = k * 0.44;
      poly('#8b4b3a', ...depth(x, z + 0.6, 0), ...depth(x - 0.12, z, 0), ...depth(x + 0.12, z, 0));
      dot(X(x, 2.15), Y(2.15), 4, '#9b6142');
    }
    line('#774747', 4, ...depth(-lane, -1.2, 0), ...depth(lane, -1.2, 0));
    if (!alley.rolling && !alley.done && !m.delay) {
      const x = m.aim;
      const col = Math.abs(x) > lane ? '#a5283f' : '#0e655d';
      const head = depth(x, deck - 0.4, 0);
      g.setLineDash([10, 13]);
      line(cream, 9, ...depth(0, 0.5, 0), ...head);
      line(col, 5, ...depth(0, 0.5, 0), ...head);
      g.setLineDash([]);
      draw(
        ...head,
        1,
        () => {
          poly(col, 0, -14, -17, 13, 0, 7, 17, 13);
        },
        Math.atan2(head[0] - 300, Y(0) - head[1]),
      );
    }
    const pieces = [...alley.pins].map((p) => ({ p, z: p.position.z }));
    if (alley.ball) pieces.push({ p: alley.ball, z: alley.ball.position.z });
    pieces.sort((a, b) => b.z - a.z);
    for (const { p, z } of pieces) {
      const pos = p.position;
      if (z > 14.9 || pos.y < -0.1 || Math.abs(pos.x) > 2.66) continue;
      const x = X(pos.x, z),
        y = Y(z),
        s = scale(z);
      if (p === alley.ball) {
        ellipse(x, y + 1, radius * s * 1.1, radius * s * 0.37, '#42232a59');
        crystal(x, y - pos.y * s, radius * s, p);
        continue;
      }
      const { x: a, y: b, z: c, w: d } = p.quaternion;
      const dx = 2 * (a * b - c * d),
        dy = 1 - 2 * (a * a + c * c),
        dz = 2 * (b * c + a * d);
      const x2 = X(pos.x + dx, z + dz),
        y2 = Y(z + dz) - (pos.y + dy) * scale(z + dz);
      ellipse(x, y, s * 0.25, s * 0.079, '#62302772');
      pin(x, y - pos.y * s, s / 100, Math.atan2(x2 - x, y - pos.y * s - y2));
    }
    if (!alley.ball && !alley.done) {
      ellipse(300, Y(0), 48, 13, '#6e372e61');
      crystal(300, Y(0) - radius * scale(0), radius * scale(0), null);
    }
    if (m.delay > 0 && alley.last) {
      const last = alley.last;
      rect(165, h * 0.58, 270, 65, '#182d4af5', 30);
      label(
        last.gutter ? '옆길로 쏙!' : last.bonus || last.count + '핀 성공',
        300,
        h * 0.58 + 33,
        34,
        gold,
      );
    } else if (m.power != null && !alley.rolling && !alley.done) {
      const y = h - 52;
      rect(63, y - 15, 474, 56, navy, 22);
      label('힘', 106, y + 15, 24, gold);
      rect(139, y, 316, 26, '#465974', 13);
      const ramp = g.createLinearGradient(140, y, 450, y);
      ramp.addColorStop(0, '#78dbb5');
      ramp.addColorStop(0.62, gold);
      ramp.addColorStop(1, '#ff775d');
      rect(139, y, Math.max(9, 316 * m.power), 26, ramp, 12);
      rect(130 + 316 * m.power, y - 6, 16, 38, snow, 8);
      label(Math.round(m.power * 100) + '%', 496, y + 15, 21);
    }
  }
  return (m, t) => {
    const w = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!w || !height) return;
    const quality = lite ? 1 : Math.min(devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(w * quality) ||
      canvas.height !== Math.round(height * quality)
    ) {
      canvas.width = Math.round(w * quality);
      canvas.height = Math.round(height * quality);
    }
    h = Math.max(490, Math.min(1080, (600 * height) / w));
    g.setTransform(canvas.width / 600, 0, 0, canvas.height / h, 0, 0);
    if (id === 'ski') ski(m, t);
    else if (id === 'bowling') bowl(m, t);
    else mole(m, t);
  };
}
