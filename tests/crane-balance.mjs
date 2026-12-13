import { align } from './crane-fixture.mjs';
import { createCraneModel, GIFT_NAMES } from '../dist/party-crane-model.js';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const n = Number(process.argv[2]) || 20,
  names = Object.keys(GIFT_NAMES),
  trials = [];
function run(m, seed, id, group, offset = 0) {
  const o = m.objects.find((o) => o.id === id),
    p = o.body.position;
  const x = p.x,
    z = p.z;
  align(m, x + offset, z);
  let top = 0,
    span = m.elapsed,
    extras = m.deliveries.length;
  assert.ok(m.drop());
  while (m.phase !== 'aim' && !m.finished) {
    m.step(0.05);
    top = Math.max(top, p.y);
    assert.ok(m.elapsed - span < 9);
  }
  const result = o.delivered
    ? 'delivered'
    : top > 1.4
      ? 'slipped'
      : top > 0.85
        ? 'tilted'
        : 'blocked';
  trials.push({
    seed,
    group,
    id,
    offset,
    x: +x.toFixed(2),
    z: +z.toFixed(2),
    top: +top.toFixed(2),
    result,
    others: m.deliveries.slice(extras).filter((k) => k !== id),
  });
}
for (let seed = 1; seed <= n; seed++) {
  for (const id of names) run(createCraneModel(seed, { only: id }), seed, id, 'isolated');
  const mixed = createCraneModel(seed);
  assert.equal(mixed.items.size, 0);
  assert.ok(mixed.objects.every((o) => o.body.position.y > 0 && o.body.position.y < 2.8));
  for (let i = 0; i < 3; i++) run(mixed, seed, names[(seed + (seed % 2 ? i : 2 * i)) % 3], 'mixed');
  run(createCraneModel(seed), seed, names[seed % 3], 'offset', seed % 2 ? -0.26 : 0.34);
  run(
    createCraneModel(seed),
    seed,
    ['cat', 'sheep', 'bear', 'penguin', 'snowman'][seed % 5],
    'toy',
  );
}
const counts = {};
for (const t of trials) {
  const key = t.group + ' ' + t.id,
    c = (counts[key] ??= { delivered: 0 });
  c[t.result] = (c[t.result] || 0) + 1;
}
console.log(counts);
writeFileSync(
  n === 20 ? 'evidence/crane-balance.json' : 'test-results/balance.json',
  JSON.stringify({ counts, trials }, null, 2) + '\n',
);
for (const id of names)
  assert.ok(counts['isolated ' + id].delivered >= 0.9 * n, id + ' center shots');
assert.ok(trials.some((t) => t.group === 'toy' && t.result === 'delivered'));
assert.ok(trials.some((t) => t.group === 'offset' && t.result !== 'delivered'));
