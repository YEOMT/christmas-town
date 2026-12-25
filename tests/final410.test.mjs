import test from 'node:test';
import assert from 'node:assert/strict';
import { speedBonus } from '../dist/party-core.js';
import { gameRanks } from '../dist/party-pages.js';
import { treeAnchor } from '../dist/tree-layout.js';
test('quiz credits active time only and never rewards a missing receipt or extension', () => {
  const state = {
    startsAt: 1000,
    endsAt: 21000,
    config: { quizSeconds: 10 },
    quizPauses: [[3000, 5000]],
  };
  assert.deepEqual(
    [undefined, 999, 1000, 6000, 11000, 18000, 22000].map((at) => speedBonus(state, at)),
    [0, 0, 5, 4, 1, 0, 0],
  );
});
test('ties, reaction and absences', () => {
  const entry = (game, rawScore, status = 'ok') => ({ game, result: { status, rawScore } });
  const individual = {
    a: entry(0, 0, 'missing'),
    b: entry(12, 400),
    c: entry(12, 300),
    d: entry(12, 300),
    e: entry(15, 100),
  };
  assert.deepEqual(
    gameRanks({ individual, gameId: 'reaction' }).map((x) => [x.id, x.rank]),
    [
      ['e', 1],
      ['c', 2],
      ['d', 2],
      ['b', 4],
      ['a', null],
    ],
  );
  assert.equal(gameRanks({ individual, gameId: 'ski' })[1].id, 'b');
});
test('tree faces rotate around trunk and line up again in the editor', () => {
  const p = { x: 0.5, y: 0.6 },
    front = treeAnchor(p),
    seen = new Set();
  for (let face = 0; face < 8; face++) {
    const item = { ...p, face },
      a = treeAnchor(item);
    seen.add(a.x.toFixed(3) + ',' + a.z.toFixed(3));
    assert.deepEqual(treeAnchor(item, 0, face), front);
  }
  assert.equal(seen.size, 8);
});
