import assert from 'node:assert/strict';
import test from 'node:test';
import { NAME_THREE, shuffledQuestionIds } from '../dist/name-three.js';
import {
  BOARD_TILES,
  PARTY_MINIGAMES,
  createParty,
  partyElapsed,
  partyStandings,
  reduceParty,
  validatePartySnapshot,
} from '../dist/party-model.js';

const teams = [
  { name: '별빛', members: ['하나', '두리', '세희'] },
  { name: '눈빛', members: ['푸름', '다솜'] },
  { name: '달빛', members: ['보리'] },
];
function start(config = {}) {
  return createParty({ id: 'test', teams, seed: 124, ...config }, 1000);
}
function act(s, type, fields = {}, now = 2000) {
  return reduceParty(s, { type, ...fields }, now);
}
function done(s) {
  return act(s, 'moveDone', { motionId: s.pendingMovement.id });
}
function roll(s, values) {
  const rolling = act(s, 'roll');
  return act(rolling, 'diceResult', { rollId: rolling.roll.id, values });
}
function land(s, faces) {
  return done(act(roll(s, faces), 'advance'));
}
function position(s, id, n) {
  return act(s, 'correct', { teamId: id, position: n });
}
function beforeMini() {
  let s = start({ miniEvery: 1 });
  for (const _ of teams) {
    s = land(s, [6]);
    s = act(s, 'next');
  }
  return s;
}
function submitMini(s, id, points, seconds) {
  return act(s, 'miniScore', { miniId: s.mini.id, teamId: id, rawScore: points, seconds });
}

test('24 spaces have the requested distribution; the seeded deck contains 150+ unique, answerable questions', () => {
  const counts = Object.fromEntries(
    [...new Set(BOARD_TILES.map((t) => t.type))].map((type) => [
      type,
      BOARD_TILES.filter((t) => t.type === type).length,
    ]),
  );
  assert.deepEqual(counts, { start: 1, name3: 10, event: 5, item: 3, normal: 3, choice: 2 });
  assert.deepEqual(
    BOARD_TILES.map((t) => t.index),
    Array.from({ length: 24 }, (_, i) => i),
  );
  assert.ok(NAME_THREE.length >= 150);
  for (const key of ['id', 'prompt'])
    assert.equal(new Set(NAME_THREE.map((q) => q[key])).size, NAME_THREE.length);
  for (const q of NAME_THREE) {
    assert.ok(q.category && q.examples.length >= 3);
    assert.equal(new Set(q.examples).size, q.examples.length);
  }
  assert.deepEqual(shuffledQuestionIds(97), shuffledQuestionIds(97));
  assert.notDeepEqual(shuffledQuestionIds(97), shuffledQuestionIds(98));
  assert.deepEqual(new Set(shuffledQuestionIds(97)), new Set(NAME_THREE.map((q) => q.id)));
});

test('a settled physical roll determines the distance once; stale, malformed or repeated results cannot move another sled', () => {
  let s = act(start(), 'roll');
  for (const values of [[0], [7], [1, 4], [2.2], ['4'], []])
    assert.throws(() => act(s, 'diceResult', { rollId: s.roll.id, values }));
  assert.throws(() => act(s, 'diceResult', { rollId: 'previous-roll', values: [4] }));
  const settled = { id: 'read-top', rollId: s.roll.id, values: [4] };
  s = act(s, 'diceResult', settled);
  assert.strictEqual(act(s, 'diceResult', settled), s);
  assert.equal(s.roll.total, 4);
  assert.equal(s.teams[0].position, 0);
  s = act(s, 'advance', { id: 'advance-once' });
  assert.strictEqual(act(s, 'advance', { id: 'advance-once' }), s);
  assert.equal(s.teams[0].rolls, 1);
  assert.equal(s.pendingMovement.to, 4);
  assert.throws(() => act(s, 'moveDone', { motionId: 'stale' }));
  const motion = s.pendingMovement.id;
  s = act(s, 'moveDone', { motionId: motion, id: 'arrival' });
  assert.strictEqual(act(s, 'moveDone', { motionId: motion, id: 'arrival' }), s);
  assert.equal(s.teams[0].position, 4);
  assert.equal(s.phase, 'item');
  assert.equal(s.teams[1].position, 0);
});

test('Name 3 rotates between visits, passes advance the speaker, and hosts can correct an accepted answer', () => {
  let s = land(start(), [1]);
  const first = s.question.id;
  assert.equal(s.phase, 'name3-think');
  assert.equal(s.question.first, 0);
  assert.strictEqual(act(s, 'tick', {}, 6999), s);
  s = act(s, 'tick', {}, 7000);
  assert.equal(s.question.deadline, 27000);
  assert.equal(s.phase, 'name3-answer');
  s = act(s, 'help');
  assert.equal(s.question.actor, 1);
  s = act(s, 'answer', { accepted: 1 });
  assert.equal(s.question.actor, 2);
  s = act(s, 'answer', { accepted: 2 });
  assert.equal(s.question.actor, 3);
  s = act(s, 'answer', { accepted: 1 });
  assert.equal(s.question.actor, 2);
  s = act(s, 'answer', { accepted: 3 });
  assert.equal(s.phase, 'name3-review');
  s = act(s, 'quizDone');
  assert.equal(s.pendingMovement.trigger, false);
  s = done(s);
  assert.equal(s.teams[0].position, 3);
  assert.equal(BOARD_TILES[3].type, 'name3');
  assert.equal(s.phase, 'turn-end');
  assert.equal(s.questionIndex, 1);
  s = act(s, 'next');
  for (let i = 0; i < 2; i++) s = act(land(s, [6]), 'next');
  s = land(s, [2]);
  assert.equal(s.phase, 'name3-think');
  assert.equal(s.question.first, 1);
  assert.notEqual(s.question.id, first);
});

test('0/1/2/3 accepted answers yield exactly 0/0/1/2 spaces and do not chain; a depleted deck can be restored', () => {
  for (const [n, bonus] of [
    [0, 0],
    [1, 0],
    [2, 1],
    [3, 2],
  ]) {
    let s = land(start(), [1]);
    s = act(s, 'tick', {}, s.question.deadline);
    s = act(s, 'tick', {}, s.question.deadline);
    assert.equal(s.phase, 'name3-review');
    s = act(s, 'answer', { accepted: n });
    s = act(s, 'quizDone');
    if (bonus) s = done(s);
    assert.equal(s.teams[0].position, 1 + bonus);
    assert.equal(s.phase, 'turn-end');
    assert.equal(s.questionIndex, 1);
  }
  const nearEnd = start();
  nearEnd.questionIndex = nearEnd.deck.length;
  const empty = land(nearEnd, [1]);
  assert.equal(empty.phase, 'turn-end');
  assert.equal(empty.questionIndex, empty.deck.length);
  assert.deepEqual(validatePartySnapshot(empty), empty);
});

test('shields consume once on an adverse event and preserve a beneficial event or a safe route', () => {
  // Search actual landing outcomes to exercise the event selector and shield dispatcher together.
  function drawEvent(negative) {
    for (let seed = 1; seed < 80; seed++) {
      let s = start({ seed });
      s.teams[0].items = ['shield'];
      s = act(s, 'useItem', { item: 'shield' });
      s = land(s, [2]);
      if (negative ? s.event.move < 0 : s.event.id === 'reindeer') return s;
    }
    throw Error('event fixture not found');
  }
  let s = act(drawEvent(true), 'eventDone');
  assert.ok(s.event.blocked);
  assert.equal(s.phase, 'turn-end');
  assert.equal(s.teams[0].position, 2);
  assert.equal(s.teams[0].shield, false);
  s = act(drawEvent(false), 'eventDone');
  assert.equal(s.pendingMovement.to, 5);
  s = done(s);
  assert.equal(s.phase, 'turn-end');
  assert.equal(s.teams[0].shield, true);
  s = position(start(), 'team-1', 7);
  s.teams[0].shield = true;
  s = land(s, [2]);
  assert.equal(s.phase, 'choice');
  s = done(act(s, 'choose', { route: 'safe' }));
  assert.equal(s.teams[0].position, 10);
  assert.equal(s.phase, 'turn-end');
  assert.equal(s.teams[0].shield, true);
});

test('double, rewind and booster respect die counts and two-slot inventory replacement', () => {
  let s = start();
  s.teams[0].items = ['double', 'rewind'];
  s = act(s, 'useItem', { item: 'double' });
  s = act(s, 'roll');
  assert.equal(s.roll.count, 2);
  assert.throws(() => act(s, 'diceResult', { rollId: s.roll.id, values: [3] }));
  s = act(s, 'diceResult', { rollId: s.roll.id, values: [1, 6] });
  const old = s.roll.id;
  s = act(s, 'useItem', { item: 'rewind' });
  assert.equal(s.roll.count, 2);
  assert.notEqual(s.roll.id, old);
  assert.throws(() => act(s, 'diceResult', { rollId: old, values: [6, 6] }));
  s = act(s, 'diceResult', { rollId: s.roll.id, values: [4, 5] });
  s = done(act(s, 'advance'));
  assert.equal(s.teams[0].rolls, 1);
  assert.equal(s.teams[0].position, 9);
  assert.deepEqual(s.teams[0].items, []);
  s = start();
  s.teams[0].items = ['booster', 'double'];
  s = act(s, 'useItem', { item: 'booster' });
  assert.throws(() => act(s, 'useItem', { item: 'double' }));
  s = land(s, [1]);
  assert.equal(s.teams[0].position, 4);
  assert.equal(s.roll.total, 4);
  assert.equal(s.roll.count, 1);
  s.teams[0].items = ['booster', 'shield'];
  const offer = s.itemOffer;
  assert.throws(() => act(s, 'takeItem'));
  assert.deepEqual(act(s, 'takeItem', { replace: 1 }).teams[0].items, ['booster', offer]);
  assert.deepEqual(act(s, 'takeItem', { skip: true }).teams[0].items, ['booster', 'shield']);
});

test('all teams get the same minigame, seed, and tie policy; bonuses run one sled at a time without activating landing tiles', () => {
  let s = beforeMini();
  assert.equal(s.phase, 'mini-intro');
  assert.ok(PARTY_MINIGAMES.includes(s.mini.gameId));
  assert.equal(PARTY_MINIGAMES.includes('verse'), false);
  assert.throws(() => act(s, 'miniSelect', { gameId: 'verse' }));
  s = act(s, 'miniSelect', { gameId: 'gifts' });
  const { seed, id } = s.mini;
  assert.equal(s.mini.representatives['team-1'], '하나');
  s = act(s, 'miniOpen');
  assert.throws(() => act(s, 'miniAwards'));
  s = submitMini(s, 'team-2', 1840, 37.21);
  s = submitMini(s, 'team-1', 1840, 37.21);
  s = submitMini(s, 'team-3', 1840, 37.22);
  assert.equal(s.phase, 'mini-results');
  assert.equal(s.mini.seed, seed);
  assert.equal(s.mini.id, id);
  s = act(s, 'miniAwards', { id: 'award' });
  assert.strictEqual(act(s, 'miniAwards', { id: 'award' }), s);
  assert.deepEqual(
    s.mini.awards.map((a) => [a.rank, a.bonus]),
    [
      [1, 3],
      [1, 3],
      [3, 1],
    ],
  );
  for (const [i, t] of teams.entries()) {
    assert.equal(s.pendingMovement.teamId, 'team-' + (i + 1));
    assert.equal(s.pendingMovement.trigger, false);
    s = done(s);
  }
  assert.equal(s.phase, 'ready');
  assert.equal(s.round, 2);
  assert.equal(s.miniCount, 1);
  assert.deepEqual(
    s.teams.map((t) => t.position),
    [9, 9, 7],
  );
  assert.deepEqual(
    s.teams.map((t) => t.representative),
    [1, 1, 1],
  );
  assert.deepEqual(
    partyStandings(s).map((t) => t.rank),
    [1, 1, 3],
  );
});

test('negative snowball team scores remain rankable and complete the bonus round without changing other games', () => {
  let s = act(beforeMini(), 'miniSelect', { gameId: 'snowball' });
  s = act(s, 'miniOpen');
  assert.throws(() => submitMini(s, 'team-1', -100001, 60));
  assert.throws(() => submitMini(s, 'team-1', NaN, 60));
  s = submitMini(s, 'team-1', -250, 60);
  s = submitMini(s, 'team-2', -35, 60);
  s = submitMini(s, 'team-3', 0, 60);
  assert.equal(s.phase, 'mini-results');
  assert.equal(validatePartySnapshot(s).mini.results['team-1'].rawScore, -250);
  s = act(s, 'miniAwards');
  assert.deepEqual(
    s.mini.awards.map((a) => [a.teamId, a.rank, a.bonus]),
    [
      ['team-3', 1, 3],
      ['team-2', 2, 2],
      ['team-1', 3, 1],
    ],
  );
  while (s.phase === 'moving') s = done(s);
  assert.equal(s.phase, 'ready');
  for (const gameId of PARTY_MINIGAMES.filter((id) => id !== 'snowball')) {
    const other = act(beforeMini(), 'miniSelect', { gameId });
    assert.throws(() => submitMini(other, 'team-1', -1, 60), gameId);
  }
});

test('first finish preserves the rest of the round; overshoots and final tied ranks retain their full distance', () => {
  let s = start();
  for (const t of s.teams) s = position(s, t.id, 22);
  for (const [i, face] of [3, 5, 5].entries()) {
    s = land(s, [face]);
    assert.equal(s.finishingRound, 1);
    assert.equal(s.phase, 'turn-end');
    s = act(s, 'next');
    assert.equal(s.phase, i === 2 ? 'finished' : 'ready');
  }
  assert.deepEqual(
    partyStandings(s).map((t) => [t.id, t.position, t.rank]),
    [
      ['team-2', 27, 1],
      ['team-3', 27, 1],
      ['team-1', 25, 3],
    ],
  );
  assert.deepEqual(
    s.teams.map((t) => t.rolls),
    [1, 1, 1],
  );
  assert.throws(() => act(s, 'roll'));
});

test('crossing the finish during minigame awards waits for every queued move', () => {
  let s = beforeMini();
  for (const t of s.teams) s = position(s, t.id, 22);
  for (let i = 0; i < 3; i++) s = submitMini(s, s.teams[i].id, 100 - i, 30);
  s = act(s, 'miniAwards');
  assert.deepEqual(
    s.mini.awards.map((a) => a.bonus),
    [3, 2, 1],
  );
  s = done(s);
  assert.equal(s.finishingRound, 1);
  assert.equal(s.phase, 'moving');
  assert.deepEqual(
    s.teams.map((t) => t.position),
    [25, 22, 22],
  );
  s = done(s);
  assert.equal(s.phase, 'moving');
  s = done(s);
  assert.equal(s.phase, 'finished');
  assert.deepEqual(
    s.teams.map((t) => t.position),
    [25, 24, 23],
  );
});

test('pause / export / restore / resume preserves remaining question time and does not charge offline time', () => {
  let s = land(start(), [1]);
  s = act(s, 'tick', {}, 7000);
  s = act(s, 'pause', {}, 11000);
  assert.equal(partyElapsed(s, 32000), 10);
  assert.throws(() => act(s, 'answer', { accepted: 1 }, 32000));
  const copy = JSON.parse(JSON.stringify({ ...s, snapshotAt: 12000 }));
  s = act(null, 'restore', { state: copy }, 110000);
  assert.equal(s.pausedAt, 110000);
  assert.equal(partyElapsed(s, 120000), 10);
  assert.equal(s.question.deadline - s.pausedAt, 16000);
  s = act(s, 'resume', {}, 120000);
  assert.equal(s.question.deadline, 136000);
  assert.equal(partyElapsed(s, 120000), 10);
  assert.strictEqual(act(s, 'tick', {}, 135999), s);
  assert.equal(act(s, 'tick', {}, 136000).phase, 'name3-review');
  const bad = { ...copy, turnIndex: 99 };
  assert.throws(() => act(s, 'restore', { state: bad }));
  assert.equal(s.phase, 'name3-answer');
});
