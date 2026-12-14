import * as T from './assets/three.module.js';
import { festivalVenues, roads, riverX, buildings, pinewoods } from './winter-map.js';
import { board } from './cozy-kit.js';

export const X = (x) => (x - 1800) / 48,
  Z = (y) => (y - 1150) / 48;
const ramp = (a, b, x) => {
  const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
export function heightAt(x, z) {
  const y = z * 48 + 1150,
    dx = Math.abs(x * 48 + 1800 - riverX(y));
  const brook = ramp(1560, 1650, y) * (1 - ramp(88, 122, dx));
  const bridge = ramp(1780, 1800, y) * (1 - ramp(1910, 1930, y));
  return 3.5 * ramp(-6, -14, z) * (1 - ramp(5, 17, Math.abs(x))) + brook * (bridge * 1.1 - 0.82);
}
export const lamps = [
  [1540, 1512],
  [1845, 1530],
  [1605, 1050],
  [1860, 1030],
  [620, 1734],
  [869, 1445],
  [2510, 1480],
  [2990, 1405],
  [2040, 1913],
  [1540, 1775],
  [880, 848],
  [1660, 546],
  [2160, 838],
  [2800, 880],
  [3100, 1580],
  [1261, 1334],
  [2320, 1245],
];
export function landscape(kit, rand) {
  const { scene, box, bar, ball, group, cyl } = kit;
  const roadMap = board(3072, 2048, (c, w, h) => {
    c.scale(w / 3840, h / 2560);
    c.translate(120, 130);
    c.fillStyle = '#a3b3dc';
    c.fillRect(-120, -130, 3840, 2560);
    function pool(x, y, r, ink, alpha = 1, squash = 1) {
      c.save();
      c.translate(x, y);
      c.scale(1, squash);
      c.globalAlpha = alpha;
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, r);
      gradient.addColorStop(0, ink);
      gradient.addColorStop(1, ink + '00');
      c.fillStyle = gradient;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    }
    for (let i = 0; i < 400; i++)
      pool(rand() * 3700, rand() * 2350, 85 + rand() * 280, i % 2 ? '#f5e8ff' : '#708ad5', 0.29);
    const tiles = board(192, 192, (g) => {
      g.fillStyle = '#aca9bf';
      g.fillRect(0, 0, 192, 192);
      for (let j = 0; j < 12; j++)
        for (let i = -1; i < 8; i++) {
          g.fillStyle = ['#bbc0d6', '#cec6cf', '#bfbeca', '#b6b7c9', '#c6c4d4', '#ddced0'][
            Math.floor(rand() * 6)
          ];
          g.beginPath();
          g.roundRect(24 * i + (j % 2) * 12 + 0.6, j * 16 + 0.6, 22.8, 14.8, 3);
          g.fill();
        }
    });
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [wid, col] of [
      [127, '#8c98b9'],
      [124, '#eef3ff'],
      [117, '#999db4'],
      [110, c.createPattern(tiles.image, 'repeat')],
    ]) {
      c.lineWidth = wid;
      c.strokeStyle = col;
      c.beginPath();
      for (const way of roads) {
        c.moveTo(...way[0]);
        for (let i = 1; i < way.length - 1; i++) {
          const a = way[i],
            b = way[i + 1];
          c.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        }
        c.lineTo(...way.at(-1));
      }
      c.stroke();
    }
    tiles.dispose();
    for (const [x, y, s] of pinewoods) pool(x + 20, y, 112 * s, '#445995', 0.76, 0.74);
    for (const { x, y, w } of Object.values(festivalVenues)) {
      pool(x, y - 37, w * 1.61, '#413f72', 0.87, 0.69);
      pool(x, y + 22, w * 1.19, '#ffb452', 0.88, 0.65);
    }
    for (const [id, x, y] of buildings) {
      const r = { church: 325, pine: 190, shop: 210, cafe: 220 }[id] || 175;
      pool(x, y - 32, r, '#414366', 0.91, 0.75);
      pool(x, y + 31, r * 0.81, '#ffcb86', 0.85, 0.63);
    }
    for (const [x, y] of [...lamps, [2250, 1329], [1690, 1125], [1820, 1145]]) {
      pool(x, y, 150, '#ffc171', 0.76);
      pool(x, y, 73, '#fff6c5', 0.78);
      pool(x, y, 22, '#4a3353', 0.8, 0.55);
    }
    for (let n = 0; n < 23000; n++) {
      c.fillStyle = n % 3 ? '#f6f2ff65' : '#7078aa3a';
      c.fillRect(rand() * 3640, rand() * 2310, rand() * 3 + 0.7, rand() * 2 + 0.6);
    }
    for (let i = 0; i < 15; i++) {
      c.fillStyle = '#838bad7a';
      c.beginPath();
      c.ellipse(
        1550 + i * 18,
        1416 + Math.sin(i * 0.55) * 10 + i * 4 + (i % 2) * 15,
        6,
        3,
        0.25,
        0,
        7,
      );
      c.fill();
    }
  });
  roadMap.anisotropy = 4;
  const geo = new T.PlaneGeometry(80, 2560 / 48, 240, 160);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const land = new T.Mesh(geo, new T.MeshBasicMaterial({ map: roadMap }));
  scene.add(land);
  land.userData.land = true;
  box(scene, 0, -0.94, 0, 140, 0.13, 120, '!#9fb2d7').userData.pass = true;
  const water = group(null, 0, -0.38, 0);
  for (let i = 0; i < 38; i++) {
    const y = 1613 + i * 26,
      x = riverX(y);
    box(water, X(x), 0, Z(y), 4.65, 0.05, 0.8, '!#597fae').userData.pass = true;
    for (let j = 0; j < 4; j++)
      box(
        water,
        X(x) + rand() * 3.7 - 1.85,
        0.035,
        Z(y) + 0.5 * rand(),
        rand() * 0.56,
        0.012,
        0.039,
        '!#a9ddec',
      ).userData.pass = true;
  }
  const bridge = group('bridge', X(1818), 0, Z(1854));
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.3,
      h = heightAt(x + 0.38, Z(1854)) + 0.025;
    box(bridge, x, h, 0, 0.287, 0.108, 2.53, i % 3 ? '#a76244' : '#bc7854');
    if (i % 2 === 0)
      for (const s of [-1, 1]) {
        box(bridge, x, h + 0.45, s * 1.21, 0.1, 0.9, 0.1, '#844433');
        box(bridge, x, h + 0.94, s * 1.21, 0.17, 0.09, 0.17, '#edf6ff');
      }
  }
  for (const s of [-1, 1])
    for (let i = -10; i < 10; i++) {
      const p = (j) => [j * 0.3, heightAt(j * 0.3 + 0.38, Z(1854)) + 0.88, s * 1.21];
      bar(bridge, p(i), p(i + 1), 0.06, '#6e4436');
    }
  const pond = group('pond', X(1330), 0.02, Z(1870));
  cyl(pond, 0, 0, 0, 3.1, 3.1, 0.05, '!#dfeaff', 30).scale.z = 1.8;
  cyl(pond, 0, 0.03, 0, 2.94, 2.94, 0.05, '!#8abddd', 30).scale.z = 1.67;
  for (let j = 0; j < 18; j++)
    box(pond, (rand() - 0.5) * 4, 0.06, rand() * 2 - 1, rand() * 0.78, 0.01, 0.026, '!#bfe3ef');
  // Snow peaks are far enough away to show parallax above the evergreen ridge.
  for (let i = 0; i < 46; i++) {
    const a = (i * 2 * Math.PI) / 46,
      rad = 56 + rand() * 16,
      h = 6 + rand() * 7;
    const mt = group(null, Math.sin(a) * rad, -3, Math.cos(a) * rad);
    const r = 9 + rand() * 9;
    cyl(mt, 0, h / 2, 0, 0, r, h, i % 2 ? '!#526793' : '!#6176a5', 7);
    cyl(mt, 0, h * 0.85 + 0.06, 0, 0, r * 0.315, h * 0.31, '!#adbfde', 7);
  }
  return land;
}
