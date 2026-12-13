// Test driver only. The game exposes only manual axes and a short directional tap.
export function align(m, x, z, seconds = 2.5) {
  for (let step = 0; step < seconds * 100; step++) {
    const dx = x - m.claw.x,
      dz = z - m.claw.z;
    const length = Math.max(0.0275, Math.hypot(dx, dz));
    m.move(dx / length, dz / length);
    m.step(0.01);
  }
  m.move(0, 0);
}
