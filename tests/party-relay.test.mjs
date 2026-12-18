import test from 'node:test';
import assert from 'node:assert/strict';
import { hallAuthority, hallClient } from '../dist/party-relay.js';
import { GAMES4, pendingAction, routeNodes } from '../dist/party-core.js';
import { sampleBank } from '../dist/covenant-host.js';

// Match the relay transports: the host receives each change, a visitor sees
// only their own submissions, and no client owns references to room state.
function room(t) {
  let now = 1_900_000_000_000;
  t.mock.method(Date, 'now', () => now);
  const teams = { a: 't0', b: 't1', c: 't2', d: 't3' };
  const town = {
    event: { creatorId: 'host' },
    players: ['host', ...Object.keys(teams), 'late', 'outside'].map((id) => ({ id, name: id })),
  };
  const clients = {},
    packets = {};
  const authority = hallAuthority(town, (to) => {
    for (const [id, client] of Object.entries(clients))
      if (!to || id === 'host' || id === to)
        client.receive(structuredClone(authority.snapshot(id)));
  });
  function connect(id) {
    clients[id]?.close();
    const client = hallClient(async (req) => authority.act(id, structuredClone(req)));
    client.receive(structuredClone(authority.snapshot(id)));
    client.subscribe((packet) => {
      packets[id] = packet;
    });
    clients[id] = client;
  }
  for (const { id } of town.players) connect(id);
  const state = () => packets.host.state;
  const move = (type = 'next', extra = {}) =>
    clients.host.commit(state(), null, null, { type, ...extra });
  const submit = (id, type, value, expected = state()) => clients[id].submit(expected, type, value);
  const bank = sampleBank();
  const open = () => clients.host.create({ config: { quizSeconds: 15, sample: false } }, bank);
  return {
    authority,
    town,
    clients,
    packets,
    teams,
    state,
    move,
    submit,
    bank,
    open,
    connect,
    advanceClock: (ms) => {
      now += ms;
    },
  };
}

test('separate room: automatic entry, late receipt, missing review, rematch and approved transfer', async (t) => {
  const { state, clients, move, submit, open, teams, advanceClock, connect } = room(t);
  await open();
  for (const u of Object.keys(teams)) await clients[u].enter(state());
  await move('next', { teams });
  await move();
  await move();
  for (let i = 0; i < 4; i++) {
    await move('skip');
    await move();
  }
  await move('skip');
  assert.equal(state().phase, 'ready');
  await assert.rejects(move('skip'));
  const ready = state();
  await move();
  const game = state();
  await assert.rejects(clients.host.commit(ready, null, null, { type: 'skip' }));
  assert.equal(Object.keys(game.attempts).length, 4);
  await assert.rejects(submit('d', 'starts', {}));
  for (const u of ['a', 'b', 'c']) await submit(u, 'starts', { attemptId: game.attempts[u] });
  const receipt = (u) => ({
    attemptId: game.attempts[u],
    gameId: 'reaction',
    rulesVersion: 1,
    status: 'ok',
    rawScore: 150,
    seconds: 1,
    detail: '',
  });
  advanceClock(5000);
  await submit('a', 'results', receipt('a'));
  await assert.rejects(move());
  advanceClock(7500);
  await submit('b', 'results', receipt('b'));
  await assert.rejects(move());
  advanceClock(30000);
  await move();
  assert.equal(state().review, true);
  assert.equal(state().ledger[0].individual.c.result.status, 'missing');
  assert.equal(state().ledger[0].individual.d.result.status, 'missing');
  await move('rematch');
  assert.deepEqual(state().paths, game.paths);
  await move();
  assert.notEqual(state().attempts.a, game.attempts.a);
  await assert.rejects(submit('a', 'results', receipt('a'), game));
  advanceClock(50000);
  await move();
  assert.ok(state().review);
  await move('approve');
  await assert.rejects(move('approve'));
  await clients.late.enter(state());
  await move('replace', { from: 'b', to: 'late' });
  await assert.rejects(move('replace', { from: 'b', to: 'late' }));
  connect('b');
  await move();
  assert.deepEqual(state().roster, { a: 't0', late: 't1', c: 't2', d: 't3' });
  await move();
  await assert.rejects(submit('b', 'answers', { answer: 0 }));
  await submit('late', 'answers', { answer: 0 });
});
test('the hall opens only for the host, admits visitors explicitly and keeps the quiz bank private', async (t) => {
  const { town, authority, clients, packets, open, bank, move, state, submit } = room(t);
  await assert.rejects(clients.a.create({ config: { quizSeconds: 15 } }, bank));
  await assert.rejects(clients.host.create({ config: { quizSeconds: 15 } }, bank.slice(1)));
  town.round = { id: 'town-game' };
  await assert.rejects(open());
  town.round = null;
  await open();
  const lobby = state();
  assert.equal(lobby.phase, 'lobby');
  assert.ok(packets.host.control);
  assert.deepEqual(packets.host.bank, bank);
  assert.equal(packets.a.bank, null);
  assert.equal(packets.a.control, false);
  await assert.rejects(open());
  await assert.rejects(clients.host.enter(lobby));
  await assert.rejects(move());
  await assert.rejects(clients.a.commit(lobby, null, null, { type: 'abort' }));
  const serial = packets.host.serial;
  await clients.a.enter(lobby);
  assert.deepEqual(packets.host.visits, { a: lobby.sessionId });
  assert.deepEqual(packets.b.visits, { b: null });
  const stale = authority.act('host', { ...lobby, serial, op: 'commit', cmd: { type: 'abort' } });
  assert.equal(stale.ok, false);
  await assert.rejects(move('next', { teams: { a: 't8' } }));
  await move('next', { teams: { a: 't1', b: 't2', host: 't3' } });
  assert.deepEqual(Object.keys(state().participants), ['a']);
  await move();
  await move();
  assert.deepEqual(state().roster, { a: 't1' });
  await assert.rejects(submit('outside', 'answers', { answer: 0 }));
  await assert.rejects(submit('host', 'answers', { answer: 0 }));
  await move('abort');
  await assert.rejects(clients.a.enter(state()));
  await open();
  assert.notEqual(state().sessionId, lobby.sessionId);
  assert.deepEqual(packets.host.visits, {});
  await assert.rejects(clients.b.enter(lobby));
  town.closed = true;
  await assert.rejects(clients.a.enter(state()));
});

test('five chapters + bonus freeze membership, accept one attempt, score once and preserve awards', async (t) => {
  const { clients, packets, teams, state, move, submit, bank, open, connect, advanceClock } =
    room(t);
  await open();
  for (const id of Object.keys(teams)) await clients[id].enter(state());
  await move('next', { teams });
  await move();
  for (const [i, g] of GAMES4.entries()) {
    assert.equal(state().round, Math.min(5, i + 1));
    const ids = Object.keys(state().roster);
    assert.deepEqual(ids.sort(), i ? [...Object.keys(teams), 'late'] : Object.keys(teams));
    if (i < 5) {
      while (state().phase === 'verse') await move();
      for (let j = 0; j < 4; j++) {
        const q = bank[i * 4 + j];
        const s = state();
        assert.equal(s.phase, 'quiz');
        assert.deepEqual(packets.b.state.question, { prompt: q.prompt, choices: q.choices });
        const correct = { answer: q.answer };
        const wrong = { answer: (q.answer + 1) % q.choices.length };
        if (!i && !j) {
          await clients.late.enter(s);
          await assert.rejects(submit('late', 'answers', correct));
          await move('pause');
          advanceClock(2700);
          await assert.rejects(submit('a', 'answers', correct));
          await move('resume');
          assert.equal(state().endsAt, s.endsAt + 2700);
          await assert.rejects(submit('a', 'answers', { answer: q.choices.length }));
          await assert.rejects(submit('a', 'answers', { ...correct, score: 400 }));
        }
        for (const id of ids) await submit(id, 'answers', id === 'b' ? wrong : correct);
        const submitted = packets.host.serial;
        await submit('a', 'answers', correct);
        assert.equal(packets.host.serial, submitted);
        await assert.rejects(submit('a', 'answers', wrong));
        assert.deepEqual(Object.keys(packets.host.inputs.answers).sort(), ids);
        assert.deepEqual(packets.b.inputs.answers, { b: wrong });
        assert.equal(packets.outside.inputs.answers, undefined);
        await move();
        assert.equal(packets.b.state.phase, 'reveal');
        assert.equal(packets.b.state.quiz.at(-1).correct, q.answer);
        await assert.rejects(submit('a', 'answers', correct, s));
        await move();
        if (i === 1 || (i === 4 && j > 0)) {
          assert.equal(state().phase, 'verse');
          await move();
        }
      }
      assert.equal(state().phase, 'board');
      await assert.rejects(move());
      await assert.rejects(submit('outside', 'rolls', { ok: true }));
      if (i) {
        const nonRep = state().paths.t0.rep === 'a' ? 'late' : 'a';
        await assert.rejects(submit(nonRep, 'rolls', { ok: true }));
      }
      const first = state();
      {
        assert.equal(state().boardTurnIndex, 1);
        for (let turn = 0; turn < 3; turn++) {
          const pending = Object.values(state().paths).filter(pendingAction);
          if (!pending.length) break;
          for (const p of pending) {
            const kind = pendingAction(p);
            if (kind === 'routes') await assert.rejects(submit(p.rep, kind, { node: 0 }));
            if (kind === 'boxes') await assert.rejects(submit(p.rep, kind, { box: 3 }));
            const pick =
              kind === 'rolls'
                ? p.from === 8
                  ? { ok: true, route: 'shortcut' }
                  : { ok: true }
                : { box: 1 };
            if (kind === 'rolls')
              await assert.rejects(
                submit(p.rep, kind, p.from === 8 ? { ok: true } : { ok: true, route: 'shortcut' }),
              );
            await submit(p.rep, kind, pick);
          }
          await move('process');
        }
        for (const p of Object.values(state().paths)) {
          assert.equal((p.from + p.steps + (p.shortcutUsed ? 5 : 0)) % 20, p.node);
          assert.ok(Number.isInteger(p.reward) && p.reward >= -10 && p.reward <= 35);
        }
        await move();
        await assert.rejects(submit(first.paths.t0.rep, 'rolls', { ok: true }, first));
      }
    }
    assert.equal(state().phase, 'ready');
    const reaction = g.id === 'reaction';
    await move();
    const game = state();
    assert.equal(game.gameId, g.id);
    const attempt = (id) => ({ attemptId: game.attempts[id] });
    const result = (id) => ({
      ...attempt(id),
      gameId: g.id,
      rulesVersion: g.version,
      status: 'ok',
      rawScore: reaction ? 150 : g.target,
      seconds: 1,
      detail: '기록',
    });
    await assert.rejects(submit('a', 'starts', attempt('b')));
    await submit('a', 'starts', attempt('a'));
    connect('a');
    assert.deepEqual(packets.a.inputs.starts.a, attempt('a'));
    await assert.rejects(submit('a', 'starts', attempt('a')));
    await assert.rejects(submit('a', 'results', result('a')));
    advanceClock(5000);
    await assert.rejects(submit('b', 'results', result('b')));
    for (const patch of [
      { attemptId: 'old' },
      { rawScore: g.max + 1 },
      { gameId: 'old' },
      { rulesVersion: 0 },
      { status: 'technical' },
      { seconds: g.seconds + 1 },
    ])
      await assert.rejects(submit('a', 'results', { ...result('a'), ...patch }));
    for (const id of ids) {
      if (id !== 'a') await submit(id, 'starts', attempt(id));
      await submit(id, 'results', result(id));
    }
    const serial = packets.host.serial;
    await submit('a', 'results', result('a'));
    assert.equal(packets.host.serial, serial);
    await assert.rejects(submit('a', 'results', { ...result('a'), rawScore: 0 }));
    assert.deepEqual(Object.keys(packets.a.inputs.results), ['a']);

    await move();
    assert.equal(state().phase, 'result');
    assert.equal(state().ledger.length, i + 1);
    const row = state().ledger.at(-1);
    assert.equal(row.individual.a.quiz, i === 5 ? 0 : 40);
    assert.equal(row.individual.a.game, i === 5 ? 20 : 40);
    assert.equal(row.individual.b.quiz, 0);
    assert.equal(row.kind, i === 5 ? 'bonus' : 'chapter');
    await assert.rejects(submit('a', 'results', result('a'), game));
    await move();
  }
  assert.equal(state().phase, 'awards');
  await assert.rejects(clients.outside.enter(state()));
  const awards = state().finalResults;
  const scores = Object.fromEntries(awards.people.map((p) => [p.id, p.points]));
  assert.deepEqual(scores, { a: 420, b: 220, c: 420, d: 420, late: 340 });
  const boardTotal = state().ledger.reduce((sum, r) => sum + (r.paths.t0?.reward || 0), 0);
  assert.equal(awards.teams.find((t) => t.id === 't0').points, boardTotal + 420);
  assert.deepEqual(packets.a.state.finalResults, awards);
  for (const step of ['verse', 'prayer', 'farewell']) {
    await move();
    assert.equal(packets.b.state.closingStep, step);
  }
  await move();
  assert.equal(state().phase, 'closed');
  assert.deepEqual(state().finalResults, awards);
});

test('hall clients ignore stale frames and detach subscribers', (t) => {
  t.mock.method(Date, 'now', () => 5000);
  const client = hallClient(async () => ({ ok: true }));
  const seen = [];
  const sub = () => client.subscribe((p) => seen.push(p.serial));
  client.receive({ serial: 1, serverTime: 5200 });
  const off = sub();
  assert.equal(client.now(), 5200);
  client.receive({ serial: 3, serverTime: 5201 });
  client.receive({ serial: 2, serverTime: 99999 });
  assert.equal(client.now(), 5200);
  off();
  client.receive({ serial: 4, serverTime: 11000 });
  assert.equal(client.now(), 11000);
  assert.deepEqual(seen, [1, 3]);
  sub();
  client.close();
  client.receive({ serial: 5, serverTime: 11000 });
  assert.deepEqual(seen, [1, 3, 4]);
});

test('only the event host can open the journey and start the lobby', async (t) => {
  const { clients, bank, state, open, teams, move } = room(t);
  await assert.rejects(clients.a.create({ config: { quizSeconds: 15 } }, bank));
  assert.ok(!state());
  await open();
  await clients.a.enter(state());
  await assert.rejects(clients.a.commit(state(), null, null, { type: 'next', teams }));
  assert.equal(state().phase, 'lobby');
  await move('next', { teams: { a: 't0' } });
  assert.equal(state().phase, 'prologue');
});
