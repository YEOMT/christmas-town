import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const host = 'https://arcade.local/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--disable-background-networking'],
});
const out = 'test-results/407';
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
try {
  await page.goto(host);
  await page.evaluate(async () => {
    const { openGame } = await import('./games.js'),
      { openSnowGame } = await import('./snow-games.js');
    const { GAMES4 } = await import('./party-core.js');
    localStorage.setItem('christmas-town:effects', 'off');
    window.openStation = (id, delay) => {
      window.netTime = 10000 - delay;
      const opts = {
        id,
        party: true,
        mode: 'official',
        seed: 41,
        now: () => window.netTime,
        startsAt: 10000,
        endsAt: 55000,
        round: { id: 'count-' + id, startsAt: 10000, endsAt: 55000, layoutSeed: 41 },
      };
      window.session = (['reaction', 'bowling', 'ski'].includes(id) ? openSnowGame : openGame)(
        opts,
      );
      return GAMES4.find((g) => g.id === id).name;
    };
  });
  for (const id of ['reaction', 'ski', 'bowling', 'starlight', 'tower', 'gifts']) {
    await page.evaluate(async (id) => {
      const { openGame } = await import('./games.js');
      const { openSnowGame } = await import('./snow-games.js');
      const open = ['reaction', 'ski', 'bowling'].includes(id) ? openSnowGame : openGame;
      window.practice = open({
        id,
        manualStart: true,
        mode: 'practice',
        profile: {},
        seed: 1,
        now: Date.now,
        onClose() {},
        onFinish() {
          return { ok: true };
        },
      });
    }, id);
    const modal = page.locator('dialog[open]');
    const start = modal.getByRole('button', { name: '시작', exact: true });
    await start.waitFor();
    const still = await modal.innerText();
    await page.waitForTimeout(460);
    assert.equal(await modal.innerText(), still);
    assert.equal(await modal.getAttribute('data-stage'), 'ready');
    await start.tap();
    await page.waitForTimeout(180);
    assert.equal(await modal.getAttribute('data-stage'), 'playing');
    if (id === 'bowling') assert.equal(await modal.locator('.snow-tap').innerText(), '회전 고정');
    if (id === 'starlight') {
      const b = modal.locator('.ob-action');
      assert.match(await b.innerText(), /각도/);
      await b.hover();
      await page.mouse.down();
      assert.match(await b.innerText(), /별 날리기/);
      await page.waitForTimeout(240);
      await page.mouse.up();
      assert.match(await b.innerText(), /별 날리기/);
      await page.keyboard.press('Space');
      assert.doesNotMatch(await b.innerText(), /별 날리기/);
    }
    await page.evaluate(() => window.practice.close());
    await modal.waitFor({ state: 'detached' });
    console.log('PASS', id, 'village practice freeze and separate first input');
    for (const delay of [4000, 1380]) {
      const title = await page.evaluate(
        ([id, delay]) => window.openStation(id, delay),
        [id, delay],
      );
      const steps =
        delay === 4000
          ? [
              [4000, title],
              [2999, '3'],
              [1999, '2'],
              [1000, '1'],
              [0, ''],
            ]
          : [
              [1380, '2'],
              [680, '1'],
              [0, ''],
            ];
      for (const [left, label] of steps) {
        const status = await page.evaluate((left) => {
          window.netTime = 10000 - left;
          window.session.update();
          const el = document.querySelector('dialog[open]');
          const counter = el.querySelector('.arcade-count,.snow-count');
          return [
            counter?.innerText || '',
            el.dataset.stage,
            el.querySelector('.arcade-start') !== null,
            !!(counter && counter.getBoundingClientRect().width),
          ];
        }, left);
        assert.deepEqual(
          status,
          [label, left ? 'ready' : 'playing', false, !!left],
          id + ' ' + left + 'ms',
        );
        if (left === 1999 && id === 'bowling') await page.screenshot({ path: out + '/count.jpg' });
      }
      await page.evaluate(() => window.session.close());
    }
    console.log('PASS', id, '4s and late mount');
  }
  await page.setViewportSize({ width: 1050, height: 570 });
  await page.evaluate(async () => {
    const { paintDice } = await import('./journey-art-dice.js');
    const c = document.createElement('canvas');
    c.width = 1050;
    c.height = 570;
    document.body.replaceChildren(c);
    const g = c.getContext('2d');
    g.fillStyle = '#12203a';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 1; i <= 6; i++)
      for (const [row, t] of [0.63, 0.81, 1].entries()) {
        paintDice(g, 175 * i - 83, 190 * row + 107, 48, i, t, '#6496c1');
      }
  });
  await page.screenshot({ path: out + '/dice.jpg', quality: 95 });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
