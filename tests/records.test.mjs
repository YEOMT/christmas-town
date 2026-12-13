import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshState,
  newPlayer,
  identifyHost,
  applyAction,
  makeKey,
  gameIds,
  visibleState,
} from '../dist/room-core.js';
import { standings } from '../dist/standings.js';
import {
  ARCADE_SCORE_TARGETS,
  LEGACY_GAME_IDS,
  ONE_BUTTON_VERSION,
  gameRulesVersion,
} from '../dist/score-rules.js';
function room(count = 2) {
  const state = freshState();
  for (let i = 0; i < count; i++)
    state.players.push(newPlayer(i.toString(16).padStart(24, '0'), { name: '친구' + i }, i));
  identifyHost(state);
  return state;
}
function complete(state, who, gameId, score, seconds = 2, overrides = {}) {
  const now = 10000;
  const attemptId = makeKey();
  applyAction(state, who, 'startAttempt', { gameId, attemptId }, now);
  const result = { attemptId, gameId, score, seconds, ...overrides };
  const target = ARCADE_SCORE_TARGETS[gameId];
  if (target && !Object.hasOwn(result, 'rawScore'))
    result.rawScore = Math.round((target * score) / 100);
  applyAction(state, who, 'finishAttempt', result, now + 5000);
  return result;
}
test('non-host can improve a record, retries are idempotent, ties use faster time', () => {
  const s = room(),
    id = s.players[1].id;
  const r = complete(s, id, 'gifts', 70);
  applyAction(s, id, 'finishAttempt', r, 15000);
  assert.equal(s.scores[0].rounds, 1);
  complete(s, id, 'gifts', 60);
  assert.equal(s.scores[0].total, 70);
  complete(s, id, 'gifts', 90);
  complete(s, id, 'gifts', 90, 1.5);
  assert.equal(s.scores[0].total, 90);
  assert.equal(s.scores[0].games.gifts.seconds, 1.5);
  complete(s, s.players[0].id, 'gifts', 90, 1.5);
  assert.deepEqual(
    standings(s.scores, 'gifts').map((p) => p.rank),
    [1, 1],
  );
});

test('v2 and v3 records preserve the previous result; older tabs cannot replace newer rules', () => {
  assert.equal(ONE_BUTTON_VERSION, 5);
  for (const gameId of gameIds.filter((id) => id !== 'tower')) {
    const s = room(),
      who = s.players[1].id;
    complete(s, who, gameId, 100, 1, { rawScore: 99999 });
    complete(s, who, gameId, 70, 2, { rawScore: 7000, rulesVersion: 2 });
    const entry = s.scores[0];
    assert.equal(entry.previousGames[gameId].rawScore, 99999);
    assert.equal(entry.games[gameId].rawScore, 7000);
    assert.equal(entry.games[gameId].rulesVersion, 2);
    complete(s, who, gameId, 100, 1, { rawScore: 999999 });
    assert.equal(entry.games[gameId].rawScore, 7000, 'an old tab must not overwrite the new rules');
    complete(s, who, gameId, 80, 2, { rawScore: 8000, rulesVersion: 2 });
    assert.equal(entry.games[gameId].rawScore, 8000);
    assert.equal(entry.previousGames[gameId].rawScore, 99999);
    complete(s, who, gameId, 60, 2, { rawScore: 6000, rulesVersion: 3 });
    assert.equal(entry.games[gameId].rulesVersion, 3);
    assert.equal(entry.games[gameId].rawScore, 6000);
    assert.equal(entry.previousGames[gameId].rawScore, 8000);
    assert.equal(entry.previousGames[gameId].rulesVersion, 2);
    for (const rulesVersion of [undefined, 1, 2]) {
      complete(s, who, gameId, 100, 1, { rawScore: 999999, rulesVersion });
      assert.equal(entry.games[gameId].rawScore, 6000, 'v1/v2 must not replace a v3 record');
      assert.equal(entry.previousGames[gameId].rawScore, 8000);
    }
    complete(s, who, gameId, 70, 2, { rawScore: 7000, rulesVersion: 3 });
    assert.equal(entry.games[gameId].rawScore, 7000);
    assert.equal(entry.previousGames[gameId].rawScore, 8000);
  }
});

test('starlight migrates to v5 while gifts keeps its v4 records', () => {
  for (const [gameId, oldVersion, rulesVersion] of [
    ['starlight', 4, 5],
    ['gifts', 3, 4],
  ]) {
    assert.equal(gameRulesVersion(gameId), rulesVersion);
    const s = room(),
      who = s.players[1].id;
    complete(s, who, gameId, 90, 2, { rulesVersion: oldVersion });
    const entry = s.scores[0],
      previous = structuredClone(entry.games[gameId]);
    complete(s, who, gameId, 60, 3, { rulesVersion });
    assert.deepEqual(entry.previousGames[gameId], previous);
    assert.equal(entry.games[gameId].rulesVersion, rulesVersion);
    assert.equal(entry.total, 60);
    complete(s, who, gameId, 100, 1, { rulesVersion: oldVersion });
    complete(s, who, gameId, 40, 2, { rulesVersion });
    assert.equal(entry.games[gameId].score, 60);
    assert.deepEqual(entry.previousGames[gameId], previous);
  }
});

test('gift tower scoring and its records remain unchanged', () => {
  const s = room(),
    who = s.players[1].id;
  complete(s, who, 'tower', 100, 2, { rawScore: 5500 });
  complete(s, who, 'tower', 10, 1, { rawScore: 500, rulesVersion: 2 });
  assert.equal(s.scores[0].games.tower.rawScore, 5500);
  assert.equal(s.scores[0].previousGames, undefined);
});
function official(s, id, gameId, score) {
  applyAction(s, s.hostId, 'start', { gameId }, 10000);
  const roundId = s.round.id;
  applyAction(
    s,
    id,
    'finish',
    { gameId, roundId, score, rawScore: (ARCADE_SCORE_TARGETS[gameId] * score) / 100, seconds: 3 },
    13000,
  );
  applyAction(s, s.hostId, 'end', { confirmRound: roundId }, 14000);
}
test('the three active games count toward 300 with a frozen ceremony snapshot', () => {
  const s = room(),
    id = s.players[1].id;
  assert.deepEqual([...gameIds].sort(), ['gifts', 'starlight', 'tower']);
  assert.deepEqual(Object.keys(ARCADE_SCORE_TARGETS).sort(), [...gameIds].sort());
  assert.equal(new Set(LEGACY_GAME_IDS).size, 1);
  for (const g of gameIds) official(s, id, g, 90);
  applyAction(s, s.hostId, 'publishResults', {}, 20000);
  complete(s, id, 'gifts', 100);
  assert.equal(s.scores[0].total, 280);
  assert.equal(s.finalResults.scores[0].total, 270);
  for (const g of gameIds) complete(s, id, g, 100);
  assert.equal(s.scores[0].total, 300);
  assert.equal(visibleState(s).finalResults.scores[0].total, 270);
});
test('server computes arcade mastery from raw points independently of submitted mastery', () => {
  for (const [gameId, target] of Object.entries(ARCADE_SCORE_TARGETS)) {
    const s = room(),
      who = s.players[1].id;
    complete(s, who, gameId, 99, 2, { rawScore: target / 2 });
    const entry = s.scores[0];
    assert.equal(entry.total, 50);
    assert.equal(entry.games[gameId].score, 50);
    assert.equal(entry.games[gameId].rawScore, target / 2);
    assert.equal(standings(s.scores, gameId)[0].points, target / 2);
    complete(s, who, gameId, 1, 2, { rawScore: target + 370 });
    assert.equal(entry.total, 100);
    assert.equal(entry.games[gameId].rawScore, target + 370);
  }
});
test('raw bests can improve after mastery caps, and identical raw records rank by time', () => {
  const s = room(3),
    [a, b, c] = s.players.map((p) => p.id);
  const game = 'tower',
    target = ARCADE_SCORE_TARGETS[game];
  complete(s, a, game, 1, 2, { rawScore: target });
  complete(s, a, game, 1, 4, { rawScore: target + 100 });
  complete(s, a, game, 1, 1, { rawScore: target + 99 });
  const winner = s.scores.find((p) => p.id === a);
  assert.equal(winner.total, 100);
  assert.equal(winner.games[game].rawScore, target + 100);
  assert.equal(winner.games[game].seconds, 4);
  complete(s, b, game, 100, 3, { rawScore: target + 100 });
  complete(s, c, game, 100, 3, { rawScore: target + 100 });
  assert.deepEqual(
    standings(s.scores, game).map((p) => [p.id, p.rank]),
    [
      [b, 1],
      [c, 1],
      [a, 3],
    ],
  );
  assert.deepEqual(
    standings(s.scores).map((p) => p.rank),
    [1, 1, 1],
  );
  complete(s, a, game, 1, 2, { rawScore: target + 100 });
  assert.equal(standings(s.scores, game)[0].id, a);
});
test('retired games cannot start as personal or official attempts', () => {
  const s = room();
  for (const gameId of [
    'race',
    'snowball',
    'escape',
    'bells',
    'pairs',
    'lanterns',
    'stars',
    'verse',
    'preparation',
  ]) {
    assert.throws(() => applyAction(s, s.hostId, 'start', { gameId }));
    assert.throws(() => applyAction(s, s.hostId, 'startAttempt', { gameId, attemptId: makeKey() }));
  }
  assert.equal(s.round, null);
});
test('malformed raw scores are rejected for every game; only legacy clients can omit raw scores', () => {
  const badValues = [undefined, null, '4', 2.5, NaN, Infinity, 1000001];
  for (const gameId of Object.keys(ARCADE_SCORE_TARGETS)) {
    for (const group of [false, true]) {
      const s = room(),
        who = s.players[1].id,
        attemptId = makeKey();
      const type = group ? 'finish' : 'finishAttempt';
      if (group) applyAction(s, s.hostId, 'start', { gameId }, 10000);
      else applyAction(s, who, 'startAttempt', { gameId, attemptId }, 10000);
      const payload = {
        gameId,
        score: 93,
        seconds: 2,
        ...(group ? { roundId: s.round.id } : { attemptId }),
      };
      const invalid = [...badValues, -1];
      for (const rawScore of invalid) {
        assert.throws(() => applyAction(s, who, type, { ...payload, rawScore }, 15000));
        assert.deepEqual(s.scores, []);
      }
      if (!LEGACY_GAME_IDS.includes(gameId)) {
        assert.throws(() => applyAction(s, who, type, payload, 15000));
        assert.deepEqual(s.scores, []);
      }
      const valid = { ...payload, rawScore: ARCADE_SCORE_TARGETS[gameId] };
      for (const score of [-1, 101, NaN, undefined]) {
        assert.throws(() => applyAction(s, who, type, { ...valid, score }, 15000));
        assert.deepEqual(s.scores, []);
      }
      applyAction(s, who, type, valid, 15000);
      applyAction(s, who, type, valid, 15500);
      assert.equal(s.scores[0].rounds, 1);
      assert.equal(s.scores[0].total, 100);
    }
  }
});
test('legacy records are preserved on disk without retired scores affecting the active board', () => {
  const s = room(),
    who = s.players[1];
  const originalGames = ['race', 'gifts', 'verse', 'escape', 'bells', 'pairs', 'lanterns', 'stars'];
  assert.equal(originalGames.length, 8);
  const games = Object.fromEntries(
    originalGames.map((id, i) => [
      id,
      { score: 80 + i, seconds: 2.38, roundId: 'old-' + id, at: i + 1 },
    ]),
  );
  const previous = structuredClone(games);
  const originalTotal = Object.values(games).reduce((sum, g) => sum + g.score, 0);
  const competitiveTotal = games.gifts.score;
  s.scores.push({ id: who.id, name: who.name, games, rounds: 8, total: originalTotal });
  assert.equal(visibleState(s).scores[0].total, competitiveTotal);
  assert.deepEqual(Object.keys(visibleState(s).scores[0].games).sort(), ['gifts']);
  assert.deepEqual(s.scores[0].games, previous);
  for (const gameId of LEGACY_GAME_IDS) {
    const equivalent = previous[gameId].score * 100;
    complete(s, who.id, gameId, 100, 1, { rawScore: equivalent - 1 });
    complete(s, who.id, gameId, 100, 3, { rawScore: equivalent });
  }
  complete(s, who.id, 'tower', 50);
  assert.deepEqual(s.scores[0].games.verse, previous.verse);
  for (const gameId of LEGACY_GAME_IDS) {
    assert.deepEqual(s.scores[0].games[gameId], previous[gameId]);
    assert.deepEqual(
      standings(s.scores, gameId).map((p) => [p.points, p.seconds]),
      [[previous[gameId].score * 100, 2.38]],
    );
  }
  assert.equal(s.scores[0].total, competitiveTotal + 50);
  complete(s, s.hostId, 'gifts', 0, 2.38, { rawScore: previous.gifts.score * 100 });
  assert.deepEqual(
    standings(s.scores, 'gifts').map((p) => p.rank),
    [1, 1],
  );
  complete(s, who.id, 'gifts', 0, 2, { rawScore: previous.gifts.score * 100 });
  assert.equal(standings(s.scores, 'gifts')[0].id, who.id);
  const modernRaw = previous.gifts.score * 100 + 1;
  complete(s, who.id, 'gifts', 0, 4, { rawScore: modernRaw });
  assert.equal(s.scores[0].games.gifts.rawScore, modernRaw);
  assert.equal(s.scores[0].games.gifts.seconds, 4);
  assert.equal(s.scores[0].games.gifts.score, previous.gifts.score);
  assert.deepEqual(s.scores[0].games.race, previous.race);
  assert.ok(!Object.hasOwn(s.scores[0].games.gifts, 'legacyConverted'));
  assert.equal(s.scores[0].total, competitiveTotal + 50);
});
test('retired-only results stay in storage without creating a zero-point podium entry', () => {
  const s = room();
  const player = s.players[1];
  const original = {
    id: player.id,
    name: player.name,
    total: 100,
    games: { verse: { score: 100 } },
    rounds: 1,
    latest: { gameId: 'verse', score: 100 },
  };
  s.scores.push(structuredClone(original));
  s.finalResults = {
    time: 500,
    scores: [{ id: player.id, name: player.name, total: 100, rounds: 1 }],
  };
  assert.equal(visibleState(s).finalResults, null);
  assert.deepEqual(visibleState(s).scores, []);
  assert.throws(() => applyAction(s, s.hostId, 'publishResults', {}));
  complete(s, s.hostId, 'gifts', 80);
  assert.throws(() => applyAction(s, s.hostId, 'publishResults', {}), /공식/);
  official(s, s.hostId, 'gifts', 40);
  applyAction(s, s.hostId, 'publishResults', {});
  assert.deepEqual(
    visibleState(s).finalResults.scores.map(({ id }) => id),
    [s.hostId],
  );
  assert.deepEqual(
    s.scores.find((entry) => entry.id === player.id),
    original,
  );
});
test('an older client can finish its existing individual or group session for supported legacy games', () => {
  for (const gameId of LEGACY_GAME_IDS)
    for (const group of [false, true]) {
      const s = room(),
        who = s.players[1].id;
      const action = group ? 'finish' : 'finishAttempt';
      const attemptId = makeKey();
      if (group) applyAction(s, s.hostId, 'start', { gameId }, 10000);
      else applyAction(s, who, 'startAttempt', { gameId, attemptId }, 10000);
      const payload = {
        gameId,
        seconds: 2.4,
        score: 83,
        ...(group ? { roundId: s.round.id } : { attemptId }),
      };
      assert.throws(() => applyAction(s, who, action, { ...payload, rawScore: null }, 14000));
      assert.throws(() => applyAction(s, who, action, { ...payload, score: 101 }, 14000));
      assert.deepEqual(s.scores, []);
      applyAction(s, who, action, payload, 14000);
      applyAction(s, who, action, payload, 15000);
      const entry = s.scores[0],
        migrated = entry.games[gameId];
      assert.deepEqual(
        [
          entry.total,
          entry.rounds,
          migrated.score,
          migrated.rawScore,
          migrated.seconds,
          migrated.legacyConverted,
        ],
        [83, 1, 83, 8300, 2.4, true],
      );
      complete(s, who, gameId, 5, 1, { rawScore: 8299 });
      assert.deepEqual(entry.games[gameId], migrated);
      complete(s, who, gameId, 5, 2, { rawScore: 8301 });
      assert.equal(entry.games[gameId].rawScore, 8301);
      assert.equal(entry.total, 83);
      assert.ok(!Object.hasOwn(entry.games[gameId], 'legacyConverted'));
    }
});
test('attempt owner, time bounds and numeric result are checked', () => {
  const s = room(),
    id = s.players[1].id,
    attemptId = makeKey();
  applyAction(s, id, 'startAttempt', { gameId: 'gifts', attemptId }, 10000);
  const result = { gameId: 'gifts', attemptId, score: 100, seconds: 1 };
  assert.throws(() => applyAction(s, s.hostId, 'finishAttempt', result, 13000));
  assert.throws(() => applyAction(s, id, 'finishAttempt', { ...result, score: 101 }, 13000));
  assert.throws(() => applyAction(s, id, 'finishAttempt', { ...result, seconds: 1000 }, 13000));
  assert.throws(() => applyAction(s, id, 'finishAttempt', result, 10010));
  assert.throws(() => applyAction(s, id, 'finishAttempt', result, 3610001));
});
test('sanctuary has thirty distinct seats and rejects occupied seats or excess entrants', () => {
  const s = room(31);
  for (let i = 0; i < 30; i++) {
    applyAction(s, s.players[i].id, 'enterArea', { area: 'church' });
    applyAction(s, s.players[i].id, 'seat', { seat: i });
  }
  assert.throws(() => applyAction(s, s.players[30].id, 'enterArea', { area: 'church' }));
  assert.throws(() => applyAction(s, s.players[0].id, 'seat', { seat: 1 }));
  applyAction(s, s.players[0].id, 'enterArea', { area: 'plaza' });
  applyAction(s, s.players[30].id, 'enterArea', { area: 'church' });
  applyAction(s, s.players[30].id, 'seat', { seat: 0 });
});
test('a late movement packet cannot restore an abandoned game avatar', () => {
  const s = room();
  applyAction(s, s.hostId, 'start', { gameId: 'gifts' });
  const id = s.players[1].id,
    roundId = s.round.id;
  applyAction(s, id, 'gameMove', {
    id: 'gifts',
    roundId,
    sequence: 10,
    status: 'left',
    x: 0.2,
    y: 0.2,
  });
  applyAction(s, id, 'gameMove', {
    id: 'gifts',
    roundId,
    sequence: 9,
    status: 'playing',
    x: 0.9,
    y: 0.9,
  });
  assert.equal(s.players[1].game.status, 'left');
});
