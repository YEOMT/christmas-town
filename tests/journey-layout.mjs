// Use the production stylesheet stack and session renderer. Each phase has four active teams.
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = new URL('../dist/', import.meta.url),
  home = 'http://127.0.0.1:39935/';
const out = process.env.JOURNEY_SHOTS || 'test-results/journey-sizes';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-webgl', '--no-proxy-server'],
});
const failures = [],
  errors = [];
try {
  const p = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
  p.on('pageerror', (e) => errors.push(e.message));
  const html =
    (await readFile(new URL('index.html', root), 'utf8')).split('<script type="module">')[0] +
    '</head><body></body></html>';
  await p.route('**/*', async (r) => {
    const url = r.request().url();
    if (url === home) return r.fulfill({ body: html, contentType: 'text/html' });
    if (!url.startsWith(home)) return r.abort();
    const file = new URL(url.slice(home.length), root);
    if (!file.href.startsWith(root.href)) return r.abort();
    return r.fulfill({ path: fileURLToPath(file) }).catch(() => r.abort());
  });
  await p.goto(home);
  await p.evaluate(async () => {
    const { journeySession } = await import('./party-client.js'),
      { createParty, advance, standings4 } = await import('./party-core.js'),
      { hostBank } = await import('./covenant-host.js');
    const players = Array.from({ length: 24 }, (_, i) => ({
      name:
        ['예꼬미', '성탄절', '기쁜소식', '첫눈', '은하별', '새벽별'][Math.floor(i / 4)] +
        ' ' +
        ((i % 4) + 1),
      id: 'u' + i,
      species: ['cat', 'robot', 'dog', 'rabbit'][(i + Math.floor(i / 4)) % 4],
    }));
    const teams = Object.fromEntries(players.map((p, i) => [p.id, 't' + (i % 4)]));
    const bank = hostBank();
    let state = createParty(players, teams, bank);
    const frames = {};
    const show = (key, patch = {}, inputs = {}) =>
      (frames[key] = structuredClone({ state: { ...state, ...patch, phaseId: key }, inputs }));
    const next = (inputs = {}) => {
      state = advance(
        state,
        { type: 'next' },
        { inputs, now: Date.now(), players, bank, hostId: 'host' },
      );
    };
    show('lobby', { phase: 'lobby' });
    show('prologue');
    next();
    show('verse', { chapter: 4, sceneIndex: 0, round: 4 });
    show('exodus', { chapter: 2, sceneIndex: 3, index: 2, quiz: [{}, {}, {}], round: 2 });
    for (const step of ['verse', 'prayer', 'farewell'])
      show('end-' + step, {
        phase: 'epilogue',
        chapter: 5,
        round: 5,
        stageKind: 'bonus',
        closingStep: step,
      });
    for (const [index, q] of bank.slice(12, 16).entries())
      show('prophecy' + index, {
        phase: 'reveal',
        round: 4,
        chapter: 4,
        index: 0,
        question: q,
        quiz: [{ correct: q.answer, byTeam: {}, explanation: q.explanation }],
      });
    next();
    const answers = Object.fromEntries(players.map((p, i) => [p.id, { answer: i % 3 }]));
    show('quiz', {}, { answers });
    show('four', {
      question: {
        prompt: '천사가 마리아에게 전한 이야기에서 태어날 아기의 이름은 무엇일까요?',
        choices: ['요한', '엘리야', '다윗', '예수'],
      },
    });
    next({ answers });
    show('reveal');
    next();
    next({ answers });
    next();
    for (let j = 0; j < 2; j++) {
      next({ answers });
      next();
    }
    show('board');
    const { resolveBoard } = await import('./journey-tiles.js');
    const roll = (dice) => {
      for (const [i, id] of Object.keys(state.paths).entries()) {
        resolveBoard(state, id, { ok: true }, Date.now(), () => dice[i] - 1);
        if (state.paths[id].awaitBox) resolveBoard(state, id, { box: 1 }, Date.now(), () => 2);
      }
    };
    roll([1, 2, 3, 4]);
    show('choices');
    const bridge = structuredClone(state);
    const lead = bridge.teams[0];
    Object.assign(lead, { position: 8, distance: 8, shortcutReady: true });
    bridge.paths.t0 = { from: 8, rep: 'u0', since: 0, turnId: bridge.boardTurnId };
    show('bridge', bridge);
    next();
    const ready = Object.fromEntries(players.map((p) => [p.id, { ok: true }]));
    show('ready', {}, { ready });
    next({ ready });
    const sample = (n) =>
      Object.fromEntries(
        players.slice(0, n).map(({ id }) => [id, { attemptId: state.attempts[id] }]),
      );
    show('game', {}, { starts: sample(20), results: sample(7) });
    state = advance(
      state,
      { type: 'next' },
      { inputs: {}, now: state.endsAt + 15001, players, bank, hostId: 'host' },
    );
    show('result');
    state = advance(
      state,
      { type: 'approve' },
      { inputs: {}, now: Date.now(), players, bank, hostId: 'host' },
    );
    show('confirmed');
    show('awards', { phase: 'awards', finalResults: standings4(state) });
    let handle, send;
    window.role = (host) => {
      handle?.close();
      document.querySelectorAll('dialog.jy').forEach((el) => el.remove());
      const id = host ? 'host' : 'u0';
      const party = {
        now: Date.now,
        subscribe(fn) {
          send = (x) => fn({ ...x, bank, control: host });
          return () => {};
        },
      };
      handle = journeySession({
        connection: { id, party },
        room: 'CT-TEST-2026',
        getTown: () => ({ hostId: 'host', players }),
        getProfile: () => players[0],
        showError: console.log,
        setScene() {},
        setGate() {},
        setReading() {},
        effects: () => false,
        invite: async () => {},
      });
    };
    window.unready = () => send({ ...frames.ready, inputs: {} });
    window.view = (name) => {
      const f = frames[name];
      if (name === 'game')
        Object.assign(f.state, { startsAt: Date.now() - 2300, endsAt: Date.now() + 6700 });
      send(f);
    };
  });
  let count = 0;
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [1280, 720],
    [1024, 600],
    [1092, 614],
    [768, 1024],
    [390, 844],
    [360, 720],
    [844, 390],
    [360, 640],
    [320, 568],
  ]) {
    const host = width >= 1000;
    await p.setViewportSize({ width, height });
    await p.evaluate((h) => window.role(h), host);
    for (const name of [
      'prologue',
      'prophecy0',
      'prophecy1',
      'prophecy2',
      'prophecy3',
      'end-verse',
      'end-prayer',
      'end-farewell',
      'verse',
      'exodus',
      'quiz',
      'four',
      'reveal',
      'board',
      'choices',
      'bridge',
      'ready',
      'result',
      'confirmed',
      'awards',
      ...(host ? ['game'] : []),
    ]) {
      const info = await p.evaluate((name) => {
        window.view(name);
        if (
          name.startsWith('end-') &&
          document.querySelector('.jy-hud,.jy-clock,.jy-prizes,.jy [data-do^=answer]')
        )
          throw Error('closing HUD');
        const panel = document.querySelector('.jy-panel'),
          d = document.querySelector('dialog[open]');
        const delta = (el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight];
        const rects = [
          ...document.querySelectorAll(
            'footer button:not([hidden]),.jy-choices button,[data-do^=route-]',
          ),
        ].map((e) => e.getBoundingClientRect());
        return {
          panel: delta(panel),
          dialog: delta(d),
          off: rects.some(
            (r) => r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
          ),
        };
      }, name);
      if (!host && name === 'ready') {
        // Hold out one guest to exercise the actual ready-screen controls.
        await p.evaluate(() => window.unready());
        assert.equal(await p.locator('[data-do=practice]').textContent(), '연습');
        assert.ok(await p.locator('[data-do=practice]').isEnabled());
        assert.ok(await p.locator('[data-do=ready]').isDisabled());
      }
      if (name === 'game') {
        assert.equal(await p.locator('.jy-meter small').count(), 4);
        await p.waitForFunction(
          () =>
            [...document.querySelectorAll('[data-playing]')].reduce(
              (sum, x) => sum + Number(x.textContent),
              0,
            ) === 13,
        );
      }
      count++;
      if (
        info.off ||
        Math.max(...info.dialog) > 1 ||
        info.panel[0] > 2 ||
        ((host || (['exodus', 'end-verse', 'end-prayer'].includes(name) && height > width)) &&
          info.panel[1] > 3)
      )
        failures.push({ width, name, ...info });
      if (
        ([1366, 1920, 320, 390].includes(width) &&
          ['prologue', 'bridge', 'prophecy1', 'end-verse', 'end-prayer', 'exodus'].includes(
            name,
          )) ||
        (width === 1366 &&
          ['quiz', 'choices', 'verse', 'ready', 'game', 'result', 'awards'].includes(name)) ||
        ([390, 320, 844].includes(width) && ['ready', 'result', 'four', 'choices'].includes(name))
      ) {
        await p.waitForTimeout(
          name === 'awards' ? 2600 : /end-|prologue|verse|prophecy/.test(name) ? 1350 : 220,
        );
        await p.screenshot({ path: out + '/stage-' + width + '-' + name + '.jpg', quality: 89 });
      }
    }
  }
  // The projector is the primary host. The same room controls must also
  // remain reachable without horizontal scrolling on a backup phone.
  await p.evaluate(() => window.role(true));
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    for (const stage of ['ready', 'game', 'result', 'confirmed']) {
      await p.evaluate((stage) => window.view(stage), stage);
      const boxes = await p
        .locator('footer [data-do]')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
      assert.ok(boxes.length > 0);
      for (const [i, r] of boxes.entries()) {
        const hit = boxes
          .slice(i + 1)
          .some(
            (b) =>
              Math.min(b.right, r.right) > Math.max(b.left, r.left) + 1 &&
              Math.min(b.bottom, r.bottom) > Math.max(b.top, r.top) + 1,
          );
        if (hit || r.x < 0 || r.right > width + 1 || r.bottom > height + 1 || r.height < 43.9)
          failures.push({ width, stage, r, hit });
      }
      if (stage === 'result') await p.screenshot({ path: out + '/host-review-' + width + '.jpg' });
      count++;
    }
  }
  console.log('views', count, 'issues', JSON.stringify(failures), errors);
  assert.equal(failures.length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
