import { festivalVenues } from './winter-map.js';

const snow = '#f4f8ff',
  oak = '#693032',
  brass = '#eeb05f',
  cream = '#ffe7c8',
  berry = '#a42e44',
  pine = '#125c5b',
  blue = '#263e68',
  lamp = '!#ffe794',
  gleam = '!#fff2c4';
const sides = [-1, 1];

// Keep the animated doors and the mole separate from the static geometry.
// Everything, including the lights and props, belongs to its pickable lot.
export function festivalSquare(kit, { plot, star, bow, windowPane, festoon }) {
  const { box, cyl, group, bar, ball, text, glow, dynamic } = kit;
  const lot = (id) => {
    const { x, y, w, d } = festivalVenues[id];
    return plot(id, x, y, w / 48, d / 48);
  };
  function ring(p, x, y, z, r, thickness, color, from = 0, to = Math.PI * 2) {
    const count = Math.ceil((to - from) * 4);
    const point = (i) => {
      const a = from + ((to - from) * i) / count;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    };
    for (let i = 0; i < count; i++) bar(p, point(i), point(i + 1), thickness, color);
  }
  function disc(g, x, y, z, r, color) {
    cyl(g, x, y, z, r, r, 0.068, color, 24).rotation.x = Math.PI / 2;
  }
  function beacon(g, x, y, z) {
    cyl(g, x, y, z, 0.155, 0.11, 0.38, lamp, 6);
    cyl(g, x, y + 0.26, z, 0.025, 0.225, 0.155, oak, 6);
    cyl(g, x, y - 0.225, z, 0.175, 0.07, 0.115, brass, 6);
    for (const s of sides)
      bar(g, [x + 0.095 * s, y - 0.19, z + 0.06], [x + 0.144 * s, y + 0.19, z + 0.06], 0.016, oak);
    glow(g, x, y, z + 0.11, 1.7, '#ffc44e', 0.9);
  }
  function hall() {
    const g = lot('journey');
    // A lapis and copper planetarium above a snow-covered marquee.
    box(g, 0, 1.54, -1.7, 6.25, 3.08, 3.4, '#b95f43');
    box(g, 0, 0.3, -1.7, 6.41, 0.55, 3.52, oak);
    box(g, 0, 0.594, -1.7, 6.48, 0.128, 3.55, cream);
    box(g, 0, 3.01, -1.7, 6.64, 0.41, 3.79, pine);
    box(g, 0, 2.86, -1.7, 6.68, 0.1, 3.82, brass);
    box(g, 0, 3.29, -1.7, 6.83, 0.19, 3.87, snow);
    for (const s of sides) {
      for (const z of [-0.06, -3.38]) {
        box(g, s * 3.035, 1.8, z, 0.18, 2.38, 0.15, cream);
        box(g, s * 3.035, 0.82, z, 0.29, 0.5, 0.29, brass);
      }
      const side = group(null, s * 3.11, 0, -1.7, g);
      side.rotation.y = (s * Math.PI) / 2;
      for (const u of [-0.7, 0.7]) windowPane(side, u, 1.52, 0, 0.72, 1.08);
      windowPane(g, s * 2.45, 1.52, 0, 0.71, 1.11);
      festoon(g, [s * 3, 2.82, 0.28], [s * 1.53, 2.85, 0.28], 0.2, 6, true);
      bow(g, s * 2.35, 2.62, 0.39, 0.18);
    }
    const dome = group(null, 0, 3.4, -1.57, g);
    cyl(dome, 0, 0.08, 0, 1.9, 1.96, 0.22, brass, 20);
    cyl(dome, 0, 0.37, 0, 1.8, 1.88, 0.46, blue, 20);
    for (let j = 0; j < 20; j++) {
      const a = (j * Math.PI) / 10;
      const g = group(null, Math.sin(a) * 1.833, 0.37, Math.cos(a) * 1.833, dome);
      g.rotation.y = a;
      box(g, 0, 0, 0, 0.27, 0.27, 0.06, j % 2 ? lamp : brass).rotation.z = Math.PI / 4;
    }
    cyl(dome, 0, 0.65, 0, 1.91, 1.91, 0.12, snow, 20);
    ball(dome, 0, 0.57, 0, 1.86, 1.76, 1.86, blue);
    for (let i = 0; i < 10; i++) {
      const rib = group(null, 0, 0.57, 0, dome);
      rib.rotation.y = (Math.PI * i) / 5;
      ring(rib, 0, 0, 0, 1.834, 0.048, brass, 0, Math.PI / 2);
    }
    cyl(dome, 0, 2.23, 0, 0.31, 0.57, 0.27, snow, 12);
    cyl(dome, 0, 2.54, 0, 0.15, 0.2, 0.38, brass);
    star(dome, 0, 3.07, 0, 0.57);

    // Brass arch, inset radiant doorway and sliding leaves.
    box(g, 0, 0.054, 0.25, 3.44, 0.1, 1.22, '#b4654a');
    box(g, 0, 0.143, 0.195, 3.1, 0.115, 0.91, brass);
    box(g, 0, 0.215, 0.105, 2.75, 0.065, 0.71, berry);
    for (const [r, z, color] of [
      [1.75, 0.13, oak],
      [1.634, 0.19, brass],
      [1.54, 0.24, blue],
      [1.195, 0.29, cream],
      [1.105, 0.33, lamp],
    ]) {
      disc(g, 0, 2.095, z, r, color);
      box(g, 0, 1.12, z, 2 * r, 1.97, 0.07, color);
    }
    for (let i = 0; i <= 12; i++) {
      const a = (Math.PI * i) / 12;
      ball(g, Math.cos(a) * 1.382, 2.095 + Math.sin(a) * 1.382, 0.37, 0.066, 0.066, 0.06, gleam);
    }
    for (const s of sides) {
      box(g, s * 1.412, 1.174, 0.335, 0.349, 1.98, 0.29, pine);
      for (const y of [0.41, 1.98]) box(g, s * 1.412, y, 0.36, 0.475, 0.205, 0.39, brass);
      beacon(g, s * 1.41, 1.369, 0.677);
      box(g, 1.74 * s, 0.14, 0.27, 0.42, 0.29, 0.65, oak);
      for (let i = 0; i < 3; i++) {
        const r = 0.46 - i * 0.099;
        cyl(g, 1.74 * s, 0.57 + i * 0.345, 0.382, 0.027, r, 0.77, pine, 7);
        cyl(g, 1.74 * s, 0.69 + i * 0.345, 0.382, 0.027, r * 0.76, 0.594, snow, 7);
      }
    }
    const leaves = sides.map((s) => {
      const leaf = dynamic(group(null, s * 0.54, 1.146, 0.42, g));
      box(leaf, 0, 0, 0, 1.076, 1.821, 0.098, '#852e45');
      box(leaf, 0, 0.24, 0.066, 0.688, 0.92, 0.04, brass);
      box(leaf, 0, 0.24, 0.097, 0.593, 0.815, 0.031, blue);
      box(leaf, 0, 0.24, 0.113, 0.31, 0.31, 0.03, lamp).rotation.z = Math.PI / 4;
      ball(leaf, -s * 0.34, -0.33, 0.114, 0.062, 0.062, 0.064, brass);
      return leaf;
    });
    box(g, 0, 2.048, 0.485, 2.824, 0.194, 0.24, brass);
    for (let i = -4; i <= 4; i++) {
      const node = group(null, 0, 2.106, 0.4, g);
      node.rotation.z = i * 0.333;
      box(node, 0, 0.536, 0, 0.034, 1.049, 0.045, brass);
    }
    const light = dynamic(glow(g, 0, 1.55, 0.704, 4.6, '#ffcf75', 0.55));
    box(g, 0, 2.814, 0.585, 3.29, 0.674, 0.175, brass);
    box(g, 0, 2.814, 0.701, 3.156, 0.542, 0.075, blue);
    for (const s of sides) disc(g, 1.49 * s, 2.807, 0.779, 0.05, lamp);
    text(g, 0, 2.821, 0.772, 2.742, 0.509, '약속의 여정', '#ffe7ab');
    return (open) => {
      leaves.forEach((leaf, i) => (leaf.position.x = sides[i] * (open ? 1.19 : 0.54)));
      light.visible = open;
    };
  }
  function stall(id, color) {
    const g = lot(id);
    box(g, 0, 0.124, -0.73, 3.54, 0.25, 1.7, oak);
    box(g, 0, 0.549, -0.784, 3.368, 0.648, 1.538, color);
    box(g, 0, 0.87, -0.744, 3.584, 0.097, 1.774, brass);
    box(g, 0, 0.962, -0.704, 3.439, 0.097, 1.61, '#c6865c');
    box(g, 0, 1.23, -1.47, 3.352, 2.312, 0.135, oak);
    box(g, 0, 1.72, -1.361, 3.015, 1.469, 0.092, blue);
    for (const s of sides) {
      box(g, 1.611 * s, 1.75, -0.35, 0.164, 1.629, 0.164, oak);
      box(g, 1.611 * s, 1.138, -0.35, 0.226, 0.298, 0.226, cream);
      beacon(g, 1.611 * s, 1.997, -0.226);
      disc(g, 1.337 * s, 0.536, 0.045, 0.126, brass);
      disc(g, 1.337 * s, 0.536, 0.086, 0.075, lamp);
    }
    for (let j = -5; j <= 5; j++) {
      box(g, j * 0.34, 2.609, -0.713, 0.34, 0.177, 1.997, j % 2 ? cream : color).rotation.x = 0.26;
      box(g, j * 0.34, 2.366, 0.249, 0.34, 0.29, 0.113, j % 2 ? cream : color);
      ball(g, j * 0.34, 2.22, 0.249, 0.171, 0.109, 0.085, j % 2 ? cream : color);
      ball(g, j * 0.34, 2.423, 0.306, 0.237, 0.106, 0.174, snow);
      ball(g, j * 0.31, 2.131, 0.356, 0.043, 0.044, 0.044, lamp);
    }
    box(g, 0, 2.72, -0.778, 3.851, 0.147, 1.944, snow).rotation.x = 0.26;
    if (id !== 'ski') text(g, 0, 0.537, 0.082, 2.264, 0.451, festivalVenues[id].title, '#fff3d2');
    return g;
  }
  function ski() {
    const g = stall('ski', '#126778');
    // Paired alpine skis and bindings on a rack in front of a mountain scene.
    for (const s of sides) {
      cyl(g, s * 0.8, 1.625, -1.185, 0.012, 0.78, 1.25, '#567b97', 4).scale.z = 0.13;
      cyl(g, s * 0.8, 1.996, -1.185, 0.012, 0.322, 0.525, snow, 4).scale.z = 0.068;
      const pair = group(null, s * 0.488, 0.167, 0.377, g);
      pair.rotation.z = -s * 0.334;
      for (const j of sides) {
        const u = j * 0.149;
        box(pair, u, 1.3, 0, 0.25, 2.505, 0.105, j === 1 ? berry : '#207d91');
        ball(pair, u, 2.53, 0, 0.125, 0.202, 0.062, j === 1 ? berry : '#207d91');
        for (const y of [2.11, 2.29, 0.316])
          box(pair, u, y, 0.065, 0.247, 0.086, 0.042, cream).rotation.z = s * 0.23;
        box(pair, u, 1.1, 0.07, 0.187, 0.695, 0.077, blue);
        for (const y of [0.86, 1.345]) box(pair, u, y, 0.13, 0.2, 0.17, 0.08, cream);
      }
      bar(g, [s * 1.08, 0.24, 0.386], [s * 0.34, 2.623, 0.409], 0.025, brass);
      bar(g, [s * 0.461, 2.353, 0.409], [s * 0.34, 2.623, 0.409], 0.056, oak);
      cyl(g, s * 1.01, 0.467, 0.39, 0.123, 0.123, 0.063, brass);
    }
    box(g, 0, 0.14, 0.485, 3.259, 0.245, 0.204, oak);
    for (const s of sides) box(g, s * 0.844, 0.678, 0.64, 1.127, 0.144, 0.13, brass);
    // The title is above the skis rather than hidden behind the bindings.
    box(g, 0, 2.948, -0.096, 2.65, 0.58, 0.165, pine);
    text(g, 0, 2.948, 0.007, 2.51, 0.443, '눈길 스키', '#fff9d1');
    for (const s of sides) {
      box(g, s * 1.925, 1.932, -0.6, 0.035, 3.813, 0.036, oak);
      box(g, s * 2.219, 3.467, -0.6, 0.583, 0.508, 0.057, s < 0 ? berry : '#1f59a7');
      box(g, s * 2.219, 3.47, -0.559, 0.194, 0.194, 0.024, snow).rotation.z = Math.PI / 4;
    }
  }
  function bowling() {
    const g = stall('bowling', '#634082');
    for (const [x, z] of [
      [-0.453, -0.89],
      [0.233, -0.89],
      [0.913, -0.89],
      [0.557, -0.44],
      [-0.11, -0.44],
      [0.26, -0.016],
    ]) {
      cyl(g, x, 1.351, z, 0.093, 0.172, 0.432, snow);
      ball(g, x, 1.205, z, 0.191, 0.235, 0.193, snow);
      ball(g, x, 1.74, z, 0.132, 0.164, 0.127, snow);
      cyl(g, x, 1.578, z, 0.109, 0.109, 0.148, berry);
      cyl(g, x, 1.578, z, 0.112, 0.112, 0.026, snow);
    }
    const x = -0.943,
      z = -0.383;
    ball(g, x, 1.534, z, 0.539, 0.539, 0.539, '#284377');
    for (const [u, v] of [
      [-0.009, 0.241],
      [0.164, 0.175],
      [0.115, 0.007],
    ])
      ball(
        g,
        x + u,
        1.532 + v,
        z + Math.sqrt(0.531 ** 2 - u * u - v * v),
        0.064,
        0.064,
        0.047,
        '#0c1926',
      );
    for (const s of sides) {
      for (const n of [0, 1])
        box(
          g,
          s * (1.133 - n * 0.198),
          2.87 + n * 0.14,
          -0.164,
          0.589,
          0.196,
          0.132,
          brass,
        ).rotation.z = 0.15 * s;
    }
    disc(g, 0, 3.071, -0.307, 0.714, brass);
    disc(g, 0, 3.071, -0.266, 0.63, blue);
    star(g, 0, 3.071, -0.124, 0.468);
  }
  function mallet() {
    const g = stall('reaction', berry);
    for (const u of [-0.97, 0, 0.97]) {
      cyl(g, u, 1.042, -0.55, 0.417, 0.459, 0.085, brass);
      cyl(g, u, 1.092, -0.55, 0.366, 0.366, 0.05, '#201b30');
    }
    const mole = dynamic(group(null, 0, 1.26, -0.55, g));
    ball(mole, 0, 0.253, 0, 0.398, 0.366, 0.399, '#ae6946');
    ball(mole, 0, 0.145, 0.295, 0.267, 0.145, 0.11, '#ffe2a5');
    ball(mole, 0, 0.224, 0.411, 0.114, 0.079, 0.048, '#5a3345');
    for (const s of sides) {
      ball(mole, s * 0.15, 0.352, 0.365, 0.042, 0.062, 0.039, '#281e30');
      ball(mole, s * 0.275, 0.066, 0.354, 0.11, 0.091, 0.096, cream);
    }
    cyl(mole, 0, 0.513, 0, 0.263, 0.371, 0.255, '#d12a3e');
    cyl(mole, 0, 0.418, 0, 0.375, 0.39, 0.1, snow);
    ball(mole, 0, 0.713, 0, 0.117, 0.117, 0.116, snow);
    const hammer = group(null, 0.73, 2.984, -0.145, g);
    hammer.rotation.z = 0.61;
    cyl(hammer, 0, 0.107, 0, 0.094, 0.114, 1.029, oak);
    cyl(hammer, 0, 0.476, 0, 0.312, 0.312, 0.897, berry, 12).rotation.x = Math.PI / 2;
    for (const s of sides)
      cyl(hammer, 0, 0.476, s * 0.395, 0.334, 0.334, 0.176, brass).rotation.x = Math.PI / 2;
    disc(hammer, 0, 0.476, 0.489, 0.217, gleam);
    for (const s of sides) festoon(g, [s * 1.43, 1.911, -1.217], [s * 0.53, 1.588, -1.24], 0.09, 4);
    return (t) => {
      const beat = Math.sin(t * 1.905);
      mole.position.y = 1.233 + Math.max(-0.51, Math.min(0.015, beat * 0.82 + 0.28));
    };
  }
  const setDoors = hall();
  ski();
  bowling();
  const hop = mallet();
  return (t, frame) => {
    setDoors(frame.journeyOpen);
    hop(t);
  };
}
