import { CHAPTERS, CLOSING, closingSteps, currentScene } from '../dist/journey-readings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { GAMES4 } from '../dist/party-core.js';
import { startLabel, deviceKey, deviceScore, deviceLabel } from '../dist/arcade-start.js';
import { dicePose } from '../dist/journey-art-dice.js';
import { CHRISTMAS_VERSES as verses } from '../dist/christmas-verses.js';

test('a common 4000ms epoch has no zero, extra clock or replay for late clients', () => {
  assert.deepEqual(
    [4000, 3001, 3000, 2001, 2000, 1001, 1000, 1, 0, -1].map((n) =>
      startLabel(5000, 5000 - n, '눈길 스키'),
    ),
    ['눈길 스키', '눈길 스키', '3', '3', '2', '2', '1', '1', '', ''],
  );
});
test('local scores ignore void or invalid receipts and respect profile, game and rule boundaries', () => {
  const r = GAMES4.find((g) => g.id === 'reaction');
  const value = (g, n, status = 'ok') => deviceScore(g, 300, { rawScore: n, status });
  for (const n of [0, -1, 1.5, 1710, NaN, 501]) assert.equal(value(r, n), 300);
  for (const status of ['technical', 'early', 'miss', 'left'])
    assert.equal(value(r, 199, status), 300);
  assert.equal(value(r, 200), 200);
  assert.match(deviceLabel(r, 200), /이 기기 최고 · 200 ms/);
  for (const g of GAMES4.filter((g) => ['ski', 'bowling'].includes(g.id))) {
    assert.equal(deviceScore(g, 5, { rawScore: 6, status: 'ok' }), 6);
    assert.equal(deviceScore(g, 6, { rawScore: 5, status: 'ok' }), 6);
    assert.notEqual(deviceKey('별', g), deviceKey('별', r));
    assert.notEqual(deviceKey('별', g), deviceKey('달', g));
    assert.notEqual(deviceKey('별', g), deviceKey('별', { ...g, version: g.version + 1 }));
  }
});
test('six stored rolls land square and flat even when the projection is oblique', () => {
  for (let i = 1; i <= 6; i++) {
    const { heights, floor, top } = dicePose(i);
    assert.equal(i, top);
    assert.ok(heights[top - 1] > 0.9999);
    assert.ok(floor[3] - floor[0] < 0.002 && Math.abs(floor[0]) < 1e-8 && floor[4] > 1.998);
    for (let t = 0; t <= 1; t += 0.01) assert.ok(dicePose(i, t).floor[0] >= -1e-9);
  }
});
test('12 NKRV notes keep the agreed IDs, references and checked GAE wording', () => {
  assert.equal(verses.length, 12);
  assert.equal(
    createHash('sha256')
      .update(JSON.stringify(verses.map((x) => [x.id, x.ref, x.text])))
      .digest('hex'),
    '16b6e9cb670b7c95962cb9e4700526e0e0cb54ffbd863937e7283a8d79d4abc6',
  );
  for (const v of verses) {
    assert.ok(v.location);
    assert.match(v.credit, /개역개정판 · 대한성서공회/);
    assert.ok(!('reflection' in v));
  }
});
test('chapter readings unlock after the matching reveal and the ending is verbatim', () => {
  assert.deepEqual(
    CHAPTERS.map((c) => c.scenes.map((v) => v.art)),
    [['creation', 'fall'], ['first-promise'], ['king'], ['prophecy'], ['nativity']],
  );
  assert.deepEqual(
    CHAPTERS.map((c) => Object.values(c.after || {}).map((v) => v.reference)),
    [
      [],
      ['창세기 7:17', '창세기 15:5', '출애굽기 14:21~22', '출애굽기 34:28'],
      [],
      [],
      ['마가복음 3:14', '고린도전서 15:3', '고린도전서 15:4'],
    ],
  );
  for (const chapter of [2, 5])
    for (const key of Object.keys(CHAPTERS[chapter - 1].after)) {
      const sceneIndex = Number(key),
        s = {
          chapter,
          phase: 'verse',
          sceneIndex,
          index: sceneIndex - 1,
          quiz: Array(sceneIndex - 1),
        };
      assert.throws(() => currentScene(s));
      s.quiz.push({ correct: 1 });
      assert.equal(currentScene(s), CHAPTERS[chapter - 1].after[key]);
    }
  assert.deepEqual(closingSteps, ['verse', 'prayer', 'farewell']);
  assert.deepEqual(CLOSING.prayer, {
    title: '영접기도문',
    text: '주 예수님, 저는 죄인입니다.\n\n예수님께서 내 죄를 위해서 십자가에서 죽으시고\n3일 만에 다시 사신 것을 내가 믿습니다.\n\n지금 이 시간 내 마음속에 오셔서\n영원토록 나를 다스려주세요.\n\n예수님 이름으로 기도합니다. 아멘.',
  });
  assert.equal(currentScene({ phase: 'epilogue', closingStep: 'invitation' }), CLOSING.verse);
});
