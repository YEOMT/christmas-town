import { chromium } from 'playwright';
import { BUILD_ID } from '../dist/firebase-config.js';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  offline: true,
});
const tap = (s) => page.locator(s).tap();
const errors = [],
  samples = [];
page.setDefaultTimeout(14000);
page.on('pageerror', (e) => errors.push(e.message));
try {
  const cdp = await page.context().newCDPSession(page);
  await page.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await tap('.event-solo');
  await tap('.wardrobe-submit');
  await (
    await page.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length)
  ).dispose();
  for (let n = 1; n <= 5; n++) {
    for (const label of ['예배당', '카페']) {
      await tap('#travel-open');
      await page
        .getByRole('button', { name: new RegExp(label) })
        .first()
        .tap();
      await (
        await page.waitForFunction(
          (s) => document.querySelector('#scene-name').textContent.includes(s),
          label,
        )
      ).dispose();
      await page.locator('#village[data-render="3d"]').waitFor();
      await page.waitForTimeout(320);
    }
    await tap('#camera-start');
    await tap('#pose-hello');
    await tap('#camera-end');
    await tap('#town-menu');
    await tap('#edit-avatar');
    await tap('.wardrobe-edit');
    for (const game of ['starlight', 'tower', 'gifts']) {
      await tap('#game-list');
      await tap('[data-cafe-game="' + game + '"]');
      await tap('#practice');
      // Avoid retaining a DevTools element handle to a game after the modal closes.
      await page
        .locator(game === 'tower' ? '.arc-field svg' : '.ct-game-dialog canvas')
        .first()
        .waitFor();
      await page.waitForTimeout(230);
      await tap('.ctg-close');
    }
    await page.waitForTimeout(800);
    await cdp.send('HeapProfiler.collectGarbage');
    const counters = await cdp.send('Memory.getDOMCounters');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const canvases = await page.locator('canvas').count();
    samples.push({ cycle: n, ...counters, usedSize, canvases });
    console.log(samples.at(-1));
  }
  await mkdir('evidence', { recursive: true });
  await writeFile('evidence/reentry.json', JSON.stringify(samples, null, 2) + '\n');
  assert.deepEqual(errors, []);
  const first = samples[1],
    last = samples.at(-1);
  assert.equal(last.canvases, first.canvases);
  assert.ok(last.jsEventListeners <= first.jsEventListeners + 8);
  assert.ok(last.usedSize < 1.3 * first.usedSize);
  console.log('PASS 10 room changes, 15 practice sessions, five photo and wardrobe visits');
} finally {
  await browser.close();
}
