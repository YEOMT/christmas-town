// PC UI from a real local server, 16 isolated mobile protocol clients from the QR.
// Scores are synthetic here. party-tour drives all six games in Chrome separately.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import assert from 'node:assert/strict';
import { hallClient } from '../dist/party-relay.js';
import { pendingAction, standings4 } from '../dist/party-core.js';
import { sampleBank } from '../dist/covenant-host.js';
const dir = await mkdtemp(join(tmpdir(), 'covenant-')),
  out = process.env.JOURNEY_SHOTS || 'test-results/403';
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, TOWN_DATA_DIR: dir, PORT: '0' },
  windowsHide: true,
});
let browser, page;
const guests = [],
  errors = [],
  stop = new AbortController(),
  bank = sampleBank();
async function wait(fn, label) {
  const until = Date.now() + 30000;
  while (!fn()) {
    if (Date.now() > until) throw Error(label);
    await sleep(45);
  }
}
async function joinRoom(base, index) {
  const headers = { 'content-type': 'application/json' };
  const post = async (path, value) => {
    const r = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(value) });
    assert.ok(r.ok, String(r.status));
    return r.json();
  };
  const { id, token } = await post('join', {
    profile: { name: '눈송이' + (index + 1), species: 'cat' },
    protocol: 4,
  });
  headers.authorization = 'Bearer ' + token;
  const client = hallClient((req) => post('journey', req));
  const person = { id, client };
  client.subscribe((packet) => (person.packet = packet));
  const events = await fetch(base + 'events', { headers, signal: stop.signal });
  async function stream() {
    let buf = '';
    for await (const chunk of events.body.pipeThrough(new TextDecoderStream())) {
      buf += chunk;
      const packets = buf.split('\n\n');
      buf = packets.pop();
      for (const msg of packets) {
        if (!msg.startsWith('data: ')) continue;
        const { hall } = JSON.parse(msg.slice(6));
        if (hall) {
          assert.equal(hall.bank, null);
          client.receive(hall);
        }
      }
    }
  }
  stream().catch((e) => {
    if (!stop.signal.aborted) errors.push(e.message);
  });
  return person;
}
try {
  const [first] = await once(server.stdout, 'data');
  const home = 'http://127.0.0.1:' + /localhost:(\d+)/.exec(String(first))[1] + '/';
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--no-proxy-server', '--disable-webgl'],
  });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(home);
  await page.locator('[data-view=create]').click();
  await page.fill('#event-entry-value', '성탄 모임');
  await page.click('.event-entry-form [type=submit]');
  await page.fill('.wardrobe-name input', '진행자');
  await page.click('.wardrobe-submit');
  await page.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  await page.click('#host-btn');
  const png = PNG.sync.read(await page.locator('.event-qr-card canvas').screenshot());
  const url = jsQR(new Uint8ClampedArray(png.data), png.width, png.height).data;
  assert.equal(url, await page.locator('.event-url').inputValue());
  const room = new URL(url).searchParams.get('room');
  assert.match(room, /^CT-/);
  for (let j = 0; j < 16; j += 4)
    guests.push(
      ...(await Promise.all(
        [0, 1, 2, 3].map((i) => joinRoom(home + 'api/town/' + room + '/', i + j)),
      )),
    );
  const click = async (action) => page.locator('dialog.jy [data-do="' + action + '"]').click();
  await page.click('#host-party');
  await click('begin');
  const all = (fn) => Promise.all(guests.map(fn)),
    state = () => guests[0].packet?.state;
  await wait(() => guests.every((g) => g.packet?.state?.phase === 'lobby'), 'open');
  await all((g) => g.client.enter(g.packet.state));
  await page.locator('[data-player]').nth(15).waitFor({ state: 'attached' });
  const next = async () => {
    const phase = state().phaseId;
    const stats = { quiz: '응답', ready: '준비됨', game: '제출' }[state().phase];
    if (stats)
      await page
        .locator('.jy-rail-head')
        .filter({ hasText: state().phase === 'game' ? '16/16 기록 도착' : '16 / 16명 ' + stats })
        .waitFor();
    await click('next');
    await wait(
      () => guests.every((g) => g.packet.state.phaseId !== phase),
      'sync ' + state().phase,
    );
  };
  const submit = (g, key, value) => g.client.submit(g.packet.state, key, value);
  await next();
  for (let n = 0; n < 4; n++)
    assert.equal(Object.values(state().roster).filter((id) => id === 't' + n).length, 4);
  const rotations = new Map();
  let quizzes = 0,
    turns = 0,
    games = [],
    steps = [];
  for (let i = 0; i < 110; i++) {
    const s = state();
    if (s.phase === 'closed') break;
    if (s.phase === 'quiz') {
      assert.deepEqual(s.question.choices, bank[quizzes].choices);
      assert.ok(!s.question.explanation);
      await all((g, j) =>
        submit(g, 'answers', { answer: (bank[quizzes].answer + (j % 5 === 0 ? 1 : 0)) % 4 }),
      );
      quizzes++;
    } else if (s.phase === 'board') {
      turns++;
      assert.equal(s.boardTurnIndex, 1);
      assert.equal(Object.keys(s.paths).length, 4);
      for (const [team, path] of Object.entries(s.paths)) {
        const reps = rotations.get(team) || [];
        if (turns < 5) assert.ok(!reps.includes(path.rep));
        reps.push(path.rep);
        rotations.set(team, reps);
      }
      for (let stage = 0; stage < 2; stage++) {
        const paths = Object.values(state().paths).filter(pendingAction);
        if (!paths.length) break;
        const rev = state().revision;
        await Promise.all(
          paths.map((p) =>
            submit(
              guests.find((g) => g.id === p.rep),
              pendingAction(p),
              p.die ? { box: 0 } : p.from === 8 ? { ok: true, route: 'shortcut' } : { ok: true },
            ),
          ),
        );
        await wait(
          () =>
            guests.every(
              (g) =>
                g.packet.state.revision > rev &&
                paths.every((p) => {
                  const a = g.packet.state.paths[s.roster[p.rep]];
                  return p.die ? a.reward != null : a.die;
                }),
            ),
          'board',
        );
      }
      if (turns === 2) await page.screenshot({ path: out + '/four-team-board.jpg' });
    } else if (s.phase === 'ready') await all((g) => submit(g, 'ready', { ok: true }));
    else if (s.phase === 'game') {
      games.push(s.gameId);
      await all((g) => submit(g, 'starts', { attemptId: s.attempts[g.id] }));
      await sleep(Math.max(0, s.startsAt - Date.now() + 100));
      await all((g, j) =>
        submit(g, 'results', {
          attemptId: s.attempts[g.id],
          gameId: s.gameId,
          rulesVersion: s.rulesVersion,
          status: 'ok',
          rawScore: s.gameId === 'bowling' ? j % 12 : 150 + j,
          seconds: 1,
          detail: '기록',
        }),
      );
    } else if (s.phase === 'awards') {
      assert.deepEqual(s.finalResults, standings4(s));
      assert.equal(s.ledger.length, 6);
      assert.equal(
        s.ledger.reduce(
          (n, row) =>
            n + Object.values(row.individual).filter((v) => v.result.status === 'ok').length,
          0,
        ),
        96,
      );
      assert.equal(new Set(s.scoreEvents.map((e) => e.eventId)).size, s.scoreEvents.length);
      for (const t of s.teams) {
        const sum = s.scoreEvents.reduce(
          (n, e) => n + (e.void ? 0 : (e.deltaByTeam[t.id] ?? 0)),
          0,
        );
        assert.equal(t.score, sum);
        assert.equal(s.finalResults.teams.find((v) => v.id === t.id).points, sum);
      }
      await page.screenshot({ path: out + '/four-team-awards.jpg' });
    } else if (s.phase === 'epilogue') {
      assert.ok(guests.every((g) => g.packet.state.closingStep === s.closingStep));
      steps.push(s.closingStep);
      assert.equal(await page.locator('.jy-hud,.jy-clock').count(), 0);
    } else if (s.phase === 'result') console.log(s.chapter, s.stageKind, s.gameId);
    await next();
  }
  assert.equal(state().phase, 'closed');
  assert.equal(quizzes, 20);
  assert.equal(turns, 5);
  assert.equal([...rotations.values()].flat().length, 20);
  assert.deepEqual(games, ['reaction', 'ski', 'bowling', 'starlight', 'gifts', 'tower']);
  assert.deepEqual(steps, ['verse', 'prayer', 'farewell']);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Chrome host QR, four teams of four LAN clients, 320 answers, 20 rolls, 96 official receipts, podium, three closing steps',
  );
} catch (error) {
  console.error(errors, guests[0]?.packet?.state?.phase);
  await page?.screenshot({ path: out + '/multi-error.jpg' });
  throw error;
} finally {
  stop.abort();
  await browser?.close();
  server.kill();
  await once(server, 'exit').catch(() => {});
  await rm(dir, { recursive: true, force: true });
}
