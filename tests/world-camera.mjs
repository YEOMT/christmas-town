import { chromium } from 'playwright';
import { BUILD_ID } from '../dist/firebase-config.js';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  offline: true,
});
const errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.setDefaultTimeout(15000);
await mkdir('evidence/world', { recursive: true });
const shot = async (name) => {
  await p.waitForTimeout(450);
  if (!process.env.BROWSER || name === 'mobile')
    await p.screenshot({
      path: 'evidence/world/' + (process.env.BROWSER || '') + name + '.jpg',
      quality: 90,
    });
};
const tap = async (s) => p.locator(s).tap();
const drag = async (dx, dy = 0) => {
  await p.mouse.move(150, 310);
  await p.mouse.down();
  await p.mouse.move(150 + dx, 310 + dy, { steps: 4 });
  await p.mouse.up();
};
try {
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await tap('.event-solo');
  await tap('.wardrobe-submit');
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  await p.waitForSelector('#walk-stick');
  await shot('mobile');
  const stick = await p.locator('#walk-stick').boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const s = { id: 1, x: stick.x + stick.width * 0.68, y: stick.y + stick.height * 0.5 },
    r = { id: 2, x: 220, y: 340 },
    t = { id: 3, x: 340, y: 415 };
  await touch('touchStart', [s]);
  await touch('touchStart', [s, r]);
  const get = () =>
    p.evaluate(() => ({
      angle: document.getElementById('camera-center').style.getPropertyValue('--north'),
      active: document.getElementById('walk-stick').classList.contains('active'),
    }));
  const start = Date.now();
  while (Date.now() - start < 10100) {
    await touch('touchMove', [s, { ...r, x: 220 + Math.sin((Date.now() - start) / 760) * 100 }]);
    await p.waitForTimeout(95);
  }
  assert.ok((await get()).active);
  const angle = (await get()).angle;
  assert.ok(Math.abs(parseFloat(angle)) > 0.02);
  await touch('touchStart', [s, r, t]);
  const frozen = (await get()).angle;
  await touch('touchMove', [s, r, { ...t, x: 370 }]);
  assert.equal((await get()).angle, frozen);
  await touch('touchCancel', []);
  assert.equal((await get()).active, false);
  await touch('touchStart', [s]);
  await touch('touchEnd', []);
  assert.equal((await get()).active, false);

  await p.evaluate(() =>
    document.querySelector('#walk-stick').addEventListener('pointerdown', (e) => {
      window.stickID = e.pointerId;
    }),
  );
  for (const type of ['blur', 'orientationchange', 'lostpointercapture']) {
    await touch('touchStart', [s]);
    await touch('touchMove', [{ ...s, x: s.x + 6 }]);
    assert.ok((await get()).active);
    await p.evaluate((type) => {
      if (type === 'lostpointercapture')
        document.querySelector('#walk-stick').releasePointerCapture(window.stickID);
      else dispatchEvent(new Event(type));
    }, type);
    await touch('touchMove', [s]);
    assert.equal((await get()).active, false);
    await touch('touchEnd', []);
  }
  await touch('touchStart', [s]);
  await p.locator('#town-menu').evaluate((b) => b.click());
  assert.equal((await get()).active, false);
  await p.waitForSelector('#town-dialog[open]');
  await touch('touchCancel', []);
  await tap('#dialog-x');
  console.log(
    'PASS 10s simultaneous movement + camera, pinch, lost capture, blur, orientation, menu and release',
  );
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  if (await p.locator('.event-solo').isVisible()) await tap('.event-solo');
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  await p.setViewportSize({ width: 1366, height: 768 });
  for (let i = 0; i <= 4; i++) {
    if (i) await drag(196.35);
    await shot('orbit' + i * 90);
  }
  await tap('#camera-center');
  assert.equal((await get()).angle, '');
  await p.setViewportSize({ width: 1920, height: 1080 });
  await shot('desktop');
  assert.ok((await p.locator('#village').boundingBox()).height > 980);

  for (const [place, label, inside] of [
    ['church', '예배당', '#stage.is-sanctuary'],
    ['cafe', '카페', '#outdoors'],
  ]) {
    await tap('#travel-open');
    await p
      .getByRole('button', { name: new RegExp(label) })
      .first()
      .tap();
    await p.waitForSelector(inside);
    await p.waitForFunction(
      (s) => document.querySelector('#scene-name').textContent.includes(s),
      label,
    );
    await shot(place);
    await drag(510, -150);
    assert.ok(Math.abs(parseFloat((await get()).angle)) < 0.53);
    await shot(place + '-limit');
    await tap('#camera-center');
  }
  assert.deepEqual(errors, []);
  console.log('PASS PC full orbit, reset and room limits');
} catch (e) {
  console.error(e.message);
  await shot('failure');
  throw e;
} finally {
  await p.close();
  await b.close();
}
