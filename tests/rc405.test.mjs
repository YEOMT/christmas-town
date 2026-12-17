import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../dist/party-core.js';
import { sampleBank } from '../dist/covenant-host.js';
import { resultCSV } from '../dist/party-client.js';
const bank = sampleBank();
function fixture(n = 4, bonus = false) {
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: '별' + i })),
    teams = Object.fromEntries(players.map((p, i) => [p.id, 't' + (i % 4)]));
  let s = core.createParty(players, teams, bank),
    now = 20000;
  function act(type = 'next', inputs = {}, params = {}) {
    return (s = core.advance(
      s,
      { type, ...params },
      { bank, players, hostId: 'host', now, inputs },
    ));
  }
  act();
  act();
  const answer = () =>
    act('next', {
      answers: Object.fromEntries(
        Object.keys(s.roster).map((u) => [u, { answer: bank[(s.round - 1) * 4 + s.index].answer }]),
      ),
    });
  for (let i = 0; i < 4; i++) {
    answer();
    act();
  }
  act('skip');
  assert.equal(s.phase, 'ready');
  if (bonus) {
    s.gameId = 'tower';
    s.stageKind = 'bonus';
    s.round = s.chapter = 5;
    s.rulesVersion = core.activeGame(s).version;
    s.roundId = 'bonus';
  }
  function start(count = n) {
    act('next', {
      ready: Object.fromEntries(
        Object.keys(s.roster)
          .slice(0, count)
          .map((u) => [u, { ok: true }]),
      ),
    });
    now = s.startsAt + 2;
  }
  function receipts(count = n) {
    return {
      results: Object.fromEntries(
        Object.keys(s.attempts)
          .slice(0, count)
          .map((id, i) => [
            id,
            {
              attemptId: s.attempts[id],
              gameId: s.gameId,
              rulesVersion: s.rulesVersion,
              rawScore: i === 0 ? 0 : 150,
              status: 'ok',
            },
          ]),
      ),
    };
  }
  return {
    act,
    start,
    answer,
    players,
    receipts,
    expire: () => (now = s.endsAt + 15001),
    get s() {
      return s;
    },
  };
}
test('ready cannot be closed as a zero or replay a delayed close', () => {
  const f = fixture();
  assert.throws(() => f.act('skip'));
  f.start(0);
  assert.deepEqual(Object.keys(f.s.attempts), Object.keys(f.s.roster));
  assert.throws(() => f.act('skip'));
  assert.equal(f.s.ledger.length, 0);
});
test('reaction admits the full roster even with partial legacy ready inputs', () => {
  const f = fixture(4);
  f.start(3);
  const a = f.receipts();
  assert.equal(Object.keys(f.s.attempts).length, 4);
  const info = core.gameProgress(f.s, a);
  assert.deepEqual([info.expected.length, info.received.length, info.absent.length], [4, 4, 0]);
  f.act('next', a);
  assert.ok(!f.s.review);
  assert.equal(f.s.ledger[0].individual.p3.result.status, 'ok');
  const g = fixture(8);
  g.start(7);
  g.act('next', g.receipts());
  assert.equal(
    g.s.scoreEvents.find((e) => e.kind === 'game' && e.deltaByTeam.t3 != null).deltaByTeam.t3,
    40,
  );
});
for (const bonus of [false, true])
  for (const count of [0, 2, 4])
    test('review and rematch keep prior score events ' + bonus + ' ' + count, () => {
      const f = fixture(4, bonus),
        before = structuredClone(f.s.teams),
        events = structuredClone(f.s.scoreEvents);
      f.start();
      const prior = f.receipts(),
        packet = f.receipts(count);
      if (count < 4) assert.throws(() => f.act('next', packet));
      f.expire();
      f.act('next', packet);
      assert.equal(f.s.review, count < 4);
      if (count < 4) {
        assert.deepEqual(f.s.scoreEvents, events);
        assert.throws(() => f.act());
        f.act('approve');
        assert.throws(() => f.act('approve'));
      }
      if (count) assert.equal(f.s.ledger[0].individual.p0.result.status, 'ok');
      f.act('rematch');
      assert.deepEqual(f.s.teams, before);
      assert.deepEqual(
        f.s.scoreEvents.filter((e) => !e.void),
        events,
      );
      f.start();
      assert.throws(() => f.act('next', prior));
      f.act('next', f.receipts());
      assert.equal(f.s.ledger.length, 1);
      assert.equal(
        f.s.scoreEvents.filter((e) => ['game', 'bonus'].includes(e.kind) && !e.void).length,
        4,
      );
    });
test('late last result is rechecked before closing', () => {
  const f = fixture();
  f.start();
  const partial = f.receipts(3);
  assert.throws(() => f.act('next', partial));
  f.expire();
  f.act('next', f.receipts());
  assert.equal(f.s.review, false);
});
for (const n of [4, 16])
  test(
    'approved device replacement preserves one team seat and prior individual points ' + n,
    () => {
      const f = fixture(n);
      f.start();
      f.act('next', f.receipts());
      const before = structuredClone(f.s.ledger);
      const swap = () => f.act('replace', {}, { from: 'p1', to: 'new' });
      assert.throws(swap);
      f.players.push({ id: 'new', name: '별1' });
      swap();
      assert.throws(swap);
      assert.deepEqual(f.s.ledger, before);
      f.act();
      assert.equal(Object.keys(f.s.roster).length, n);
      assert.equal(f.s.roster.new, 't1');
      assert.equal(f.s.roster.p1, undefined);
      assert.equal(core.standings4(f.s).people.find((p) => p.id === 'new').points, 80);
      f.act();
      f.answer();
      assert.ok(f.s.scoreEvents.slice(-4).every((e) => Object.values(e.deltaByTeam)[0] === 10));
      assert.match(resultCSV({ ...f.s, finalResults: core.standings4(f.s) }), /별1/);
      for (let i = 1; i <= 4; i++) {
        f.act();
        f.act();
        if (i < 4) f.answer();
      }
      assert.equal(f.s.phase, 'board');
      assert.notEqual(f.s.paths.t1.rep, 'p1');
    },
  );
