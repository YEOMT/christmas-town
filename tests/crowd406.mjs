// Independent Chrome storage + WebSocket per guest. Use the real Firebase adapters
// without rendering 18 WebGL villages. Only identities, SDK loader and endpoint
// are replaced in party-browser. Host actions use the actual projector UI.
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { hostBank } from '../dist/covenant-host.js';
import { standings4, pendingAction } from '../dist/party-core.js';

export async function rehearsal({ browser, openPage, home, enter, click, text }) {
  const out = 'test-results/407';
  await mkdir(out, { recursive: true });
  const h = await openPage('partyHost', 1366, 768);
  const phase = () => h.evaluate(() => hostSnap().state);
  const shot = (label) => h.screenshot({ path: out + '/crowd-' + label + '.jpg' });
  const wait = (fn, arg) => h.waitForFunction(fn, arg, { timeout: 55000 });
  const received = (type, n) =>
    wait(([type, n]) => Object.keys(hostSnap().inputs[type] || {}).length === n, [type, n]);
  const change = async (old, action = 'next') => {
    await click(h, action);
    await wait((id) => hostSnap()?.state?.phaseId !== id, old.phaseId);
  };
  await h.goto(home + '?via=firebase');
  await h.locator('[data-view=create]').tap();
  await h.fill('#event-entry-value', '성탄 리허설');
  await h.locator('.event-entry-form [type=submit]').tap();
  await enter(h, '진행자');
  await h.locator('#host-btn').tap();
  const link = await h.locator('.event-url').inputValue();
  await h.locator('[data-expand]').tap();
  const img = PNG.sync.read(await h.locator('.event-projector canvas').screenshot());
  const invitation = jsQR(new Uint8ClampedArray(img.data), img.width, img.height)?.data;
  assert.equal(invitation, link);
  assert.equal(
    new URL(invitation).searchParams.get('room'),
    new URL(h.url()).searchParams.get('room'),
  );
  assert.equal(new URL(invitation).searchParams.get('via'), 'firebase');
  const users = new Map();
  async function add(uid, name, old) {
    const p = old || (await openPage(uid, 390, 844));
    users.set(uid, p);
    if (old) await p.reload();
    else await p.goto(invitation);
    await p.evaluate(async (name) => {
      const { connectFirebaseTown } = await import('./firebase-net.js');
      window.sdk = await import('./mock-sdk.js');
      window.client = await connectFirebaseTown({
        room: new URL(location.href).searchParams.get('room'),
        profile: { name, species: 'cat' },
        onStatus: (s) => (window.netStatus = s),
      });
      window.party = client.party;
      party.subscribe((s) => (window.snap = s));
    }, name);
    assert.equal(await p.evaluate(() => client.id), uid);
    return p;
  }
  const join = async (p) => {
    await p.waitForFunction(() => window.snap?.state?.sessionId);
    await p.evaluate(() => party.enter(snap.state));
  };
  const online = (p, on) =>
    p.evaluate(
      (on) => (on ? sdk.goOnline(sdk.getDatabase()) : sdk.goOffline(sdk.getDatabase())),
      on,
    );
  const sync = async () => {
    const s = await phase();
    await Promise.all(
      [...users.values()].map((p) =>
        p.waitForFunction((rev) => window.snap?.state?.revision === rev, s.revision),
      ),
    );
    return s;
  };
  const submit = (uid, type, value) =>
    users.get(uid).evaluate(([t, v]) => party.submit(snap.state, t, v), [type, value]);
  const all = (fn) => Promise.all([...users.keys()].sort().map(fn));
  const ids = Array.from({ length: 18 }, (_, i) => 'member' + (i + 10));
  for (let j = 0; j < 18; j += 3)
    await Promise.all(ids.slice(j, j + 3).map((uid, i) => add(uid, '친구' + (j + i + 1))));
  assert.equal(browser.contexts().length, 19);
  await h.locator('.event-guests h3').filter({ hasText: '참가자 18명' }).waitFor();
  await shot('qr');
  const primary = users.get(ids[0]);
  const second = await add(ids[0], '다른이름');
  await h.locator('.event-guests').filter({ hasText: '중복 접속' }).waitFor();
  await second.evaluate(() => client.close());
  await second.context().close();
  // The first page remains connected with the same uid.
  users.set(ids[0], primary);
  await h.locator('.event-projector button').tap();
  await h.locator('#host-party').tap();
  await click(h, 'begin');
  await Promise.all(ids.slice(0, 17).map((uid) => join(users.get(uid))));
  const seat = (uid) => h.locator('[data-player="' + uid + '"]');
  await seat(ids[16]).waitFor({ state: 'attached' });
  await text(h, '미배정 1명');
  await click(h, 'rename');
  const names = ['소망', '사랑', '믿음', '기쁨'];
  for (const [i, name] of names.entries()) await h.fill('[data-name="' + i + '"]', name);
  await click(h, 'saveNames');
  await wait(() => hostSnap().state.teams[0].name === '소망');
  const assignments = Object.fromEntries(ids.map((uid, i) => [uid, 't' + ((i + 2) % 4)]));
  for (const uid of ids.slice(0, 17)) await seat(uid).selectOption(assignments[uid]);
  h.removeAllListeners('dialog');
  let asked = false;
  h.on('dialog', (d) => {
    if (d.message().includes('섞을까요')) {
      asked = true;
      return d.dismiss();
    }
    return d.accept();
  });
  await click(h, 'shuffle');
  assert.ok(asked);
  const gone = ids.slice(2, 5);
  await Promise.all(gone.map((uid) => online(users.get(uid), false)));
  await text(h, '재연결 중 3명');
  await join(users.get(ids.at(-1)));
  await seat(ids.at(-1)).selectOption(assignments[ids.at(-1)]);
  await shot('offline');
  await h.reload();
  await seat(ids[0]).waitFor({ state: 'attached' });
  await wait(() => window.hostSnap?.()?.control);
  for (const uid of ids) assert.equal(await seat(uid).inputValue(), assignments[uid]);
  await Promise.all(gone.map((uid) => online(users.get(uid), true)));
  await text(h, '재연결 중 0명');
  await text(h, '18명');
  assert.deepEqual(
    (await phase()).teams.map((t) => t.name),
    names,
  );
  await shot('tables');
  console.log(
    'PASS 19 independent Chrome contexts, decoded projector QR, duplicate tab, manual table assignment, shuffle cancellation, reconnects and host reload',
  );
  await change(await phase());
  assert.deepEqual((await phase()).roster, assignments);
  const bank = hostBank(),
    games = [],
    steps = [];
  let quizzes = 0,
    rolls = 0;
  for (let i = 0; i < 110; i++) {
    let s = await sync();
    if (s.phase === 'closed') break;
    if (s.phase === 'quiz') {
      const answer = bank[quizzes++].answer;
      await all((uid) => submit(uid, 'answers', { answer }));
      await received('answers', 18);
      if (quizzes === 1) {
        await assert.rejects(submit(ids[0], 'answers', { answer: (answer + 1) % 4 }));
        const p = users.get(ids[0]);
        await add(ids[0], '변경', p);
        await sync();
        assert.equal(await p.evaluate(() => client.restoredProfile.name), '친구1');
        assert.equal(await p.evaluate(() => snap.inputs.answers[client.id].answer), answer);
        await h.reload();
        await wait(
          (id) => window.hostSnap?.()?.control && hostSnap().state?.phaseId === id,
          s.phaseId,
        );
        await received('answers', 18);
      }
    } else if (s.phase === 'board') {
      assert.equal(Object.keys(s.paths).length, 4);
      if (!rolls) {
        const uid = s.paths.t0.rep,
          other = ids.find((v) => v !== uid && assignments[v] === 't0');
        await online(users.get(uid), false);
        await h.selectOption('[data-rep=t0]', other);
        await wait((id) => hostSnap().state.paths.t0.rep === id, other);
        await online(users.get(uid), true);
        s = await sync();
      }
      for (let k = 0; k < 2; k++) {
        const pending = Object.values(s.paths).filter(pendingAction);
        if (!pending.length) break;
        await Promise.all(
          pending.map((p) =>
            submit(
              p.rep,
              pendingAction(p),
              p.die ? { box: 0 } : p.from === 8 ? { ok: true, route: 'shortcut' } : { ok: true },
            ),
          ),
        );
        await wait(
          (k) => Object.values(hostSnap().state.paths).every((p) => (k ? p.reward != null : p.die)),
          k,
        );
        s = await sync();
      }
      rolls += 4;
      assert.ok(Object.values(s.paths).every((p) => !pendingAction(p)));
    } else if (s.phase === 'ready') {
      assert.equal(await h.locator('[data-do=practice],[data-do=ready]').count(), 0);
      assert.equal(Object.keys(await h.evaluate(() => hostSnap().inputs.ready || {})).length, 0);
    } else if (s.phase === 'game') {
      assert.deepEqual(Object.keys(s.attempts).sort(), [...users.keys()].sort());
      await all(async (uid) =>
        assert.deepEqual(
          await users
            .get(uid)
            .evaluate(() => [
              snap.state.startsAt,
              snap.state.endsAt,
              snap.state.attempts[client.id],
            ]),
          [s.startsAt, s.endsAt, s.attempts[uid]],
        ),
      );
      games.push(s.gameId);
      await all((uid) => submit(uid, 'starts', { attemptId: s.attempts[uid] }));
      await assert.rejects(submit(ids[0], 'starts', { attemptId: s.attempts[ids[0]] }));
      await h.waitForTimeout(Math.max(0, s.startsAt - Date.now() + 150));
      const miss = games.length === 1;
      await all((uid, j) =>
        miss && j === 17
          ? null
          : submit(uid, 'results', {
              attemptId: s.attempts[uid],
              gameId: s.gameId,
              rulesVersion: s.rulesVersion,
              status: 'ok',
              rawScore: s.gameId === 'bowling' ? j % 12 : 150 + j,
              seconds: 1,
              detail: '기록',
            }),
      );
      await received('results', miss ? 17 : 18);
      if (miss) {
        assert.equal((await phase()).ledger.length, 0);
        await h.waitForTimeout(Math.max(0, s.endsAt - Date.now() + 15500));
      }
    } else if (s.phase === 'result') {
      console.log(s.chapter, s.gameId, rolls, quizzes);
      if (games.length === 1) {
        assert.equal(s.review, true);
        await click(h, 'approve');
        await wait(() => !hostSnap().state.review);
        const uid = ids.at(-1),
          replacement = 'replacement';
        const old = users.get(uid);
        await old.evaluate(() => client.close());
        await old.context().close();
        users.delete(uid);
        const newPhone = await add(replacement, '친구18');
        await join(newPhone);
        await wait((id) => hostSnap().visits?.[id] === hostSnap().state.sessionId, replacement);
        await click(h, 'manage');
        await h.selectOption('#jy-from', uid);
        await h.selectOption('#jy-to', replacement);
        await click(h, 'replace');
        await wait(() => hostSnap().state.transfers?.length === 1);
        const before = await phase();
        await h.reload();
        await wait(() => window.hostSnap?.()?.control && hostSnap().state.transfers?.length === 1);
        assert.deepEqual((await phase()).scoreEvents, before.scoreEvents);
      }
    } else if (s.phase === 'awards') {
      assert.equal(s.ledger.length, 6);
      assert.equal(s.participants.replacement.team, assignments[ids.at(-1)]);
      assert.equal(s.retired[ids.at(-1)], 'replacement');
      assert.deepEqual(s.finalResults, standings4(s));
      assert.equal(new Set(s.scoreEvents.map((e) => e.eventId)).size, s.scoreEvents.length);
      assert.equal(
        s.ledger
          .flatMap((row) => Object.values(row.individual))
          .filter((v) => v.result.status === 'ok').length,
        107,
      );
      for (const t of s.teams)
        assert.equal(
          t.score,
          s.scoreEvents.reduce((n, e) => n + (e.void ? 0 : (e.deltaByTeam[t.id] ?? 0)), 0),
        );
      await shot('awards');
    } else if (s.phase === 'epilogue') {
      steps.push(s.closingStep);
      await all(async (uid) =>
        assert.equal(await users.get(uid).evaluate(() => snap.state.closingStep), s.closingStep),
      );
    }
    await change(s);
  }
  assert.equal((await phase()).phase, 'closed');
  assert.equal(quizzes, 20);
  assert.equal(rolls, 20);
  assert.deepEqual(games, ['reaction', 'ski', 'bowling', 'starlight', 'gifts', 'tower']);
  assert.deepEqual(steps, ['verse', 'prayer', 'farewell']);
  console.log(
    'PASS 360 responses, 20 rolls, rep swap, duplicate inputs rejected, one missing receipt reviewed, device replaced, 107 scores, 6 settlements, podium, John 3:16, prayer and farewell',
  );
}
