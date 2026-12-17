// Real app with production modules and no external service. Use static files
// in a routed origin so the offline standalone and Pages exercise the same code.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1:34563/christmas-town/';
const root = new URL('../dist/', import.meta.url);
const records = 'test-results/405';
await mkdir(records, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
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
  await p.route('**/*', async (route) => {
    const href = route.request().url();
    if (!href.startsWith(base)) return route.abort();
    const file = new URL(href.slice(base.length) || 'index.html', root);
    if (!file.href.startsWith(root.href)) return route.abort();
    if (file.pathname.endsWith('/app.js')) {
      const script = await readFile(file, 'utf8');
      return route.fulfill({
        contentType: 'text/javascript',
        body:
          script +
          `
  window.qa={
  go(id){world.setPosition({...goals[activeArea].get(id).at,direction:'front'});world.go(id,true)},
  where(){return world.snapshot()},travel:changeArea,food:()=>[food,eatAt,warmUntil],
  clock(){return Date.now()},menu:showCafeGames,book:showVerse
  };`,
      });
    }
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
      const point = () =>
        p.evaluate(() => {
          const { x, y } = qa.where();
          return [x, y];
        });
      const location = await point();
      await tap('#chat-open');
      await tap('#dialog-x');
      assert.deepEqual(await point(), location);
      assert.equal(await p.evaluate(() => localStorage.getItem('town-hint-35')), null);
      await p.locator('#village').focus();
      await p.keyboard.down('ArrowLeft');
      await p.waitForFunction(() => localStorage.getItem('town-hint-35') === 'true', null, {
        timeout: 6000,
      });
      await p.keyboard.up('ArrowLeft');
      const focus = async (id) => {
        await p.evaluate((id) => qa.go(id), id);
        const sel = '#near-action[data-id="' + id + '"]';
        await p.locator(sel).waitFor();
        assert.ok((await p.locator(sel).boundingBox()).height >= 56);
      };
      await p.touchscreen.tap(320, 109);
      await p.locator('#atlas').waitFor();
      await tap('#dialog-x');
      await focus('market');
      await tap('#near-action');
      await p.waitForFunction(() => qa.food()[0] === 'potato');
      await shot('potato-' + mode);
      await p.evaluate(() => qa.travel('cafe'));
      await p.waitForFunction(() =>
        document.querySelector('#scene-name').textContent.includes('카페'),
      );
      assert.equal(await p.evaluate(() => qa.food()[0]), 'potato');
      await focus('drink');
      await tap('#near-action');
      await p.waitForFunction(() => qa.food()[0] === 'cocoa');
      await focus('chair:0');
      await tap('#near-action');
      await p.locator('#near-action[data-id=stand]').waitFor();
      const before = await p.evaluate(() => qa.where());
      await p.touchscreen.tap(177, 531);
      await p.keyboard.press('d');
      await shot('cup-' + mode);
      assert.deepEqual(await p.evaluate(() => qa.where()), before);
      await tap('#town-food');
      await p.locator('#warm').waitFor();
      await tap('#near-action');
      assert.equal(await p.evaluate(() => qa.food()[0]), '');
      await p.evaluate(() => qa.travel('plaza'));
      await p.waitForFunction(
        () => !document.querySelector('#scene-name').textContent.includes('카페'),
      );
      for (const [width, height] of [
        [360, 640],
        [844, 390],
        [768, 1024],
        [1366, 768],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await focus('bowling');
        await shot(mode + '-' + width);
        const ok = await p.evaluate(() => {
          const box = (id) => document.querySelector('#' + id).getBoundingClientRect();
          const a = box('near-action'),
            b = box('walk-stick');
          return a.right <= innerWidth && a.bottom <= innerHeight && a.left > b.right;
        });
        assert.ok(ok, mode + ' ' + width);
      }
      console.log(
        'PASS map tap, food swap, seat, consumption, narrow and landscape controls',
        mode,
      );
      if (mode === '3d') continue;
      // A wall clock jump exercises a long wait without consuming festival time.
      await p.clock.install();
      await p.clock.fastForward(21000);
      await p.locator('#warm').waitFor({ state: 'hidden' });
      const activity = 'dialog.snow-game[open],dialog.ct-game-dialog[open]';
      for (const route of ['booth', 'cafe']) {
        if (route === 'cafe') {
          await p.evaluate(() => qa.travel('cafe'));
          await p.waitForFunction(() =>
            document.querySelector('#scene-name').textContent.includes('카페'),
          );
        }
        for (const id of ['reaction', 'ski', 'bowling', 'tower', 'starlight', 'gifts']) {
          for (const mode of ['practice', 'challenge']) {
            await focus(route === 'cafe' ? 'games' : id);
            await tap('#near-action');
            if (route === 'cafe') {
              await p.locator('[data-cafe-game]').first().waitFor();
              assert.equal(await p.locator('[data-cafe-game]').count(), 6);
              await tap('[data-cafe-game=' + id + ']');
            }
            await p.locator('#practice').waitFor();
            assert.doesNotMatch(
              await p.locator('#town-dialog').innerText(),
              /시범|기록 환산|숙련도|[0-9]:[0-9]/,
            );
            assert.equal(
              await p
                .locator('.arcade-cover img')
                .evaluate((e) => e.complete && e.naturalWidth > 0),
              true,
              id,
            );
            if (mode === 'practice' && route === 'booth' && id === 'bowling')
              await shot('intro-bowl');
            await tap('#' + mode);
            const modal = p.locator(activity);
            await modal.waitFor();
            const state = () =>
              modal.evaluate((el) => {
                const c = el.querySelector('canvas,svg.arc-screen,.arc-deck svg,[data-moving-box]');
                const src = c?.tagName === 'CANVAS' ? c.toDataURL() : c?.outerHTML;
                let hash = 0;
                if (src)
                  for (let n = 0; n < src.length; n += 9)
                    hash = (Math.imul(hash, 31) + src.charCodeAt(n)) | 0;
                return [
                  el.dataset.stage,
                  el.innerText,
                  hash,
                  Object.keys(localStorage)
                    .filter((k) => k.includes('town-arcade'))
                    .map((k) => [k, localStorage[k]]),
                ];
              });
            const a = await state();
            assert.equal(a[0], 'ready');
            await p.clock.fastForward(10100);
            assert.deepEqual(await state(), a, id + ' changed before start');
            if (route === 'booth' && mode === 'practice') await shot('ready-' + id);
            await modal.getByRole('button', { name: '시작', exact: true }).tap();
            await p.waitForFunction(
              () => document.querySelector('dialog[open][data-game]')?.dataset.stage === 'playing',
            );
            const status = await modal.innerText();
            if (id === 'reaction') assert.match(status, /치기/);
            if (id === 'bowling') assert.match(status, /회전 고정/);
            if (id === 'starlight') assert.match(status, /각도 고르기/);
            if (id === 'tower') assert.match(status, /0점/);
            if (id === 'gifts') assert.match(status, /0 \/ 3/);
            if (id === 'reaction' && route === 'cafe') {
              if (mode === 'challenge')
                await p.waitForSelector('canvas[aria-label="두더지가 나타났어요"]');
              await tap('.snow-tap');
              await p.waitForSelector('[data-stage=finished]');
              await p.clock.fastForward(700);
              if (mode === 'practice') assert.deepEqual((await state())[3], a[3]);
              else assert.match(await modal.innerText(), /이 기기 최고/);
              await modal
                .getByRole('button', { name: mode === 'practice' ? '다시 연습' : '재도전' })
                .tap();
              await p.waitForSelector('[data-stage=ready]');
            }
            await tap('.snow-close,.ctg-close');
            await modal.waitFor({ state: 'hidden' });
            console.log('PASS', route, id, mode);
          }
        }
      }
      await p.evaluate(() => qa.book('cafe-book'));
      await shot('verse');
      await tap('#dialog-x');
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    await shot('polish-fail');
    throw e;
  }
} finally {
  await browser.close();
}
