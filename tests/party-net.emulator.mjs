// Real Firebase SDK clients with distinct emulator UIDs. Authentication here
// uses only the RTDB emulator's mock tokens. Production Auth is never invoked.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getEventListeners, setMaxListeners } from 'node:events';
import * as apps from 'firebase/app';
import * as data from 'firebase/database';
import { connectFirebaseTown } from '../dist/firebase-net.js';
import { createParty, advance, pendingAction, standings4 } from '../dist/party-core.js';

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw Error('Expected a local emulator.');
const ns = 'demo-town-party-net';
const origin = 'http://' + host;
globalThis.window = new EventTarget();
// 30 clients plus host/guest reloads share one fake window. The SDK creates
// new online/offline monitors when connecting, retrying and deleting each app.
// Check our own pagehide subscriptions separately after every client closes.
setMaxListeners(40 * 5, window);
const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8');
async function configure(path, method, body) {
  const result = await fetch(origin + '/' + path + '.json?ns=' + ns, {
    method,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body,
  });
  assert.equal(result.status, 200, await result.text());
}
await configure('.settings/rules', 'PUT', rules);
await configure('', 'DELETE');
const room = 'CT-ABCD-2345';
const clients = [];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function wait(label, fn) {
  const started = Date.now();
  while (!fn()) {
    if (Date.now() - started > 18000) throw Error('Timed out waiting for ' + label);
    await delay(40);
  }
}
function client(index) {
  const uid = 'testVisitor' + index;
  const app = apps.initializeApp(
    {
      apiKey: 'demo-only',
      projectId: ns,
      appId: 'demo-only',
      databaseURL: 'https://' + ns + '.firebaseio.com',
    },
    uid + '-' + clients.length,
  );
  const db = data.getDatabase(app);
  data.connectDatabaseEmulator(db, host.split(':')[0], Number(host.split(':')[1]), {
    mockUserToken: { sub: uid, user_id: uid },
  });
  const auth = { currentUser: { uid }, authStateReady: async () => {} };
  const sdk = {
    ...apps,
    ...data,
    getApps: () => [],
    initializeApp: () => app,
    getAuth: () => auth,
    setPersistence: async () => {},
    getDatabase: () => db,
  };
  const c = {
    db,
    uid,
    app,
    async join(name, code = room) {
      this.connection = await connectFirebaseTown(
        {
          room: code,
          createEvent: name ? { name } : null,
          profile: { name: '눈꽃' + index, species: 'rabbit' },
          onState: (s) => (this.state = s),
          onStatus: (s) => (this.status = s),
        },
        sdk,
      );
      this.state = this.connection.initialState;
      this.party = this.connection.party;
      this.party.subscribe((s) => (this.live = s));
      assert.equal(this.status, 'online');
      assert.ok(this.state.players.some((p) => p.id === uid));
      return this;
    },
  };
  clients.push(c);
  return c;
}
const path = (c, s) => data.ref(c.db, 'towns/' + room + (s ? '/' + s : ''));
const denied = async (action) => assert.rejects(action, /permission.denied/i);
import { hostBank } from '../dist/covenant-host.js';
const bank = hostBank();
try {
  let h = await client(0).join('테스트');
  const guests = [await client(1).join()];
  const b = guests[0];
  await wait('host lock', () => h.live?.control && b.live);
  assert.equal(b.live.control, false);
  const secondTab = await client(0).join();
  await wait('secondary host tab', () => secondTab.live);
  assert.equal(secondTab.live.control, false);
  await secondTab.party.claim();
  await wait('explicit takeover', () => secondTab.live.control && !h.live.control);
  await assert.rejects(h.party.create({}, bank), /권한/);
  secondTab.connection.close();
  await wait('host lock released via presence', () => h.live.control);
  for (let i = 2; i < 29; i += 5)
    guests.push(
      ...(await Promise.all(
        Array.from({ length: Math.min(29 - i, 5) }, (_, n) => client(i + n).join()),
      )),
    );
  await wait('29 participants', () => h.state.players.length === 29 && guests.every((g) => g.live));
  let players = h.state.players;
  let late;
  const teams = Object.fromEntries(guests.map((g, i) => [g.uid, 't' + (i % 4)]));
  const first = createParty(players, teams, bank, { sample: true, quizSeconds: 40 });
  assert.equal(first.config.edition, 404);
  assert.equal(first.sceneVersion, 404);
  for (const edition of [401, 405, 406, 999]) {
    const unsupported = createParty(players, teams, bank);
    unsupported.config.edition = unsupported.sceneVersion = edition;
    await assert.rejects(h.party.create(unsupported, bank), /permission_denied/i);
  }
  await h.party.create(first, bank);
  const sync = async (s) =>
    wait('sync ' + s.phase + ' ' + s.revision, () =>
      [h, ...guests].every((g) => g.live?.state?.revision === s.revision),
    );
  await sync(first);
  assert.deepEqual(h.live.bank, bank);
  assert.deepEqual(b.live.state, first);
  assert.equal(b.live.bank, null);
  for (const patch of [{ sceneVersion: 403 }, { sceneVersion: 405 }, { sceneIndex: 2 }]) {
    await assert.rejects(
      h.party.commit(first, { ...first, ...patch, revision: first.revision + 1 }, h.live.inputs),
      /permission_denied/i,
    );
  }
  console.log('PASS only supported editions, current sceneVersion and legal prologue');
  await denied(data.set(path(b, 'party/visits/' + guests[1].uid), first.sessionId));
  await denied(data.set(path(b, 'party/visits/' + b.uid), 'old-session'));
  await b.party.enter(first);
  await wait(
    'own visit',
    () => h.live.visits[b.uid] === first.sessionId && b.live.visits[b.uid] === first.sessionId,
  );
  await denied(data.get(path(b, 'party/visits')));
  await denied(data.get(path(b, 'party/visits/' + guests[1].uid)));
  for (const name of [
    '',
    'party',
    'partyPrivate',
    'partyPrivate/' + first.sessionId,
    'party/live',
    'party/control',
    'party/live/inputs',
    'party/live/inputs/answers/' + guests[1].uid,
  ]) {
    await denied(data.get(path(b, name)));
  }
  await denied(data.set(path(b, 'party/control'), 'takeover'));
  await denied(data.set(path(b, 'party/live/state/revision'), 10));
  await denied(data.set(path(b, 'partyPrivate/' + first.sessionId), { json: '[]' }));
  await denied(
    data.set(path(b, 'party/live/inputs/answers/' + b.uid), {
      sessionId: first.sessionId,
      phaseId: first.phaseId,
      value: { answer: 0 },
    }),
  );
  const state = () => h.live.state;
  const reload = async () => {
    const saved = structuredClone(h.live);
    h.connection.close();
    h = await client(0).join();
    await wait(
      'host ' + saved.state.phase,
      () => h.live?.control && h.live?.state?.revision === saved.state.revision,
    );
    assert.deepEqual(h.live.state, saved.state);
    assert.deepEqual(h.live.bank, bank);
    assert.deepEqual(h.live.inputs, saved.inputs);
  };
  const move = async (type = 'next', offset = 0) => {
    const { state: s, inputs } = h.live;
    // t0 rolls 2,2,2,2 and carries its bridge into chapter 5. The other
    // teams reach it in chapter 2. Keep all session and attempt IDs random.
    const orig = crypto.getRandomValues;
    let roll = 0;
    if (type === 'process' && s.round <= 4)
      crypto.getRandomValues = (arr) =>
        arr instanceof Uint32Array ? arr.fill(roll++ === 0 ? 1 : 3) : orig.call(crypto, arr);
    const next = advance(
      s,
      { type },
      { bank, inputs, hostId: h.uid, players, now: h.party.now() + offset },
    );
    crypto.getRandomValues = orig;
    await h.party.commit(s, next, inputs);
    await sync(next);
  };
  const submit = async (g, t, value) => g.party.submit(g.live.state, t, value);
  const all = async (type, fn) => {
    await Promise.all(guests.map((g, i) => submit(g, type, fn(g, i))));
    await wait(type, () => Object.keys(h.live.inputs[type] || {}).length === guests.length);
  };
  const byId = (id) => guests.find((g) => g.uid === id);
  await move();
  await reload();
  let firstTurn;
  for (let round = 1; round <= 6; round++) {
    assert.equal(state().round, Math.min(round, 5));
    assert.equal(Object.keys(state().roster).length, guests.length);
    if (round <= 5) {
      while (state().phase === 'verse') await move();
      for (let i = 0; i < 4; i++) {
        assert.equal(state().phase, 'quiz');
        const quiz = state();
        if (round === 2 && i === 0) {
          const premature = {
            ...quiz,
            revision: quiz.revision + 1,
            phase: 'verse',
            sceneIndex: 1,
            quiz: [{ correct: 0 }],
          };
          await assert.rejects(
            h.party.commit(quiz, premature, h.live.inputs),
            /permission_denied/i,
          );
        }
        if (round === 1 && !i) {
          late = await client(29).join();
          await wait(
            '30 clients, late arrival',
            () => h.state.players.length === 30 && late.live?.state?.phaseId === quiz.phaseId,
          );
          assert.equal(quiz.roster[late.uid], undefined);
          await assert.rejects(submit(late, 'answers', { answer: 0 }));
          await assert.rejects(submit(b, 'answers', { answer: 4 }));
          await denied(
            data.set(path(b, 'party/live/inputs/answers/' + b.uid), {
              sessionId: quiz.sessionId,
              phaseId: quiz.phaseId,
              roundId: quiz.roundId,
              receivedAt: 1,
              value: { answer: i },
            }),
          );
          await move('pause');
          await assert.rejects(submit(b, 'answers', { answer: 0 }));
          await move('resume');
          await denied(
            data.set(path(b, 'party/live/inputs/answers/' + guests[1].uid), {
              sessionId: quiz.sessionId,
              phaseId: quiz.phaseId,
              value: { answer: 1 },
            }),
          );
        }
        await all('answers', () => ({ answer: i }));
        if (round === 1 && !i) {
          const stamp = h.live.inputs.answers[b.uid].receivedAt;
          assert.ok(Number.isFinite(stamp) && stamp >= quiz.startsAt && stamp <= quiz.endsAt);
          await submit(b, 'answers', { answer: i });
          await assert.rejects(submit(b, 'answers', { answer: 1 }));
          await reload();
          assert.equal(h.live.inputs.answers[b.uid].receivedAt, stamp);
          await assert.rejects(
            h.party.commit(state(), { ...state(), revision: state().revision + 1 }, {}),
          );
          assert.deepEqual(Object.keys(b.live.inputs.answers), [b.uid]);
        }
        await move();
        assert.equal(state().quiz[i].submitted, guests.length);
        assert.ok(!('answers' in b.live.state.quiz[i]));
        if (round === 1 && !i) {
          await assert.rejects(h.party.commit(quiz, { ...quiz, revision: quiz.revision + 1 }));
          await denied(
            data.set(path(b, 'party/live/inputs/answers/' + b.uid), {
              sessionId: quiz.sessionId,
              phaseId: quiz.phaseId,
              value: { answer: 1 },
            }),
          );
        }
        await move();
        if (round === 2 || (round === 5 && i > 0)) {
          assert.equal(state().phase, 'verse');
          assert.equal(state().sceneIndex, i + 1);
          if (i === 2) await reload();
          await move();
        }
      }
      assert.equal(state().phase, 'board');
      if (round === 1) {
        await assert.rejects(
          h.party.commit(
            state(),
            { ...state(), quiz: [], revision: state().revision + 1 },
            h.live.inputs,
          ),
          /permission_denied/i,
        );
        const duplicate = structuredClone(state());
        duplicate.teams[0].rollCount = 2;
        duplicate.revision++;
        await assert.rejects(
          h.party.commit(state(), duplicate, h.live.inputs),
          /permission_denied/i,
        );
        await assert.rejects(
          h.party.commit(
            state(),
            { ...state(), boardTurnIndex: 2, revision: state().revision + 1 },
            h.live.inputs,
          ),
          /permission_denied/i,
        );
        const reps = new Set(Object.values(state().paths).map((path) => path.rep));
        const supporter = guests.find((g) => !reps.has(g.uid));
        assert.ok(supporter);
        await assert.rejects(submit(supporter, 'rolls', { ok: true }));
      }
      {
        assert.equal(state().boardTurnIndex, 1);
        if (round === 3) {
          assert.ok(
            state()
              .teams.slice(1)
              .every((t) => t.shortcutReady),
          );
          await reload();
        }
        if (round === 5) {
          assert.equal(state().teams[0].shortcutReady, true);
          await reload();
        }
        const rep = byId(state().paths.t0.rep);
        const ref = path(rep, 'party/live/inputs/rolls/' + rep.uid);
        const receipt = {
          sessionId: state().sessionId,
          phaseId: state().phaseId,
          roundId: state().roundId,
          boardTurnId: state().boardTurnId,
          value: { ok: true },
        };
        if (firstTurn) {
          await denied(data.set(ref, { ...receipt, boardTurnId: firstTurn.boardTurnId }));
          await assert.rejects(rep.party.submit(firstTurn, 'rolls', { ok: true }));
        }
        firstTurn = structuredClone(state());
        await denied(data.set(ref, { ...receipt, value: { ok: true, die: 6 } }));
        await denied(data.set(ref, { ...receipt, roundId: 'old' }));
        await denied(data.set(path(rep, 'party/live/state/scores/t1/score'), 999));
        await denied(data.set(path(rep, 'party/live/state/paths/t0/die'), 6));
        await denied(
          data.set(ref, {
            ...receipt,
            value: state().teams[0].shortcutReady ? { ok: true } : { ok: true, route: 'shortcut' },
          }),
        );
        let step = 0;
        while (Object.values(state().paths).some(pendingAction)) {
          const pending = Object.values(state().paths).filter(pendingAction);
          await Promise.all(
            pending.map((p) => {
              const type = pendingAction(p);
              return submit(
                byId(p.rep),
                type,
                type === 'rolls'
                  ? p.from === 8
                    ? { ok: true, route: 'shortcut' }
                    : { ok: true }
                  : { box: 1 },
              );
            }),
          );
          await wait('board requests', () =>
            pending.every((p) => h.live.inputs[pendingAction(p)]?.[p.rep]),
          );
          await move('process');
          if (round === 1 && step === 0) await reload();
          assert.ok(++step <= 3);
        }
        assert.ok(state().teams.every((t) => t.rollCount === 1 && t.position === t.distance % 20));
        await move();
      }
    }
    await move('next', round === 1 ? 0 : -4000);
    let game = state();
    assert.equal(game.phase, 'game');
    assert.deepEqual(Object.keys(game.attempts).sort(), Object.keys(game.roster).sort());
    const attempt = (g) => ({ attemptId: game.attempts[g.uid] });
    const score = (g) => ({
      ...attempt(g),
      gameId: game.gameId,
      rulesVersion: game.rulesVersion,
      status: 'ok',
      rawScore: 11,
      seconds: 1.3,
      detail: '테스트',
    });
    if (round === 1) await assert.rejects(submit(b, 'results', score(b)));
    await all('starts', attempt);
    await wait('countdown', () => Date.now() > game.startsAt);
    if (round === 1) {
      await reload();
      await assert.rejects(submit(b, 'results', { ...score(b), gameId: 'ski' }));
      await assert.rejects(submit(b, 'results', { ...score(b), attemptId: 'expired' }));
      await assert.rejects(submit(b, 'results', { ...score(b), rulesVersion: 333 }));
      await assert.rejects(submit(b, 'results', { ...score(b), rawScore: 17001 }));
      await assert.rejects(submit(b, 'results', { ...score(b), status: 'technical' }));
    }
    if (game.gameId === 'reaction') {
      const old = guests[2];
      old.connection.close();
      const fresh = (guests[2] = await client(3).join());
      await wait('guest reload', () => fresh.live?.inputs?.starts?.[fresh.uid]);
      await assert.rejects(submit(fresh, 'starts', attempt(fresh)));
      data.goOffline(b.db);
      await wait('offline guest', () => b.status === 'reconnecting');
      data.goOnline(b.db);
      await wait('reconnect guest', () => b.status === 'online');
    }
    if (game.gameId === 'bowling') {
      await assert.rejects(submit(b, 'results', { ...score(b), rawScore: 13 }));
      await assert.rejects(submit(b, 'results', { ...score(b), rulesVersion: 1 }));
    }
    // Losing all submissions would require review, but never approve that stale
    // snapshot after a receipt beats the host's compare-and-set transaction.
    if (round === 2) {
      const empty = structuredClone(h.live.inputs);
      const stale = advance(
        game,
        { type: 'next' },
        { inputs: empty, players, hostId: h.uid, bank, now: game.endsAt + 15001 },
      );
      assert.equal(stale.review, true);
      await submit(b, 'results', score(b));
      await wait('late receipt', () => h.live.inputs.results?.[b.uid]);
      await assert.rejects(h.party.commit(game, stale, empty));
      assert.equal(state().phase, 'game');
    }
    await all('results', (g, i) =>
      game.gameId === 'reaction' && !i ? { ...score(g), status: 'early', rawScore: 0 } : score(g),
    );
    if (round === 1) {
      await submit(b, 'results', { ...score(b), status: 'early', rawScore: 0 });
      await assert.rejects(submit(b, 'results', { ...score(b), rawScore: 77 }));
    }
    if (round === 6) await assert.rejects(submit(b, 'results', { ...score(b), rawScore: 100 }));
    await move();
    if (round === 1 || round === 6) await reload();
    if (round === 1) assert.equal(state().ledger.at(-1).individual[b.uid].result.status, 'early');
    if (round === 1) {
      const oldRecord = score(b);
      await move('rematch');
      assert.equal(state().ledger.length, round - 1);
      assert.equal(state().audit.at(-1).invalidated[b.uid].result.status, 'early');
      await move('next', -4000);
      game = state();
      assert.notEqual(oldRecord.attemptId, attempt(b).attemptId);
      await all('starts', attempt);
      await assert.rejects(submit(b, 'results', oldRecord));
      await all('results', (g) => ({ ...score(g), rawScore: 325 }));
      await move();
      assert.equal(state().ledger.at(-1).individual[b.uid].result.rawScore, 325);
    }
    if (round === 5) {
      assert.ok(state().paths.t0.shortcutUsed);
      assert.equal(state().teams[0].shortcutReady, false);
      const invalid = structuredClone(state());
      Object.assign(invalid.teams[0], { distance: 8, position: 8, laps: 0, shortcutReady: true });
      invalid.revision++;
      await assert.rejects(h.party.commit(state(), invalid, h.live.inputs), /permission_denied/i);
      await move('void');
      assert.equal(state().teams[0].shortcutReady, false);
      assert.equal(state().ledger.at(-1).void, true);
      assert.match(state().audit.at(-1).action, /무효/);
    }
    assert.equal(state().ledger.length, round);
    assert.equal(Object.keys(state().ledger.at(-1).individual).length, guests.length);
    console.log('party-net', round, game.gameId, guests.length, 'game entries');
    if (round === 1) {
      players = h.state.players;
      guests.push(late);
    }
    await move();
  }
  assert.equal(state().phase, 'awards');
  assert.equal(state().scoreEvents.filter((e) => e.kind === 'bonus' && !e.void).length, 4);
  assert.deepEqual(standings4(state()), state().finalResults);
  await reload();
  assert.deepEqual(state().finalResults, b.live.state.finalResults);
  for (const step of ['verse', 'prayer', 'farewell']) {
    await move();
    assert.equal(b.live.state.closingStep, step);
    if (step === 'prayer') {
      await reload();
      await assert.rejects(
        h.party.commit(
          state(),
          { ...state(), closingStep: 'invitation', revision: state().revision + 1 },
          h.live.inputs,
        ),
        /permission_denied/i,
      );
    }
  }
  await move();
  assert.equal(state().phase, 'closed');
  await assert.rejects(h.party.create(first, bank));
  console.log('PASS 404 full closing');
  // Old clients may finish an old session, but cannot adopt new phases mid-journey.
  const legacy = createParty(players, teams, bank);
  legacy.config.edition = legacy.sceneVersion = 403;
  await h.party.create(legacy, bank);
  await wait('403 lobby', () => b.live?.state?.sessionId === legacy.sessionId);
  await assert.rejects(
    h.party.commit(
      legacy,
      { ...legacy, config: first.config, sceneVersion: 404, revision: legacy.revision + 1 },
      h.live.inputs,
    ),
    /permission_denied/i,
  );
  await h.party.commit(
    legacy,
    { ...legacy, phase: 'closed', revision: legacy.revision + 1 },
    h.live.inputs,
  );
  await wait('403 closed', () => b.live.state.phase === 'closed');
  const second = createParty(players, teams, bank);
  // Simulate an unmodified 402 client's indexed fields in a separate session.
  second.config.edition = 402;
  for (const k of ['chapter', 'stageKind', 'sceneVersion', 'sceneIndex', 'closingStep'])
    delete second[k];
  for (const t of second.teams) delete t.shortcutReady;
  Object.assign(second, {
    phase: 'quiz',
    question: { prompt: '기존 행사', choices: ['O', 'X'] },
    startsAt: h.party.now() - 1000,
    endsAt: h.party.now() + 25000,
  });
  await h.party.create(second, bank.slice(0, 12));
  await wait('fresh session', () => b.live?.state?.sessionId === second.sessionId);
  await denied(data.get(path(b, 'partyPrivate/' + first.sessionId)));
  await submit(b, 'answers', { answer: 1 });
  await wait('402 answer', () => h.live.inputs.answers?.[b.uid]?.answer === 1);
  await assert.rejects(
    h.party.commit(second, { ...first, sessionId: second.sessionId, revision: 2 }, h.live.inputs),
  );
  assert.equal(state().config.edition, 402);
  console.log('PASS 402 answer, refused mid-session migration');
  const ended = await h.connection.send('closeEvent');
  assert.ok(ended.ok);
  await denied(
    data.set(path(b, 'party/live/inputs/answers/' + b.uid), {
      sessionId: second.sessionId,
      phaseId: second.phaseId,
      value: { answer: 1 },
    }),
  );
  console.log(
    'PASS party-net: 30 clients, late join, host reloads, duplicate tab, member boundaries, private bank, 20 questions, shortcut, 5 chapters and bonus, rematch, void, awards',
  );
} finally {
  for (const c of clients) c.connection?.close();
  assert.equal(getEventListeners(window, 'pagehide').length, 0);
  await delay(350);
  await Promise.all(clients.map(({ app }) => apps.deleteApp(app)));
}
