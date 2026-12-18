import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { BUILD_ID } from '../dist/firebase-config.js';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({
  viewport: { width: 1366, height: 768 },
  offline: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
p.setDefaultTimeout(30000);
p.setDefaultNavigationTimeout(60000);
const errors = [];
p.on('pageerror', (e) => {
  console.error(e.message, e.stack?.slice(0, 200));
  errors.push(e.message);
});
// The offline build may explore the town, but cannot host or resume a journey.
// The connected host and player flows are covered by journey-lan and covenant-multi.
try {
  await p.addInitScript(() => {
    sessionStorage.setItem(
      'christmas-town:journey404:preview',
      JSON.stringify({ state: { phase: 'lobby', sessionId: 'old-solo' } }),
    );
  });
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await p.locator('.event-solo').tap();
  await p.locator('.wardrobe-submit').tap();
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await p.setViewportSize({ width, height });
    for (const id of ['town-menu', 'travel-open']) {
      await p.locator('#' + id).tap();
      const menu = await p.locator('#town-dialog[open]').innerText();
      assert.doesNotMatch(menu, /성탄 여권|눈 던지기|행사 진행 연습|언약의 여정|진행자 메뉴/);
      await p.locator('#dialog-x').tap();
    }
    assert.equal(await p.locator('#host-btn:visible,#journey-invite:visible,dialog.jy').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log('PASS standalone PC and phone menus, no solo journey or restored rehearsal');
} finally {
  await b.close();
}
