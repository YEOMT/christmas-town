// Run with node tests/tree-editor.mjs. No build or cloud credentials required.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const out = 'test-results/tree';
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
  const map = process.argv.includes('--map');
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: [map ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
    timeout: 60000,
  });
  const p = await browser.newPage({
    viewport: { width: 390, height: 774 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.setDefaultTimeout(50000);
  p.on('pageerror', (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on('request', (r) => {
    if (r.url().includes('winter-plaza-bare')) errors.push(r.url());
  });
  const tap = (selector) => p.locator(selector).tap();
  const shot = async (name) =>
    p.screenshot({ path: out + '/' + (map ? 'map-' : '') + name + '.png' });
  await p.goto(address);
  await tap('.event-solo');
  await p.locator('.wardrobe-name input').fill('트리별');
  await tap('.wardrobe-submit');
  await p.locator('#starting').waitFor({ state: 'hidden' });
  await tap('#travel-open');
  await p.getByRole('button', { name: '트리 꾸미기', exact: true }).tap();
  await tap('#near-action[data-id=tree]');
  await p.locator('#tree-placement').waitFor();
  const mode = await p.locator('#tree-placement').getAttribute('data-render');
  console.log('Tree renderer:', mode);
  assert.equal(mode, map ? 'map' : '3d');
  assert.equal(mode, await p.locator('#village').getAttribute('data-render'));
  await shot('first');
  assert.equal(await p.locator('.tree-piece').count(), 12);
  assert.equal(await p.locator('.tree-swatches button').count(), 8);
  await tap('.tree-piece[data-value="bow"]');
  await tap('.tree-swatches button:nth-child(2)');
  await tap('#tree-placement');
  await tap('#hang');
  await p.waitForFunction(() => document.querySelector('#tree-count')?.textContent === '1');
  for(let i=0;i<4;i++) await tap('[data-turn="1"]');
  assert.equal(await p.locator('#tree-face').innerText(),'뒷면');
  await tap('.tree-piece[data-value="gift"]');
  await tap('#tree-gap');
  await tap('#tree-zoom');
  await shot('zoom');
  await p.waitForTimeout(500);
  await tap('#hang');
  await p.waitForFunction(() => document.querySelector('#tree-count')?.textContent === '2');
  await tap('#tree-zoom');
  await tap('[data-turn="-1"]');
  assert.equal(await p.locator('#tree-face').innerText(),'오른쪽 뒤');
  await tap('.tree-piece[data-value="angel"]');
  await tap('.tree-swatches button:nth-child(6)');
  await tap('#tree-gap');
  for (const [width, height] of [
    [390, 774],
    [320, 568],
    [844, 390],
    [1280, 780],
  ]) {
    await p.setViewportSize({ width, height });
    await shot('view-' + width);
    assert.ok(await p.locator('#town-dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
  }
  await tap('#hang');
  await p.waitForFunction(() => document.querySelector('#tree-count')?.textContent === '3');
  await tap('#tree-done');
  await p.waitForTimeout(500);
  await shot('plaza');
  assert.deepEqual(errors, []);
  console.log('Tree placement and live count passed.');
} finally {
  server.kill();
  await browser?.close();
}
