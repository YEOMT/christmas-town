// Real app with production modules and no external service. Use static files
// in a routed origin so the offline standalone and Pages exercise the same code.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const base = 'http://127.0.0.1:34563/christmas-town/';
const root = new URL('../dist/', import.meta.url);
const records = process.env.VENUE_SHOTS || 'test-results/venue-town';
await mkdir(records, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1300, height: 800 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.warn(m.text().slice(0, 230));
  });
  p.setDefaultTimeout(30000);
  const shot = async (id) => {
    await p.waitForTimeout(450);
    await p.screenshot({ path: records + '/' + id + '.jpg', quality: 90 });
  };
  const tap = (selector) => p.locator(selector).tap();
  await p.route('**/*', (route) => {
    const href = route.request().url();
    if (!href.startsWith(base)) return route.abort();
    const file = new URL(href.slice(base.length) || 'index.html', root);
    if (!file.href.startsWith(root.href)) return route.abort();
    return route.fulfill({ path: fileURLToPath(file) });
  });
  try {
    for (const mode of ['3d', 'map']) {
      if (mode === 'map') {
        await p.setViewportSize({ width: 390, height: 844 });
        await p.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        await p.addInitScript(
          () =>
            (HTMLCanvasElement.prototype.getContext = (function (get) {
              return function (type, ...rest) {
                return type === 'webgl2' ? null : get.call(this, type, ...rest);
              };
            })(HTMLCanvasElement.prototype.getContext)),
        );
      }
      await p.goto(base);
      await tap('.event-solo');
      await tap('.wardrobe-submit');
      await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
      await p.locator('#starting').waitFor({ state: 'hidden' });
      assert.equal(await p.locator('#village').getAttribute('data-render'), mode);
      await shot('village-' + mode);
      // Dome between the church and the tree, from the starting point.
      if (mode === 'map') await p.touchscreen.tap(199, 298);
      else await p.mouse.click(666, 201);
      if (mode === 'map') await tap('#near-action[data-id=journey]');
      await p.locator('.jy[open]').waitFor();
      await tap('.jy [data-do=dismiss]');
      await p.locator('.jy[open]').waitFor({ state: 'hidden' });
      await shot('hall-' + mode);
      console.log(mode, 'hall passed');
      for (const [id, name] of [
        ['reaction', '번개 두더지'],
        ['bowling', '펭귄 볼링'],
        ['ski', '눈길 스키'],
      ]) {
        await tap('#travel-open');
        await p.getByRole('button', { name: '지도', exact: true }).tap();
        if (id === 'reaction') {
          await shot('map-' + mode);
          // Use the right side of the label, closer to the pasture's
          // actual pin. Label hit boxes must win over geometric proximity.
          const box = await p.locator('#atlas').boundingBox();
          const x = box.x + (box.width * 606) / 760,
            y = box.y + (box.height * 142) / 488;
          if (mode === '3d') await p.mouse.click(x, y);
          else await p.touchscreen.tap(x, y);
        } else await p.locator('#town-dialog button').filter({ hasText: name }).first().tap();
        const action = p.locator('#near-action[data-id="' + id + '"]');
        await action.waitFor({ timeout: 65000 });
        assert.equal(await action.locator('b').innerText(), '게임 보기');
        await action.tap();
        await tap('#practice');
        await p
          .locator('dialog.snow-game[open][data-game="' + id + '"]')
          .waitFor({ timeout: 65000 });
        assert.match(await p.locator('.snow-head').innerText(), /연습/);
        await tap('.snow-close');
        await p.locator('.snow-game').waitFor({ state: 'hidden' });
        await shot(id + '-' + mode);
        console.log(mode, id, 'walk, practice and return passed');
      }
    }
    assert.deepEqual(errors, []);
  } catch (err) {
    console.error((await p.locator('body').innerText()).slice(-490));
    await shot('failure');
    throw err;
  }
} finally {
  await browser.close();
}
