import { ellipse as oval, rect, grad, glow } from './party-paint.js';
const TAU = Math.PI * 2;
// +Z is world up. Project the oriented cube only after resolving contact.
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
    z = TAU * 0.5 * spin;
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
    return [u2, v2, w2];
  };
}
export function dicePose(die, t = 1) {
  const turn = rotate(die, t);
  const heights = sides.map(([n]) => turn(n)[2]);
  const support = heights.slice(0, 3).reduce((sum, v) => sum + Math.abs(v), 0);

  // Use opposite Z faces so every corner is counted once.
  const floor = [
    ...corners.flatMap(([u, v]) =>
      [-1, 1].map((z) => support + turn([Math.sign(u), Math.sign(v), z])[2]),
    ),
  ].sort((a, b) => a - b);
  return { turn, heights, support, floor, top: heights.indexOf(Math.max(...heights)) + 1 };
}
export function upperFace(die) {
  return dicePose(die).top;
}
export function paintDice(g, x, y, r, die, t, color) {
  const pose = dicePose(die, t);
  const tilt = 0.52,
    yaw = 0.034;
  function turn(axis) {
    const [a, b, z] = pose.turn(axis),
      u = a * Math.cos(yaw) - b * Math.sin(yaw),
      v = a * Math.sin(yaw) + b * Math.cos(yaw);
    return [u, v * Math.cos(tilt) - z * Math.sin(tilt), v * Math.sin(tilt) + z * Math.cos(tilt)];
  }
  const lift = Math.max(
    0,
    t < 0.68
      ? 1.95 * Math.sin((Math.PI * t) / 0.68)
      : t < 0.89
        ? 0.56 * Math.sin((Math.PI * (t - 0.68)) / 0.21)
        : 0.17 * Math.sin((Math.PI * (t - 0.89)) / 0.11),
  );
  x -= r * 1.76 * (1 - t) ** 2;
  oval(g, x, y + r * 0.87, r * (1.51 - lift * 0.19), r * 0.87, '#24142e73');
  if (lift < 0.1) oval(g, x, y + r * 0.87, r * 1.26, r * 0.77, '#1c142a99');
  glow(g, x, y, r * 2.4, color + '93', color + '00');
  g.save();
  g.translate(x, y - r * (lift + pose.support - 1) * Math.sin(tilt));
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
    const top = pose.heights[i] > 0.78,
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
