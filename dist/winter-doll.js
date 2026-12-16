import { isAnimal, isPerson } from './character-styles.js';
// Shared articulated miniature for the town and fitting room. A rig contains
// joint transforms only. All guests share the same small set of GPU batches.
import * as T from './assets/three.module.js';
import { normalizeLook, EMOTIONS } from './avatar.js';
const cream = '#ffefd3',
  milk = '#fff6ea',
  gold = '#f4b657',
  cocoa = '#532c36',
  sole = '#412635',
  dark = '#281928',
  rose = '#f18a83',
  holly = '#287555',
  berry = '#c6354a',
  navy = '#334369';
const pi = Math.PI,
  tau = pi * 2;
const tint = (a, b, x) => '#' + new T.Color(a).lerp(new T.Color(b), x).getHexString();
const deep = (a, x = 0.26) => '#' + new T.Color(a).multiplyScalar(1 - x).getHexString();
function joint(parent, x = 0, y = 0, z = 0) {
  const j = new T.Group();
  j.position.set(x, y, z);
  if (parent) parent.add(j);
  return j;
}
function piece(parent, shape, color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
  const obj = new T.Object3D();
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz, 'YXZ');
  obj.scale.set(w, h, d);
  obj.userData = { shape, color: new T.Color(color) };
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
  parent.add(obj);
  return obj;
}
const ell = (j, ...a) => piece(j, 'puff', ...a);
const dot = (j, ...a) => piece(j, 'bead', ...a);
const box = (j, c, x, y, z, w, h, d, ...angles) =>
  piece(j, 'shell', c, x, y, z, w / 2, h / 2, d / 2, ...angles);
const band = (j, c, y, r, h, d, z = 0) => piece(j, 'ring', c, 0, y, z, r, h, d, 0, pi / 2);
function stick(j, c, x, y, z, u, v, w, r) {
  const a = new T.Vector3(u - x, v - y, w - z);
  const e = dot(j, c, (x + u) / 2, (y + v) / 2, (z + w) / 2, r, a.length() / 2 + r * 0.6, r);
  e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.normalize());
  e.updateMatrix();
  return e;
}
function bow(j, x, y, z, color, sz = 1) {
  const b = joint(j, x, y, z);
  b.scale.setScalar(sz);
  for (const s of [-1, 1]) {
    dot(b, color, 0.085 * s, 0.012, 0, 0.094, 0.074, 0.042, s * 0.17);
    dot(b, deep(color), 0.055 * s, -0.067, -0.014, 0.032, 0.074, 0.02, 0.5 * s);
  }
  dot(b, gold, 0, 0, 0.035, 0.046, 0.049, 0.038);
}
function berries(j, x, y, z, sz = 1) {
  const b = joint(j, x, y, z);
  b.scale.setScalar(sz);
  for (const s of [-1, 1]) {
    dot(b, holly, 0.045 * s, 0.047, 0, 0.04, 0.085, 0.024, -0.97 * s);
    dot(b, berry, 0.035 * s, 0, 0.029, 0.039, 0.039, 0.031);
  }
  dot(b, '#e14941', 0, -0.045, 0.042, 0.04, 0.04, 0.034);
}
function drawRim(pivot, rim, p) {
  if (p.frames === 'square') {
    for (const j of [-1, 1]) {
      box(pivot, rim, 0, 0.107 * j, 0, 0.29, 0.027, 0.028);
      box(pivot, rim, 0.14 * j, 0, 0, 0.028, 0.22, 0.028);
    }
  } else
    piece(
      pivot,
      'ring',
      rim,
      0,
      0,
      0,
      0.142,
      p.frames === 'wire' ? 0.11 : 0.133,
      p.frames === 'wire' ? 0.08 : 0.115,
    );
}
// Rounded enamel shell with selectable illuminated face plates.
function robotFace(head, p) {
  const eyes = [],
    smiles = [],
    ears = [],
    shell = p.fur,
    lamp = p.hair;
  const panel = (j, c, x, y, z, w, h, d) => piece(j, 'shell', c, x, y, z, w, h, d);
  const ink = '#24314b';
  const rim = p.frames === 'wire' ? gold : '#bc7961';
  panel(head, shell, 0, 0, 0, 0.569, 0.443, 0.429);
  panel(head, deep(shell, 0.42), 0, -0.018, 0.196, 0.527, 0.356, 0.267);
  panel(head, ink, 0, -0.019, 0.234, 0.493, 0.329, 0.253);
  panel(head, '#101f32', 0, -0.022, 0.271, 0.461, 0.291, 0.226);
  panel(head, deep(shell, 0.31), 0, -0.015, -0.395, 0.339, 0.212, 0.051);
  for (let i = -1; i <= 1; i++) panel(head, ink, 0, 0.072 * i, -0.445, 0.154, 0.016, 0.014);
  for (const s of [-1, 1]) {
    ell(head, ink, s * 0.57, 0, -0.025, 0.102, 0.183, 0.168);
    ell(head, p.trim, s * 0.613, 0.002, -0.025, 0.093, 0.146, 0.127);
    ell(head, lamp, s * 0.682, 0.002, -0.025, 0.033, 0.069, 0.067);
    dot(head, rose, 0.298 * s, -0.121, 0.498, 0.062, 0.016, 0.011);
    const socket = joint(head, s * 0.195, 0.016, 0.495);
    if (p.eyes === 'round') socket.scale.set(1.28, 0.91, 1);
    if (p.eyes === 'gentle') socket.scale.set(0.95, 0.72, 0.96);
    eyes.push(socket);
    if (p.marking === 'patch') {
      for (const side of [-1, 1])
        dot(socket, lamp, side * 0.031, 0, 0, 0.045, 0.073, 0.015, -side * 0.65);
    } else if (p.marking === 'speckles') {
      for (let i = 0; i < 4; i++)
        dot(socket, lamp, 0, 0, 0, 0.021, i % 2 ? 0.064 : 0.095, 0.012, (i * pi) / 4);
    } else if (p.marking === 'blaze') {
      for (const side of [-1, 1]) stick(socket, lamp, 0, 0.022, 0, side * 0.068, -0.032, 0, 0.018);
    } else panel(socket, lamp, 0, 0, 0, 0.034, 0.079, 0.015);
    const happy = joint(head, s * 0.195, 0.017, 0.496);
    for (const side of [-1, 1]) stick(happy, lamp, side * 0.061, -0.032, 0, 0, 0.03, 0, 0.017);
    smiles.push(happy);
    if (p.frames !== 'none') {
      drawRim(joint(head, 0.195 * s, 0.002, 0.528), rim, p);
      stick(head, rim, 0.337 * s, 0.004, 0.511, 0.564 * s, 0.019, 0, 0.014);
    }
  }
  if (p.frames !== 'none') stick(head, rim, -0.06, 0, 0.531, 0.06, 0, 0.531, 0.014);
  const lip = joint(head, 0, -0.109, 0.5);
  for (const s of [-1, 1]) stick(lip, lamp, 0, -0.037, 0, 0.061 * s, 0.003, 0, 0.011);
  const surprise = joint(head, 0, -0.118, 0.498);
  piece(surprise, 'ring', lamp, 0, 0, 0, 0.038, 0.056, 0.115);
  if (p.hat === 'none' || p.hat === 'earmuffs') {
    const antenna = joint(head, 0.184, 0.371, -0.04);
    antenna.rotation.z = -0.33;
    ell(antenna, ink, 0, 0.056, 0, 0.092, 0.068, 0.09);
    stick(antenna, p.trim, 0, 0.068, 0, 0, 0.224, 0, 0.033);
    ell(antenna, ink, 0, 0.258, 0, 0.091, 0.08, 0.091);
    ell(antenna, lamp, 0, 0.28, 0.01, 0.089, 0.082, 0.093);
  }
  return { eyes, smiles, ears, lip, surprise };
}
function buildFace(head, p) {
  if (p.species === 'robot') return robotFace(head, p);
  const girl = p.species === 'girl';
  const human = isPerson(p.species),
    cat = p.species === 'cat',
    rabbit = p.species === 'rabbit',
    dog = p.species === 'dog';
  const skin = human ? p.skin : p.fur,
    pale = tint(skin, cream, 0.72),
    hair = p.hair;
  const eyes = [],
    smiles = [],
    ears = [];
  const size = human ? 0.563 : 0.58;
  // Chubby cheeks and a short chin. Eye highlights are separate inlaid beads.
  const skull = piece(head, 'head', skin, 0, 0, 0, size, 0.499, 0.5);
  const muzzle = human ? 0 : cat ? -0.006 : rabbit ? 0.043 : 0.084;
  if (cat) {
    skull.userData.coatPattern = { plain: 1, blaze: 2, patch: 3, speckles: 4 }[p.marking] || 1;
    piece(head, 'ear', '#ce747e', 0, -0.096, 0.497, 0.046, 0.047, 0.024, pi);
    dot(head, '#ffd2be', -0.01, -0.082, 0.519, 0.011, 0.006, 0.003);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const u = i - 1;
        stick(
          head,
          deep(skin, 0.73),
          s * 0.26,
          -0.154 - 0.028 * u,
          0.431,
          s * 0.585,
          -0.134 - 0.094 * u,
          0.302,
          0.007,
        );
      }
  } else if (!human) {
    const a = p.marking;
    if (a === 'blaze') ell(head, pale, 0, 0.106, 0.467, 0.105, 0.275, 0.046);
    if (a === 'patch')
      ell(head, deep(skin, 0.47), -0.229, 0.012, 0.421, 0.154, 0.18, 0.055, 0.29, -0.01, -0.39);
    if (a === 'speckles')
      for (const [x, y] of [
        [-0.13, 0.24],
        [0.08, 0.297],
        [0.16, 0.209],
      ]) {
        dot(
          head,
          deep(skin, 0.52),
          x,
          y,
          Math.sqrt(0.25 - x * x * 0.73 - y * y) + 0.014,
          0.044,
          0.048,
          0.026,
        );
      }

    for (const s of [-1, 1])
      ell(head, pale, s * 0.074, -0.153, 0.465, 0.122, 0.107, muzzle + 0.018);
    dot(
      head,
      rabbit ? '#ae6160' : dark,
      0,
      -0.099,
      0.49 + muzzle,
      rabbit ? 0.048 : 0.062,
      0.04,
      0.036,
    );
  } else {
    for (const s of [-1, 1]) {
      ell(head, skin, s * 0.548, -0.056, -0.003, 0.1, 0.118, 0.084);
      dot(head, tint(skin, rose, 0.53), s * 0.572, -0.051, 0.065, 0.049, 0.068, 0.018);
    }
    dot(head, tint(skin, '#ce7544', 0.29), 0, -0.096, 0.494, 0.039, 0.031, 0.026);
  }
  for (const s of [-1, 1]) {
    const x = 0.212 * s;
    const socket = joint(head, x, -0.021, 0.476);
    socket.rotation.y = s * 0.315;
    if (p.eyes === 'round') socket.scale.set(1.33, 0.9, 1);
    if (p.eyes === 'gentle') {
      socket.scale.set(0.97, 0.73, 0.96);
      socket.rotation.z = s * 0.18;
    }
    eyes.push(socket);
    ell(socket, dark, 0, 0, 0, girl ? 0.058 : 0.052, girl ? 0.091 : 0.084, 0.031);
    dot(socket, '#814731', 0, -0.037, 0.021, 0.034, 0.033, 0.008);
    dot(socket, '#fffaf5', -0.013, 0.031, 0.031, 0.017, 0.02, 0.008);
    dot(socket, cream, 0.016, -0.044, 0.03, 0.007, 0.008, 0.004);
    const happy = joint(head, x, -0.007, 0.484);
    happy.rotation.y = s * 0.31;
    for (const side of [-1, 1]) stick(happy, dark, side * 0.05, -0.018, 0, 0, 0.013, 0.004, 0.015);
    smiles.push(happy);
    if (girl) stick(socket, dark, s * 0.033, 0.043, 0.012, s * 0.074, 0.077, 0.014, 0.011);
    if (human && p.eyes !== 'gentle')
      dot(head, deep(hair), s * 0.218, 0.117, 0.461, 0.064, 0.015, 0.017, s * 0.1, -0.3, s * 0.32);
    if (!cat)
      ell(
        head,
        tint(skin, rose, 0.66),
        s * 0.329,
        -0.121,
        0.402,
        0.079,
        0.037,
        0.018,
        s * 0.1,
        0.18,
        s * 0.55,
      );
  }
  const lip = joint(head, 0, -0.153, 0.489 + muzzle);
  if (cat) {
    stick(lip, cocoa, 0, 0.037, 0.021, 0, 0.006, 0.003, 0.008);
    for (const s of [-1, 1]) {
      let x = 0,
        y = 0.007,
        z = 0.003;
      for (let i = 1; i <= 5; i++) {
        const dx = 0.016 * i,
          dy = 0.007 - 0.023 * Math.sin((Math.PI * i) / 5),
          dz = 0.003 - (i < 5 ? 0.006 : 0);
        stick(lip, cocoa, x * s, y, z, dx * s, dy, dz, 0.009);
        x = dx;
        y = dy;
        z = dz;
      }
    }
  } else for (const s of [-1, 1]) stick(lip, cocoa, 0, -0.024, 0, s * 0.054, 0, 0, 0.012);
  const surprise = joint(head, 0, -0.185, 0.49 + muzzle);
  dot(surprise, cocoa, 0, 0, 0, 0.047, 0.06, 0.021);
  dot(surprise, rose, 0, -0.029, 0.017, 0.032, 0.02, 0.006);
  if (p.frames !== 'none') {
    const rim = p.frames === 'wire' ? '#b78743' : cocoa;
    for (const s of [-1, 1]) {
      const pivot = joint(head, 0.207 * s, -0.012, 0.526);
      pivot.rotation.y = s * 0.235;
      drawRim(pivot, rim, p);
      stick(head, rim, s * 0.345, 0, 0.491, s * 0.565, 0.015, 0.013, 0.013);
    }
    stick(head, rim, -0.074, -0.004, 0.56, 0.074, -0.004, 0.56, 0.013);
  }
  if (human) {
    const bob = p.hairStyle === 'bob',
      curls = p.hairStyle === 'curl',
      braid = p.hairStyle === 'braid',
      pony = girl && p.hairStyle === 'tuft';
    const covered = ['santa', 'beanie', 'beret'].includes(p.hat);
    ell(head, hair, 0, bob ? -0.025 : 0.039, -0.124, 0.6, bob ? 0.59 : 0.517, 0.466);
    ell(head, hair, 0, 0.196, -0.029, 0.591, covered ? 0.342 : 0.403, 0.53);
    if (pony) {
      ell(head, hair, 0, 0.123, -0.516, 0.173, 0.185, 0.181);
      ell(head, hair, 0, -0.121, -0.648, 0.222, 0.343, 0.174, 0.13, -0.162);
      ell(head, hair, -0.057, -0.392, -0.635, 0.161, 0.178, 0.102, 0.3);
      bow(head, 0, 0.158, -0.698, p.trim, 1.28);
    }
    if (girl && curls) ell(head, hair, 0, -0.136, -0.279, 0.554, 0.58, 0.295);
    if (girl && !covered) bow(head, -0.422, 0.226, 0.336, p.trim, 0.59);
    for (const s of [-1, 1]) {
      ell(
        head,
        hair,
        s * 0.492,
        bob ? -0.052 : 0.072,
        0.144,
        0.109,
        bob ? 0.392 : 0.217,
        0.207,
        s * 0.07,
        0.06,
        s * 0.14,
      );
      if (girl && curls)
        for (let i = 0; i < 4; i++)
          ell(
            head,
            hair,
            s * (0.498 + 0.031 * Math.cos(i * 3.1)),
            -0.095 - i * 0.152,
            -0.022,
            0.123,
            0.181,
            0.195,
            s * 0.26,
          );
      if (braid) {
        for (let i = 0; i < 4; i++)
          ell(
            head,
            hair,
            s * (0.506 + i * 0.026),
            -0.169 - 0.138 * i,
            girl ? 0.001 : -0.099,
            0.122 - i * 0.012,
            0.127,
            0.109,
            s * (i % 2 ? 0.31 : -0.31),
          );
        bow(head, s * 0.59, -0.555, girl ? 0.12 : 0.008, p.trim, girl ? 0.77 : 0.62);
      }
    }
    if (p.hairStyle === 'sweep') {
      for (let i = -2; i <= 2; i++) {
        ell(
          head,
          hair,
          i * 0.155,
          0.344 + 0.047 * i,
          0.355 - 0.024 * i * i,
          0.175,
          0.126,
          0.131,
          0.64,
          -0.2,
          i * 0.18,
        );
      }
    } else if (p.hairStyle === 'crop') {
      for (let j = -3; j <= 3; j++)
        ell(
          head,
          hair,
          j * 0.136,
          0.34 - 0.006 * j * j,
          0.328 - 0.021 * j * j,
          0.128,
          0.123,
          0.104,
          -0.23,
          -0.23,
          j * 0.18,
        );
    } else
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.188;
        ell(
          head,
          i === -1 ? tint(hair, '#805643', 0.09) : hair,
          x,
          (girl ? 0.295 : 0.323) - 0.021 * Math.abs(i),
          0.388 - 0.031 * i * i,
          curls ? 0.152 : 0.126,
          curls ? 0.171 : 0.167,
          0.089,
          curls ? 0 : girl ? (i < 0 ? -0.45 : 0.413) : i < 2 ? -0.6 : 0.61,
          -0.53,
          i * 0.29,
        );
      }
    if (curls)
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          ell(head, hair, s * (0.49 - 0.094 * i), 0.179 + i * 0.112, 0.301, 0.126, 0.121, 0.129);
    if (p.hairStyle === 'tuft' && !pony && !covered)
      ell(head, hair, 0.053, 0.519, 0.191, 0.099, 0.2, 0.092, -0.91);
  } else {
    for (const s of [-1, 1]) {
      const ear = joint(
        head,
        s * (rabbit ? 0.318 : dog ? 0.478 : 0.443),
        dog ? 0.196 : rabbit ? 0.328 : 0.341,
        -0.046,
      );
      ears.push(ear);
      if (rabbit) {
        ell(ear, skin, 0, 0.339, 0, 0.129, 0.387, 0.108);
        ell(ear, '#e59690', 0, 0.373, 0.071, 0.074, 0.279, 0.043);
      } else if (dog) {
        ell(ear, deep(skin, 0.52), s * 0.074, -0.17, 0.062, 0.143, 0.343, 0.172);
        ell(ear, deep(skin, 0.44), s * 0.073, -0.358, 0.061, 0.153, 0.168, 0.169);
      } else if (cat) {
        piece(ear, 'ear', skin, 0, 0.102, 0, 0.203, 0.482, 0.151);
        piece(ear, 'ear', '#ed9b9b', 0, 0.115, 0.058, 0.124, 0.329, 0.092);
      }
    }
  }
  return { eyes, smiles, lip, surprise, ears };
}

function buildHat(h, p) {
  const human = isPerson(p.species),
    rabbit = p.species === 'rabbit';
  const robot = p.species === 'robot';
  const hat = joint(h, 0, human ? 0.309 : robot ? 0.372 : 0.278, 0);
  const w = human ? 0.625 : robot ? 0.614 : 0.565;
  if (rabbit && p.hat === 'santa') hat.scale.x = 0.89;
  if (robot) hat.scale.z = 1.055;
  const red = '#cd293d';
  if (p.hat === 'santa' || p.hat === 'beanie') {
    const santa = p.hat === 'santa',
      color = santa ? red : deep(p.color, 0.12),
      edge = santa ? milk : p.trim;
    if (santa) {
      piece(hat, 'cap', color, 0, 0.043, 0, w, 1, w * 0.894);

      ell(hat, milk, 0.554, 0.234, -0.046, 0.136, 0.141, 0.129);
      for (let k = 0; k < 7; k++)
        dot(
          hat,
          cream,
          0.546 + 0.093 * Math.cos(k * 0.91),
          0.243 + 0.093 * Math.sin(k * 0.91),
          0.021,
          0.051,
          0.05,
          0.043,
        );
    } else {
      ell(hat, color, 0, 0.107, -0.016, w * 0.931, 0.363, w * 0.84);
      ell(hat, edge, 0, 0.487, -0.019, 0.144, 0.14, 0.135);
      for (let i = 0; i < 11; i++) {
        const a = (i / 10 - 0.5) * 2.36;
        dot(
          hat,
          edge,
          Math.sin(a) * w * 0.79,
          0.215,
          Math.cos(a) * w * 0.699,
          0.027,
          0.037,
          0.024,
          0.6,
        );
      }
    }
    ell(hat, edge, 0, 0.055, 0, w, 0.13, w * 0.901);
    band(hat, edge, 0.039, w * 0.911, w * 0.82, 0.67);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * tau;
      dot(
        hat,
        edge,
        Math.sin(a) * w * 0.9,
        0.052,
        Math.cos(a) * w * 0.805,
        santa ? 0.099 : 0.053,
        0.086,
        santa ? 0.096 : 0.054,
      );
    }
    if (santa) berries(hat, -0.29, 0.039, w * 0.75, 0.84);
  } else if (p.hat === 'beret') {
    hat.rotation.z = -0.155;
    ell(hat, p.color, 0.043, 0.097, 0, w * 1.04, 0.223, w * 0.936);
    ell(hat, deep(p.color), 0, 0.009, 0, w, 0.11, w * 0.899);
    dot(hat, p.trim, 0.053, 0.314, 0, 0.062, 0.037, 0.065);
    bow(hat, 0.297, 0.067, w * 0.772, p.trim, 0.81);
  } else if (p.hat === 'earmuffs') {
    piece(h, 'ring', deep(p.trim), 0, 0.116, 0.029, 0.588, 0.451, 0.379);
    for (const s of [-1, 1]) {
      ell(h, p.color, 0.583 * s, -0.039, 0.064, 0.135, 0.188, 0.187);
      dot(h, p.trim, 0.672 * s, -0.039, 0.064, 0.071, 0.124, 0.124);
    }
  } else if (p.hat === 'antlers' || p.hat === 'headband') {
    piece(
      h,
      'ring',
      p.hat === 'headband' ? p.color : '#88402d',
      0,
      0.082,
      0.044,
      0.554,
      0.513,
      0.297,
    );
    if (p.hat === 'headband')
      bow(h, rabbit || p.species === 'cat' ? 0 : 0.278, 0.455, 0.328, p.trim, 1.42);
    else
      for (const s of [-1, 1]) {
        const k = joint(h, 0.29 * s, 0.407, 0.096);
        stick(k, '#8f5531', 0, 0, 0, 0.151 * s, 0.392, 0, 0.041);
        stick(k, '#8f5531', 0.081 * s, 0.172, 0, 0.23 * s, 0.284, 0, 0.038);
        stick(k, '#8f5531', 0.112 * s, 0.276, 0, 0.031 * s, 0.367, 0, 0.034);
        berries(k, 0, 0.04, 0.128);
      }
  }
}

function buildOutfit(body, p) {
  const { color: c, trim: r, coat, accessory: acc } = p;
  const edge = deep(c, 0.37),
    buttons = coat === 'pea' ? gold : r;
  piece(body, 'body', c, 0, 0.739, 0, 0.346, 0.599, 0.28);
  ell(body, c, 0, 0.924, 0, 0.292, 0.178, 0.244);
  ell(body, edge, 0, 0.45, 0, 0.34, 0.053, 0.272);
  ell(body, r, 0, 0.488, 0, 0.349, 0.052, 0.282);
  if (coat === 'dress' || coat === 'pinafore') {
    const pin = coat === 'pinafore';
    piece(body, 'cape', c, 0, 0.523, 0, 0.441, 0.365, 0.36);
    ell(body, deep(c), 0, 0.362, 0, 0.437, 0.048, 0.35);
    band(body, r, 0.39, 0.405, 0.326, 0.182);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      const pleat = joint(body, 0, 0, 0);
      pleat.rotation.y = a;
      ell(pleat, r, 0, 0.34, 0.331, 0.101, 0.038, 0.04);
      if (!pin && i % 2 === 0)
        for (let k = 0; k < 3; k++)
          dot(pleat, cream, 0, 0.475, 0.304, 0.009, 0.048, 0.018, (pi * k) / 3, -0.387);
      if (pin) stick(pleat, deep(c, 0.22), 0, 0.374, 0.348, 0, 0.646, 0.234, 0.009);
    }
    band(body, r, 0.685, 0.315, 0.264, 0.282);
    if (pin) {
      box(body, r, 0, 0.839, 0.235, 0.257, 0.21, 0.024);
      for (const s of [-1, 1]) {
        stick(body, c, 0.18 * s, 1.045, 0.175, 0.125 * s, 0.747, 0.283, 0.037);
        dot(body, gold, 0.124 * s, 0.797, 0.296, 0.026, 0.029, 0.02);
      }
    }
    bow(body, pin ? 0.153 : 0, 0.682, 0.287, r, 0.71);
    bow(body, 0, 0.688, -0.274, r, 0.95);
  } else if (coat === 'tux' || coat === 'varsity') {
    const formal = coat === 'tux';
    if (formal) {
      box(body, cream, 0, 0.872, 0.244, 0.193, 0.256, 0.036);
      for (const s of [-1, 1]) {
        ell(body, deep(c, 0.5), s * 0.111, 0.859, 0.266, 0.055, 0.162, 0.031, -s * 0.638);
        ell(body, tint(c, cream, 0.16), s * 0.143, 0.944, 0.246, 0.09, 0.057, 0.034, -s * 0.433);
      }
    } else {
      const badge = joint(body, -0.172, 0.823, 0.204);
      badge.rotation.y = -0.491;
      dot(badge, r, 0, 0, 0, 0.073, 0.079, 0.023);
      for (let i = 0; i < 3; i++) dot(badge, c, 0, 0, 0.026, 0.009, 0.053, 0.009, (pi * i) / 3);
      band(body, r, 0.558, 0.323, 0.256, 0.12);
      for (const s of [-1, 1])
        stick(body, r, 0.175 * s, 0.592, 0.232, 0.242 * s, 0.686, 0.173, 0.014);
    }
    for (let i = 0; i < (formal ? 2 : 4); i++)
      dot(
        body,
        formal ? gold : cream,
        0,
        0.577 + 0.107 * i,
        0.276 - i * 0.009,
        0.022,
        0.024,
        0.021,
      );
  } else if (coat === 'cape' || coat === 'parka') {
    ell(body, coat === 'cape' ? r : cream, 0, 1, -0.117, 0.394, 0.202, 0.299);
    if (coat === 'cape') {
      piece(body, 'cape', c, 0, 0.779, -0.032, 0.466, 0.524, 0.353);
      ell(body, r, 0, 0.523, -0.037, 0.47, 0.054, 0.354);
      for (const s of [-1, 1]) stick(body, r, 0, 1, 0.179, 0.135 * s, 0.541, 0.309, 0.022);
    }
  } else if (coat === 'quilt') {
    for (let i = 0; i < 4; i++)
      ell(body, c, 0, 0.535 + i * 0.136, 0, 0.369 - 0.022 * i, 0.113, 0.29 - i * 0.012);
  } else if (coat === 'cardigan' || coat === 'knit') {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.525;
      const j = joint(body, Math.sin(a) * 0.319, 0.686, Math.cos(a) * 0.263);
      j.rotation.y = a;
      if (coat === 'cardigan') box(j, i % 2 === 0 ? r : edge, 0, 0, 0, 0.092, 0.092, 0.022, 0.785);
      else for (let k = 0; k < 3; k++) dot(j, cream, 0, 0, 0, 0.011, 0.067, 0.019, (k * pi) / 3);
      for (const s of [-1, 1]) dot(j, r, 0, 0.122 * s, 0, 0.015, 0.017, 0.017);
    }
  } else if (coat === 'overalls') {
    box(body, navy, 0, 0.691, 0.25, 0.348, 0.321, 0.042);
    ell(body, navy, 0, 0.507, 0, 0.366, 0.157, 0.299);
    for (const s of [-1, 1]) {
      stick(body, navy, 0.166 * s, 1, 0.185, 0.128 * s, 0.79, 0.264, 0.04);
      dot(body, gold, s * 0.127, 0.802, 0.289, 0.029, 0.03, 0.018);
    }
    box(body, '#5d7797', 0, 0.667, 0.282, 0.159, 0.108, 0.019);
  } else {
    for (const s of [-1, 1]) {
      ell(body, edge, s * 0.225, 0.598, 0.198, 0.06, 0.068, 0.024, 0, 0, 0.61 * s);
      ell(body, r, s * 0.225, 0.631, 0.21, 0.062, 0.017, 0.019, 0, 0, 0.61 * s);
    }
  }
  if (['pea', 'duffle', 'quilt', 'parka'].includes(coat)) {
    for (let i = 0; i < 3; i++) {
      const y = 0.59 + 0.134 * i,
        z = 0.28 - 0.012 * i;
      if (coat === 'duffle') box(body, cocoa, 0, y, z, 0.161, 0.029, 0.018);
      if (coat === 'pea')
        for (const s of [-1, 1]) dot(body, gold, 0.085 * s, y, z - 0.014, 0.029, 0.031, 0.023);
      else dot(body, buttons, 0, y, z + 0.018, coat === 'duffle' ? 0.056 : 0.029, 0.022, 0.018);
    }
  }
  if (acc === 'scarf') {
    const scarf = joint(body, -0.14, 0.87, 0.279);
    scarf.rotation.z = -0.219;
    ell(scarf, r, 0, -0.079, 0.004, 0.069, 0.172, 0.056);
    for (let i = 0; i < 3; i++)
      box(scarf, cream, 0, -0.081 - i * 0.058, 0.048, 0.122, 0.024, 0.014);
    for (let i = -1; i <= 1; i++) dot(scarf, r, i * 0.039, -0.248, 0, 0.013, 0.046, 0.022);
    ell(body, deep(r, 0.2), 0, 1.015, 0, 0.368, 0.109, 0.337);
    ell(body, r, 0, 1.063, 0.015, 0.358, 0.113, 0.332);
    band(body, cream, 1.037, 0.338, 0.309, 0.169, 0.019);
  } else {
    for (const s of [-1, 1])
      ell(body, tint(r, cream, 0.26), 0.118 * s, 0.99, 0.191, 0.141, 0.068, 0.066, -s * 0.366);
  }
  if (acc === 'camera') {
    for (const s of [-1, 1])
      stick(body, cocoa, 0.22 * s, 0.994, 0.17, 0.133 * s, 0.742, 0.351, 0.018);
    box(body, '#3d3541', 0, 0.705, 0.342, 0.309, 0.196, 0.109);
    box(body, '#caa686', 0, 0.768, 0.344, 0.323, 0.058, 0.119);
    dot(body, cream, 0.103, 0.764, 0.418, 0.026, 0.023, 0.008);
    for (const [d, z, key] of [
      [0.092, 0.406, gold],
      [0.074, 0.419, dark],
      [0.049, 0.439, '#426184'],
    ])
      ell(body, key, 0, 0.695, z, d, d, 0.029);
  } else if (acc === 'satchel') {
    stick(body, '#733a29', -0.184, 1, 0.174, 0.311, 0.631, 0.206, 0.038);
    stick(body, '#733a29', -0.168, 1, 0.184, 0.039, 0.837, 0.299, 0.033);
    stick(body, '#733a29', 0.039, 0.837, 0.299, 0.308, 0.626, 0.204, 0.033);
    const bag = joint(body, 0.302, 0.589, 0.14);
    bag.rotation.y = 0.73;
    box(bag, '#8f462d', 0, 0, 0, 0.282, 0.245, 0.136);
    box(bag, '#ce8545', 0, 0.042, 0.079, 0.29, 0.123, 0.042);
    dot(bag, gold, 0, 0, 0.11, 0.033, 0.039, 0.023);
  } else if (acc === 'bow') bow(body, 0, 0.94, 0.29, r);
  else if (acc === 'brooch') berries(body, -0.17, 0.861, 0.226, 0.869);
}
export function makeDoll(profile) {
  const p = normalizeLook(profile);
  const root = joint(),
    body = joint(root),
    head = joint(body, 0, 1.543, 0.016);
  const robot = p.species === 'robot';
  const skirt = ['dress', 'pinafore'].includes(p.coat);
  buildOutfit(body, p);
  const face = buildFace(head, p);
  buildHat(head, p);
  const arms = [],
    legs = [],
    shins = [];
  const gloves = robot ? p.fur : skirt ? cream : tint(p.color, berry, 0.15);
  for (const s of [-1, 1]) {
    const arm = joint(body, s * 0.288, 0.931, 0);
    arms.push(arm);
    ell(
      arm,
      ['pinafore', 'varsity'].includes(p.coat) ? p.trim : p.color,
      0,
      -0.156,
      0,
      0.114,
      0.216,
      0.131,
    );
    if (robot) ell(arm, navy, 0, -0.317, 0, 0.09, 0.09, 0.087);
    dot(arm, cream, 0, -0.308, 0, 0.119, 0.054, 0.134);
    dot(arm, gloves, 0, -0.39, 0.014, 0.097, 0.116, 0.117);
    dot(arm, gloves, -s * 0.06, -0.378, 0.088, 0.061, 0.067, 0.058);
    const leg = joint(body, 0.148 * s, 0.485, 0);
    legs.push(leg);
    ell(leg, skirt ? cream : robot ? deep(p.fur, 0.4) : navy, 0, -0.084, 0, 0.111, 0.163, 0.112);
    const shin = joint(leg, 0, -0.224, 0);
    shins.push(shin);
    ell(shin, sole, 0, -0.106, 0, 0.118, 0.153, 0.133);
    dot(shin, cream, 0, -0.024, 0, 0.124, 0.048, 0.138);
    ell(
      shin,
      robot ? p.fur : skirt ? deep(p.color, 0.39) : '#81432f',
      0,
      -0.135,
      0.063,
      0.13,
      0.105,
      0.186,
    );
    ell(shin, sole, 0, -0.212, 0.058, 0.139, 0.048, 0.188);
    dot(shin, robot ? p.trim : skirt ? p.color : '#b36b46', 0, -0.12, 0.178, 0.105, 0.061, 0.068);
  }
  const tail = joint(body, 0, 0.568, -0.24);
  if (p.species === 'rabbit') ell(tail, cream, 0, 0.01, -0.079, 0.147, 0.144, 0.145);
  else if (isAnimal(p.species)) {
    const r = p.species === 'dog' ? 0.097 : 0.069;
    stick(tail, p.fur, 0, 0, 0, 0.17, 0.102, -0.199, r);
    stick(tail, p.fur, 0.147, 0.086, -0.182, 0.331, 0.309, -0.31, r);
    stick(tail, deep(p.fur, 0.23), 0.312, 0.28, -0.28, 0.341, 0.437, -0.33, r * 0.78);
  }
  const icon = joint(body, 0.651, 2.21, 0.2);
  for (const s of [-1, 1]) ell(icon, '#ef416a', s * 0.058, 0, 0, 0.079, 0.132, 0.071, -s * 0.63);
  return { root, body, head, face, arms, legs, shins, tail, icon, p };
}

const yaw = { front: 0, right: pi / 2, back: pi, left: -pi / 2 };
function holdSnack(arm, kind) {
  const root = joint(arm, 0, -0.47, 0.025);
  if (kind === 'cocoa') {
    const red = '#e62432';
    piece(root, 'body', red, 0, 0, 0, 0.184, 0.315, 0.184, pi);
    ell(root, '#ffe0a2', 0, 0.152, 0, 0.196, 0.031, 0.196);
    ell(root, '#673223', 0, 0.17, 0, 0.169, 0.023, 0.169);
    for (const side of [-1, 1])
      box(root, cream, 0.067 * side, 0.193, side * 0.04, 0.083, 0.06, 0.08);
    piece(root, 'ring', red, 0.194, 0, 0, 0.11, 0.115, 0.178);
    dot(root, gold, 0, 0, 0.163, 0.06, 0.06, 0.018);
  } else {
    box(root, '#d68344', 0, -0.037, 0, 0.362, 0.324, 0.251);
    box(root, '#ffc781', 0, 0.1, 0, 0.396, 0.083, 0.28);
    dot(root, cream, 0, -0.052, 0.126, 0.074, 0.074, 0.01);
    for (const d of [-1, 1]) {
      ell(root, '#973861', d * 0.083, 0.205, 0, 0.103, 0.19, 0.092, -0.31 * d);
      ell(root, '#ffce4b', d * 0.122, 0.33, 0, 0.083, 0.061, 0.08, -0.31 * d);
    }
  }
  const steam = Array.from({ length: 4 }, (_, i) => {
    const point = joint(root, 0, 0.32, 0);
    dot(point, '#fff3cd', 0, 0, 0, 0.022, 0.047, 0.023);
    return point;
  });
  return { root, kind, steam };
}

export function animateDoll(doll, pose) {
  const { root, body, head, face, arms, legs, shins, tail, icon, p } = doll;
  const {
    time: t = 0,
    dt = 0.016,
    direction = 'front',
    step = 0,
    walking = false,
    seated = false,
    chapel = false,
    emotion = '',
    snap = false,
  } = pose;
  const mood = EMOTIONS.find((e) => e.id === emotion || e.text === emotion)?.id;
  const angle = seated && chapel ? pi : (pose.angle ?? yaw[direction] ?? 0);
  const turn = angle - root.rotation.y;
  root.rotation.y +=
    Math.atan2(Math.sin(turn), Math.cos(turn)) *
    (snap || !doll.posed || seated ? 1 : 1 - Math.exp(-dt * 20));
  doll.posed = true;
  const foot = walking && !seated ? Math.sin(step) : 0,
    rise = Math.abs(foot);
  const swing = Math.sin(t * 9),
    cheer = mood === 'joy',
    shock = mood === 'surprise',
    clap = mood === 'clap';
  const bounce = seated ? 0 : cheer ? 0.21 * Math.abs(Math.sin(6 * t)) : shock ? 0.109 : 0;
  const breathe = 0.009 * Math.sin(3 * t);
  const sittingInPew = seated && chapel;
  // The cushion is at y=.54. Bend both knees and sit on the stage side
  // of the wooden backrest so that depth testing hides the coat and boots.
  root.scale.setScalar(sittingInPew ? 0.82 : seated ? 0.93 : 1);
  body.position.set(
    0.035 * foot,
    (sittingInPew ? 0.213 : seated ? 0.2 : rise * 0.047) + bounce,
    sittingInPew ? 0.351 : 0,
  );
  body.rotation.set(seated ? 0.033 : rise * 0.068, foot * 0.074, -foot * 0.041);
  head.position.y = 1.543 + breathe + rise * 0.028;
  head.rotation.set(
    (seated && chapel ? 0.048 : -0.136) + 0.018 * Math.sin(t * 2) + rise * 0.029,
    foot * 0.105,
    foot * 0.043 + (mood === 'love' ? 0.18 : mood === 'hello' ? 0.083 : 0),
  );
  const blink = (t % 5.4 > 5.18 && t % 5.4 < 5.34) || cheer || clap || p.eyes === 'happy';
  face.lip.visible = !shock;
  face.surprise.visible = shock;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    face.eyes[i].visible = !blink;
    face.smiles[i].visible = blink;
    if (face.ears[i])
      face.ears[i].rotation.z =
        -s * (p.species === 'dog' ? -0.08 : p.species === 'rabbit' ? 0.31 : 0.377) +
        0.067 * foot +
        0.023 * Math.sin(3 * t);
    legs[i].rotation.x = seated ? -pi / 2 : foot * s * 0.637;
    shins[i].rotation.x = seated ? pi / 2 : Math.max(0, Math.cos(step) * s) * rise * 0.354;
    const arm = arms[i];
    arm.rotation.set(0, 0, 0, 'ZXY');
    arm.rotation.x = seated ? -0.82 : -foot * s * 0.637;
    arm.rotation.z = s * (0.227 + 0.035 * rise);
    if (cheer || shock || (mood === 'hello' && i)) {
      arm.rotation.z = s * ((cheer ? 2.29 : shock ? 1.1 : 2.17) + swing * 0.212);
      arm.rotation.x = -0.22;
    } else if (clap || mood === 'love') {
      arm.rotation.set(-1.105, 0, 0);
      arm.rotation.order = 'YXZ';
      arm.rotation.y = -s * (0.47 + (clap ? 0.24 * swing : 0));
    }
  }
  if (doll.snack && pose.food !== doll.snack.kind) {
    arms[1].remove(doll.snack.root);
    doll.snack = null;
  }
  if (pose.food) {
    const arm = arms[1],
      sip = pose.sip || 0;
    const snack = (doll.snack ??= holdSnack(arm, pose.food));
    arm.rotation.set(-1.22 - 0.72 * sip + foot * 0.055, -0.7 * sip, 0.14 * (1 - sip), 'YXZ');
    snack.root.quaternion.copy(arm.quaternion).invert();
    snack.root.rotateX(-0.48 * sip);
    snack.steam.forEach((part, i) => {
      const u = (t * 0.84 + i * 0.25) % 1;
      part.position.set(
        (i % 2 ? 1 : -1) * 0.054 + 0.02 * Math.sin(u * 7),
        0.24 + (pose.food === 'potato' ? 0.16 : 0) + u * 0.27,
        0,
      );
      part.scale.setScalar(Math.sin(u * pi));
    });
  }
  tail.rotation.z = 0.4 * Math.sin(t * 4) + foot * 0.43;
  tail.visible = !seated;
  icon.visible = mood === 'love';
  icon.position.y = 2.212 + 0.065 * Math.sin(5 * t);
}

function geometry(kind, small) {
  const n = small ? 10 : 20;
  if (kind === 'cap') {
    // Soft folded hat. Keep the lowest loop level with the fur trim.
    const points = new T.CatmullRomCurve3([
      new T.Vector3(0, -0.009, 0),
      new T.Vector3(0.052, 0.198, -0.012),
      new T.Vector3(0.291, 0.398, -0.044),
      new T.Vector3(0.588, 0.432, -0.089),
      new T.Vector3(0.853, 0.238, -0.106),
    ]);
    const cap = new T.TubeGeometry(points, small ? 10 : 25, 1, n, false);
    const a = cap.attributes.position;
    const r = [0.942, 0.911, 0.818, 0.695, 0.596, 0.467, 0.365, 0.297, 0.208, 0.153, 0.075];
    for (let i = 0; i < a.count; i++) {
      const t = Math.floor(i / (n + 1)) / (small ? 10 : 25);
      const j = Math.min(9, Math.floor(10 * t)),
        u = t * 10 - j;
      const center = points.getPointAt(t);
      const v = new T.Vector3().fromBufferAttribute(a, i).sub(center);
      v.y *= 0.57;
      v.multiplyScalar(r[j] * (1 - u) + r[j + 1] * u).add(center);
      if (!t) v.y = 0;
      a.setXYZ(i, v.x, v.y, v.z);
    }
    cap.computeVertexNormals();
    return cap;
  }
  if (kind === 'shell') {
    const k = small ? 4 : 8;
    const g = new T.BoxGeometry(2, 2, 2, k, k, k);
    const a = g.attributes.position,
      norm = g.attributes.normal;
    const v = new T.Vector3(),
      center = new T.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      center.copy(v).clampScalar(-0.48, 0.48);
      v.sub(center).normalize();
      norm.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(0.52).add(center);
      a.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  if (kind === 'ring') return new T.TorusGeometry(1, 0.107, small ? 5 : 8, n + 4);
  if (kind === 'body' || kind === 'cape' || kind === 'ear')
    return new T.CylinderGeometry(kind === 'ear' ? 0.12 : kind === 'cape' ? 0.56 : 0.764, 1, 1, n);
  if (kind === 'bead') return new T.SphereGeometry(1, small ? 7 : 11, small ? 5 : 8);
  const shape = new T.SphereGeometry(1, kind === 'head' ? n + 8 : n, kind === 'head' ? n : n - 3);
  if (kind === 'head') {
    const a = shape.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i),
        weight = 1 + 0.06 * (1 - Math.abs(y)) * Math.max(0, -y * 4);
      a.setX(i, a.getX(i) * weight);
    }
    shape.computeVertexNormals();
  }
  return shape;
}

export function dollStage(scene, { studio = false } = {}) {
  const models = new Map(),
    buffers = new Map();
  const cloth = new T.MeshStandardMaterial({ roughness: 0.91, metalness: 0 });
  // Paint markings in local head space, without floating geometry or a texture per cat.
  const furMaterial = cloth.clone();
  furMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float coatPattern; varying float patternCode; varying vec3 facePos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n patternCode=coatPattern;facePos=position;',
      );
    shader.fragmentShader =
      'varying float patternCode; varying vec3 facePos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 if(patternCode>0.5 && facePos.z>0.01){
 vec2 uv=facePos.xy;
 float bib=1.-smoothstep(.92,1.,length((uv-vec2(0.,-.32))/vec2(.36,.203)));
 float spot=0.;
 if(patternCode>3.5){
 float d=min(min(distance(uv,vec2(-.22,.44)),distance(uv,vec2(.1,.54))),distance(uv,vec2(.26,.4)));
 spot=1.-smoothstep(.069,.087,d);
 } else if(patternCode>2.5){
 spot=1.-smoothstep(.93,1.,length((uv-vec2(-.39,.045))/vec2(.27,.34)));
 }else if(patternCode>1.5){
 bib=max(bib,1.-smoothstep(.83,1.,length((uv-vec2(0.,.15))/vec2(.127,.58))));
 }
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.54*spot),vec3(1.,.865,.74),bib*.76);
 float blush=1.-smoothstep(.45,1.,length((vec2(abs(uv.x),uv.y)-vec2(.56,-.21))/vec2(.14,.08)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.25,.23),blush*.63);
 }`,
      );
  };

  const queue = new Map();
  function stageParts(node) {
    if (!node.visible) return;
    const shape = node.userData.shape;
    if (shape) {
      if (!queue.has(shape)) queue.set(shape, []);
      queue.get(shape).push(node);
    }
    for (const child of node.children) stageParts(child);
  }
  function add(key, profile, at, pose) {
    const look = normalizeLook(profile);
    const sig = Object.values(look).join('|');
    let m = models.get(key);
    if (!m || m.sig !== sig) {
      m = makeDoll(look);
      m.sig = sig;
      models.set(key, m);
    }
    m.alive = true;
    animateDoll(m, pose);
    m.root.position.copy(at);
    m.root.updateMatrixWorld();
    stageParts(m.root);
  }
  function flush() {
    const small = !studio && models.size > 5;
    for (const [key, m] of models) {
      if (!m.alive) models.delete(key);
      m.alive = false;
    }
    for (const [kind, parts] of queue) {
      let mesh = buffers.get(kind);
      if (
        parts.length &&
        (!mesh || mesh.instanceMatrix.count < parts.length || mesh.userData.small !== small)
      ) {
        if (mesh) {
          scene.remove(mesh);
          mesh.dispose();
          mesh.geometry.dispose();
        }
        const cap = 2 ** Math.ceil(Math.log2(Math.max(4, parts.length)));
        mesh = new T.InstancedMesh(
          geometry(kind, small),
          kind === 'head' ? furMaterial : cloth,
          cap,
        );
        if (kind === 'head')
          mesh.geometry.setAttribute(
            'coatPattern',
            new T.InstancedBufferAttribute(new Float32Array(cap), 1),
          );
        mesh.userData.small = small;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        buffers.set(kind, mesh);
        scene.add(mesh);
      }
      if (!mesh) continue;
      mesh.count = parts.length;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        mesh.setMatrixAt(i, part.matrixWorld);
        mesh.setColorAt(i, part.userData.color);
        if (kind === 'head')
          mesh.geometry.attributes.coatPattern.setX(i, part.userData.coatPattern || 0);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      if (kind === 'head') mesh.geometry.attributes.coatPattern.needsUpdate = true;
      parts.length = 0;
    }
  }
  function dispose() {
    for (const mesh of buffers.values()) {
      scene.remove(mesh);
      mesh.dispose();
      mesh.geometry.dispose();
    }
    cloth.dispose();
    furMaterial.dispose();
    buffers.clear();
    models.clear();
    queue.clear();
  }
  return { add, flush, dispose };
}

let studio;
function makeStudio() {
  const surface = document.createElement('canvas');
  if (!surface.getContext('webgl2', { alpha: true, antialias: true })) return null;
  const renderer = new T.WebGLRenderer({ canvas: surface, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 24);
  const models = dollStage(scene, { studio: true });
  const light = new T.DirectionalLight('#ffe7ce', 2.5),
    edge = new T.DirectionalLight('#d6ebff', 2.1);
  light.position.set(-4, 6, 6);
  edge.position.set(4, 3, -3);
  scene.add(light, edge, new T.HemisphereLight('#fffbff', '#dec2ce', 1.74));
  return function paint(ctx, p, w, h, dpr, pose) {
    if (renderer.getContext().isContextLost()) return false;
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    if (surface.width !== W || surface.height !== H) renderer.setSize(W, H, false);
    const top =
      p.species === 'rabbit' ? 2.68 : p.hat === 'santa' ? 2.625 : p.hat === 'antlers' ? 2.51 : 2.4;
    const ground = Math.min(h - 33, h * 0.821);
    const units = Math.min((ground - 9) / (top + (pose.emotion === 'joy' ? 0.19 : 0)), w / 1.99);
    camera.left = -w / (units * 2);
    camera.right = -camera.left;
    camera.top = ground / units;
    camera.bottom = (ground - h) / units;
    camera.position.set(0, 1.02, 8);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    models.add('fitting', p, new T.Vector3(), { ...pose, snap: true });
    models.flush();
    renderer.render(scene, camera);
    ctx.save();
    ctx.translate(w / 2, ground);
    ctx.scale(units, units * 0.23);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.6);
    shade.addColorStop(0, '#39213e88');
    shade.addColorStop(1, '#39213e00');
    ctx.fillStyle = shade;
    ctx.fillRect(-0.61, -0.61, 1.22, 1.22);
    ctx.restore();
    ctx.drawImage(surface, 0, 0, w, h);
    return true;
  };
}
export function paintPreview(ctx, p, w, h, dpr, pose) {
  try {
    if (studio === undefined) studio = makeStudio();
    return studio?.(ctx, p, w, h, dpr, pose) ?? false;
  } catch (error) {
    console.warn('입체 미리보기를 열지 못해 간편 그림을 사용합니다.', error);
    studio = null;
    return false;
  }
}
