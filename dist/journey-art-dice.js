import { ellipse as oval, rect, grad, glow } from './party-paint.js';
const TAU = Math.PI * 2;
// In this local space +Z faces the viewer, +Y points down the page.
// Each tuple supplies a face normal and its two tangent axes.
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  neg = (a) => a.map((n) => -n);
const sides = [
  [Z, X, Y],
  [X, neg(Z), Y],
  [Y, X, neg(Z)],
  [neg(Y), X, Z],
  [neg(X), Z, Y],
  [neg(Z), neg(X), Y],
];
const center = [[0, 0]],
  pair = [
    [-0.47, -0.47],
    [0.47, 0.47],
  ],
  corners = [...pair, [0.47, -0.47], [-0.47, 0.47]];
const pips = [
  center,
  pair,
  [...pair, ...center],
  corners,
  [...corners, ...center],
  [...corners, [-0.47, 0], [0.47, 0]],
];
function rotate(die, t) {
  const a = Math.PI / 2;
  const [rx, ry] = [
    [0, 0],
    [0, -a],
    [a, 0],
    [-a, 0],
    [0, a],
    [0, a * 2],
  ][die - 1];
  const spin = (1 - t) ** 2;
  const x = rx + TAU * spin,
    y = ry + TAU * 1.5 * spin,
    z = -0.13 + TAU * 0.5 * spin;
  const sx = Math.sin(x),
    cx = Math.cos(x),
    sy = Math.sin(y),
    cy = Math.cos(y),
    sz = Math.sin(z),
    cz = Math.cos(z);
  return ([u, v, w]) => {
    const v1 = v * cx - w * sx,
      w1 = w * cx + v * sx;
    const u1 = u * cy + w1 * sy,
      w2 = w1 * cy - u * sy;
    const u2 = u1 * cz - v1 * sz,
      v2 = v1 * cz + u1 * sz;
    // View down onto a lightly rotated die on the table.
    const xr = 0.334,
      yr = -0.346;
    const v3 = v2 * Math.cos(xr) - w2 * Math.sin(xr),
      w3 = v2 * Math.sin(xr) + w2 * Math.cos(xr);
    return [u2 * Math.cos(yr) + w3 * Math.sin(yr), v3, -u2 * Math.sin(yr) + w3 * Math.cos(yr)];
  };
}
export function upperFace(die) {
  const turn = rotate(die, 1);
  const heights = sides.map(([normal]) => turn(normal)[2]);
  return heights.indexOf(Math.max(...heights)) + 1;
}
export function paintDice(g, x, y, r, die, t, color) {
  const turn = rotate(die, t);
  const lift = Math.max(
    0,
    t < 0.68
      ? 1.95 * Math.sin((Math.PI * t) / 0.68)
      : t < 0.89
        ? 0.56 * Math.sin((Math.PI * (t - 0.68)) / 0.21)
        : 0.17 * Math.sin((Math.PI * (t - 0.89)) / 0.11),
  );
  oval(g, x, y + r * 0.94, r * (1.42 - lift * 0.19), r * 0.49, '#2c193f64');
  glow(g, x, y, r * 2.4, color + '93', color + '00');
  g.save();
  g.translate(x, y - r * lift);
  g.scale(r, r);
  const faces = sides
    .map(([n, u, v], i) => ({ n: turn(n), u: turn(u), v: turn(v), i }))
    .filter((f) => f.n[2] > 0.004)
    .sort((a, b) => a.n[2] - b.n[2]);
  for (const { n, u, v } of faces) {
    g.save();
    g.transform(u[0], u[1], v[0], v[1], n[0], n[1]);
    rect(g, -0.91, -0.91, 1.82, 1.82, 0.08, '#94552b', '#bd773c', 0.27);
    g.restore();
  }
  for (const { n, u, v, i } of faces) {
    g.save();
    g.transform(u[0], u[1], v[0], v[1], n[0], n[1]);
    const top = n[2] > 0.78,
      light = n[1] > 0.2;
    const fill = grad(
      g,
      -0.9,
      -0.9,
      0.5,
      1,
      top
        ? ['#ffffff', '#fff3d7', '#ffe4b1']
        : light
          ? ['#eac38b', '#c1804d']
          : ['#ffedc9', '#dba464'],
    );
    rect(g, -1, -1, 2, 2, 0.22, fill, '#f8ca8f', 0.048);
    rect(g, -0.944, -0.944, 1.888, 1.888, 0.19, null, top ? 'white' : '#f6c788', 0.023);
    for (const [px, py] of pips[i]) {
      const rad = i === 0 ? 0.276 : 0.172;
      oval(g, px, py + 0.03, rad, rad, '#ffffdc');
      oval(
        g,
        px,
        py,
        rad,
        rad,
        grad(g, px, py - rad, px, py + rad, i ? ['#161931', '#492e42'] : ['#ae1b33', '#ff6052']),
      );
    }
    g.restore();
  }
  g.restore();
}
