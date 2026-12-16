import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const host = 'https://arcade.local/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--disable-background-networking'],
});
const out = 'test-results/402';
const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
page.setDefaultTimeout(14000);
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e);
});
const styles = Array.from(
  (await readFile('dist/index.html', 'utf8')).matchAll(/<link rel="stylesheet"[^>]+>/g),
  (x) => x[0],
).join('\n');
await page.route('**/*', async (r) => {
  const u = new URL(r.request().url());
  if (!u.href.startsWith(host)) return r.abort();
  if (u.pathname === '/')
    return r.fulfill({
      contentType: 'text/html',
      body:
        '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        styles +
        '<body style="background:#25384a"></body></html>',
    });
  const root = new URL('../dist/', import.meta.url);
  const f = new URL(u.pathname.slice(1), root);
  if (!f.href.startsWith(root.href)) return r.abort();
  return r.fulfill({ path: (await import('node:url')).fileURLToPath(f) });
});
await mkdir(out, { recursive: true });
const wait = (ms) => page.waitForTimeout(ms);
const button = page.locator('.snow-tap');
const start = (id, mode = 'official', delay = 0) =>
  page.evaluate(
    async ([id, mode, delay]) => {
      window.api?.close();
      const { openSnowGame } = await import('./snow-games.js');
      const { openGame } = await import('./games.js');
      window.receipts = [];
      window.api = (['ski', 'bowling', 'reaction'].includes(id) ? openSnowGame : openGame)({
        id,
        seed: 1,
        mode,
        startsAt: Date.now() + delay,
        onFinish: (r) => receipts.push(r),
      });
    },
    [id, mode, delay],
  );
try {
  await page.goto(host);
  await page.evaluate(() => localStorage.setItem('christmas-town:effects', 'off'));
  const shot = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 });
  const all = ['ski', 'bowling', 'reaction', 'starlight', 'gifts', 'tower'];
  const layouts = [
    [1366, 768],
    [390, 844],
    [360, 640],
    [844, 390],
    [1024, 600],
    [768, 1024],
    [1280, 720],
    [320, 568],
    [1920, 1080],
  ];
  const record = process.argv.includes('--record');
  const inspect = async (id, width, height) => {
    const data = await page.evaluate(() => {
      const dialog = document.querySelector('dialog[open]');
      const targets = [
        ...dialog.querySelectorAll(
          'button:not([hidden]), .snow-stage canvas,.arc-deck > svg, .party-game-canvas, .ob-canvas',
        ),
      ].filter((t) => t.clientWidth > 0);
      const bounds = (t) => {
        let { left, right, top, bottom, width, height } = t.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
      };
      const view = document.querySelector('.snow-stage canvas');
      let ratio = 1;
      if (view)
        ratio = view.getContext('2d').getTransform().a / view.getContext('2d').getTransform().d;
      return {
        w: dialog.clientWidth,
        h: dialog.clientHeight,
        overflowX: dialog.scrollWidth - dialog.clientWidth,
        overflowY: dialog.scrollHeight - dialog.clientHeight,
        ratio,
        rects: targets.map((t) => [t.className, ...Object.values(bounds(t))]),
      };
    });
    const tag = [id, width, height].join(' ');
    if (data.overflowX > 1 || data.overflowY > 1) console.log(tag, JSON.stringify(data));
    assert.ok(
      data.w <= width && data.h <= height && data.overflowX <= 1 && data.overflowY <= 1,
      tag + ' overflow',
    );
    if (width >= 1150) assert.ok(data.w > width * 0.72, tag + ' stage too narrow');
    assert.ok(data.ratio > 0.999 && data.ratio < 1.001, tag + ' nonuniform scaling');
    for (const [name, l, r, t, b, w, h] of data.rects) {
      assert.ok(
        l >= 0 && r <= width + 1 && t >= 0 && b <= height + 1,
        tag + ' ' + name + ' clipped',
      );
      if (name === 'snow-tap') assert.ok(w >= 124 && h >= 44);
    }
  };
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    for (const id of all) {
      const legacy = ['starlight', 'tower', 'gifts'].includes(id);
      await start(id, legacy || id === 'reaction' ? 'practice' : 'official');
      const save =
        record &&
        (width === 1366 ||
          (width === 390 && id !== 'ski') ||
          (width === 360 && id === 'ski') ||
          (width === 844 && id === 'bowling'));
      if (save) {
        await wait(id === 'reaction' ? 1500 : 460);
        await shot('arcade-' + id + '-' + width);
      }
      await inspect(id, width, height);
    }
    console.log('PASS', width, height, 'all six scenes and controls');
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  // Check the official countdown overlay at PC size for legacy games.
  for (const id of ['tower', 'gifts', 'starlight']) {
    await page.evaluate(async (id) => {
      window.api?.close();
      const { openGame } = await import('./games.js');
      const now = Date.now();
      window.api = openGame({
        id,
        mode: 'official',
        party: true,
        round: { id: 'check', layoutSeed: 1, startsAt: now - 1, endsAt: now + 60000 },
      });
    }, id);
    await page.locator('.ctg-field').waitFor();
    await inspect(id, 1366, 768);
    if (id === 'starlight') {
      assert.equal(await page.locator('.sf-angle-controls').count(), 0);
      const action = page.locator('.ob-action');
      await action.tap();
      await wait(250);
      assert.equal(await action.innerText(), '별 날리기');
      await action.tap();
      assert.equal(await action.isDisabled(), true);
      await start('starlight', 'practice');
      await page.locator('.sf-angle-controls summary').click();
      await inspect(id, 1366, 768);
    }
  }
  console.log('PASS official legacy games');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(async () => {
    const { snowThumbnail } = await import('./snow-games.js');
    for (const id of ['ski', 'bowling', 'reaction']) {
      const container = document.createElement('div');
      container.innerHTML = snowThumbnail(id);
      const img = container.firstElementChild;
      await img.decode();
      if (img.naturalWidth !== 640 || img.naturalHeight !== 360)
        throw Error(id + ' preview failed');
    }
  });
  await start('reaction', 'practice');
  await wait(3050);
  assert.equal(await button.innerText(), '시작');
  const field = page.locator('.snow-stage canvas');
  await field.tap();
  assert.equal(await page.evaluate(() => receipts.length), 0);
  await button.tap();
  await wait(140);
  assert.equal(await button.innerText(), '치기');
  await field.tap();
  assert.equal(await page.evaluate(() => receipts[0].status), 'early');
  assert.equal(await button.innerText(), '돌아가기');
  await wait(530);
  await button.tap();
  assert.equal(await page.evaluate(() => receipts.length), 1);
  await start('bowling', 'practice');
  await button.tap();
  await wait(100);
  await page.keyboard.down('Space');
  await wait(130);
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  assert.equal(await button.innerText(), '방향 고정');
  await field.click();
  await wait(130);
  assert.equal(await button.innerText(), '굴리기');
  await field.click();
  assert.equal(await button.getAttribute('aria-disabled'), 'true');
  await start('reaction');
  await wait(150);
  await button.tap();
  await wait(660);
  assert.equal(await button.innerText(), '돌아가기');
  await button.tap();
  assert.equal(await page.locator('.snow-game').count(), 0);
  assert.equal(await page.evaluate(() => receipts.length), 1);
  assert.deepEqual(errors, []);
  console.log(
    'PASS thumbnails, practice start and replay, touch, click, key repeat, official single submission',
  );
} finally {
  await browser.close();
}
