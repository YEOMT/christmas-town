import { createAlley } from '../dist/snow-bowling.js';
import assert from 'node:assert/strict';
for (const spin of [0, -1, 1])
  for (const power of [0.45, 0.8, 1]) {
    const rows = [];
    for (let i = -20; i <= 20; i++) {
      const scores = [];
      for (const hz of [60, 15]) {
        const a = createAlley();
        assert.ok(a.launch(i * 0.1, power, spin));
        let n = 0;
        while (a.rolling) {
          a.step(1 / hz);
          assert.ok(++n < 6 * hz);
        }
        scores.push(a.last.count);
        if (hz === 60)
          rows.push({
            aim: i,
            score: a.last.count,
            standing: a.pins.map((p) => Math.round(100 * p.position.x)),
          });
      }
      assert.equal(...scores);
    }
    console.log({
      spin,
      power,
      mean: rows.reduce((s, r) => s + r.score, 0) / 41,
      strikes: rows.filter((r) => r.score === 10).map((r) => r.aim),
    });
    if (spin === 0 && power >= 0.8) console.log(rows.filter((r) => Math.abs(r.aim) <= 7));
  }
