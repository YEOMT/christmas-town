// End-to-end LAN test. Requires a LAN interface for the QR and Chrome or
// Playwright's local Chromium. No public site or Firebase account is used.
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { BUILD_ID } from '../dist/firebase-config.js';

await mkdir('test-results', { recursive: true });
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
  await host.locator('.wardrobe-name input').fill('은혜별');
  await host.locator('.wardrobe-submit').tap();
  await host.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  const hostMenu = host.getByRole('button', { name: '진행자 메뉴' });
  const hostPanel = host.locator('#town-dialog.host-drawer[open]');
  const imageOfHost = async (name) => {
    if (process.env.TOWN_ENTRY_SCREENSHOTS)
      await host.screenshot({ path: join(process.env.TOWN_ENTRY_SCREENSHOTS, name + '.png') });
  };
  assert.equal(await host.locator('#town-dialog[open]').count(), 0);
  assert.equal(await hostMenu.getAttribute('aria-expanded'), 'false');
  await imageOfHost('host-village');
  async function walkWithHost(direction) {
    const moving = host.waitForRequest(
      (req) => req.url().endsWith('/action') && req.postDataJSON().type === 'move',
    );
    await host.locator('#village').focus();
    await host.keyboard.down(direction);
    try {
      await moving;
    } finally {
      await host.keyboard.up(direction);
    }
  }
  await walkWithHost('ArrowRight');
  await hostMenu.tap();
  await hostPanel.waitFor();
  await imageOfHost('host-menu');
  assert.equal(await hostMenu.getAttribute('aria-expanded'), 'true');
  assert.equal(await hostPanel.evaluate((el) => el.matches(':modal')), false);
  const map = await host.locator('#village').boundingBox();
  const side = await hostPanel.boundingBox();
  assert.ok(map.width > side.width && map.x + map.width <= side.x + 1);
  await walkWithHost('ArrowLeft');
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
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ]) {
    await host.setViewportSize({ width, height });
    await host.waitForFunction(() => document.querySelector('#town-dialog.host-drawer:modal'));
    await host.locator('#dialog-x').tap();
    await host.locator('#town-dialog[open]').waitFor({ state: 'detached' });
    const bounds = await hostMenu.boundingBox();
    assert.ok(bounds.width >= 44 && bounds.height >= 44 && bounds.x + bounds.width <= width);
    for (const camera of await host.locator('.camera-tool button').all()) {
      const other = await camera.boundingBox();
      assert.ok(other.x + other.width <= bounds.x || other.y >= bounds.y + bounds.height);
    }
    await imageOfHost('host-map-' + width);
    await hostMenu.tap();
    await hostPanel.waitFor();
    await host.locator('.event-qr-image canvas').waitFor();
    assert.ok(await hostPanel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await imageOfHost('host-panel-' + width);
    assert.equal(await host.locator('.event-url').inputValue(), invitation);
  }
  await host.setViewportSize({ width: 1366, height: 768 });
  await host.waitForFunction(() => document.querySelector('#town-dialog.host-docked[open]'));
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
  assert.ok((await name.inputValue()).trim());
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
  // The server accepts the first join, but the phone loses its response.
  const ids = [];
  await guest.route('**/join', async (r) => {
    const ok = await r.fetch();
    ids.push((await ok.json()).id);
    if (ids.length === 1) await r.fulfill({ status: 503, json: { error: '응답 지연' } });
    else await r.fulfill({ response: ok });
  });
  await submit.tap();
  await guest.getByRole('button', { name: '같은 방 다시 열기' }).tap();
  assert.equal(
    new URL(guest.url()).searchParams.get('room'),
    new URL(poster).searchParams.get('room'),
  );
  await guest.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  assert.equal(await guest.locator('#host-btn').isVisible(), false);
  assert.equal(joins, 2);
  assert.ok(ids[0]);
  assert.equal(ids[0], ids[1]);
  await host.locator('.event-projector [data-live-count]').filter({ hasText: '2' }).waitFor();
  await host.locator('.event-projector button').tap();
  await host.keyboard.press('Escape');
  await host.locator('#town-dialog[open]').waitFor({ state: 'detached' });
  await host.locator('#game-list').tap();
  await host.locator('.town-cafe-game').first().waitFor();
  await host.locator('#dialog-x').tap();
  for (const p of [host, guest]) {
    await p.locator('#chat-open').tap();
    assert.notEqual(await p.evaluate(() => document.activeElement.id), 'chat-input');
  }
  await guest.locator('#chat-input').fill('함께 축하해요');
  await guest.locator('#chat-send').tap();
  await host.locator('#chat-log').filter({ hasText: '함께 축하해요' }).waitFor();
  assert.match(await host.locator('#chat-log').textContent(), /은혜별 2/);
  await host.locator('#chat-input').fill('반가워요');
  await host.locator('#chat-send').tap();
  await guest.locator('#chat-log').filter({ hasText: '반가워요' }).waitFor();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [568, 320],
    [1366, 768],
  ]) {
    const p = width === 1366 ? host : guest;
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(180);
    for (const selector of ['#chat-input', '#chat-send', '#dialog-x', '[data-greeting]']) {
      const b = await p.locator(selector).first().boundingBox();
      assert.ok(
        b.x >= 0 &&
          b.y >= 0 &&
          b.height >= 44 &&
          b.width >= 44 &&
          b.x + b.width <= width + 1 &&
          b.y + b.height <= height + 1,
        JSON.stringify({ selector, width, b }),
      );
    }
    assert.ok(
      await p
        .locator('#chat-input')
        .evaluate((i) => parseFloat(getComputedStyle(i).fontSize) >= 16),
    );
    assert.ok(
      await p
        .locator('#chat-log')
        .evaluate((l) => l.scrollHeight - l.clientHeight - l.scrollTop < 3),
    );
    await p.screenshot({ path: 'test-results/chat-' + width + '.jpg', quality: 90 });
  }
  await guest.setViewportSize({ width: 390, height: 844 });
  await guest.locator('[data-greeting]').nth(1).tap();
  await host.locator('#chat-log').filter({ hasText: '짝짝짝!' }).waitFor();
  assert.equal(await guest.evaluate(() => localStorage.getItem('town-hint-35')), null);
  console.log(
    'PASS chat sizes, keyboard, quick applause, duplicate nickname, movement tip not consumed by menu',
  );
  await host.locator('#dialog-x').tap();
  await hostMenu.tap();
  await host.locator('#chat-pause').tap();
  await guest.waitForFunction(() => document.getElementById('chat-input').disabled);
  assert.ok(await guest.locator('[data-greeting]').first().isDisabled());
  await host.locator('#dialog-x').tap();
  await host.locator('#chat-open').tap();
  assert.ok(await host.locator('#chat-input').isEnabled());
  await host.locator('#chat-input').fill('예배당에서 만나요');
  await host.locator('#chat-send').tap();
  await guest.locator('#chat-log').filter({ hasText: '예배당에서 만나요' }).waitFor();
  await guest.screenshot({ path: 'test-results/notice.jpg' });
  await host.locator('#dialog-x').tap();
  await hostMenu.tap();
  await host.locator('#chat-pause').tap();
  await guest.waitForFunction(() => !document.getElementById('chat-input').disabled);
  await host.locator('#dialog-x').tap();
  await guest.locator('#dialog-x').tap();
  async function collect(p, id) {
    await p.locator('#daily').tap();
    await p.locator('[data-note="' + id + '"]').tap();
    await p.getByRole('button', { name: '이 쪽지 찾으러 가기' }).tap();
    await p.locator('#near-action[data-id="note:' + id + '"]').tap({ timeout: 30000 });
    await p.locator('.christmas-page').waitFor({ timeout: 30000 });
  }
  await collect(host, 'chapel-manger');
  await host.locator('#dialog-x').tap();
  await collect(host, 'chapel-window');
  await host.locator('#dialog-x').tap();
  await collect(guest, 'cafe-book');
  assert.match(await guest.locator('.christmas-page').innerText(), /개역개정판/);
  await guest.screenshot({ path: 'test-results/verse12.jpg' });
  await guest.locator('#book-index').tap();
  assert.match(
    await guest.locator('.journal-progress').textContent(),
    /내가 찾은 말씀 1\/12 · 우리가 찾은 말씀 3\/12/,
  );

  await guest.locator('#dialog-x').tap();
  console.log('PASS host pause, announcement and independent story progress');
  await guest.locator('#town-menu').tap();
  await guest.getByRole('button', { name: '실시간 랭킹' }).tap();
  await guest.locator('#rank-filter').selectOption('official');
  assert.match(await guest.locator('#rank-body').innerText(), /공식 경기 기록이 없습니다/);
  await guest.screenshot({ path: 'test-results/official-ranking.jpg' });
  await guest.locator('#dialog-x').tap();

  await guest.reload();
  await guest.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  assert.equal(await guest.locator('.wardrobe-dialog').count(), 0);
  assert.equal(joins, 3);
  assert.equal(ids[2], ids[0]);
  await guest.unroute('**/join');
  console.log('PASS QR retry after lost join reply and refresh preserves the same ID');
  await guest.locator('#town-menu').tap();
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
  await hostMenu.tap();
  await host.locator('#game-pick').selectOption('gifts');
  await host.locator('#game-limit').fill('15');
  assert.equal(await host.locator('#game-limit').evaluate((n) => n.checkValidity()), false);
  await host.locator('#game-pick').selectOption('tower');
  await host.locator('#game-limit').fill('120');
  await host.locator('#begin-round').tap();
  await guest.locator('.ct-game-dialog[open]').waitFor();
  assert.equal(await host.locator('.ct-game-dialog[open]').count(), 0);
  await host.locator('#enter-round').tap();
  for (const p of [host, guest]) {
    assert.equal(await p.locator('.ct-game-dialog .ctg-tag').textContent(), '본경기');
  }
  host.once('dialog', (d) => d.accept());
  await host.locator('.ctg-close').tap();
  await hostMenu.tap();
  await host.locator('#host-destination').selectOption('church');
  await host.locator('#host-travel').tap();
  await host.screenshot({ path: 'test-results/round-warning.jpg' });
  await host.getByText('취소 · 경기 계속').tap();
  assert.ok(await guest.locator('.ct-game-dialog[open]').isVisible());
  await host.locator('#end-round').tap();
  await host.getByText('미제출 기록 없이 계속').tap();
  await host.getByText('경기 종료 확정').tap();
  await guest.locator('.ct-game-dialog[open]').waitFor({ state: 'detached' });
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
    await p.locator('#town-menu').tap();
    await p.locator('#edit-avatar').tap();
    assert.equal(await p.locator('.wardrobe-name input').inputValue(), '저장 없이');
    assert.deepEqual(external, []);
    console.log(
      'Standalone HTML passed without local storage, session storage or external network requests.',
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    'LAN host walked with and without drawer, mobile layout passed, actual card and projector QR decoded. Guest privacy, games, five wardrobe sizes, Korean compose, chat, rejoin and profile retry passed (WebGL fallback).',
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
