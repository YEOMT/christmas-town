import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  freshState,
  identifyHost,
  newPlayer,
  CAFE_ENTRY,
  visibleState,
} from '../dist/room-core.js';
import { RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';
function room(count = 2) {
  const state = freshState();
  state.players = Array.from({ length: count }, (_, index) =>
    newPlayer(index.toString(16).padStart(24, '0'), { name: '친구' + index }, 1000 + index),
  );
  state.event = { creatorId: state.players[0].id, name: '성탄 모임' };
  return identifyHost(state);
}
test('only host travels the room, safely moves from church to cafe and ends official activity', () => {
  const state = room(),
    [host, guest] = state.players;
  assert.throws(() => applyAction(state, guest.id, 'hostTravel', { area: 'cafe' }, 2000), /진행자/);
  applyAction(state, host.id, 'hostTravel', { area: 'church' }, 2000);
  applyAction(state, guest.id, 'seat', { seat: 3 }, 2100);
  applyAction(state, host.id, 'start', { gameId: 'tower' }, 2200);
  assert.throws(() => applyAction(state, host.id, 'hostTravel', { area: 'cafe' }, 2300), /미제출/);
  applyAction(state, host.id, 'hostTravel', { area: 'cafe', confirmRound: state.round.id }, 2300);
  assert.equal(state.round, null);
  assert.ok(!('questPlayers' in state));
  for (const player of state.players) {
    assert.equal(player.area, 'cafe');
    assert.equal(player.seat, null);
    assert.equal(player.x, CAFE_ENTRY.x);
    assert.equal(player.y, CAFE_ENTRY.y);
    assert.equal(player.travelId, state.travel.id);
  }
  assert.equal(state.travel.expiresAt, 32300);
  assert.deepEqual(Object.keys(state.travel.memberIds), [host.id, guest.id]);
  applyAction(state, guest.id, 'enterArea', { area: 'plaza' });
  assert.equal(guest.area, 'plaza');
});
test('church gathering rejects over capacity without moving a subset', () => {
  const state = room(31),
    before = structuredClone(state);
  assert.throws(() => applyAction(state, state.hostId, 'hostTravel', { area: 'church' }), /30명/);
  assert.deepEqual(state, before);
  applyAction(state, state.hostId, 'hostTravel', { area: 'cafe' });
  assert.equal(state.players.filter((p) => p.area === 'cafe').length, 31);
});
test('fixed ribbon collection uses area and stored pose and is once per player per location', () => {
  const state = room(),
    [host, guest] = state.players,
    location = RIBBON_LOCATIONS[0];
  assert.throws(
    () => applyAction(state, guest.id, 'ribbonCollect', { ribbonId: 'made-up' }),
    /리본/,
  );
  assert.throws(
    () =>
      applyAction(state, guest.id, 'ribbonCollect', {
        ribbonId: location.id,
        position: location.at,
      }),
    /가까이/,
  );
  applyAction(state, guest.id, 'move', { ...location.at, direction: 'left' });
  applyAction(state, guest.id, 'ribbonCollect', { ribbonId: location.id }, 3000);
  const note = structuredClone(state.ribbons[guest.id][location.id]);
  applyAction(state, guest.id, 'ribbonCollect', { ribbonId: location.id }, 5000);
  assert.deepEqual(state.ribbons[guest.id][location.id], note);
  assert.equal(note.ownerId, guest.id);
  assert.equal(note.earnedAt, 3000);
  applyAction(state, host.id, 'move', { ...location.at, direction: 'left' });
  applyAction(state, host.id, 'ribbonCollect', { ribbonId: location.id }, 6000);
  assert.notEqual(state.ribbons[host.id][location.id].ownerId, note.ownerId);
  const chapel = RIBBON_LOCATIONS.find((p) => p.area === 'church');
  applyAction(state, guest.id, 'move', { ...chapel.at, direction: 'left' });
  assert.throws(
    () => applyAction(state, guest.id, 'ribbonCollect', { ribbonId: chapel.id }),
    /가까이/,
  );
  state.players = state.players.filter((p) => p.id !== guest.id);
  assert.deepEqual(visibleState(state).ribbons[guest.id][location.id], note);
});
test('official timed round has a synchronized ready period, deadline and bounded result grace', () => {
  const state = room(),
    [host, guest] = state.players;
  for (const durationSeconds of [0, 14, 15, 60, 79, 601, 60.5, NaN])
    assert.throws(
      () => applyAction(state, host.id, 'start', { gameId: 'tower', durationSeconds }, 10000),
      /경기 시간/,
    );
  assert.throws(
    () => applyAction(state, guest.id, 'start', { gameId: 'tower', durationSeconds: 60 }, 10000),
    /진행자/,
  );
  applyAction(state, host.id, 'start', { gameId: 'tower', durationSeconds: 80 }, 10000);
  const round = state.round;
  assert.deepEqual([round.forced, round.startsAt, round.endsAt], [true, 14000, 94000]);
  const result = {
    gameId: 'tower',
    roundId: round.id,
    score: 50,
    rawScore: 5000,
    seconds: 60,
    rulesVersion: 3,
  };
  assert.throws(() => applyAction(state, guest.id, 'finish', result, 13999), /제출 시간/);
  applyAction(
    state,
    guest.id,
    'gameMove',
    { id: 'tower', roundId: round.id, x: 0.2, y: 0.4 },
    94001,
  );
  assert.equal(guest.game, null);
  assert.throws(
    () => applyAction(state, guest.id, 'finish', { ...result, seconds: 83 }, 95000),
    /제출 시간/,
  );
  assert.throws(() => applyAction(state, guest.id, 'finish', result, 109001), /제출 시간/);
  applyAction(state, guest.id, 'finish', result, 109000);
  applyAction(state, guest.id, 'finish', result, 115000);
  assert.equal(state.scores[0].rounds, 1);
  applyAction(state, host.id, 'start', { gameId: 'gifts', durationSeconds: 70 }, 115001);
  assert.notEqual(state.round.id, round.id);
});
test('untimed legacy official rounds retain their existing finish behavior', () => {
  const state = room();
  applyAction(state, state.hostId, 'start', { gameId: 'tower' }, 1000);
  assert.equal(state.round.endsAt, undefined);
  applyAction(
    state,
    state.hostId,
    'finish',
    { gameId: 'tower', roundId: state.round.id, score: 50, rawScore: 5000, seconds: 120 },
    999999,
  );
  assert.equal(state.scores.length, 1);
});
