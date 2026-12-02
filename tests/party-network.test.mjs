import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  freshState,
  newPlayer,
  identifyHost,
  hydrateParty,
  visibleState,
} from '../dist/room-core.js';
import { NATIVITY_PIECES } from '../dist/nativity-model.js';

function room() {
  const state = freshState();
  state.players = ['host', 'guest', 'friend'].map((id, index) => ({
    ...newPlayer(String(index).padStart(24, '0'), { name: id }, index),
    id,
  }));
  state.event = { creatorId: 'host', name: '성탄 모임' };
  identifyHost(state);
  return state;
}
function board(state) {
  applyAction(
    state,
    'host',
    'party',
    {
      action: {
        type: 'setup',
        config: { id: 'party-test', seed: 7, teams: [{ name: '별빛' }, { name: '눈꽃' }] },
      },
    },
    1000,
  );
  applyAction(state, 'host', 'partyJoin', { teamId: 'team-1' }, 1100);
  applyAction(state, 'guest', 'partyJoin', { teamId: 'team-2' }, 1200);
}
function openMini(state, id = 'party-test-mini-1', gameId = 'tower') {
  const next = structuredClone(state.party);
  next.phase = 'mini-playing';
  next.mini = { id, gameId, seed: 1, results: {}, representatives: {}, playingTeamId: null };
  applyAction(state, 'host', 'party', { action: { type: 'restore', state: next } }, 2000);
  applyAction(state, 'host', 'party', { action: { type: 'resume' } }, 2000);
  return { partyId: next.id, miniId: id, gameId, teamId: 'team-2', rawScore: 8000, seconds: 20 };
}
test('only the room host controls the board; active minigames lock team assignments', () => {
  const state = room();
  assert.throws(
    () => applyAction(state, 'guest', 'party', { action: { type: 'setup', config: {} } }),
    /진행자/,
  );
  board(state);
  assert.throws(() => applyAction(state, 'guest', 'partyJoin', { teamId: 'team-6' }), /현재 행사/);
  openMini(state);
  assert.throws(() => applyAction(state, 'guest', 'partyJoin', { teamId: 'team-1' }), /바꿀 수/);
  assert.throws(() => applyAction(state, 'friend', 'partyJoin', { teamId: 'team-1' }), /끝난 뒤/);
  applyAction(state, 'guest', 'partyJoin', { teamId: 'team-2' });
  assert.equal(state.partyMembers.guest.partyId, 'party-test');
});
test('a team result is scoped to its current board, game and minigame and is immutable', () => {
  const state = room();
  board(state);
  const result = openMini(state);
  assert.throws(() => applyAction(state, 'host', 'partyResult', result), /내가 참가한 팀/);
  for (const patch of [{ partyId: 'old' }, { miniId: 'old' }, { gameId: 'race' }])
    assert.throws(
      () => applyAction(state, 'guest', 'partyResult', { ...result, ...patch }),
      /현재 미니게임/,
    );
  applyAction(state, 'guest', 'partyResult', result);
  applyAction(state, 'guest', 'partyResult', result);
  assert.equal(Object.keys(state.partyResults[result.miniId]).length, 1);
  assert.throws(
    () => applyAction(state, 'guest', 'partyResult', { ...result, rawScore: 9000 }),
    /이미 기록/,
  );
  openMini(state, 'party-test-mini-2');
  assert.throws(() => applyAction(state, 'guest', 'partyResult', result), /현재 미니게임/);
});
test('shared cooperative pieces use stored nearby positions and only leader/host finishes reading', () => {
  const state = room();
  const move = (who, point) =>
    applyAction(
      state,
      who,
      'questMove',
      { teamId: 'shared', ...point, direction: 'front', walking: false },
      3000,
    );
  move('guest', { x: 100, y: 100 });
  move('friend', { x: 120, y: 100 });
  assert.equal(state.questLeaders.shared, 'guest');
  assert.throws(
    () =>
      applyAction(state, 'guest', 'quest', {
        teamId: 'shared',
        action: { type: 'collect', pieceId: 0 },
        position: NATIVITY_PIECES[0],
      }),
    /가까이/,
  );
  assert.throws(() => move('guest', { x: NaN, y: 100 }), /위치/);
  for (const piece of NATIVITY_PIECES) {
    move('guest', piece);
    applyAction(state, 'guest', 'quest', {
      teamId: 'shared',
      action: { type: 'collect', pieceId: piece.id },
    });
    applyAction(state, 'guest', 'quest', {
      teamId: 'shared',
      action: { type: 'collect', pieceId: piece.id },
    });
  }
  assert.equal(state.quests.shared.revision, 5);
  assert.throws(
    () =>
      applyAction(state, 'friend', 'quest', {
        teamId: 'shared',
        action: { type: 'place', pieceId: 0, slot: 2 },
      }),
    /다시 맞춰/,
  );
  for (let pieceId = 0; pieceId < 5; pieceId++)
    applyAction(state, 'friend', 'quest', {
      teamId: 'shared',
      action: { type: 'place', pieceId, slot: pieceId },
    });
  assert.throws(
    () =>
      applyAction(state, 'friend', 'quest', {
        teamId: 'shared',
        action: { type: 'read', index: 0 },
      }),
    /대표/,
  );
  assert.throws(
    () =>
      applyAction(state, 'guest', 'quest', {
        teamId: 'shared',
        action: { type: 'read', index: 1 },
      }),
    /앞의 말씀/,
  );
  for (let index = 0; index < 5; index++)
    applyAction(state, 'guest', 'quest', { teamId: 'shared', action: { type: 'read', index } });
  assert.equal(state.quests.shared.complete, true);
  assert.equal(state.quests.shared.readCount, 5);
});
test('quest team boundaries and a new board prevent stale memberships from acting', () => {
  const state = room();
  board(state);
  const move = { teamId: 'team-1', x: 310, y: 376, direction: 'right', walking: true };
  assert.throws(() => applyAction(state, 'guest', 'questMove', move), /참가한 팀/);
  applyAction(state, 'host', 'questMove', move);
  applyAction(state, 'host', 'quest', {
    teamId: 'team-1',
    action: { type: 'collect', pieceId: 0 },
  });
  applyAction(
    state,
    'host',
    'party',
    {
      action: { type: 'setup', config: { id: 'new-party', teams: [{ name: 'A' }, { name: 'B' }] } },
    },
    9000,
  );
  assert.deepEqual(state.partyMembers, {});
  assert.deepEqual(state.quests, {});
  assert.throws(
    () => applyAction(state, 'guest', 'questMove', { ...move, teamId: 'team-2' }),
    /참가한 팀/,
  );
});
test('Firebase empty collections hydrate safely and legacy verse points stay outside new totals', () => {
  const state = room();
  board(state);
  const stored = structuredClone(state.party);
  delete stored.history;
  delete stored.recentActions;
  for (const team of stored.teams) {
    delete team.items;
    delete team.members;
  }
  state.party = hydrateParty(stored);
  applyAction(state, 'host', 'party', { action: { type: 'roll' } });
  assert.equal(state.party.phase, 'rolling');
  state.scores.push({
    id: 'guest',
    name: '친구',
    total: 180,
    games: { verse: { score: 100 }, tower: { score: 80 } },
  });
  assert.equal(visibleState(state).scores[0].total, 80);
  assert.equal(state.scores[0].games.verse.score, 100);
});

test('quest avatars disappear on exit and a remaining participant becomes reading leader', () => {
  const state = room();
  const position = { teamId: 'shared', x: 310, y: 376, direction: 'front', walking: false };
  applyAction(state, 'guest', 'questMove', position);
  applyAction(state, 'friend', 'questMove', position);
  assert.equal(state.questLeaders.shared, 'guest');
  applyAction(state, 'guest', 'questLeave');
  assert.equal(state.questLeaders.shared, 'friend');
  assert.equal(state.questPlayers.guest, undefined);
  state.players = state.players.filter((p) => p.id !== 'friend');
  assert.deepEqual(visibleState(state).questPlayers, {});
  applyAction(state, 'host', 'questMove', position);
  assert.equal(state.questLeaders.shared, 'host');
});

test('protected snowball targets can produce negative team scores without invalidating the result', () => {
  const state = room();
  board(state);
  const tower = openMini(state);
  assert.throws(
    () => applyAction(state, 'guest', 'partyResult', { ...tower, rawScore: -1 }),
    /점수/,
  );
  const snowball = openMini(state, 'party-test-mini-2', 'snowball');
  applyAction(state, 'guest', 'partyResult', { ...snowball, rawScore: -500 });
  assert.equal(state.partyResults[snowball.miniId]['team-2'].rawScore, -500);
});
