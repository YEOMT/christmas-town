import * as T from './assets/three.module.js';
import { buildings, pinewoods, CHURCH_NAME } from './winter-map.js';
import { X, Z, landscape, heightAt, lamps } from './cozy-land.js';
import { treeOrnamentPoint, TREE_CENTER } from './tree-layout.js';
import { drawTreeOrnament } from './tree-decorations.js';
import { board } from './cozy-kit.js';

const tau = 2 * Math.PI,
  snow = '#eaf4ff',
  ice = '#b8cbe8',
  red = '#b82945',
  green = '#156457',
  wood = '#73403d',
  cream = '#ffe0b1',
  gold = '#f8ae43',
  lit = '!#ffdf87',
  light = '!#fff5bf';
const lanterns = ['#ffb52c', '#fd5959', '#fff4b6', '#ffc351', '#7ae2db'];
export function plaza(kit) {
  const { scene, group, box, cyl, ball, glow, bar, text, dynamic } = kit;
  let seed = 5325;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const land = landscape(kit, rand);
  const cover = [],
    skyPuffs = [];
  function plot(id, x, y, rx = 0, rz = 0) {
    const p = group(id, X(x), heightAt(X(x), Z(y)), Z(y));
    if (rx) {
      p.userData.hide = cover.length + 1;
      cover.push({ key: p.userData.hide, x: X(x), z: Z(y), rx, rz });
    }
    return p;
  }
  function bead(p, x, y, z, r, c, shine = 0) {
    const o = ball(p, x, y, z, r, r, r, c);
    if (shine) glow(p, x, y, z + r * 0.7, r * shine, c.replace('!', ''), 0.57);
    return o;
  }
  function festoon(p, a, b, sag, count, garland = false) {
    let last = a;
    for (let j = 1; j <= count; j++) {
      const t = j / count,
        v = a.map((u, k) => u + (b[k] - u) * t - (k === 1 ? 4 * sag * t * (1 - t) : 0));
      bar(p, last, v, garland ? 0.065 : 0.015, garland ? green : '#504448');
      if (garland) ball(p, ...v, 0.148, 0.104, 0.1, green);
      bead(p, v[0], v[1] - 0.08, v[2] + 0.08, 0.052, '!' + lanterns[j % 5], 10);
      last = v;
    }
  }
  function star(p, x, y, z, r) {
    const shape = new T.Shape();
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10,
        s = (j % 2 ? 0.48 : 1) * r;
      shape[j ? 'lineTo' : 'moveTo'](s * Math.sin(a), s * Math.cos(a));
    }
    shape.closePath();
    const o = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.07,
        bevelSize: 0.045,
        bevelThickness: 0.04,
        bevelSegments: 1,
      }),
      new T.MeshBasicMaterial({ color: '#ffd467' }),
    );
    o.position.set(x, y, z);
    p.add(o);
    glow(p, x, y, z + 0.15, r * 5, '#ffc95c', 0.94);
  }
  function bow(p, x, y, z, r) {
    const g = group(null, x, y, z, p);
    for (const s of [-1, 1]) {
      ball(g, s * r * 0.72, 0.06, 0, r * 0.7, r * 0.52, r * 0.38, red).rotation.z = s * 0.34;
      box(g, s * r * 0.41, -r * 0.55, 0, r * 0.44, r * 1.18, 0.07, red).rotation.z = s * 0.42;
    }
    bead(g, 0, 0, 0.08, r * 0.43, gold);
  }
  function wreath(p, x, y, z, r) {
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18,
        u = x + Math.sin(a) * r,
        v = y + Math.cos(a) * r;
      bead(p, u, v, z, 0.29 * r, j % 3 ? '#175541' : green);
      if (j % 2) bead(p, u, v, z + 0.28 * r, 0.13 * r, j % 3 ? red : lit);
    }
    bow(p, x, y + r, z + 0.12, r * 0.62);
  }
  function roof(g, w, d, h, rise, roofColor, twinkle = false) {
    const span = w * 0.5 + 0.29,
      slant = Math.hypot(span, rise);
    for (const s of [-1, 1]) {
      const q = group(null, (s * span) / 2, h + rise * 0.5, 0, g);
      q.rotation.z = -s * Math.atan2(rise, span);
      box(q, 0, 0, 0, slant + 0.17, 0.29, d + 0.53, roofColor);
      box(q, 0, 0.195, 0, slant + 0.24, 0.2, d + 0.69, snow);
      box(q, 0, -0.14, d / 2 + 0.28, slant + 0.1, 0.116, 0.12, cream);
      for (let j = 0; j < Math.floor(slant * 3); j++) {
        const xx = j * 0.33 - slant / 2;
        ball(q, xx, 0.14, d / 2 + 0.31, 0.26, 0.092 + rand() * 0.088, 0.12, snow);
        if (twinkle) bead(q, xx, -0.25, d / 2 + 0.28, 0.05, lit, 6);
      }
    }
  }
  function windowPane(p, x, y, z, w, h, arch = true) {
    box(p, x, y, z, w + 0.26, h + 0.17, 0.12, cream);
    box(p, x, y, z + 0.074, w + 0.13, h + 0.09, 0.08, wood);
    box(p, x, y, z + 0.13, w, h, 0.06, lit);
    if (arch) {
      for (const [r, d, c] of [
        [w / 2 + 0.131, 0.06, cream],
        [w / 2 + 0.065, 0.115, wood],
        [w / 2, 0.166, lit],
      ])
        cyl(p, x, y + h / 2, z + d, r, r, 0.06, c, 18).rotation.x = Math.PI / 2;
      for (const s of [-1, 1])
        bar(
          p,
          [x, y + h / 2, z + 0.214],
          [x + s * w * 0.35, y + h / 2 + w * 0.35, z + 0.214],
          0.023,
          wood,
        );
    }
    box(p, x, y + (arch ? w * 0.125 : 0), z + 0.209, 0.055, h + (arch ? w * 0.5 : 0), 0.05, wood);
    for (const j of arch ? [0, 0.5] : [0])
      box(p, x, y + h * j, z + 0.205, w + 0.1, 0.053, 0.065, wood);
    box(p, x, y - h / 2 - 0.1, z + 0.074, w + 0.39, 0.13, 0.32, snow);
    glow(p, x, y, z + 0.27, w * 2.54, '#ffae42', 0.65);
  }
  function house(type, x, y) {
    const church = type === 'church',
      cafe = type === 'cafe',
      shop = type === 'shop',
      special = church || cafe || shop;
    const [w, d, h] = church
        ? [8.2, 5, 3.92]
        : cafe
          ? [6.5, 4, 3.49]
          : shop
            ? [5, 3.5, 3.24]
            : [4.3, 3, 2.83],
      g = plot(shop ? 'tower' : special ? type : null, x, y, w / 2 + 0.28, d),
      wall = church
        ? '#e89b69'
        : cafe
          ? '#b35a39'
          : shop
            ? '#478178'
            : ['#b46759', '#c78b68', '#b36446', '#a66c58'][Math.floor(rand() * 4)],
      trim = shop ? '#1a4f55' : church ? '#933835' : wood,
      rise = church ? 2.46 : 1.7;
    const block = group(null, 0, 0, -d / 2, g);
    box(block, 0, h / 2 - 0.3, 0, w, h + 0.6, d, wall);
    box(block, 0, 0.21, 0, w + 0.1, 0.51, d + 0.11, trim);
    box(block, 0, 0.5, 0, w + 0.15, 0.12, d + 0.16, cream);
    for (let i = 0; i < 22; i++)
      box(
        block,
        0,
        h + (rise * (i + 0.45)) / 22,
        0,
        w * (1 - (i + 0.45) / 22),
        rise / 22 + 0.014,
        d,
        wall,
      );
    roof(block, w, d, h, rise, trim, special);
    for (const side of [-1, 1]) {
      box(g, side * (w / 2 - 0.08), h / 2, 0, 0.22, h, 0.23, trim);
      const sidewall = group(null, (w / 2) * side, 0, -d / 2, g);
      sidewall.rotation.y = (side * Math.PI) / 2;
      for (const dx of [-0.23, 0.23]) windowPane(sidewall, dx * d, h * 0.5, 0, 0.76, h * 0.36);
    }
    const door = church ? 0.414 : cafe ? -0.7 : 0;
    const porch = group(null, door, 0, 0.065, g);
    box(porch, 0, 1.21, 0, 1.68, 2.54, 0.28, trim);
    for (const s of [-1, 1]) {
      box(porch, s * 0.342, 1.14, 0.16, 0.66, 2.17, 0.15, '#814537');
      box(porch, s * 0.342, 1.56, 0.243, 0.48, 0.86, 0.04, lit);
      box(porch, s * 0.342, 1.56, 0.27, 0.047, 0.86, 0.03, trim);
      box(porch, s * 0.342, 1.57, 0.27, 0.48, 0.05, 0.03, trim);
      box(porch, s * 0.342, 0.55, 0.252, 0.5, 0.54, 0.05, '#a75238');
      bead(porch, s * 0.12, 0.96, 0.31, 0.06, gold);
    }
    box(porch, 0, 0.055, 0.26, 2.31, 0.12, 0.82, '#bf8b73');
    box(porch, 0, 0.14, 0.18, 2.06, 0.11, 0.51, cream);
    if (church) {
      for (const s of [-1, 1])
        windowPane(g, door + s * (s < 0 ? 1.78 : 2.25), 1.85, 0.03, 0.99, 1.84);
      const rose = group(null, door, 4.49, 0.21, g);
      for (const [r, z, c] of [
        [1.04, 0, cream],
        [0.94, 0.04, trim],
        [0.85, 0.08, '!#f9b349'],
      ])
        cyl(rose, 0, 0, z, r, r, 0.082, c, 24).rotation.x = Math.PI / 2;
      for (let k = 0; k < 12; k++) {
        const a = (k * tau) / 12;
        ball(
          rose,
          0.614 * Math.cos(a),
          0.614 * Math.sin(a),
          0.145,
          0.214,
          0.129,
          0.054,
          ['!#e9715b', '!#a4d7d5', '!#ffdc6c'][k % 3],
        ).rotation.z = a;
      }
      box(rose, 0, 0, 0.26, 0.128, 1.36, 0.1, light);
      box(rose, 0, 0.198, 0.26, 0.91, 0.121, 0.1, light);
      glow(rose, 0, 0.08, 0.32, 3.48, '#ffb338', 0.65);
      const tower = group(null, -3.03, 0, -0.58, g);
      box(tower, 0, 3.03, 0, 2, 6.08, 2.03, '#ca7757');
      for (const t of [3.98, 5.85, 6]) box(tower, 0, t, 0, 2.18, 0.14, 2.17, cream);
      for (let s = 0; s < 4; s++) {
        const face = group(null, 0, 0, 0, tower);
        face.rotation.y = (s * tau) / 4;
        windowPane(face, 0, 4.77, 1.02, 0.86, 0.89);
        if (!s) windowPane(face, 0, 1.91, 1.02, 0.88, 1.68);
        box(face, 0.91, 3, 1.01, 0.142, 5.94, 0.13, cream);
      }
      cyl(tower, 0, 6.97, 0, 0.025, 1.9, 2.02, trim, 4).rotation.y = Math.PI / 4;
      cyl(tower, 0, 7.16, 0, 0.04, 1.91, 2.1, snow, 4).rotation.y = Math.PI / 4;
      box(tower, 0, 8.69, 0, 0.15, 1.58, 0.14, light);
      box(tower, 0, 8.91, 0, 1.04, 0.147, 0.14, light);
      glow(tower, 0, 8.91, 0.084, 3.9, '#ffc550', 0.77);
      for (const s of [-1, 1]) box(porch, s * 1.03, 1.23, 0.42, 0.15, 2.36, 0.17, cream);
      const crown = group(null, 0, 0, 0.2, porch);
      roof(crown, 2.13, 0.73, 2.49, 0.81, trim, true);
      text(porch, 0, 2.48, 0.94, 2.34, 0.43, CHURCH_NAME, '#fff7db', '#753930');
      wreath(porch, 0, 1.92, 0.35, 0.256);
      festoon(g, [1.48, 3.54, 0.38], [4, 3.63, 0.34], 0.41, 13, true);
    } else {
      for (const s of [-1, 1]) windowPane(g, s * w * 0.329, 1.55, 0.02, 0.83, 1.18, false);
      windowPane(g, 0, h + 0.25, 0.03, 0.7, 0.64, false);
      if (special) {
        box(g, 0, 2.95, 0.39, w * 0.78, 0.64, 0.15, trim);
        text(g, 0, 2.95, 0.485, 3.25, 0.54, cafe ? '코코아 카페' : '선물 공방', '#fff2c7');
        for (let j = -5; j <= 5; j++)
          box(g, (j * w) / 12, 2.49, 0.34, w / 12, 0.17, 0.85, j % 2 ? red : cream).rotation.x =
            0.22;
        if (shop) for (let j = 0; j < 3; j++) parcel(g, -1.48, 0.39 + j * 0.57, 0.62, 0.56, j);
      } else wreath(g, 0, 2.35, 0.34, 0.25);
      const pipe = group(null, w * 0.29, 0, -d * 0.62, g);
      box(pipe, 0, h + 0.98, 0, 0.51, 1.61, 0.53, trim);
      box(pipe, 0, h + 1.75, 0, 0.63, 0.24, 0.68, snow);
      skyPuffs.push([X(x) + w * 0.29, g.position.y + h + 1.9, Z(y) - d * 0.62]);
    }
    if (special) {
      for (const s of [-1, 1]) {
        const u = s * (w * 0.359);
        box(g, u, 0.35, 0.61, 1.13, 0.58, 0.77, '#99533e');
        for (let j = -2; j <= 2; j++) {
          bead(g, u + j * 0.21, 0.72, 0.63, 0.228, green);
          bead(g, u + j * 0.21, 0.82, 0.79, 0.098, j % 2 ? red : cream);
          bead(g, u + j * 0.21, 0.92, 0.63, 0.136, snow);
        }
        glow(g, u, 1.6, 0.72, 3.7, '#ff9f48', 0.27);
      }
    }
  }
  function parcel(p, x, y, z, s, i) {
    const g = group(null, x, y, z, p),
      c = [red, '#277467', '#d88528', '#c73847', '#308a79'][i % 5],
      tie = i % 5 === 2 ? red : '#ffda82';
    box(g, 0, 0, 0, s, s * 0.9, s, c);
    box(g, 0, s * 0.32, 0, s * 1.05, 0.15, s * 1.05, c);
    box(g, 0, 0, 0, 0.115, s * 0.919, s * 1.065, tie);
    box(g, 0, 0, 0, s * 1.065, s * 0.93, 0.105, tie);
    for (const k of [-1, 1])
      ball(g, 0.077 * k, s * 0.5, 0, 0.105, 0.059, 0.057, tie).rotation.z = k * 0.44;
    return g;
  }
  function giftPile() {
    const g = plot('gifts', 2250, 1329, 1.6, 0.92);
    box(g, 0, 0.12, 0, 3.14, 0.25, 1.79, '#964237');
    box(g, 0, 0.264, 0, 3.22, 0.094, 1.85, cream);
    let n = 0;
    for (let row = 0; row < 5; row++)
      for (let j = 0; j < 5 - row; j++)
        parcel(
          g,
          (j - (4 - row) / 2) * 0.584,
          0.58 + row * 0.525,
          (j % 2 ? 0.095 : -0.095) - row * 0.09,
          0.537,
          n++,
        ).rotation.y = rand() * 0.24 - 0.12;
    bow(g, 0, 2.66, 0.06, 0.37);
    star(g, 0, 3.29, -0.2, 0.33);
    glow(g, 0, 1.34, 0.59, 3.71, '#ffa034', 0.36);
    box(g, 0, 0.53, 0.86, 1.85, 0.51, 0.09, '#8c4426');
    text(g, 0, 0.54, 0.92, 1.62, 0.34, '예물 뽑기', '#fff6cf');
    for (const s of [-1, 1]) bar(g, [s * 0.05, 1.37, 0.86], [s * 0.25, 1.17, 0.86], 0.037, gold);
    bar(g, [0, 1.65, 0.86], [0, 1.35, 0.86], 0.04, gold);
  }
  function pine(x, y, k) {
    const g = plot(null, x, y, 0.86 * k, 0.38);
    cyl(g, 0, 0.6, 0, 0.2, 0.24, 1.45, wood, 7);
    const low = y < 300 ? 0.58 : y > 1580 && x > 1850 && x < 2170 ? 0.36 : 0.84;
    g.scale.set(k * 0.87, k * low, k * 0.87);
    const c = ['#285065', '#255965', '#1e485d'][Math.floor(rand() * 3)];
    for (let j = 0; j < 3; j++) {
      const h = 1.64 - j * 0.225,
        base = 0.53 + j * 1.2;
      cyl(g, 0, base + 1.36, 0, 0.11, h, 2.9, c, 8);
      cyl(g, 0, base + 1.95, 0, 0.036, h * 0.86, 2.13, j % 2 ? ice : snow, 8);
    }
  }
  const tree = plot('tree', 1980, 1166, 1.84, 1.04);
  cyl(tree, 0, 0.2, 0, 0.94, 1, 0.39, wood, 18);
  cyl(tree, 0, 0.415, 0, 1, 1, 0.091, gold, 18);
  cyl(tree, 0, 0.75, 0, 0.28, 0.29, 1.19, wood);
  for (let j = 0; j < 5; j++) {
    const h = 0.81 + j * 1.18,
      r = 2.16 - j * 0.275;
    const o = cyl(tree, 0, h + 1.17, 0, 0.08, r, 2.44, j % 2 ? '#14614b' : '#105641', 14);
    o.rotation.y = 0.155 * j;
    // Layered tips end on the same scalloped skirt as each light string.
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16 + 0.156 * j,
        px = Math.cos(a),
        pz = Math.sin(a);
      const tip = cyl(
        tree,
        px * r * 0.79,
        h + 0.54,
        pz * r * 0.79,
        0.07,
        r * 0.236,
        1.53,
        k % 2 ? '#18634c' : '#207558',
        7,
      );
      tip.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(-px * 0.47, 1, -pz * 0.47).normalize(),
      );
      if ((k + j) % 4 === 0)
        ball(tree, px * r * 0.93, h + 0.389, pz * r * 0.93, 0.29, 0.137, 0.255, snow);
    }
    let prev;
    for (let i = 0; i <= 40; i++) {
      const a = (tau * i) / 40,
        yy = 0.216 + 0.198 * Math.cos(4 * a + j * 1.25),
        rr = r * (1.118 - yy * 0.33) + 0.05;
      const next = [Math.sin(a) * rr, h + yy, Math.cos(a) * rr];
      if (prev) bar(tree, prev, next, 0.022, '#eebe66');
      if (i < 40) bead(tree, ...next, 0.059, '!' + lanterns[(i + j) % 5], 7.9);
      prev = next;
    }
  }
  star(tree, 0, 7.96, 0, 0.595);
  const twinkle = dynamic(glow(tree, 0, 7.96, 0.26, 3.2, '#ffe8a3', 0.62));
  for (const [kind, x, y] of buildings) if (kind !== 'pine') house(kind, x, y);
  giftPile();
  for (const [x, y, k] of pinewoods) pine(x, y, k);
  for (let i = 0; i < 68; i++) pine(-180 + rand() * 3960, rand() * 212 - 88, 0.51 + rand() * 1.21);
  for (const [x, y] of lamps) {
    const g = plot(x === 620 ? 'lamp' : null, x, y, 0.29, 0);
    cyl(g, 0, 1.24, 0, 0.056, 0.085, 2.42, '#40344a');
    cyl(g, 0, 0.24, 0, 0.144, 0.197, 0.47, '#513549');
    cyl(g, 0, 2.37, 0, 0.274, 0.109, 0.18, '#3d3342', 6);
    cyl(g, 0, 2.705, 0, 0.251, 0.202, 0.52, light, 6);
    cyl(g, 0, 3.09, 0, 0.054, 0.396, 0.28, '#403142', 6);
    cyl(g, 0, 3.168, 0, 0.043, 0.368, 0.24, snow, 6);
    for (const j of [-1, 1])
      bar(g, [j * 0.205, 2.4, 0.093], [j * 0.246, 3, 0.093], 0.03, '#4a3842');
    glow(g, 0, 2.7, 0.28, 2.44, '#ffb039', 0.91);
    glow(g, 0, 2.7, 0.29, 1.15, '#ffea82', 0.88);
    bow(g, 0, 2.26, 0.14, 0.18);
  }
  festoon(scene, [X(1605), 2.65, Z(1050)], [X(1860), 2.71, Z(1030)], 0.65, 21);
  festoon(scene, [X(1605), 2.2, Z(1050)], [X(1860), 2.15, Z(1030)], 0.69, 20);
  for (const [x, y, n] of [
    [1371, 1569, 3],
    [1917, 1582, 4],
    [2680, 676, 6],
    [408, 1824, 4],
    [2300, 960, 3],
    [900, 770, 5],
  ]) {
    const f = plot(null, x, y);
    for (let j = 0; j <= n; j++) {
      box(f, 1.41 * j, 0.428, 0, 0.151, 0.9, 0.152, wood);
      ball(f, 1.41 * j, 0.909, 0, 0.13, 0.09, 0.13, snow);
      if (j < n) {
        for (const sy of [0.31, 0.65])
          box(f, 1.41 * j + 0.712, sy, 0, 1.43, 0.13, 0.084, '#ac684f');
        box(f, 1.41 * j + 0.712, 0.746, 0, 1.43, 0.068, 0.1, snow);
      }
    }
  }
  const rank = plot('ranking', 2630, 1280);
  box(rank, 0, 1.56, 0, 2.98, 1.95, 0.23, wood);
  box(rank, 0, 1.56, 0.12, 2.78, 1.76, 0.06, '#284a4e');
  for (const s of [-1, 1]) box(rank, s * 1.16, 0.42, 0, 0.16, 0.86, 0.16, wood);
  box(rank, 0, 2.61, 0, 3.27, 0.21, 0.65, snow);
  text(rank, 0, 1.97, 0.18, 2.41, 0.44, '순위 게시판', '#ffda88');
  for (let i = -1; i <= 1; i++)
    box(rank, i * 0.575, 1.13, 0.18, 0.48, i === 0 ? 0.79 : 0.45, 0.061, i === 0 ? gold : snow);
  const tent = plot('tent', 533, 652);
  cyl(tent, 0, 1.29, 0, 0.146, 2.35, 2.58, '#d69256', 6);
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    bar(tent, [0, 2.81, 0], [Math.sin(a) * 2.35, 0.04, Math.cos(a) * 2.35], 0.06, cream);
  }
  star(tent, 0, 3.15, 0, 0.298);
  for (let j = 0; j < 3; j++) parcel(tent, 1.65 + 0.56 * j, 0.33, 1.1, 0.49, j);
  const fire = plot('fire', 390, 780);
  for (let j = 0; j < 8; j++)
    bead(
      fire,
      0.61 * Math.sin((j * tau) / 8),
      0.13,
      0.61 * Math.cos((j * tau) / 8),
      0.205,
      '#757281',
    );
  for (let j = -1; j <= 1; j++)
    cyl(fire, j * 0.19, 0.48, 0, 0, 0.246, 1 - Math.abs(j) * 0.35, j ? '!#ff8b37' : light);
  const ember = dynamic(glow(fire, 0, 0.58, 0.215, 3.38, '#ffa13e', 0.85));
  const shepherd = plot('pasture', 2758, 643);
  for (let j = 0; j < 3; j++) {
    const u = 1.4 * j;
    box(shepherd, u, 0.42, 0, 1.35, 0.9, 1.08, '#dfa44b');
    box(shepherd, u, 0.95, 0, 1.37, 0.146, 1.09, snow);
    for (const s of [-1, 1]) box(shepherd, u + s * 0.41, 0.48, 0, 0.088, 0.91, 1.1, wood);
  }
  bar(shepherd, [1.52, 0, 0.82], [1.05, 2.64, 0.66], 0.057, wood);
  for (let j = 0; j < 10; j++)
    bar(
      shepherd,
      ...[j, j + 1].map((i) => [
        0.793 + 0.26 * Math.cos(i * 0.335),
        2.64 + 0.254 * Math.sin(i * 0.335),
        0.66,
      ]),
      0.055,
      wood,
    );
  const summit = plot('starlight', 1939, 372);
  star(summit, 0, 2.052, 0, 1.04);
  cyl(summit, 0, 0.51, 0, 0.41, 0.86, 1, '#a37254');
  const vista = plot('view', 1722, 384);
  box(vista, 0, 0.95, 0, 0.17, 2, 0.15, wood);
  text(vista, 0, 1.86, 0.23, 2.17, 0.61, '마을 전망대', cream, '#734f42');
  const letter = plot('post', 965, 1315);
  box(letter, 0, 0.54, 0, 0.16, 1, 0.16, wood);
  box(letter, 0, 1.27, 0, 0.8, 0.83, 0.66, red);
  box(letter, 0, 1.73, 0, 0.92, 0.15, 0.72, snow);
  box(letter, 0, 1.42, 0.347, 0.56, 0.092, 0.042, wood);
  const man = plot('snowman', 831, 1773);
  bead(man, 0, 0.65, 0, 0.73, snow);
  bead(man, 0, 1.56, 0, 0.55, snow);
  cyl(man, 0, 1.14, 0, 0.54, 0.54, 0.17, red);
  cyl(man, 0, 2.13, 0, 0.38, 0.4, 0.48, '#303453');
  cyl(man, 0, 1.96, 0, 0.6, 0.6, 0.07, '#303453');
  for (const s of [-1, 1]) bead(man, s * 0.183, 1.68, 0.51, 0.053, wood);
  cyl(man, 0, 1.544, 0.63, 0.01, 0.1, 0.39, '#f88433').rotation.x = 1.57;
  const bell = plot('bell', 1124, 578);
  cyl(bell, 0, 1.56, 0, 0.273, 0.544, 0.693, gold);
  bead(bell, 0, 1.16, 0, 0.193, wood);
  for (const [id, x, y] of [
    ['market', 495, 1319],
    ['oven', 362, 1150],
  ]) {
    const stall = plot(id, x, y);
    box(stall, 0, 0.5, 0, 2.57, 1, 1, wood);
    box(stall, 0, 1, 0, 2.74, 0.1, 1.2, cream);
    for (let i = -4; i <= 4; i++)
      box(stall, i * 0.31, 2.162, 0, 0.31, 0.22, 1.49, i % 2 ? red : cream).rotation.x = 0.172;
    for (let i = -1; i <= 1; i += 2) box(stall, i * 1.09, 1.68, 0, 0.12, 1.41, 0.13, wood);
    for (let i = -2; i <= 2; i++) bead(stall, i * 0.39, 1.219, 0, 0.18, gold);
    text(stall, 0, 0.66, 0.515, 1.96, 0.4, id === 'market' ? '생강 쿠키' : '군고구마', cream);
  }
  for (const [id, x, y] of [
    ['bench:0', 2774, 1634],
    ['bench:1', 1280, 1561],
  ]) {
    const b = plot(id, x, y);
    for (const side of [-1, 1]) box(b, side * 0.87, 0.3, 0, 0.178, 0.61, 0.53, wood);
    box(b, 0, 0.61, 0, 2.6, 0.16, 0.64, '#9c6042');
    box(b, 0, 0.984, -0.315, 2.6, 0.58, 0.116, '#b36542');
    box(b, 0, 1.313, -0.315, 2.6, 0.089, 0.115, snow);
  }
  let renderedList;
  const decor = dynamic(group('tree', 0, 0, 0, tree)),
    pieces = new Map();
  function hang(list) {
    if (renderedList === list) return;
    renderedList = list;
    for (const [id, o] of pieces)
      if (!list.some((d) => d.id === id)) {
        o.removeFromParent();
        o.material.map.dispose();
        o.material.dispose();
        pieces.delete(id);
      }
    list.forEach((d, i) => {
      if (pieces.has(d.id)) return;
      const { x, y } = treeOrnamentPoint(d, i),
        h = 7.16 - (5.89 * (y - 0.145)) / 0.431;
      // Take the outermost skirt at this height. The tiers overlap at each rim.
      let r = 0.5;
      for (let j = 0; j < 5; j++) {
        const dh = h - 0.81 - j * 1.18;
        if (dh >= -0.26 && dh < 2.5)
          r = Math.max(r, (2.16 - j * 0.275) * (1.11 - Math.max(0, dh) * 0.387) + 0.32);
      }
      const a = ((x - TREE_CENTER) / (0.009 + (y - 0.12) * 0.21)) * 1.19;
      const map = board(96, 96, (c) => drawTreeOrnament(c, d, 48, 48, 28));
      const o = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
      o.scale.setScalar(0.98);
      o.position.set(r * Math.sin(a), h, r * Math.cos(a));
      decor.add(o);
      pieces.set(d.id, o);
    });
  }
  return {
    land,
    cover,
    skyPuffs,
    animate(t, frame) {
      twinkle.material.opacity = 0.53 + 0.21 * Math.sin(t * 2);
      ember.material.opacity = 0.76 + 0.08 * Math.sin(t * 14);
      hang(frame.ornaments || []);
    },
  };
}
