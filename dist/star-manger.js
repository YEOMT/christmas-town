// The manger is a backdrop on the finish line. Its beam stays directly above
// the real landing point as the camera changes zoom during the last descent.
import { drawStar } from './one-button-kit.js';

const tau = Math.PI * 2;
function oval(g, x, y, rx, ry, fill, rotation = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rotation, 0, tau);
  g.fillStyle = fill;
  g.fill();
}
function line(g, color, width, ...points) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = color;
  g.stroke();
}
function glow(g, x, y, r, ink) {
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, ink);
  l.addColorStop(1, '#ffb55b00');
  g.fillStyle = l;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function figure(g, x, y, mary) {
  g.save();
  g.translate(x, y);
  g.scale(mary ? 1 : -1, 1);
  const hood = mary ? '#fae8c8' : '#df9a5c',
    cape = mary ? '#4275aa' : '#91452d';
  oval(g, 0, -22, 31, 26, cape);
  oval(g, 14, -22, 19, 24, mary ? '#81a5cf' : '#d0834c');
  oval(g, -5, -9, 28, 11, cape);
  if (!mary) {
    line(g, '#613929', 5, [-22, -3], [-29, -78], [-35, -83], [-41, -77]);
    oval(g, -25, -30, 6, 7, '#edaf71');
  }
  g.translate(2, -56);
  g.rotate(0.22);
  oval(g, -10, 8, 23, 37, hood, 0.12);
  oval(g, 1, -2, 26, 28, hood);
  oval(g, 2, 0, 23, 24, '#5e3934');
  oval(g, 5, 3, 19, 19, '#efb37d');
  if (!mary) {
    oval(g, 6, 14, 18, 12, '#653930');
    oval(g, 7, 6, 17, 12, '#ecac72');
    line(g, '#9f6132', 4, [-24, -14], [0, -19], [23, -14]);
  } else {
    oval(g, -5, -10, 16, 7, '#5e3934', -0.53);
    oval(g, 15, -12, 10, 5, '#5e3934', 0.69);
  }
  for (const dx of [2, 16]) {
    line(g, '#5b3730', 1.8, [dx - 3, 3], [dx, 5], [dx + 3, 3]);
  }
  oval(g, -4, 10, 4, 2, '#df855f');
  line(g, '#914f3e', 1.5, [7, 12], [10, 13], [13, 12]);
  g.restore();
}
function stable(g) {
  const warm = g.createLinearGradient(0, -179, 0, -10);
  warm.addColorStop(0, '#583339');
  warm.addColorStop(0.58, '#bc6e3c');
  warm.addColorStop(1, '#6a3835');
  g.beginPath();
  g.moveTo(-105, -6);
  g.lineTo(-105, -122);
  g.lineTo(0, -180);
  g.lineTo(105, -122);
  g.lineTo(105, -6);
  g.closePath();
  g.fillStyle = warm;
  g.fill();
  for (let x = -90; x <= 90; x += 18) {
    line(g, '#6136388c', 2.6, [x, -10], [x, -177 + Math.abs(x) * 0.53]);
    line(g, '#fad77a42', 1.2, [x + 3, -38], [x + 3, -160 + Math.abs(x) * 0.5]);
  }
  for (const s of [-1, 1]) {
    line(g, '#5d3132', 9, [s * 102, -76], [s * 49, -134]);
    line(g, '#733730', 18, [s * 101, -7], [s * 101, -127]);
    line(g, '#cc7941', 6, [s * 97, -7], [s * 97, -121]);
    line(g, '#573232', 18, [s * 128, -109], [0, -181]);
    line(g, '#b76838', 7, [s * 128, -111], [0, -185]);
    line(g, '#fff4d5', 7, [s * 128, -119], [0, -192]);
    for (let i = 1; i <= 11; i++) {
      const x = 11 * i,
        y = -175 + x * 0.56;
      oval(g, s * x, y + 3, 8, 5, i % 2 ? '#214f4b' : '#39705c', s * 0.44);
      oval(g, s * x, y + 4, 2.45, 2.45, i % 3 ? '#ffea94' : '#db4842');
      if (i % 3) glow(g, s * x, y + 4, 11, '#ffd16999');
    }
    const x = s * 84;
    line(g, '#573232', 2, [x, -124], [x, -94]);
    line(g, '#553233', 16, [x, -93], [x, -82]);
    line(g, '#ffe8a4', 9, [x, -92], [x, -83]);
    glow(g, x, -87, 33, '#ffca52d0');
    oval(g, 106 * s, -7, 38, 8, '#fdede1');
  }
  oval(g, 0, -7, 105, 16, '#e9a953');
  for (let i = 0; i < 54; i++) {
    const x = ((i * 37) % 204) - 102,
      y = ((i * 23) % 14) - 12;
    line(g, i % 2 ? '#ffdb79' : '#c27c3e', 1.5, [x, y], [x + 7, y - ((i % 4) + 1)]);
  }
  figure(g, -52, -8, true);
  figure(g, 53, -9, false);
  glow(g, 0, -58, 86, '#ffce61c4');
  for (const s of [-1, 1]) line(g, '#753a2a', 7, [-22 * s, -2], [20 * s, -35]);
  line(g, '#9b542c', 19, [-30, -22], [30, -22]);
  line(g, '#ffc65b', 12, [-36, -36], [36, -36]);
  for (let i = 0; i < 27; i++) {
    const x = i * 2.7 - 35;
    line(g, '#ffe396', 1.6, [x, -29], [x + (i % 6) - 4, -40 - (i % 8)]);
  }
  // Wrapped infant on a bed of straw.
  oval(g, -4, -45, 30, 12, '#fff7d9', -0.13);
  line(g, '#ebb97c', 2, [-11, -52], [-1, -35]);
  line(g, '#f0cf99', 2, [-1, -54], [-8, -40]);
  oval(g, 16, -54, 16, 16, '#fff7d9');
  oval(g, 16, -53, 12, 11, '#ffc082');
  oval(g, 12, -61, 5, 2, '#8e522b', -0.37);
  for (const x of [11.5, 20]) line(g, '#723728', 1.4, [x - 1.9, -54], [x, -52.3], [x + 1.9, -54]);
  oval(g, 16, -48, 1.4, 1.1, '#a85947');
  line(g, '#88452f', 4, [-38, -29], [38, -29]);
  line(g, '#e29b4b', 2, [-36, -27], [36, -27]);
}
export function drawManger(g, foot, scale, time, arrived, reduced) {
  g.save();
  g.translate(foot.x, foot.y - 18 * scale);
  g.scale(scale, scale);
  oval(g, 0, 1, 158, 19, '#42334651');
  const pulse = arrived ? 1 : 0.55;
  const beam = g.createLinearGradient(0, -400, 0, 0);
  beam.addColorStop(0, '#ffe5b000');
  beam.addColorStop(1, arrived ? '#ffdd82a3' : '#ffdd8252');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(-10, -545);
  g.lineTo(10, -545);
  g.lineTo(160, 0);
  g.lineTo(-160, 0);
  g.closePath();
  g.fill();
  glow(g, 0, -65, 206, arrived ? '#ffbb64ff' : '#ffbb64ba');
  stable(g);
  glow(g, 0, -185, 58, '#fff3afcf');
  drawStar(g, 0, -185, 18, '#ffd654');
  drawStar(g, 0, -185, 10, '#fffbe0');
  const t = reduced ? 0 : time;
  for (let i = 0; i < (arrived ? 33 : 14); i++) {
    const a = i * 2.4 + t * 0.16,
      r = 123 + (i % 5) * 12;
    const x = r * Math.cos(a),
      y = -100 + 105 * Math.sin(a);
    const size = 1.2 + ((i + 1) % 3) + Math.sin(i + t * 3);
    g.globalAlpha = pulse * (0.75 + 0.24 * Math.cos(i + t * 4));
    drawStar(g, x, y, size, '#fff4bc');
  }
  g.restore();
}
