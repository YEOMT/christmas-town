import { page, browser, assert, errors, shot, step } from './arcade-fixture.mjs';
try {
  const pad = (k) => page.locator('[data-dir="' + k + '"]');
  const snapshot = () =>
    page.evaluate(() => [machine.claw.x, machine.claw.z, machine.tries, machine.phase]);
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => startGame('gifts'));
    if (width === 390) await shot('gift-preview');
    await page.evaluate(() => go());
    await shot('crane' + width);
    const canvas = await page.locator('.party-game-canvas').boundingBox(),
      b = await page.locator('.party-primary').boundingBox();
    const key = await pad('ArrowDown').boundingBox();
    console.log(width, 'key', key, 'button', b);
    assert.ok(b.x + b.width <= width && key.y + key.height <= height && b.y + b.height <= height);
    assert.ok(key.width >= 44 && key.height >= 44 && b.width >= 72);
    const before = await snapshot();
    for (const [x, y] of [
      [0.9, 0.1],
      [0.43, 0.55],
      [0.53, 0.63],
      [0.13, 0.65],
    ])
      await page.touchscreen.tap(canvas.x + x * canvas.width, canvas.y + y * canvas.height);
    await step(70);
    assert.deepEqual(await snapshot(), before);
    const cd = await page.context().newCDPSession(page);
    async function move(k, ms) {
      if (width === 1366) {
        await page.keyboard.down(k);
        await step(ms);
        await page.keyboard.up(k);
      } else {
        const r = await pad(k).boundingBox();
        await cd.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }],
        });
        await step(ms);
        await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
    }
    if (width === 320 || width === 844) {
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await step(250);
      assert.equal((await snapshot())[2], 1);
      await page.evaluate(() => {
        window.now = 91000;
        window.session.update();
      });
      assert.ok(await page.locator('.ctg-result-title').isVisible());
      continue;
    }
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']) {
      const old = await snapshot();
      await move(k, 10);
      assert.notDeepEqual(await snapshot(), old);
    }
    for (const [i, id] of ['gold', 'incense', 'myrrh'].entries()) {
      const [dx, dz] = await page.evaluate((id) => {
        const p = machine.objects.find((o) => o.id === id).body.position;
        return [p.x - machine.claw.x, p.z - machine.claw.z];
      }, id);
      for (const [v, k] of [
        [dx, dx > 0 ? 'ArrowRight' : 'ArrowLeft'],
        [dz, dz > 0 ? 'ArrowDown' : 'ArrowUp'],
      ])
        if (Math.abs(v) > 0.046) await move(k, Math.round(Math.abs(v) / 0.0275) * 10);
      if (width === 1366) {
        await page.keyboard.down('Space');
        await page.keyboard.down('Space');
        await page.keyboard.up('Space');
      } else {
        const point = () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
        await point();
        await point();
      }
      await step(200);
      assert.equal((await snapshot())[2], i + 1);
      await step(7600);
      console.log(id, await page.evaluate(() => [...machine.items]));
    }
    await shot('crane-result' + width);
    assert.equal(await page.evaluate(() => machine.items.size), 3);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
