import test from 'node:test';
import assert from 'node:assert/strict';
import { createParty, advance, teamNames, standings4, beginGame } from '../dist/party-core.js';
import { sampleBank } from '../dist/party-content.js';
import { SIZE, TILES, balances, book, resolveBoard, recoverScores } from '../dist/journey-tiles.js';
const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id }));
const roster = { a: 't0', b: 't1', c: 't2', d: 't3' };
const bank = sampleBank(2);
function fixture(from = 0, credits = {}) {
  const s = createParty(players, roster, bank);
  Object.assign(s, {
    round: 1,
    roundId: 'r',
    phase: 'board',
    boardTurnIndex: 1,
    boardTurnId: 'r1',
    roster,
    turns: [],
    quiz: [],
    gameId: s.config.games[0].id,
  });
  const t = s.teams[0];
  Object.assign(t, { distance: from, position: from % 20, laps: Math.floor(from / 20) });
  s.departure = structuredClone(s.teams);
  s.paths.t0 = { rep: 'a', from: t.position, turnId: 'r1' };
  if (Object.keys(credits).length) book(s, 'seed', 'quiz', credits, 't0', 0);
  return s;
}
function roll(s, die = 1, random = 0) {
  resolveBoard(s, 't0', { ok: true }, 15, (max) => (max === 6 ? die - 1 : random));
  return s.paths.t0;
}
test('the START gate pays once on exact landings, crossings and express moves, never on spawn', () => {
  assert.equal(SIZE, 20);
  assert.equal(TILES.filter((t) => t === 'start').length, 1);
  for (const [from, die, distance, score] of [
    [0, 1, 1, 5],
    [18, 4, 22, 20],
    [19, 1, 20, 20],
    [39, 1, 40, 20],
    [17, 1, 20, 20],
  ]) {
    const s = fixture(from);
    const p = roll(s, die);
    if (p.awaitBox) {
      assert.equal(s.teams[0].score, 20);
      assert.throws(() => roll(s, die));
      resolveBoard(s, 't0', { box: 0 }, 16, () => 0);
    }
    assert.equal(p.reward, score);
    assert.equal(p.steps, distance - from);
    const t = s.teams[0];
    assert.equal(t.distance, distance);
    assert.equal(t.position, distance % 20);
    assert.equal(t.laps, Math.floor(distance / 20));
    assert.equal(t.rollCount, 1);
    assert.equal(s.scoreEvents.filter((e) => e.kind === 'lap').length, from ? 1 : 0);
    const saved = JSON.stringify(s);
    assert.throws(() => roll(s));
    assert.equal(JSON.stringify(s), saved);
    const restored = JSON.parse(saved);
    restored.teams[0].score = 1000;
    assert.equal(recoverScores(restored).teams[0].score, score);
    assert.equal(standings4(restored).teams[0].points, score);
  }
});
test('snow, gold, four gift values and luck use actual capped, once-only amounts', () => {
  for (const [from, base, random, delta] of [
    [2, 3, 0, -3],
    [2, 20, 0, -5],
    [11, 20, 0, -10],
    [11, 0, 0, 0],
    [6, 0, 0, 10],
    [8, 8, 0, -8],
    [8, 22, 0, -10],
    [8, 1, 1, 15],
  ]) {
    const s = fixture(from, { t0: base });
    assert.equal(roll(s, 1, random).reward, delta);
    assert.equal(balances(s).t0, base + delta);
  }
  for (let i = 0; i < 4; i++) {
    const s = fixture(1);
    roll(s);
    assert.throws(() => resolveBoard(s, 't0', { box: 3 }, 10, () => 0));
    resolveBoard(s, 't0', { box: 2 }, 11, () => i);
    assert.equal(balances(s).t0, 5 * ((i + 2) % 4));
    assert.throws(() => resolveBoard(s, 't0', { box: 2 }, 12, () => i));
  }
});
test('one shield absorbs a loss or transfer, a tied leader is selected by stable id, sharing excludes absent teams', () => {
  const safe = fixture(3);
  roll(safe);
  assert.equal(safe.teams[0].shieldCharges, 1);
  const loss = fixture(11, { t0: 20 });
  loss.teams[0].shieldCharges = 1;
  assert.equal(roll(loss).reward, 0);
  assert.equal(loss.teams[0].shieldCharges, 0);
  for (const n of [0, 3, 11]) {
    const s = fixture(5, { t1: n, t2: n });
    roll(s);
    const transfer = s.scoreEvents.at(-1);
    assert.equal(transfer.targetTeam, 't1');
    assert.equal(balances(s).t0, Math.min(n, 5));
    assert.equal(balances(s).t1, Math.max(0, n - 5));
    assert.equal(balances(s).t2, n);
    assert.equal(s.scoreEvents.length, 2);
    const replay = structuredClone(s);
    replay.scoreEvents.push(transfer);
    assert.throws(() => balances(replay));
  }
  const shield = fixture(5, { t3: 12 });
  shield.teams[3].shieldCharges = 1;
  roll(shield);
  assert.equal(balances(shield).t3, 12);
  assert.equal(shield.teams[3].shieldCharges, 0);
  const share = fixture(10);
  share.roster = { a: 't0', b: 't1', d: 't3' };
  roll(share);
  assert.deepEqual(balances(share), { t0: 5, t1: 2, t2: 0, t3: 2 });
});
test('normalized team names, zero ties, stale turns and incompatible sessions', () => {
  const s = fixture();
  assert.deepEqual(
    standings4(s).teams.map((t) => t.rank),
    [1, 1, 1, 1],
  );
  for (const n of ['', '한', '기 쁨', '<b>', 'x'.repeat(13)])
    assert.throws(() => teamNames([n, '기쁨', '사랑', '소망']));
  assert.equal(teamNames(['  큰  별 ', '기쁨', '사랑', '소망'])[0], '큰 별');
  s.boardTurnId = 'r2';
  assert.throws(() => roll(s));
  s.config.edition = 401;
  assert.throws(() => advance(s, { type: 'skip' }, { now: 3 }));
});
test('technical failure blocks progression until approval, void or rematch without doubling credit', () => {
  const s = fixture();
  roll(s);
  beginGame(s, 20);
  const results = Object.fromEntries(
    players.map(({ id }) => [
      id,
      {
        attemptId: s.attempts[id],
        gameId: s.gameId,
        rulesVersion: s.config.games[0].version,
        status: id === 'a' ? 'technical' : 'ok',
        rawScore: 0,
      },
    ]),
  );
  const ctx = { now: s.endsAt + 1, players, bank, inputs: { results }, hostId: 'host' };
  const result = advance(s, { type: 'next' }, ctx);
  assert.ok(result.review);
  assert.throws(() => advance(result, { type: 'next' }, ctx));
  const approved = advance(result, { type: 'approve' }, ctx);
  assert.equal(approved.scoreEvents.filter((e) => e.kind === 'game').length, 4);
  assert.throws(() => advance(approved, { type: 'approve' }, ctx));
  const again = advance(result, { type: 'rematch' }, ctx);
  assert.equal(again.phase, 'ready');
  assert.equal(again.teams[0].score, 5);
  const cancelled = advance(result, { type: 'void' }, ctx);
  assert.equal(cancelled.teams[0].score, 0);
  assert.equal(cancelled.teams[0].distance, 0);
});
