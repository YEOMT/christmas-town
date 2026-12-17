import test from 'node:test';
import assert from 'node:assert/strict';
import { roomName } from '../dist/room-core.js';
import { GAMES4, normalizeGame, createParty } from '../dist/party-core.js';
import { sampleBank } from '../dist/covenant-host.js';
import { reactionTrial } from '../dist/snow-games.js';
import { mainContent, footer } from '../dist/party-pages.js';

test('simultaneous arrivals keep distinct names with short suffixes in any packet order', () => {
  const all = ['a', 'b', 'c', 'd'].map((id) => ({
    id,
    joinedAt: 1,
    name: id === 'c' ? '별 2' : '별',
  }));
  for (const list of [all, [...all].reverse()]) {
    assert.deepEqual(
      all.map((p) => roomName(p, list)),
      ['별', '별 3', '별 2', '별 4'],
    );
    assert.equal(
      roomName(
        all[1],
        list.filter((p) => p.id !== 'a'),
      ),
      '별',
    );
  }
  const long = all.map((p) => ({ ...p, name: '눈'.repeat(16) }));
  assert.equal(roomName(long[1], long), '눈'.repeat(14) + ' 2');
});
test('the reaction message and official rounding match on both sides of the last positive score', () => {
  const rule = GAMES4.find((g) => g.id === 'reaction');
  for (let ms = 987; ms <= 1500; ms++) {
    const trial = reactionTrial(1);
    trial.show(8000, 1);
    const r = trial.strike(8000 + ms);
    assert.equal(r.status, ms === 1500 ? 'miss' : 'ok');
    const points = normalizeGame(rule, r.rawScore, r.status);
    if (ms === 987) assert.ok(points > 0);
    else if (ms < 1500) {
      assert.equal(r.rawScore, ms);
      assert.equal(points, 0);
      assert.match(r.detail, /0점/);
      assert.doesNotMatch(r.detail, /성공/);
    }
    assert.equal(trial.strike(9999), r);
  }
});
test('a spectator sees the next eligible stage, never a disabled quiz pad or readiness control', () => {
  const s = createParty([{ id: 'phone', name: '별' }], { phone: 't0' }, sampleBank());
  const viewer = { host: false, id: 'watch', inputs: {} };
  Object.assign(s, {
    phase: 'quiz',
    chapter: 3,
    question: { prompt: '문제', choices: ['A', 'B', 'C', 'D'] },
  });
  for (const phase of ['quiz', 'ready', 'game']) {
    s.phase = phase;
    const html = mainContent(s, viewer);
    assert.match(html, /4장부터 참여/);
    assert.doesNotMatch(html, /data-do="(?:answer|ready|practice)/);
    assert.equal(footer(s, viewer), '');
  }
  s.chapter = 5;
  assert.match(mainContent(s, viewer), /보너스 경기부터/);
  s.stageKind = 'bonus';
  assert.match(mainContent(s, viewer), /관람만/);
  s.retired = { watch: 'phone' };
  assert.match(mainContent(s, viewer), /기기를 교체/);
});
test('host shows the same three eligible reactions for partial readiness, includes valid zero but not a stale receipt', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const s = createParty(
    ids.map((id) => ({ id, name: id })),
    { a: 't0', b: 't1', c: 't2', d: 't3' },
    sampleBank(),
  );
  Object.assign(s, {
    phase: 'game',
    gameId: 'reaction',
    readyIds: ids.slice(0, 3),
    attempts: { a: 'A', b: 'B', c: 'C' },
  });
  const results = {
    a: { attemptId: 'A', rawScore: 0, status: 'early' },
    b: { attemptId: 'B' },
    c: { attemptId: 'C' },
  };
  const ctx = { id: 'host', host: true, inputs: { results }, control: true };
  assert.match(mainContent(s, ctx), /3\/3 기록 도착 · 1명 미참가/);
  results.c.attemptId = 'old';
  assert.match(mainContent(s, ctx), /2\/3 기록 도착 · 1명 미참가/);
  assert.match(footer(s, ctx), /data-do="next" disabled/);
});
