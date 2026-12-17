// The projected deck and course share their world units with the simulation.
import { radius, lane, deck, laneEnd, beyondPit } from './snow-bowling.js';
const tau = Math.PI * 2;
const cream = '#fff4cf',
  red = '#cb3344',
  gold = '#ffd477',
  navy = '#152943',
  snow = '#fffcf4';
export function snowPainter(canvas, id, lite, cover = false) {
  let g = canvas.getContext('2d', { alpha: false });
  let h = 800,
    W = 600,
    left = 0,
    right = 600,
    plate;
  // Cache the static background on this canvas only. The foreground is
  // projected in world units; the playable area never stretches on resize.
  function backdrop(render) {
    if (!plate) {
      const main = g;
      plate = document.createElement('canvas');
      plate.width = canvas.width;
      plate.height = canvas.height;
      g = plate.getContext('2d', { alpha: false });
      g.setTransform(main.getTransform());
      render();
      g = main;
    }
    g.save();
    g.resetTransform();
    g.drawImage(plate, 0, 0);
    g.restore();
  }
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
    for (let i = Math.floor(left / 30); i <= Math.ceil(right / 30); i++) {
      let x = i * 30,
        b = at(i);
      line('#1f3f46', 5, x - 30, at(i - 1), x, b);
      line('#194042', 3, x, b, x, b + 7);
      if (i % 2 === 0) glow(x, b + 10, 20);
      ellipse(x, b + 10, 5, 7, [cream, '#ff7266', '#62d1b8', gold][((i % 4) + 4) % 4]);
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
  function chapel(x, y, s) {
    draw(x, y, s, () => {
      ellipse(6, 0, 75, 8, '#263d664d');
      rect(-52, -48, 109, 50, '#8a4940', 3);
      poly('#472836', -62, -46, -25, -82, 39, -82, 68, -46);
      poly(snow, -65, -45, -28, -88, 41, -88, 72, -45, 64, -46, 39, -79, -25, -79, -57, -45);
      for (const x of [-41, -22, 26, 44]) {
        rect(x - 6, -36, 12, 23, '#552830', 6);
        rect(x - 4, -34, 8, 19, '#ffd672', 4);
        line('#c37443', 1.3, x, -32, x, -15);
        line('#c37443', 1.3, x - 4, -26, x + 4, -26);
        glow(x, -27, 20);
      }
      rect(-14, -98, 33, 99, '#b86646', 1);
      rect(-9, -31, 23, 32, '#572b36', 12);
      line('#ebaf66', 2, 2, -31, 2, 0);
      dot(2, -16, 2, gold);
      poly('#2c425a', -22, -94, 3, -136, 27, -94);
      poly(snow, -24, -94, 3, -140, 29, -94, 22, -96, 3, -129, -17, -94);
      dot(2, -67, 12, '#57323c');
      dot(2, -67, 9, gold);
      line('#a04f3c', 2, -7, -67, 11, -67);
      line('#a04f3c', 2, 2, -76, 2, -58);
      line(cream, 3, 3, -156, 3, -134);
      line(cream, 3, -4, -148, 10, -148);
      glow(3, -148, 22);
      glow(2, -67, 20);
    });
  }
  function gift(x, y, s, color) {
    draw(x, y, s, () => {
      ellipse(0, 4, 36, 7, '#4b608837');
      rect(-28, -40, 56, 43, color, 5);
      rect(-27, -40, 54, 9, '#301a3525');
      rect(-32, -49, 64, 12, color, 3);
      rect(-5, -49, 10, 52, gold);
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, -48);
        g.bezierCurveTo(22 * d, -45, 22 * d, -77, 0, -48);
        g.lineWidth = 5;
        g.strokeStyle = gold;
        g.stroke();
      }
      dot(0, -49, 5, snow);
    });
  }
  function lamp(x, y, s) {
    draw(x, y, s, () => {
      ellipse(0, 3, 24, 5, '#111c3922');
      rect(-6, -108, 12, 111, navy, 4);
      rect(-11, -20, 22, 23, navy, 5);
      rect(-9, -89, 18, 5, gold, 2);
      rect(-20, -148, 40, 49, navy, 6);
      rect(-15, -144, 30, 38, gradient(-144, -106, cream, '#ffa64a'), 3);
      line('#72513a', 3, 0, -144, 0, -106);
      line('#72513a', 3, -15, -126, 15, -126);
      poly(navy, -26, -145, 0, -168, 26, -145);
      poly(snow, -24, -151, 0, -170, 24, -151, 0, -159);
      glow(0, -127, 58);
    });
  }
  function sky(horizon) {
    rect(left, 0, W, horizon + 2, gradient(0, horizon, '#0d1d40', '#304e84', '#d99884'));
    for (let i = 0; i < Math.ceil(W / 11); i++) {
      const x = left + ((i * 137.47) % W),
        y = (i * 23.75) % (horizon * 0.72);
      if (i % 13 === 0) star(x, y, 3.8, cream);
      else dot(x, y, i % 6 === 0 ? 1.7 : 0.85, cream);
    }
    const moonX = 300 + Math.min(360, W * 0.31);
    glow(moonX, horizon * 0.31, 72);
    dot(moonX, horizon * 0.31, 20, cream);
    for (let i = Math.floor(left / 130) - 1; i <= Math.ceil(right / 130) + 1; i++) {
      const x = i * 130 - 33,
        top = horizon * (i % 2 ? 0.62 : 0.42);
      poly('#405984', x - 160, horizon, x, top, x + 130, horizon);
      poly('#8a9ec4', x - 160, horizon, x, top, x + 14, top + 30, x - 11, top + 23);
      poly(
        '#ffe8d9',
        x - (horizon - top) * 0.7,
        top + (horizon - top) * 0.42,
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
    for (let x = left; x <= right + 24; x += 24)
      pine(x, horizon + 2, 0.32 + (Math.round(x / 24 + 300) % 3) * 0.11);
    if (W > 740) {
      chapel(0, horizon, 0.65);
      hut(621, horizon + 2, 0.74);
      hut(689, horizon, 1.04);
      hut(-123, horizon + 2, 0.8);
    }
    hut(173, horizon, 0.74);
    hut(369, horizon + 2, 0.83);
    hut(275, horizon, 0.56);
  }
  function flakes(t) {
    if (lite) return;
    for (let i = 1; i < Math.ceil(W / 11); i++)
      dot(
        300 + W * 0.49 * Math.sin(i * 93) + 6 * Math.sin(t + i),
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
    backdrop(() => {
      rect(left, hor - 2, W, h, gradient(hor, h, '#adbdd6', '#d8ebfb', '#fff9f0'));
      sky(hor);
    });
    for (let s of [-1, 1]) {
      const p = [];
      for (let z = -8; z <= 160; z += 4) p.push(X(s * 9.15, z), Y(z));
      p.push(300, hor + 8);
      const rim = 300 + (W / 2 + 2) * s;
      poly(gradient(hor, h, '#678ab2', '#bad7ee', '#82aed4'), rim, h, ...p, rim, hor);
      line('#f0faff', 3, ...p);
      // The terrain beyond the slalom runs out to the sides on wide displays.
      for (let row = 0; row < 2; row++) {
        const bank = [];
        for (let x = 0; x <= W / 2 + 40; x += 40) {
          const xx = 300 + s * x;
          const yy =
            hor +
            8 +
            x * (row ? 0.27 : 0.1) +
            (row ? 13 : 6) * Math.min(1, x / 120) * Math.sin(x * 0.016 + s);
          bank.push(xx, yy);
        }
        poly(row ? '#9bbadd' : '#bed9ef', 300, hor, ...bank, rim, hor);
        line('#e8f6fb', 3, ...bank);
        if (W > 690)
          for (let x = 240 + row * 40; x < W / 2 + 35; x += 75) {
            const y = hor + x * (row ? 0.27 : 0.1) - 6;
            if (row === 0 && x % 4 === 0) hut(300 + s * x, y, 0.82);
            else pine(300 + s * x, y, 0.5 + 0.36 * row + 0.24 * Math.sin(x));
          }
      }
      for (let k = 0; k < 7; k++) {
        const z = (Math.floor(m.z / 8) + k - 1) * 8 - m.z;
        const a = X(s * 9.7, z),
          b = Y(z),
          r = scale(z);
        if (b > h + 85 || a < left - 50 || a > right + 50) continue;
        line('#2f587b', 5 * r, a, b, a, b - 25 * r);
        line(cream, 5 * r, a, b - 22 * r, a, b - 17 * r);
        line('#c33947', 4 * r, a, b - 17 * r, X(s * 9.7, z + 8), Y(z + 8) - 17 * scale(z + 8));
      }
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
    const nextGate = scene.findLast((o) => o.kind === 'gate' && o.z > m.z);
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
        if (z >= 0) {
          const next = o === nextGate;
          const tint = o.golden ? '#dc830d' : '#05869c';
          line(
            next ? tint : '#68bfd0',
            (next ? 8 : 5) * s,
            X(o.x - o.width, z),
            y,
            x,
            y + 4 * s,
            X(o.x + o.width, z),
            y,
          );
          if (next)
            draw(x, y, s, () => {
              poly('#fff', -17, -14, 0, -28, 17, -14, 10, -9, 0, -17, -10, -9);
              line(tint, 4, -15, -11, 0, -23, 15, -11);
            });
        }
        for (const d of [-1, 1])
          draw(X(o.x + d * o.width, z), y, s, () => {
            const c = o.pass ? '#03a67a' : o.golden ? '#ffb219' : o.x > 0 ? red : '#2166bd';
            ellipse(4, 0, 10, 4, '#25458930');
            line('#384962', 5, 0, 0, 0, -56);
            line(c, 4, 0, -25, 0, -56);
            poly(c, 0, -55, d * 26, -51, d * 21, -42, d * 26, -33, 0, -35);
            line('#fff', 3, d * 6, -49, d * 6, -41);
            if (o.golden) {
              glow(0, -59, 19);
              star(0, -59, 10, gold);
              star(d * 12, -44, 6, '#fff9dd');
            } else dot(0, -56, 3, cream);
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
      const bonus = m.event.type === 'gold',
        k = m.event.type === 'gate';
      if (bonus)
        for (let i = 0; i < 12; i++)
          star(300 + Math.sin(i * 2.6) * 116, h * 0.29 + 22 + Math.cos(i * 2.6) * 47, 8, gold);
      rect(212, h * 0.29, 176, 48, k ? '#087b63df' : '#56364cde', 24);
      label(
        bonus ? '황금 +140' : k ? '통과 +60' : m.event.type === 'crash' ? '충돌 −15' : '아슬아슬!',
        300,
        h * 0.29 + 24,
        25,
      );
    }
  }
  function mole(m, t) {
    const horizon = h * 0.37,
      y = h * 0.65;
    backdrop(() => {
      sky(horizon);
      rect(left, horizon, W, h, gradient(horizon, h, '#b7cee4', '#e3f3ff', '#aac7e8'));
      for (const d of [-1, 1]) {
        ellipse(300 + d * W * 0.45, horizon + h * 0.32, W * 0.62, h * 0.27, '#f7fbff');
        const border = 300 + d * (W * 0.5);
        for (let x = 410; x < W / 2 + 70; x += 94)
          pine(300 + d * x, horizon + 83 + (x % 7) * 6, 1.7 + 0.46 * Math.sin(x), true);
        if (W > 760) {
          lamp(300 + d * 365, horizon + 100, 1.04);
          gift(300 + d * 366, y + 21, 1.32, d > 0 ? '#226c66' : '#bd2b40');
        }
        pine(300 + d * 292, horizon + 54, 2.45, true);
        pine(300 + d * 214, horizon + 47, 1.47, true);
        gift(300 + d * 247, horizon + 101, 0.95, d > 0 ? red : '#2c8375');
        ellipse(border, h + 45, W * 0.36, h * 0.21, '#ecf8ff');
        gift(border - d * 42, h - 20, 1.1, d > 0 ? '#39679c' : red);
      }
      lights(-4);
    });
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
  }
  function penguin(x, y, s, angle, scarf) {
    draw(
      x,
      y,
      s,
      () => {
        const blue = gradient(-66, 40, '#45749b', '#182645', '#0c1732');
        for (const d of [-1, 1]) {
          draw(d * 20, 0, 1, () => ellipse(0, 0, 6, 21, blue), d * -0.44);
          ellipse(d * 10, 35, 10, 6, '#ce6624');
          ellipse(d * 10, 33, 9, 5, '#ffb441');
        }
        ellipse(0, 0, 20, 36, blue);
        ellipse(0, 4, 16, 27, gradient(-25, 34, '#fffefb', '#eef0fe', '#99b9d6'));
        ellipse(0, -40, 19, 22, blue);
        for (const d of [-1, 1]) ellipse(6 * d, -38, 10, 13, '#f8f9fa');
        for (const d of [-1, 1]) {
          dot(d * 8, -42, 3.2, '#142238');
          dot(d * 8 - 1, -43, 1, 'white');
          ellipse(d * 11, -35, 3, 2, '#ffa486');
        }
        poly('#dc7027', -6, -36, 6, -36, 0, -30);
        poly('#ffc949', -6, -36, 0, -40, 6, -36, 0, -34);
        rect(-16, -25, 32, 8, 4, scarf);
        rect(5, -21, 7, 14, 3, scarf);
        rect(5, -13, 7, 2, 0, cream);
        line('#ffffff9d', 1.8, -12, -24, 8, -24);
        ellipse(-6, -56, 4, 1.6, '#95bbd5');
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
    const scale = (z) => 113 / (1 + 0.052 * z),
      X = (x, z) => 300 + x * scale(z),
      Y = (z) => h * (0.84 - (0.0374 * z) / (1 + 0.029 * z));
    const back = Y(laneEnd);
    backdrop(() => {
      rect(left, 0, W, h, gradient(0, h, '#142238', '#503349', '#132239'));
      for (let x = Math.floor(left / 46) * 46; x < right; x += 46) {
        rect(x, 0, 44, h * 0.5, '#673944');
        rect(x + 2, 0, 3, h * 0.5, '#874a43');
      }
      for (let s of [-1, 1]) {
        for (let i = 3; i * 85 < W / 2 + 125; i++) {
          const x = 300 + s * (i * 85 - 80);
          rect(x - 31, 22, 62, back - 49, '#341e32', 27);
          rect(x - 24, 29, 48, back - 62, gradient(28, back, '#ed8747', '#ffe38b'), 22);
          line('#82413d', 4, x, 29, x, back - 34);
          line('#82413d', 4, x - 25, back * 0.55, x + 25, back * 0.55);
          glow(x, back * 0.6, 43);
        }
      }
      rect(left, back - 39, W, 58, '#2f2637');
      rect(left, back - 35, W, 4, '#aa6146');
      rect(left, back - 21, W, 4, '#df9853');
      lights(-10);
      rect(161, 26, 278, back - 72, '#261829', 12);
      rect(165, 30, 270, back - 80, '#ffb94d', 12);
      rect(168, 33, 264, back - 86, '#172a43', 12);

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
      rect(left, back, W, h - back, gradient(back, h, '#37283a', '#704244', '#392333'));
      for (const side of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          const z = laneEnd - 1 - i * 3.65,
            y = Y(z),
            x = X((3.2 + i * 0.23) * side, z);
          if (x < left - 255 || x > right + 255 || y > h + 180) continue;
          const s = scale(z) / 105;
          if (i > 3) {
            draw(x, y, s, () => {
              rect(-34, -47, 68, 58, '#281f36', 11);
              rect(-34, -52, 68, 54, '#a73146', 13);
              rect(-35, -22, 70, 14, '#db484d', 7);
              rect(-25, -48, 50, 20, '#be3751', 7);
              star(0, -36, 8, gold);
            });
          }
          if (i === 3) pine(x + side * 56, y, s * 2, true);
          if (i === 3) gift(x + side * 17, y + 8, 1, red);
        }
        if (W > 780) {
          lamp(300 + side * 344, back + 65, 1.06);
          pine(300 + side * 423, back + 92, 2.25, true);
          gift(300 + side * 426, back + 118, 1.06, '#237f76');
        }
      }
    });
    const top = (back - 20) / 2;
    const shots = alley.frames[0];
    for (let i = 0; i < 2; i++) {
      const x = 230 + 140 * i,
        c = shots.length === i ? gold : snow;
      label(i + 1 + '구', x, top - 17, 19, c);
      label(
        shots[i] === 10 && !i
          ? 'X'
          : i && shots[1] != null && shots[0] + shots[1] === 10
            ? '/'
            : (shots[i] ?? '–'),
        x,
        top + 15,
        29,
        c,
      );
    }
    line('#85544d', 3, 300, top - 30, 300, top + 34);
    if (alley.frames[0][0] === 10) star(194, top + 13, 10, gold);
    g.save();
    if (alley.rolling && alley.ball) {
      const f = Math.min(1, Math.max(0, (alley.ball.position.z / deck - 0.18) * 1.36));
      m.follow = Math.max(m.follow || 0, f);
      const zoom = 1 + (lite ? 0.55 : 0.89) * m.follow * m.follow * (3 - 2 * m.follow);
      const cy = Y(deck + 1) - 19;
      g.translate(300, cy + (h * 0.5 - cy) * m.follow);
      g.scale(zoom, zoom);
      g.translate(-300, -cy);
    }
    const depth = (x, z, d) => [X(x, z), Y(z) - d * scale(z)];
    for (let i = 0; i < 20; i++) {
      const x = -lane + lane * 0.1 * i;
      const end = x + lane * 0.1;
      poly(
        i % 2 ? '#e2ae71' : '#d6a069',
        ...depth(x, -4, 0),
        ...depth(x, laneEnd, 0),
        ...depth(end, laneEnd, 0),
        ...depth(end, -4, 0),
      );
    }
    poly(
      gradient(back, h, '#a6603822', '#fff5bb50', '#90413231'),
      ...depth(-lane, -4, 0),
      ...depth(-lane, laneEnd, 0),
      ...depth(lane, laneEnd, 0),
      ...depth(lane, -4, 0),
    );
    for (const s of [-1, 1]) {
      poly(
        '#243149',
        ...depth(s * lane, -4, 0),
        ...depth(s * lane, laneEnd, 0),
        ...depth(s * 2.52, laneEnd, 0),
        ...depth(s * 2.52, -4, 0),
      );
      for (const x of [lane, 2.31, 2.52])
        line(
          x === 2.52 ? '#cc7b4f' : '#63718c',
          x === 2.52 ? 11 : 3,
          ...depth(s * x, laneEnd, 0),
          ...depth(s * x, -4, 0),
        );
      for (let k = 0; k <= 5; k++) {
        const z = (deck / 4) * k;
        dot(X(s * 2.55, z), Y(z), 5, cream);
        glow(X(s * 2.55, z), Y(z), 18);
      }
      pine(300 + 253 * s, back + 72, 1.42, true);
      gift(300 + 222 * s, back + 83, 0.82, s > 0 ? '#bd2e3d' : '#2c836a');
    }
    for (let k = -3; k <= 3; k++) {
      const z = 5 - Math.abs(k) * 0.43,
        x = k * 0.44;
      poly('#8b4b3a', ...depth(x, z + 0.6, 0), ...depth(x - 0.12, z, 0), ...depth(x + 0.12, z, 0));
      dot(X(x, 2.15), Y(2.15), 4, '#9b6142');
    }
    line('#774747', 4, ...depth(-lane, -1.2, 0), ...depth(lane, -1.2, 0));
    if (!alley.rolling && !alley.done && !m.delay) {
      const x = m.aim,
        spin = m.spin || 0,
        estimate = x + spin * 0.82;
      const col = Math.abs(estimate) > lane ? '#aa3046' : '#0e655d';
      const head = depth(estimate, deck - 0.65, 0);
      const arc = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        arc.push(...depth(x * u + spin * 0.82 * u * u * u, 0.5 + (deck - 1.15) * u, 0));
      }
      g.setLineDash([10, 13]);
      line(cream, 9, ...arc);
      line(col, 5, ...arc);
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
      if (beyondPit(pos)) continue;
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
      penguin(
        x,
        y - pos.y * s,
        s / 100,
        Math.atan2(x2 - x, y - pos.y * s - y2),
        ['#ed3e4e', '#258e93', '#b53b63'][alley.pins.indexOf(p) % 3],
      );
    }
    if (!alley.ball && !alley.done) {
      ellipse(300, Y(0), 48, 13, '#6e372e61');
      crystal(300, Y(0) - radius * scale(0), radius * scale(0), null);
    }
    g.restore();
    if (m.spin != null && m.power == null && !alley.rolling && !alley.done && !m.delay) {
      const y = h - 52;
      const value = m.locked ? m.aim / 2.42 : m.spin;
      rect(63, y - 15, 474, 56, navy, 22);
      label(m.locked ? '방향' : '회전', 110, y + 14, 23, gold);
      rect(162, y + 2, 292, 23, '#476588', 13);
      rect(293, y + 2, 30, 23, '#37a692', 7);
      for (let k = -4; k <= 4; k++) line('#f4e3ab', 2, 308 + k * 34, y + 6, 308 + k * 34, y + 14);
      rect(300 + value * 137, y - 5, 16, 37, snow, 8);
      label(Math.abs(value) < 0.11 ? '●' : value < 0 ? '↶' : '↷', 490, y + 15, 32, gold);
    }
    if (m.delay > 0 && alley.last) {
      const last = alley.last;
      rect(165, h * 0.58, 270, 65, '#182d4af5', 30);
      label(
        last.gutter ? '옆길로 쏙!' : last.bonus || last.count + '마리 성공',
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
    const w = cover ? canvas.width : canvas.clientWidth,
      height = cover ? canvas.height : canvas.clientHeight;
    if (!w || !height) return;
    const quality = cover
      ? 1
      : Math.min(devicePixelRatio || 1, lite ? 1.5 : 2, Math.sqrt(3_200_000 / (w * height)));
    if (
      canvas.width !== Math.round(w * quality) ||
      canvas.height !== Math.round(height * quality)
    ) {
      canvas.width = Math.round(w * quality);
      canvas.height = Math.round(height * quality);
      plate = null;
    }
    // A wide screen reveals more scenery. All distances retain a uniform scale.
    h = Math.max(560, (600 * canvas.height) / canvas.width);
    const scale = canvas.height / h;
    W = canvas.width / scale;
    left = 300 - W / 2;
    right = 300 + W / 2;
    g.setTransform(scale, 0, 0, scale, -left * scale, 0);
    if (id === 'ski') ski(m, t);
    else if (id === 'bowling') bowl(m, t);
    else mole(m, t);
  };
}
