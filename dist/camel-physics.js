// Hit regions use the same 640 × 360 stage coordinates as the scene.
// The rider's feet are represented by one contact point. The outline around
// a prop is decorative, so its collision box fits just inside the silhouette.
const obstacles = [
  ['crate', 32, 39],
  ['hay', 32, 32],
  ['stream', 48, 5],
  ['pot', 23, 43],
  ['stone', 24, 44],
  ['plank', 32, 46],
];
const phases = [0.02, -0.13, 0.14, 0.06, -0.06, 0.12, -0.09];
export const JUMP_HEIGHT = 86;
export function jumpHeight(age, duration) {
  const t = age / duration;
  return t > 0 && t < 1 ? 4 * JUMP_HEIGHT * t * (1 - t) : 0;
}
export function raceCourse(seed) {
  const offset = Math.abs(Math.trunc(Number(seed) || 0)) % phases.length;
  let start = 0;
  return Array.from({ length: 18 }, (_, i) => {
    const stage = Math.floor(i / 6);
    const phase = phases[(i + offset) % phases.length];
    const duration = [2.7, 2.18, 1.78][stage] + phase * 0.9;
    const centre = duration * 0.48 + phase;
    const jump = [1.15, 0.95, 0.78][stage],
      speed = [205, 275, 355][stage];
    const impact = centre + jump / 2;
    const [type, half, height] = obstacles[(i + stage) % obstacles.length];
    // Solve the parabola for the launch window to draw on the ground.
    const wide = jump * 0.5 * Math.sqrt(1 - height / JUMP_HEIGHT) - half / speed;
    const wave = {
      i,
      start,
      stage,
      duration,
      centre,
      jump,
      speed,
      impact,
      type,
      half,
      height,
      wide,
      great: wide * 0.52,
    };
    start += duration;
    return wave;
  });
}
export function judgeJump(wave, launch) {
  if (!Number.isFinite(launch)) return 'miss';
  const age = wave.impact - launch;
  const halfTime = wave.half / wave.speed;
  // A parabolic jump is concave, so its minimum over the entire obstacle
  // occurs at one of the two edges, even if the renderer missed a frame.
  const clearance = Math.min(
    jumpHeight(age - halfTime, wave.jump),
    jumpHeight(age + halfTime, wave.jump),
  );
  if (clearance + 1e-8 < wave.height) return 'miss';
  return Math.abs(launch - wave.centre) <= wave.great ? 'perfect' : 'good';
}
