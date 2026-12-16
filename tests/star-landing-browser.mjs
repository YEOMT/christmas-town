// Run with node tests/star-landing-browser.mjs. Serve the actual game modules locally,
// driving only the frame clock so no launch or collision is skipped in the test.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { arcadeMastery, formatRecord, gameRulesVersion } from '../dist/score-rules.js';
import { STAR_FINISH_METRES } from '../dist/star-physics.js';

const out = 'test-results/star-landing';
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, PORT: '0', TOWN_DATA_DIR: out },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const [ready] = await once(server.stdout, 'data', { signal: AbortSignal.timeout(30000) });
  const port = String(ready).match(/localhost:(\d+)/)[1];
  const address = 'http://127.0.0.1:' + port;
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    timeout: 60000,
  });
  for (const [angle, width, height, points] of [
    [38, 1366, 768, 13737],
    [41, 390, 844, STAR_FINISH_METRES * 10],
    [34, 1366, 810, 6434],
    [42, 360, 720, 0],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    // Reuse the production stylesheet order and dynamic module paths.
    const source = await (await page.request.get(address + '/')).text();
    const styleSheetLinks = source.match(/<link rel="stylesheet"[^>]+>/g).join('');
    await page.route('**/star-test.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          styleSheetLinks +
          '</head><body></body></html>',
      }),
    );
    await page.goto(address + '/star-test.html');
    await page.evaluate(async (angle) => {
      const { openGame } = await import('./games.js');
      let time = 1000,
        id = 1;
      const jobs = new Map();
      window.requestAnimationFrame = (fn) => {
        jobs.set(++id, fn);
        return id;
      };
      window.cancelAnimationFrame = (id) => jobs.delete(id);
      window.advance = (ms) => {
        time += ms;
        const batch = [...jobs.values()];
        jobs.clear();
        for (const fn of batch) fn(time);
      };
      window.rows = [];
      localStorage.setItem('christmas-town:effects', 'off');
      openGame({
        id: 'starlight',
        mode: angle === 38 ? 'official' : 'challenge',
        round: { id: 'deadline', startsAt: 1000, endsAt: 56000 },
        now: () => window.clock ?? 1001,
        profile: { record: { rawScore: 12800 }, friendMarks: [9900, 7200] },
        onFinish: (row) => {
          rows.push(row);
          return { ok: true };
        },
      });
      advance(0);
      const slider = document.querySelector('.sf-angle-slider');
      slider.value = String(angle);
      slider.dispatchEvent(new Event('input'));
      document.querySelector('.ob-action').click();
      for (let i = 0; i < (angle === 38 ? 31 : 33); i++) advance(100);
    }, angle);
    assert.equal(await page.locator('.ob-score').textContent(), angle === 38 ? '96%' : '102%');
    // Allow for the same 110 ms anti-double-tap interval as on a real device.
    await page.waitForTimeout(130);
    const state = await page.evaluate(() => {
      const canvas = document.querySelector('.ob-canvas');
      const counter = document.querySelector('.ob-score');
      const metres = () => Number(counter.textContent.replace(/[,m]/g, ''));
      let peak = 0;
      document.querySelector('.ob-action').click();
      window.clock = 56001;
      for (let frame = 0; frame < 500; frame++) {
        advance(100);
        peak = Math.max(peak, metres());
        if (canvas.getAttribute('aria-label').includes('별이 멈춘 거리')) break;
      }
      return { peak, distance: counter.textContent, label: canvas.getAttribute('aria-label') };
    });
    console.log(angle, state);
    const record = formatRecord(points, 'starlight');
    assert.equal(state.distance, record);
    assert.ok(state.label.includes('별이 멈춘 거리 ' + record.slice(0, -1) + '미터'));
    if (![38, 41].includes(angle)) assert.ok(state.peak > points / 10);
    for (const ms of [250, 250, 250, 249]) await page.evaluate((ms) => advance(ms), ms);
    assert.equal(await page.evaluate(() => rows.length), 0);
    assert.equal(await page.locator('.ob-score').textContent(), record);
    await page.screenshot({ path: out + '/stop-' + angle + '.png' });
    const rows = await page.evaluate(() => {
      advance(1);
      advance(250);
      return window.rows;
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].rawScore, points);
    assert.equal(rows[0].score, arcadeMastery('starlight', points));
    assert.equal(rows[0].rulesVersion, gameRulesVersion('starlight'));
    assert.equal(await page.locator('.ctg-result-grid strong').first().textContent(), record);
    assert.equal(
      (await page.locator('.ct-game-dialog').innerText()).includes('개인 최고 경신'),
      points > 12800,
    );
    if (angle === 41) await page.screenshot({ path: out + '/star-record.jpg' });
    const image = await page.locator('.ctg-result-art').evaluate(async (img) => {
      await img.decode();
      return img.getAttribute('src');
    });
    assert.equal(image.includes('nativity-puzzle'), angle === 41);
    await page.screenshot({ path: out + '/result-' + angle + '.png' });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  server.kill();
  await browser?.close();
}
console.log('Star landing and score checks passed.');
