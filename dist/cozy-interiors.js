import * as T from './assets/three.module.js';
import { SANCTUARY_PEWS, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { floorPrint, windowPrint, menuPrint, joyPrint } from './cozy-prints.js';

const ink = '#43232c',
  timber = '#78392b',
  oak = '#a95733',
  honey = '#d88a4a';
const red = '#b7223e',
  berry = '#831b37',
  gold = '#f9bc58',
  brass = '#bd733c';
const green = '#165947',
  pine = '#113e38',
  linen = '#fff1cc',
  iron = '#302638';
const lamp = '!#ffe194',
  shine = '!#fff9c8',
  fire = '!#ff9b39';
const sides = [-1, 1];
const tau = Math.PI * 2;

// Objects use real dimensions, relative to the same floor plane the walk
// controller uses. A station's parent carries its interaction through batching.
export function interiors(area, kit) {
  const { group, box, ball, cyl, glow, W, D } = kit;
  const church = area === 'church';
  const X = (u) => (u - 0.5) * W;
  const Z = (v) => (v - 0.5) * D;
  const depth = church ? -7.65 : -2.35;
  const front = D / 2;
  const wall = church ? 9.82 : 8.14;
  const height = church ? 6.9 : 5.55;
  const animate = [];
  const fixed = group(null);
  const visit = (id, x, z, y = 0) => group(id, x, y, z);
  const free = (obj) => {
    kit.dynamic(obj);
    return obj;
  };
  const textures = new Map();
  function print(p, x, y, z, w, h, key, pw, ph, paint) {
    if (!textures.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = pw;
      canvas.height = ph;
      paint(canvas.getContext('2d'));
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      textures.set(key, tex);
    }
    const mat = new T.MeshBasicMaterial({ map: textures.get(key), alphaTest: 0.48 });
    const mesh = free(new T.Mesh(new T.PlaneGeometry(w, h), mat));
    mesh.position.set(x, y, z);
    p.add(mesh);
    return mesh;
  }
  const floor = print(
    fixed,
    0,
    -0.005,
    (depth + front) / 2,
    W,
    front - depth,
    'oak',
    1024,
    1024,
    (c) => floorPrint(c, church, W, D, depth, front),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.land = true;
  box(fixed, 0, -0.29, (front + depth) / 2, W, 0.53, front - depth, timber);
  box(fixed, 0, -0.13, front, W, 0.09, 0.13, honey);

  function ribbon(p, x, y, z, scale = 1) {
    for (const s of sides) {
      ball(
        p,
        x + 0.148 * s * scale,
        y + 0.032 * scale,
        z,
        0.169 * scale,
        0.117 * scale,
        0.071 * scale,
        red,
      ).rotation.z = 0.23 * s;
      box(
        p,
        x + 0.1 * s * scale,
        y - 0.133 * scale,
        z,
        0.105 * scale,
        0.304 * scale,
        0.041 * scale,
        red,
      ).rotation.z = 0.41 * s;
    }
    ball(p, x, y, z + 0.05 * scale, 0.098 * scale, 0.098 * scale, 0.085 * scale, gold);
  }
  function swag(p, x, y, z, width, drop = 0.49, ribbonAtEnd = false) {
    const n = Math.max(6, Math.floor(width * 2.25));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const lx = x + (t - 0.5) * width;
      const ly = y - drop * (1 - (t * 2 - 1) ** 2);
      const branch = ball(p, lx, ly, z, (width / n) * 0.77, 0.16, 0.12, i % 2 ? green : pine);
      branch.rotation.z = Math.atan((4 * drop * (t * 2 - 1)) / width);
      ball(p, lx, ly - 0.055, z + 0.122, 0.065, 0.082, 0.065, i % 3 === 1 ? red : lamp);
    }
    ribbon(p, x + (ribbonAtEnd ? width / 2 : 0), y - (ribbonAtEnd ? 0 : drop), z + 0.155, 1.32);
  }
  function lantern(p, x, y, z, s = 1) {
    box(p, x, y, z, 0.29 * s, 0.48 * s, 0.29 * s, lamp);
    for (const sign of sides) {
      box(p, x + 0.15 * sign * s, y, z + 0.15 * s, 0.028 * s, 0.48 * s, 0.03 * s, timber);
      box(p, x, y + 0.24 * sign * s, z, 0.4 * s, 0.065 * s, 0.4 * s, ink);
    }
    cyl(p, x, y + 0.34 * s, z, 0.05 * s, 0.3 * s, 0.17 * s, brass, 4).rotation.y = Math.PI / 4;
    ball(p, x, y + 0.47 * s, z, 0.068 * s, 0.07 * s, 0.07 * s, gold);
    glow(p, x, y, z + 0.23 * s, 2.18 * s, '#ff9e43', 0.56);
  }
  function star(p, x, y, z, s) {
    for (let i = 0; i < 4; i++) {
      const r = (i % 2 ? 0.67 : 1) * s;
      ball(p, x, y, z, 0.09 * s, r, 0.07 * s, i % 2 ? lamp : shine).rotation.z = (i * Math.PI) / 4;
    }
    glow(p, x, y, z + 0.09, s * 5.3, '#ffb340', 0.7);
  }
  function tree(p, x, y, z, s = 1) {
    cyl(p, x, y + 0.21 * s, z, 0.56 * s, 0.43 * s, 0.42 * s, timber);
    cyl(p, x, y + 0.34 * s, z, 0.59 * s, 0.57 * s, 0.068 * s, brass);
    for (let i = 0; i < 3; i++) {
      const r = (0.99 - 0.185 * i) * s;
      const ly = y + (0.42 + 0.62 * i) * s;
      cyl(p, x, ly + 0.69 * s, z, 0.012, r, 1.43 * s, [pine, '#135946', '#1c7355'][i], 12);
      for (let k = 0; k < 7; k++) {
        const a = -1.4 + (k + 0.29 * (i % 2)) * 0.46;
        const rad = r * (0.82 + Math.cos(a * 3.6) * 0.063);
        ball(
          p,
          x + rad * Math.sin(a),
          ly + (0.26 - Math.cos(a * 3.6) * 0.11) * s,
          z + rad * Math.cos(a),
          0.077 * s,
          0.081 * s,
          0.077 * s,
          k % 3 === 1 ? red : k % 3 ? gold : lamp,
        );
      }
    }
    star(p, x, y + 3.18 * s, z, 0.34 * s);
  }
  function pane(p, x, y, z, width, h) {
    print(p, x, y + h / 2, z, width, h, 'glass', 256, 512, (c) => windowPrint(c, church));
    box(p, x, y, z + 0.09, width + 0.28, 0.115, 0.31, honey);
    box(p, x, y - 0.09, z + 0.076, width + 0.055, 0.068, 0.24, timber);
    if (church) glow(p, x, y + h * 0.55, z + 0.09, width * 1.9, '#ffc469', 0.25);
  }
  function pilaster(p, x, z, h) {
    box(p, x, h / 2, z, 0.36, h, 0.36, timber);
    box(p, x, h / 2, z + 0.18, 0.23, h, 0.045, oak);
    for (const y of [0.13, 1.18, h - 0.36]) {
      box(p, x, y, z, 0.51, 0.16, 0.53, brass);
      box(p, x, y - 0.087, z, 0.43, 0.053, 0.45, ink);
    }
  }
  function wallPanel(p, length, h) {
    box(p, 0, h / 2, -0.175, length, h, 0.32, church ? '#a85537' : green);
    box(p, 0, 0.58, 0, length, 1.16, 0.12, timber);
    box(p, 0, 1.18, 0.068, length, 0.08, 0.23, honey);
    box(p, 0, 0.12, 0.116, length, 0.22, 0.21, ink);
    box(p, 0, h, 0, length + 0.24, 0.24, 0.46, oak);
    box(p, 0, h - 0.16, 0.05, length + 0.16, 0.072, 0.44, brass);
    const n = Math.floor(length / 0.84);
    for (let i = 0; i < n; i++)
      box(p, ((i + 0.5 - n / 2) * length) / n, 0.65, 0.113, 0.07, 0.92, 0.09, oak);
  }

  const rear = group(null, 0, 0, depth);
  wallPanel(rear, 2 * wall + 0.4, height);
  for (const sign of sides) {
    const side = group(null, wall * sign, 0, (front + depth) / 2);
    side.rotation.y = (-sign * Math.PI) / 2;
    wallPanel(side, front - depth, height - 0.53);
    for (const [i, v] of (church ? [0.468, 0.654, 0.84] : [0.585, 0.851]).entries()) {
      const id = church ? 'window:' + (2 * i + (sign === 1 ? 1 : 0)) : null;
      const window = visit(id, sign * (wall - 0.055), Z(v));
      window.rotation.y = side.rotation.y;
      pane(window, 0, 1.28, 0.07, church ? 2.68 : 2.9, church ? 4.08 : 2.82);
      pilaster(window, -2 * sign, 0.105, height - 0.54);
      lantern(window, -2 * sign, 2.49, 0.5, 1.02);
      swag(window, 0, height - 0.76, 0.28, 3.97, church ? 0.59 : 0.54);
    }
    pilaster(rear, sign * (wall - 0.14), 0.15, height);
  }
  const exit = visit('exit', 0, front - 0.32);
  box(exit, 0, 0.041, 0, 3.5, 0.084, 0.71, timber);
  for (const sign of sides) {
    box(exit, 0.17 * sign, 0.09, 0, 0.45, 0.03, 0.1, lamp).rotation.y = 0.62 * sign;
    box(exit, 1.74 * sign, 0.18, 0, 0.28, 0.38, 0.38, oak);
    lantern(exit, sign * 1.74, 0.64, 0, 0.82);
  }
  const make = {
    ...kit,
    animate: (fn) => animate.push(fn),
    fixed,
    visit,
    free,
    print,
    X,
    Z,
    depth,
    front,
    wall,
    height,
    rear,
    pane,
    tree,
    star,
    ribbon,
    swag,
    lantern,
    pilaster,
  };
  if (church) chapel(make);
  else coffeehouse(make);
  return (time, frame) => {
    for (const fn of animate) fn(time, frame);
  };
}

function chapel(k) {
  const {
    fixed,
    rear,
    visit,
    X,
    Z,
    depth,
    W,
    box,
    ball,
    bar,
    cyl,
    glow,
    print,
    tree,
    pane,
    lantern,
    ribbon,
    swag,
    pilaster,
    height,
    star,
  } = k;
  const stage = 0.44;
  // Layered timber arch framing the cross. Leave the south wall cut away
  // so the nave reads as a single space without a roof clipping the camera.
  box(rear, 0, 3.43, 0.025, 6.64, 6.86, 0.15, '#703436');
  box(rear, 0, 3.55, 0.135, 5.92, 6.68, 0.16, '#562836');
  for (let i = -7; i <= 7; i++)
    box(rear, i * 0.39, 3.61, 0.243, 0.347, 6.33, 0.093, i % 2 ? '#70343d' : '#773635');
  for (const s of sides) {
    pane(rear, 4.68 * s, 1.4, 0.094, 2.3, 4.96);
    pane(rear, 7.53 * s, 1.4, 0.094, 2.06, 4.17);
    pilaster(rear, 3.17 * s, 0.25, height);
    pilaster(rear, 6.18 * s, 0.21, height);
    swag(rear, 6.44 * s, 6.56, 0.47, 6.38, 0.94);
    bar(rear, [0, 6.68, 0.37], [2.93 * s, 5.36, 0.37], 0.098, honey);
    bar(rear, [0, 6.39, 0.372], [2.93 * s, 5.07, 0.372], 0.05, gold);
    box(rear, 2.84 * s, 3.27, 0.33, 0.18, 4.4, 0.19, honey);
    lantern(rear, 3.17 * s, 3.51, 0.68, 1.2);
    tree(fixed, 3.03 * s, stage, depth + 1.94, 1.04);
  }
  const pulpit = visit('pulpit', 0, depth);
  for (const [z, t, color] of [
    [0.49, 0.37, brass],
    [0.66, 0.25, shine],
  ]) {
    box(pulpit, 0, 4.15, z, t, 3.76, 0.17, color);
    box(pulpit, 0, 4.88, z, 2.34, t, 0.16, color);
  }
  glow(pulpit, 0, 4.81, 0.85, 6.2, '#ff9c46', 0.62);
  for (const [i, d] of [4.78, 4.47, 4.17].entries()) {
    const y = ((i + 1) * stage) / 3;
    box(fixed, 0, y - 0.08, depth + d / 2, 19.68, 0.157, d, [oak, timber, '#ba6744'][i]);
    box(fixed, 0, y - 0.012, depth + d, 19.69, 0.046, 0.086, honey);
    box(fixed, 0, y + 0.005, depth + d - 0.18, 3.66, 0.018, 0.41, red);
  }
  box(fixed, 0, 0.461, depth + 2.31, 3.66, 0.029, 3.73, berry);
  box(pulpit, 0, 0.56, 3.29, 2.35, 0.18, 1.2, timber);
  box(pulpit, 0, 1.15, 3.26, 1.93, 1.14, 0.84, oak);
  box(pulpit, 0, 1.21, 3.69, 1.43, 1.1, 0.09, green);
  for (const s of sides) {
    box(pulpit, 0.67 * s, 1.22, 3.76, 0.034, 1.05, 0.02, gold);
    box(pulpit, 0.91 * s, 1.17, 3.67, 0.144, 1.21, 0.12, honey);
    box(pulpit, 0.226 * s, 1.934, 3.36, 0.45, 0.075, 0.57, linen).rotation.z = -0.15 * s;
    lantern(pulpit, 1.49 * s, 0.869, 3.74, 1.34);
  }
  box(pulpit, 0, 1.25, 3.769, 0.08, 0.69, 0.054, gold);
  box(pulpit, 0, 1.403, 3.769, 0.425, 0.078, 0.054, gold);
  box(pulpit, 0, 1.799, 3.32, 2.32, 0.186, 1.22, brass);
  box(pulpit, 0, 1.89, 3.37, 1.02, 0.05, 0.67, ink);
  bar(pulpit, [-0.83, 1.88, 3.16], [-0.8, 2.26, 3.34], 0.024, ink);
  ball(pulpit, -0.8, 2.27, 3.34, 0.082, 0.074, 0.086, iron);

  // Each upholstered third maps to its own seat, including the backrest.
  for (const seat of SANCTUARY_SEATS) {
    const pew = SANCTUARY_PEWS[seat.pewId];
    const p = visit('seat:' + seat.id, X(seat.x), Z(seat.y));
    const width = ((pew.right - pew.left) * W) / 3;
    box(p, 0, 0.33, -0.15, width, 0.23, 0.595, timber);
    box(p, 0, 0.47, -0.15, width - 0.022, 0.139, 0.57, red);
    box(p, 0, 0.634, 0.074, width, 0.85, 0.121, oak);
    box(p, 0, 0.704, 0.142, width - 0.067, 0.433, 0.036, timber);
    box(p, 0, 0.709, 0.167, width - 0.156, 0.335, 0.024, '#984329');
    box(p, 0, 1.087, 0.071, width, 0.11, 0.202, honey);
    box(p, 0, 1.019, 0.159, width, 0.048, 0.025, brass);
    if (seat.position !== 1) {
      const s = seat.position - 1;
      const x = (width / 2 - 0.047) * s;
      box(p, x, 0.35, -0.165, 0.127, 0.708, 0.651, oak);
      box(p, x, 0.75, -0.163, 0.173, 0.105, 0.692, honey);
      box(p, x, 0.571, 0.075, 0.165, 1.13, 0.21, timber);
      ball(p, x, 1.16, 0.07, 0.091, 0.084, 0.094, gold);
      if (Math.abs(pew.x - 0.5 + s * 0.1) < 0.2) ribbon(p, x, 0.84, 0.269, 0.72);
    } else {
      box(p, 0, 0.197, -0.146, 0.11, 0.4, 0.55, ink);
      box(p, -0.138, 0.63, 0.208, 0.24, 0.26, 0.058, pine);
      box(p, 0.142, 0.61, 0.208, 0.24, 0.245, 0.058, berry);
      box(p, 0, 0.47, 0.22, 0.743, 0.135, 0.116, brass);
    }
  }
  for (const s of sides) {
    const key = s < 0 ? 'gallery' : 'card';
    const panel = visit(key, X(s < 0 ? 0.244 : 0.756), Z(0.869));
    box(panel, 0, 0.25, 0, 3.47, 0.5, 0.61, timber);
    box(panel, 0, 0.54, 0, 3.61, 0.12, 0.7, honey);
    // Low sloped display desks keep the last pew selectable from the entrance.
    const frame = box(panel, 0, 0.819, -0.048, 2.39, 1.07, 0.127, brass);
    const art = print(panel, 0, 0.892, -0.011, 2.23, 0.98, key, 512, 285, (c) => joyPrint(c, key));
    frame.rotation.x = art.rotation.x = -0.96;
    for (const sign of sides) lantern(panel, 1.435 * sign, 0.829, 0.07, 0.84);
    tree(fixed, 8.29 * s, 0, 9.95, 0.83);
  }
  instruments(k, stage);
  nativity(k, stage);
  candles(k, stage);
}

// Static polished wood figures, part of the display. None of these are actors.
function nativity(k, stage) {
  const { visit, X, box, ball, cyl, bar, star, glow } = k;
  const crib = visit('manger', X(0.131), -4.38, stage);
  crib.rotation.y = 0.17;
  box(crib, 0, 0.1, 0, 2.91, 0.2, 1.45, timber);
  box(crib, 0, 0.21, 0, 2.95, 0.072, 1.48, honey);
  for (const s of sides) {
    box(crib, 1.21 * s, 0.98, -0.36, 0.15, 1.71, 0.2, oak);
    box(crib, 0.711 * s, 2.087, -0.18, 1.69, 0.17, 1.41, timber).rotation.z = -0.405 * s;
    bar(crib, [0, 2.41, 0.56], [1.5 * s, 1.77, 0.56], 0.065, honey);
    bar(crib, [-0.29 * s, 0.23, 0.58], [0.304 * s, 0.73, 0.58], 0.067, timber);
    const x = s * 0.751;
    cyl(crib, x, 0.63, -0.066, 0.145, 0.304, 0.814, s < 0 ? '#48869c' : '#b57242');
    ball(crib, x, 1.173, -0.094, 0.265, 0.31, 0.27, s < 0 ? linen : '#723c2a');
    ball(crib, x, 1.152, 0.021, 0.199, 0.217, 0.2, '#e6a469');
  }
  box(crib, 0, 0.665, 0.37, 0.885, 0.244, 0.52, oak);
  ball(crib, 0, 0.782, 0.37, 0.499, 0.091, 0.29, gold);
  ball(crib, -0.08, 0.849, 0.415, 0.28, 0.137, 0.154, linen);
  ball(crib, 0.218, 0.914, 0.403, 0.132, 0.146, 0.13, '#eeae6c');
  glow(crib, 0, 0.91, 0.57, 2.27, '#ffc969', 0.55);
  star(crib, 0, 2.47, 0.68, 0.536);
}

function candles(k, stage) {
  const { visit, X, box, cyl, glow, animate, free, ribbon } = k;
  const altar = visit('candle', X(0.877), -4.41, stage);
  altar.rotation.y = -0.21;
  box(altar, 0, 0.328, 0, 2.51, 0.66, 1.18, oak);
  box(altar, 0, 0.363, 0.613, 1.5, 0.624, 0.05, red);
  ribbon(altar, 0, 0.362, 0.71, 0.97);
  const flames = free(
    new T.InstancedMesh(
      new T.SphereGeometry(1, 6, 4),
      new T.MeshBasicMaterial({ color: '#fff496' }),
      30,
    ),
  );
  const m = new T.Matrix4();
  for (let row = 0; row < 3; row++) {
    const z = 0.438 - row * 0.465;
    const y = 0.653 + row * 0.291;
    box(altar, 0, y, z, 2.76, 0.162, 0.47, brass);
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 0.25;
      cyl(altar, x, y + 0.224, z, 0.078, 0.08, 0.288, linen, 8);
      m.makeScale(0.063, 0.124, 0.063).setPosition(x, y + 0.478, z);
      flames.setMatrixAt(row * 10 + i, m);
    }
  }
  flames.computeBoundingSphere();
  flames.count = 0;
  altar.add(flames);
  const bloom = free(glow(altar, 0, 1.39, 0.62, 3.67, '#ff9a27', 0.49));
  animate((t, frame) => {
    flames.count = Math.min(30, frame.candles || 0);
    bloom.visible = flames.count > 0;
    bloom.scale.setScalar((2.54 + flames.count / 26) * (1 + 0.016 * Math.sin(t * 7.85)));
  });
}

function instruments(k, stage) {
  const { visit, X, box, cyl, bar, ball } = k;
  const drum = visit('instrument:드럼', X(0.244), -4.91, stage);
  drum.rotation.y = 0.22;
  for (const [z, radius, color] of [
    [0, 0.608, berry],
    [0.298, 0.625, gold],
    [0.337, 0.569, linen],
    [0.356, 0.124, iron],
  ]) {
    cyl(drum, 0, 0.608, z, radius, radius, z === 0 ? 0.588 : 0.049, color, 20).rotation.x =
      Math.PI / 2;
  }
  for (const s of sides) {
    cyl(drum, 0.33 * s, 1.268, 0, 0.302, 0.292, 0.411, red);
    cyl(drum, 0.33 * s, 1.475, 0, 0.315, 0.315, 0.05, linen);
    const y = s < 0 ? 1.724 : 1.535;
    cyl(drum, 0.825 * s, y / 2, -0.21, 0.033, 0.033, y, iron);
    cyl(drum, 0.825 * s, y, -0.213, 0.071, 0.408, 0.11, gold).rotation.z = s * 0.119;
    for (const sign of sides)
      bar(drum, [0.825 * s, 0.32, -0.21], [0.825 * s + sign * 0.26, 0.01, 0.11], 0.023, iron);
  }
  for (const [x, key, color] of [
    [0.325, '통기타', honey],
    [0.362, '베이스', red],
  ]) {
    const guitar = visit('instrument:' + key, X(x), -4.1, stage);
    guitar.rotation.z = -0.103;
    ball(guitar, 0, 0.367, 0, 0.349, 0.342, 0.113, color);
    ball(guitar, 0, 0.744, 0, 0.253, 0.251, 0.11, color);
    ball(guitar, 0, 0.601, 0.11, 0.116, 0.122, 0.03, ink);
    box(guitar, 0, 1.28, 0, 0.127, 1.095, 0.117, timber);
    box(guitar, 0, 1.902, 0, 0.206, 0.301, 0.106, color);
    for (const s of sides) {
      box(guitar, 0.033 * s, 1.045, 0.126, 0.013, 1.52, 0.012, linen);
      ball(guitar, 0.124 * s, 1.937, 0, 0.063, 0.061, 0.064, gold);
      bar(guitar, [0, 0.26, 0.06], [0.194 * s, 0, 0.14], 0.031, ink);
    }
  }
  const keys = visit('instrument:건반', X(0.697), -4.656, stage);
  keys.rotation.y = -0.246;
  for (const s of sides) bar(keys, [0.973 * s, 0.04, 0], [-0.893 * s, 1.03, 0], 0.067, iron);
  box(keys, 0, 1.067, 0, 2.68, 0.29, 0.857, iron);
  box(keys, 0, 1.116, 0.19, 2.485, 0.248, 0.573, linen);
  box(keys, 0, 1.438, -0.347, 0.976, 0.469, 0.061, ink);
  for (const s of sides) box(keys, 0.213 * s, 1.483, -0.304, 0.392, 0.394, 0.011, linen);
  for (let i = 1; i < 21; i++) {
    const x = -1.24 + (i * 2.48) / 21;
    box(keys, x, 1.248, 0.19, 0.006, 0.014, 0.564, ink);
    if (i % 7 !== 3 && i % 7 !== 0) box(keys, x, 1.267, 0.062, 0.069, 0.061, 0.33, iron);
  }
}

function coffeehouse(k) {
  const {
    fixed,
    rear,
    visit,
    X,
    Z,
    box,
    ball,
    cyl,
    glow,
    print,
    group,
    height,
    pilaster,
    tree,
    lantern,
    ribbon,
    swag,
    pane,
    animate,
    free,
  } = k;
  const drink = visit('drink', X(0.512), 0.482);
  const book = visit('book', X(0.735), 0.407);
  const arcade = visit('games', X(0.878), 0.409);
  for (const s of sides) {
    pane(rear, 3.964 * s, 1.302, 0.1, 2.1, 3.53);
    pilaster(rear, 2.656 * s, 0.203, height);
    swag(rear, 4.037 * s, height - 0.15, 0.451, 7.82, 0.88);
    lantern(rear, 2.667 * s, 2.713, 0.58, 1.36);
    tree(fixed, 7.342 * s, 0, 6.776, 0.77);
  }
  const board = group('drink', 0, 3.347, k.depth + 0.2);
  box(board, 0, 0, 0, 4.53, 2.398, 0.161, brass);
  print(board, 0, 0, 0.089, 4.33, 2.18, 'menu', 640, 312, menuPrint);
  box(drink, 0, 0.61, 0, 5.39, 1.224, 1.266, timber);
  box(drink, 0, 0.093, 0, 5.52, 0.18, 1.411, oak);
  for (let i = -2; i <= 2; i++) {
    box(drink, 1.036 * i, 0.647, 0.652, 0.953, 0.876, 0.063, oak);
    box(drink, 1.036 * i, 0.647, 0.697, 0.791, 0.717, 0.032, '#99402c');
  }
  box(drink, 0, 1.221, 0, 5.647, 0.193, 1.544, honey);
  box(drink, 0, 1.295, 0, 5.759, 0.067, 1.594, '#ffd59b');
  swag(drink, 0, 1.166, 0.879, 5.034, 0.502);
  // Espresso machine, pressure gauge, pastries and a tray of cocoa.
  box(drink, -1.842, 1.426, -0.097, 1.175, 0.151, 0.89, iron);
  box(drink, -1.842, 1.788, -0.371, 1.175, 0.942, 0.395, red);
  box(drink, -1.842, 2.111, -0.077, 1.241, 0.359, 0.883, red);
  cyl(drink, -1.84, 2.142, 0.38, 0.137, 0.137, 0.064, linen).rotation.x = Math.PI / 2;
  for (const s of sides) cyl(drink, -1.841 + s * 0.353, 1.861, 0.066, 0.067, 0.054, 0.252, iron);
  cyl(drink, -0.214, 1.421, 0.07, 0.676, 0.561, 0.146, linen);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    ball(
      drink,
      -0.215 + 0.349 * Math.cos(a),
      1.568,
      0.078 + 0.346 * Math.sin(a),
      0.238,
      0.137,
      0.183,
      '#cf7933',
    ).rotation.y = -a;
  }
  function cocoa(p, x, y, z, color, steam) {
    cyl(p, x, y + 0.025, z, 0.282, 0.232, 0.054, linen);
    cyl(p, x, y + 0.218, z, 0.188, 0.165, 0.33, color);
    cyl(p, x, y + 0.39, z, 0.164, 0.157, 0.018, ink);
    for (let i = 0; i < 3; i++)
      ball(
        p,
        x + 0.081 * Math.cos(2 * i),
        y + 0.41,
        z + 0.078 * Math.sin(2 * i),
        0.063,
        0.057,
        0.061,
        linen,
      );
    ball(p, x + 0.196, y + 0.241, z, 0.111, 0.099, 0.051, color);
    if (!steam) return;
    const puff = free(ball(p, x, y + 0.532, z, 0.026, 0.131, 0.026, '!#ffe4b8'));
    animate((t) => {
      puff.position.x = x + 0.042 * Math.sin(x + 3.4 * t);
      puff.position.y = y + 0.646 + 0.067 * Math.sin(3.4 * t);
      puff.rotation.z = 0.337 * Math.cos(3.4 * t);
    });
  }
  cocoa(drink, 0.909, 1.326, 0.228, red, true);
  cocoa(drink, 1.484, 1.326, 0.228, green, false);
  lantern(drink, 2.273, 1.623, 0.102, 1.05);
  // Shelves are recessed slightly from the floor so the note remains visible.
  box(book, 0, 1.51, 0, 1.79, 3.026, 1.014, ink);
  for (const s of sides) box(book, 0.89 * s, 1.51, 0.084, 0.108, 3.14, 1.18, oak);
  const bindings = [red, '#237c76', '#bb6c45', '#466399', '#f5be5b', '#923d52'];
  for (let i = 0; i < 4; i++) {
    const y = 0.136 + 0.69 * i;
    box(book, 0, y, 0.371, 1.875, 0.084, 0.66, brass);
    for (let j = 0; j < 9; j++) {
      const h = 0.39 + ((j + i * 2) % 4) * 0.061;
      const x = (j - 4) * 0.184;
      box(book, x, y + h * 0.5 + 0.05, 0.361, 0.173, h, 0.483, bindings[(i * 5 + j) % 6]);
      box(book, x, y + h * 0.72 + 0.05, 0.608, 0.142, 0.035, 0.019, gold);
    }
  }
  box(book, 0, 3.1, 0.055, 2.034, 0.214, 1.293, honey);
  ribbon(book, 0, 3.024, 0.775, 1.293);
  lantern(book, 0, 3.503, 0.25);
  arcade.rotation.y = -0.146;
  box(arcade, 0, 1.347, 0, 1.703, 2.676, 1.284, '#1e3f61');
  box(arcade, 0, 2.01, 0.652, 1.569, 1.291, 0.089, iron);
  print(arcade, 0, 2.03, 0.706, 1.289, 1.128, 'arcade', 312, 280, (c) => joyPrint(c, 'arcade'));
  glow(arcade, 0, 1.899, 0.73, 2.178, '#51f3ff', 0.305);
  for (const s of sides) {
    box(arcade, s * 0.819, 1.526, 0.384, 0.136, 3.016, 0.834, red);
    box(arcade, s * 0.819, 1.526, 0.801, 0.056, 3.016, 0.029, lamp);
  }
  box(arcade, 0, 2.906, 0.29, 1.822, 0.404, 1.166, red);
  for (let i = -2; i <= 2; i++) ball(arcade, i * 0.33, 2.916, 0.886, 0.074, 0.069, 0.057, lamp);
  box(arcade, 0, 1.217, 0.689, 1.79, 0.189, 0.757, '#219d9d');
  cyl(arcade, -0.427, 1.429, 0.884, 0.041, 0.041, 0.265, iron);
  ball(arcade, -0.427, 1.562, 0.884, 0.098, 0.098, 0.098, red);
  for (const s of sides)
    cyl(arcade, 0.374 + s * 0.133, 1.35, 0.903, 0.089, 0.089, 0.066, s < 0 ? red : gold);
  box(arcade, 0, 0.689, 0.673, 0.435, 0.28, 0.071, iron);
  box(arcade, 0, 0.712, 0.718, 0.214, 0.047, 0.021, lamp);

  for (const [i, u] of [0.276, 0.724].entries()) {
    const table = visit('chair:' + i, X(u), Z(0.806));
    cyl(table, 0, 0.069, 0, 0.36, 0.545, 0.138, timber);
    cyl(table, 0, 0.553, 0, 0.127, 0.146, 0.978, oak);
    cyl(table, 0, 0.948, 0, 0.84, 0.786, 0.163, honey, 24);
    cyl(table, 0, 1.037, 0, 0.71, 0.727, 0.053, red, 24);
    cyl(table, 0, 1.071, 0, 0.666, 0.69, 0.017, linen, 24);
    cocoa(table, -0.255, 1.102, 0.125, green, true);
    cocoa(table, 0.29, 1.102, -0.128, red, false);
    for (const s of sides) {
      cyl(table, 1.167 * s, 0.11, 0, 0.209, 0.298, 0.22, timber);
      cyl(table, 1.167 * s, 0.333, 0, 0.104, 0.129, 0.426, oak);
      cyl(table, 1.167 * s, 0.517, 0, 0.344, 0.325, 0.134, brass);
      cyl(table, 1.167 * s, 0.638, 0, 0.31, 0.349, 0.129, green);
    }
  }
  fireplace(k);
}

function fireplace(k) {
  const { visit, X, box, ball, cyl, glow, lantern, swag, free, animate } = k;
  const hearth = visit('hearth', X(0.175), 0.255);
  hearth.rotation.y = 0.133;
  box(hearth, 0, 1.333, -0.28, 3.243, 2.667, 1.59, timber);
  box(hearth, 0, 3.713, -0.361, 2.026, 2.41, 1.248, '#9f523e');
  box(hearth, 0, 0.115, 0.51, 3.459, 0.23, 1.562, '#7a4741');
  box(hearth, 0, 1.132, 0.587, 2.288, 1.934, 0.13, ink);
  for (let i = 0; i < 6; i++)
    for (const s of sides) {
      const w = 0.515 + 0.094 * (i % 2);
      box(
        hearth,
        s * (1.615 - w * 0.5),
        0.434 + i * 0.374,
        0.537,
        w,
        0.352,
        0.777,
        i % 2 ? '#ad573d' : '#cb7451',
      );
    }
  for (let i = -2; i <= 2; i++)
    box(hearth, 0.413 * i, 2.314, 0.754, 0.395, 0.348, 0.337, '#c1623d');
  box(hearth, 0, 2.591, 0.254, 3.586, 0.234, 1.643, honey);
  swag(hearth, 0, 2.588, 1.13, 3.244, 0.414);
  for (const s of sides) {
    lantern(hearth, s * 1.367, 2.994, 0.513);
    const log = cyl(hearth, 0, 0.387, 0.94, 0.117, 0.135, 1.695, timber);
    log.rotation.z = Math.PI / 2 + s * 0.15;
    box(hearth, s * 0.824, 1.922, 1.191, 0.23, 0.615, 0.129, red).rotation.z = -0.221;
    box(hearth, s * 0.824 - 0.065, 2.193, 1.191, 0.32, 0.166, 0.14, linen);
    ball(hearth, s * 0.824 + 0.161, 1.635, 1.191, 0.188, 0.125, 0.088, red);
  }
  for (let i = 0; i < 15; i++) {
    const a = (i * tau) / 15;
    ball(
      hearth,
      0.573 * Math.cos(a),
      3.821 + 0.573 * Math.sin(a),
      0.486,
      0.192,
      0.19,
      0.146,
      i % 3 ? green : pine,
    );
    if (i % 3 === 1)
      ball(
        hearth,
        0.57 * Math.cos(a),
        3.822 + 0.574 * Math.sin(a),
        0.637,
        0.092,
        0.09,
        0.088,
        gold,
      );
  }
  k.ribbon(hearth, 0, 3.317, 0.749, 1.32);
  const bloom = free(glow(hearth, 0, 0.972, 1.194, 4.16, '#ff8630', 0.791));
  const tongues = [];
  for (let i = -2; i <= 2; i++) {
    const h = 1.155 - Math.abs(i) * 0.244;
    const flame = free(cyl(hearth, i * 0.281, 0.48 + h / 2, 0.965, 0.005, 0.284, h, fire, 7));
    tongues.push(flame);
    ball(hearth, i * 0.281, 0.545, 1.052, 0.24, 0.363, 0.172, lamp);
  }
  animate((t) => {
    bloom.scale.setScalar(4.46 + Math.sin(t * 5.46) * 0.24);
    tongues.forEach((flame, i) => {
      flame.rotation.z = Math.sin(5.87 * t + i) * 0.157;
      flame.scale.y =
        (1.155 - Math.abs(i - 2) * 0.244) * (1 + 0.132 * Math.sin(i * 2.57 + t * 8.4));
    });
  });
}
