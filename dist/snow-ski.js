const STEP = 1 / 120;
const limit = (a, b, x) => Math.max(a, Math.min(b, x));
export const skiSpeed = (t) => 12 + 0.3 * t + 0.0025 * t * t;
function slalom(seed) {
  let state = (seed >>> 0) ^ 0x6d769fed;
  const next = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const objects = [];
  for (let i = 0; i < 30; i++) {
    const z = 16 + i * 26;
    const sign = i % 2 ? -1 : 1,
      x = (4.08 + next() * 1.08) * sign;
    const golden = [8, 12, 17, 22, 27].includes(i);
    const width = golden ? 1.48 : 3.18 - 0.038 * i;
    objects.push({ kind: 'gate', z, x, width, golden });
    // An S turn through the next gate is always clear on the inside.
    if (i > 0)
      objects.push({
        kind: next() > 0.45 ? 'pine' : 'rock',
        z: z + 6 + next() * 3,
        x: -sign * (5 + next() * 2),
        width: 1.21,
      });
    if (i > 6 && i % 3 !== 1)
      objects.push({ kind: 'pine', z: z + 11, x: sign * (6.15 + next()), width: 1.21 });
    if (i >= 12 && i % 2 === 0)
      objects.push({ kind: 'rock', z: z + 17, x: -0.2 * sign, width: 1.21 });
  }
  return objects;
}
export function createSlalom(seed, practice = false) {
  const m = {
    objects: slalom(seed),
    x: 0,
    z: 0,
    v: 0,
    lean: 0,
    dir: 1,
    time: 0,
    gates: 0,
    golden: 0,
    crashes: 0,
    score: 0,
    slow: 0,
    immune: 0,
    resetX: 0,
    done: false,
    event: null,
  };
  let carry = 0,
    index = 0;
  const duration = practice ? 16 : 40;
  m.tap = () => {
    if (!m.done) m.dir *= -1;
  };
  const crash = (target) => {
    if (m.immune > 0) return;
    m.slow = 0.6;
    m.immune = 1.1;
    m.crashes++;
    m.resetX = limit(-5, 5, target);
    m.dir = m.x > m.resetX ? -1 : 1;
    m.event = { type: 'crash', at: m.time };
  };
  m.step = (seconds) => {
    carry += seconds;
    while (!m.done && carry + 1e-9 >= STEP) {
      carry -= STEP;
      m.time = Math.min(duration, m.time + STEP);
      m.lean += limit(-10 * STEP, 10 * STEP, m.dir - m.lean);
      m.immune = Math.max(0, m.immune - STEP);
      m.slow = Math.max(0, m.slow - STEP);
      m.v =
        skiSpeed(m.time) * (m.slow > 0 ? 1 - 0.83 * Math.sin(((m.slow / 0.6) * Math.PI) / 2) : 1);
      if (m.slow > 0.25) m.x += (m.resetX - m.x) * STEP * 7;
      else m.x += m.lean * m.v * 0.446 * STEP;
      m.z += m.v * STEP;
      if (Math.abs(m.x) >= 8.65) {
        m.x = limit(-8.65, 8.65, m.x);
        crash(Math.sign(m.x) * 4.7);
      }
      while (index < m.objects.length && m.z >= m.objects[index].z) {
        const o = m.objects[index++],
          inside = Math.abs(m.x - o.x) < o.width;
        if (o.kind === 'gate') {
          o.pass = inside;
          if (inside) {
            m.gates++;
            if (o.golden) m.golden++;
            m.event = { type: o.golden ? 'gold' : 'gate', at: m.time };
          } else m.event = { type: 'miss', at: m.time };
        } else if (inside) crash(m.x > o.x ? o.x + 2.8 : o.x - 2.8);
      }
      m.score = Math.max(0, Math.round(m.z) + m.gates * 60 + m.golden * 80 - m.crashes * 15);
      if (m.time >= duration - 1e-8) m.done = true;
    }
  };
  return m;
}
