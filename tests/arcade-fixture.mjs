import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.log(e.message.slice(0, 120));
});
await page.route('https://local.test/**', async (r) => {
  const p = new URL(r.request().url()).pathname;
  if (p === '/')
    return r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><body style="background:#324460;margin:0"><canvas width="840" height="1150"></canvas>',
    });
  const file = new URL('../dist' + p, import.meta.url);
  await r.fulfill({
    body: p.endsWith('party-crane-model.js')
      ? (await readFile(file, 'utf8')).replace('return m;', 'window.machine=m;return m;')
      : await readFile(file),
    contentType: p.endsWith('.css') ? 'text/css' : 'text/javascript',
  });
});
await page.goto('https://local.test/');
page.setDefaultTimeout(6500);
for (const f of [
  'town',
  'games',
  'one-button',
  'arcade-games',
  'party-arcade',
  'star-flight',
  'town-world',
])
  await page.addStyleTag({ url: '/' + f + '.css' });
await page.evaluate(async () => {
  document.body.replaceChildren();
  localStorage.setItem('christmas-town:effects', 'off');
  const { openGame } = await import('./games.js');
  window.startGame = (id, profile = {}) => {
    window.session?.close();
    window.now = 500;
    window.result = null;
    window.session = openGame({
      id,
      profile,
      mode: 'official',
      round: {
        layoutSeed: 8,
        id: 'test-round',
        startsAt: 1000,
        endsAt: 91000,
        durationSeconds: 90,
      },
      now: () => window.now,
      onFinish: (r) => {
        window.result = r;
      },
    });
  };
  let frames = new Map(),
    seq = 0,
    t = performance.now();
  Object.defineProperty(performance, 'now', { value: () => t });
  window.requestAnimationFrame = (cb) => {
    frames.set(++seq, cb);
    return seq;
  };
  window.cancelAnimationFrame = (i) => frames.delete(i);
  window.advance = (ms) => {
    do {
      const d = Math.min(ms, 200);
      ms -= d;
      t += d;
      window.now += d;
      const queued = frames;
      frames = new Map();
      for (const cb of queued.values()) cb(t);
    } while (ms > 0);
  };
  window.go = () => {
    window.now = 1000;
    window.session.update();
    advance(0);
  };
});
const shot = (name) => page.screenshot({ path: 'evidence/' + name + '.jpg', quality: 91 });
const step = (ms) => page.evaluate((ms) => advance(ms), ms);

export { page, browser, assert, errors, shot, step };
