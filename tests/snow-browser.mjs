import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--enable-unsafe-swiftshader'],
});
const out = (process.env.SNOW_SHOTS || 'test-results/403') + '/';
await mkdir(out, { recursive: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
await page.route('https://snow.test/**', async (r) => {
  const path = new URL(r.request().url()).pathname;
  if (path === '/')
    return r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/town.css"><link rel="stylesheet" href="/snow-games.css"><body style="background:#263449"></body></html>',
    });
  const file = new URL('../dist' + path, import.meta.url);
  return r.fulfill({
    body: await readFile(file),
    contentType: path.endsWith('.css')
      ? 'text/css'
      : path.endsWith('woff2')
        ? 'font/woff2'
        : 'text/javascript',
  });
});
page.setDefaultTimeout(12500);
await page.goto('https://snow.test/');
await page.evaluate(async () => {
  localStorage.setItem('christmas-town:effects', 'off');
  const { openSnowGame } = await import('./snow-games.js');
  window.start = (id, mode = 'official', delay = 2200) => {
    window.controller?.close();
    window.results = [];
    window.epoch = Date.now() + delay;
    window.controller = openSnowGame({
      id,
      mode,
      seed: 4,
      startsAt: window.epoch,
      endsAt: window.epoch + { ski: 40, bowling: 75, reaction: 9 }[id] * 1000,
      now: Date.now,
      onFinish: (r) => results.push(r),
    });
  };
});
const start = (id, delay) =>
  page.evaluate(([id, delay]) => window.start(id, 'official', delay), [id, delay]);
const shot = async (name) => page.screenshot({ path: out + 'snow-' + name + '.jpg', quality: 91 });
const tap = () => page.locator('.snow-tap').tap();
const check = async () => {
  const data = await page.evaluate(() => {
    const button = document.querySelector('.snow-tap'),
      canvas = document.querySelector('.snow-stage canvas');
    const r = button.getBoundingClientRect();
    return [r.height, r.right - innerWidth, r.bottom - innerHeight, r.x, r.y, canvas.clientHeight];
  });
  assert.ok(
    data[0] >= 44 && data[1] <= 0 && data[2] <= 0 && data[3] >= 0 && data[4] >= 0 && data[5] > 145,
    JSON.stringify(data),
  );
};
export { browser, page, out, start, shot, tap, check, assert, writeFile, errors };
