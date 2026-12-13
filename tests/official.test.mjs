import { freshState, newPlayer, applyAction, visibleState, makeKey } from '../dist/room-core.js';
import { roundPhase } from '../dist/round-policy.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('official 10 never borrows personal 80, confirmed movement keeps the receipt', () => {
  const s = freshState(),
    a = makeKey(),
    b = makeKey(),
    gameId = 'tower',
    attemptId = makeKey();
  s.hostId = a;
  s.players = [a, b].map((id) => newPlayer(id, { name: id }));
  const act = (who, type, p, t) => applyAction(s, who, type, p, t);
  act(b, 'startAttempt', { attemptId, gameId }, 1000);
  act(b, 'finishAttempt', { attemptId, gameId, seconds: 5, score: 80, rawScore: 4000 }, 6000);
  assert.deepEqual(visibleState(s).officialScores, []);
  act(a, 'start', { gameId, durationSeconds: 90 }, 8000);
  const roundId = s.round.id,
    end = s.round.endsAt;
  assert.ok(Number.isInteger(visibleState(s).round.layoutSeed));
  assert.equal(roundPhase(s.round, end - 1), 'play');
  assert.equal(roundPhase(s.round, end), 'settle');
  assert.throws(() => act(a, 'hostTravel', { area: 'church' }, end));
  assert.throws(() => act(a, 'end', { confirmRound: makeKey() }, end));
  const p = { roundId, gameId, seconds: 75, score: 10, rawScore: 500 };
  act(b, 'finish', p, end + 1000);
  act(b, 'finish', { ...p, rawScore: 4000 }, end + 1300);
  act(a, 'hostTravel', { area: 'church', confirmRound: roundId }, end + 2000);
  act(a, 'publishResults', {}, end + 3000);
  assert.equal(s.scores[0].total, 80);
  assert.equal(s.finalResults.scores[0].total, 10);
  assert.equal(visibleState(s).officialScores[0].rounds, 1);
  act(a, 'start', { gameId, durationSeconds: 90 }, end + 5000);
  assert.throws(() => act(b, 'finish', p, end + 6000));
  act(a, 'pauseChat', { paused: true }, end + 6000);
  assert.throws(() => act(b, 'chat', { text: 'x', playerId: a }, end + 6100));
  act(a, 'chat', { text: '공식 공지' }, end + 6100);
  assert.equal(s.chat.at(-1).playerId, a);
});
