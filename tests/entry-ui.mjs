// End-to-end LAN test. Requires a LAN interface for the QR and Chrome or
// Playwright's local Chromium. No public site or Firebase account is used.
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { BUILD_ID } from '../dist/firebase-config.js';

const directory = await mkdtemp(join(tmpdir(), 'town-entry-check-'));
const child = spawn(process.execPath, ['server.mjs'], {
  cwd: new URL('../', import.meta.url),
  env: { ...process.env, PORT: '0', TOWN_DATA_DIR: directory },
  windowsHide: true,
});
let browser;
const errors = [];
try {
  const [line] = await once(child.stdout, 'data');
  const home = 'http://127.0.0.1:' + /localhost:(\d+)/.exec(String(line))[1] + '/';
  const options = { args: ['--disable-webgl', '--no-proxy-server'] };
  browser = await chromium
    .launch({ ...options, channel: 'chrome' })
    .catch(() => chromium.launch(options));
  async function page(width, height) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    const p = await context.newPage();
    p.setDefaultTimeout(12500);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    return p;
  }
  const host = await page(1366, 768);
  await host.goto(home);
  if (process.env.TOWN_ENTRY_SCREENSHOTS)
    await host.screenshot({ path: join(process.env.TOWN_ENTRY_SCREENSHOTS, 'entry.png') });
  await host.locator('[data-view="create"]').tap();
  await host.locator('#event-entry-value').fill('성탄 축제');
  await host.locator('.event-entry-form [type="submit"]').tap();
  await host.locator('.wardrobe-name input').fill('진행자');
  await host.locator('.wardrobe-submit').tap();
  const decoded = async (locator) => {
    const png = PNG.sync.read(await locator.screenshot());
    const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    assert.ok(result?.data, 'QR screenshot must independently decode');
    return result.data;
  };
  const invitation = await decoded(host.locator('.event-qr-card .event-qr-image canvas'));
  assert.equal(invitation, await host.locator('.event-url').inputValue());
  assert.deepEqual([...new URL(invitation).searchParams.keys()], ['room']);
  assert.equal(new URL(invitation).search, new URL(host.url()).search);
  await host.getByRole('button', { name: 'QR 크게 띄우기' }).tap();
  const poster = await decoded(host.locator('.event-projector canvas'));
  assert.equal(poster, invitation);
  const guest = await page(390, 844);
  let joins = 0;
  guest.on('request', (r) => {
    if (r.url().endsWith('/join')) joins++;
  });
  await guest.goto(poster);
  assert.match(await guest.locator('#wardrobe-title').textContent(), /성탄 축제/);
  const name = guest.locator('.wardrobe-name input'),
    submit = guest.locator('.wardrobe-submit');
  await name.fill('   ');
  await submit.tap();
  await guest.locator('.wardrobe-feedback').waitFor();
  assert.equal(joins, 0);
  await guest.locator('.wardrobe-suggest').tap();
  assert.equal(await name.inputValue(), '눈꽃별');
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [844, 390],
    [768, 540],
    [390, 844],
  ]) {
    await guest.setViewportSize({ width, height });
    // Wait for the visual viewport and the keyboard-aware dialog to resize.
    // A fixed delay can measure the previous layout under software rendering.
    await guest.waitForFunction(
      ([w, h]) => {
        const view = window.visualViewport;
        const dialog = document.querySelector('.wardrobe-dialog');
        return (
          innerWidth === w &&
          innerHeight === h &&
          (!view ||
            (Math.abs(view.height - h) < 1 &&
              dialog.style.getPropertyValue('--keyboard-height') ===
                Math.floor(view.height) + 'px'))
        );
      },
      [width, height],
      { timeout: 3000 },
    );
    if (process.env.TOWN_ENTRY_SCREENSHOTS)
      await guest.screenshot({
        path: join(process.env.TOWN_ENTRY_SCREENSHOTS, 'wardrobe-' + width + '.png'),
      });
    const rect = await submit.boundingBox();
    assert.ok(
      rect.height >= 52 && rect.y >= 0 && rect.y + rect.height <= height,
      JSON.stringify({ width, height, rect }),
    );
  }
  await name.fill('은혜별');
  await name.dispatchEvent('compositionstart');
  await name.press('Enter');
  assert.equal(joins, 0);
  await submit.tap();
  await guest.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  assert.equal(joins, 1);
  await host.locator('.event-projector [data-live-count]').filter({ hasText: '2' }).waitFor();
  await host.locator('.event-projector button').tap();
  await host.locator('#dialog-x').tap();
  for (const p of [host, guest]) {
    await p.locator('#town-menu').tap();
    await p.getByRole('button', { name: /마을 채팅/ }).tap();
  }
  await guest.locator('#chat-input').fill('함께 축하해요');
  await guest.locator('#chat-send').tap();
  await host.locator('#chat-log').filter({ hasText: '함께 축하해요' }).waitFor();
  assert.match(await host.locator('#chat-log').textContent(), /은혜별/);
  await host.locator('#chat-input').fill('반가워요');
  await host.locator('#chat-send').tap();
  await guest.locator('#chat-log').filter({ hasText: '반가워요' }).waitFor();
  await guest.locator('#dialog-x').tap();
  await guest.reload();
  await guest.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  assert.equal(await guest.locator('.wardrobe-dialog').count(), 0);
  assert.equal(joins, 2);
  await guest.locator('#edit-avatar').tap();
  await name.fill('편집한 이름');
  await guest.route('**/action', async (route) => {
    if (route.request().postDataJSON()?.type === 'profile') {
      await route.fulfill({ status: 400, json: { ok: false, error: '저장 실패' } });
    } else await route.continue();
  });
  await submit.tap();
  await guest.locator('.wardrobe-hint.is-error').waitFor();
  assert.equal(await submit.isEnabled(), true);
  assert.equal(await name.inputValue(), '편집한 이름');
  await guest.unroute('**/action');
  await submit.tap();
  await guest.locator('.wardrobe-dialog').waitFor({ state: 'detached' });
  if (process.argv.includes('--portable')) {
    const p = await page(390, 844);
    const external = [];
    await p.route(/^https?:/, (route) => {
      external.push(route.request().url());
      return route.abort();
    });
    await p.addInitScript(() => {
      for (const key of ['sessionStorage', 'localStorage'])
        Object.defineProperty(window, key, {
          get() {
            throw new DOMException('Storage denied', 'SecurityError');
          },
        });
    });
    const file = new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url);
    await p.goto(file.href);
    await p.locator('.event-solo').tap();
    await p.locator('.wardrobe-name input').fill('저장 없이');
    await p.locator('.wardrobe-submit').tap();
    await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
    await p.locator('#edit-avatar').tap();
    assert.equal(await p.locator('.wardrobe-name input').inputValue(), '저장 없이');
    assert.deepEqual(external, []);
    console.log(
      'Standalone HTML passed without local storage, session storage or external network requests.',
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    'Actual LAN card and projector QR decoded, two isolated mobile-touch contexts, five wardrobe sizes, Korean compose event, one signup, chat, rejoin and profile retry passed (WebGL fallback).',
  );
} catch (error) {
  if (browser)
    for (const context of browser.contexts())
      for (const p of context.pages())
        console.error(
          (
            await p
              .locator('body')
              .innerText()
              .catch(() => '')
          ).slice(0, 500),
        );
  throw error;
} finally {
  await browser?.close();
  if (child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
  await rm(directory, { recursive: true, force: true });
}
