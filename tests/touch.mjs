import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { BUILD_ID } from '../dist/firebase-config.js';
import { PNG } from 'pngjs';

const visual = process.argv.includes('--visual');
const out = 'test-results/' + (visual ? 'visual' : 'touch');
const options = { args: ['--enable-unsafe-swiftshader', '--no-proxy-server'] };
const browser = await chromium
  .launch({ ...options, channel: 'chrome' })
  .catch(() => chromium.launch(options));
const view = { width: 390, height: 774 };
const context = await browser.newContext({
  viewport: view,
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  offline: true,
});
const p = await context.newPage();
const issues = [],
  requests = [];
p.setDefaultTimeout(25000);
p.on('pageerror', (e) => {
  issues.push(e.message);
  console.log(e.message);
});
p.on('console', (e) => {
  if (e.type() === 'error') console.error(e.text().slice(0, 300));
});
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) requests.push(new URL(r.url()).origin);
});
const shot = async (name) => {
  await p.waitForTimeout(480);
  await p.screenshot({ path: out + '/' + name + '.jpg', quality: 91, timeout: 20000 });
};
const title = () => p.locator('#dialog-title').innerText();
const tap = (selector) => p.locator(selector).tap();
const button = (name) => p.getByRole('button', { name, exact: true }).tap();
async function until(selector) {
  await p.locator(selector).waitFor({ state: 'visible' });
}
async function enter() {
  const file = new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url);
  await stat(fileURLToPath(file));
  await p.goto(file.href);
  await until('.event-solo');
  await shot('welcome');
  await tap('.event-solo');
  await p.locator('.wardrobe-name input').fill('겨울별');
  await until('.wardrobe-model[data-render=\"3d\"]');
  await shot('wardrobe');
  await tap('.wardrobe-submit');
  await until('#village[data-render="3d"]');
  await p.locator('#starting').waitFor({ state: 'hidden' });
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.getItem('town-appearance')).name),
    '겨울별',
  );
  await shot('mobile');
  console.log('PASS offline first visit, Korean nickname, 3D scene');
}
async function journey(id) {
  await tap('#daily');
  await tap('[data-note="' + id + '"]');
  await button('이 쪽지 찾으러 가기');
  await tap('#near-action[data-id="note:' + id + '"]');
  await until('.christmas-page');
  console.log('PASS journal →', id, await title());
  await tap('#dialog-x');
}
async function resize(width, height, name) {
  await p.setViewportSize({ width, height });
  await shot(name);
  assert.equal(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1), true);
  assert.ok(await p.locator('#village-3d').isVisible());
}
await mkdir(out, { recursive: true });
await context.tracing.start({ snapshots: false, screenshots: false });
try {
  await enter();
  if (visual) {
    await resize(320, 568, 'small');
    await resize(844, 390, 'landscape');
    await resize(768, 1024, 'tablet');
    await resize(1300, 800, 'desktop');
    await p.touchscreen.tap(227, 68); // Projected center of the cross at the raised pitch.
    await tap('#near-action[data-id=church]');
    await until('#stage.is-sanctuary');
    await shot('church');
    await tap('#travel-open');
    await button('카페');
    await p.waitForFunction(() =>
      document.getElementById('scene-name').textContent.includes('카페'),
    );
    await shot('cafe');
    await resize(390, 844, 'cafe-mobile');
    console.log('PASS 5 layouts, bell tower cross and interior entrance');
  } else {
    await p.touchscreen.tap(60, 280);
    await until('#walk-status:not([hidden])');
    await p.waitForTimeout(420);
    await tap('#town-menu');
    await p.waitForTimeout(2300);
    assert.ok(!(await p.locator('#stage.is-sanctuary').count()));
    await tap('#dialog-x');
    await p.touchscreen.tap(60, 280);
    await tap('#near-action[data-id=church]');
    await until('#stage.is-sanctuary');
    await shot('church');
    console.log('PASS roof tap, clear and retarget after menu');
    await journey('chapel-manger');
    await journey('cafe-book');
    await journey('bridge');
    await p.waitForFunction(() =>
      document.getElementById('note-count').textContent.includes('3/12'),
    );
    await tap('#travel-open');
    await button('지도');
    await button('장소 더 보기');
    await button('트리 광장');
    await p.waitForFunction(
      () => document.getElementById('scene-name').textContent === '트리 광장',
    );
    await p.waitForTimeout(2500);
    await tap('#camera-center');
    await shot('square');
    await p.touchscreen.tap(322, 305);
    await tap('#near-action[data-id=tree]');
    await until('#tree-placement');
    await tap('#tree-placement');
    await tap('#hang');
    await p.waitForFunction(() => document.querySelector('#tree-count')?.textContent === '1');
    await tap('#tree-done');
    await shot('decorated');
    console.log('PASS tree with live ornament');
    await p.touchscreen.tap(334, 437);
    await tap('#near-action[data-id=gifts]');
    await until('#practice');
    assert.equal(await title(), '예물 뽑기');
    await tap('#dialog-x');
    console.log('PASS gifts');
    for (const game of ['starlight', 'tower', 'gifts']) {
      await tap('#game-list');
      assert.equal(await p.locator('[data-cafe-game]').count(), 6);
      await tap('[data-cafe-game="' + game + '"]');
      await tap('#practice');
      await until(game === 'tower' ? '.arc-field svg' : '.ct-game-dialog canvas');
      await tap('.arcade-start');
      await shot(game);
      await tap('.ctg-close');
      console.log('PASS', game);
    }
    await tap('#camera-start');
    await tap('#pose-hello');
    const file = p.waitForEvent('download');
    await tap('#camera-save');
    const photo = await file;
    const buf = await (await import('node:fs/promises')).readFile(await photo.path());
    const pixels = PNG.sync.read(buf).data;
    assert.ok(pixels.filter((x) => x > 30).length > pixels.length * 0.45);
    await tap('#camera-end');
    console.log('PASS snapshot', buf.length);
  }
  assert.deepEqual(issues, []);
  assert.deepEqual(requests, []);
  console.log('PASS offline, no external requests or page errors');
} catch (e) {
  console.log(
    'status',
    await p
      .locator('body')
      .innerText()
      .then((t) => t.slice(-650))
      .catch(() => null),
  );
  await shot('failure').catch(() => {});
  await context.tracing.stop({ path: out + '/trace.zip' });
  throw e;
} finally {
  await browser.close();
}
