const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function stickVector(x, y) {
  const r = Math.hypot(x, y);
  if (r <= 0.14) return { x: 0, y: 0 };
  const k = Math.min(1, (r - 0.14) / 0.86) / r;
  return { x: x * k, y: y * k };
}
export function heading(x, y, yaw) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    k = Math.max(1, Math.hypot(x, y));
  return { x: (x * c + y * s) / k, y: (y * c - x * s) / k };
}
export function orbit(area, pose, dx, dy) {
  const limit = area === 'plaza' ? Infinity : (Math.PI * (area === 'church' ? 30 : 22)) / 180;
  pose.yaw = clamp(pose.yaw - dx * 0.008, -limit, limit);
  pose.tilt =
    area === 'plaza' ? clamp(pose.tilt + dy * 0.12, -10, 19) : clamp(pose.tilt + dy * 0.09, -4, 9);
}
