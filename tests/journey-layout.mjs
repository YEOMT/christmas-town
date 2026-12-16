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
      { sampleBank } = await import('./party-content.js');
    const players = Array.from({ length: 24 }, (_, i) => ({
      name:
        ['예꼬미', '성탄절', '기쁜소식', '첫눈', '은하별', '새벽별'][Math.floor(i / 4)] +
        ' ' +
        ((i % 4) + 1),
      id: 'u' + i,
      species: ['cat', 'robot', 'dog', 'rabbit'][(i + Math.floor(i / 4)) % 4],
    }));
    const teams = Object.fromEntries(players.map((p, i) => [p.id, 't' + (i % 4)]));
    const bank = sampleBank(2);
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
    show('verse', { verseId: 4, round: 4 });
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
    next();
    roll([6, 3, 1, 6]);
    next();
    const ready = Object.fromEntries(players.map((p) => [p.id, { ok: true }]));
    show('ready', {}, { ready });
    next({ ready });
    show('game');
    state = advance(
      state,
      { type: 'skip' },
      { inputs: {}, now: Date.now(), players, bank, hostId: 'host' },
    );
    show('result');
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
    window.view = (name) => send(frames[name]);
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
    [360, 640],
    [320, 568],
  ]) {
    const host = width >= 1000;
    await p.setViewportSize({ width, height });
    await p.evaluate((h) => window.role(h), host);
    for (const name of [
      'prologue',
      'verse',
      'quiz',
      'four',
      'reveal',
      'board',
      'choices',
      'ready',
      'result',
      'awards',
      ...(host ? ['game'] : []),
    ]) {
      const info = await p.evaluate((name) => {
        window.view(name);
        const panel = document.querySelector('.jy-panel'),
          d = document.querySelector('dialog[open]');
        const delta = (el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight];
        const rects = [
          ...document.querySelectorAll('footer button:not([hidden]),.jy-choices button'),
        ].map((e) => e.getBoundingClientRect());
        return {
          panel: delta(panel),
          dialog: delta(d),
          off: rects.some(
            (r) => r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
          ),
        };
      }, name);
      count++;
      if (
        info.off ||
        Math.max(...info.dialog) > 1 ||
        info.panel[0] > 2 ||
        (host && info.panel[1] > 3)
      )
        failures.push({ width, name, ...info });
      if (
        (width === 1366 &&
          ['quiz', 'choices', 'verse', 'ready', 'result', 'awards'].includes(name)) ||
        (width === 390 && ['four', 'choices'].includes(name))
      ) {
        await p.waitForTimeout(name === 'awards' ? 2600 : 180);
        await p.screenshot({ path: out + '/stage-' + width + '-' + name + '.jpg', quality: 89 });
      }
    }
  }
  console.log('views', count, 'issues', JSON.stringify(failures), errors);
  assert.equal(failures.length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
