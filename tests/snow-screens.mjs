import { browser, page, start, shot, tap, check, assert, errors } from './snow-browser.mjs';
try {
  await start('reaction', 3400);
  await page.getByText('3', { exact: true }).waitFor();
  await page.touchscreen.tap(160, 300);
  for (const n of ['2', '1', '치기']) {
    await page.getByText(n, { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => results), []);
  }
  assert.equal(await page.locator('.snow-count').count(), 0);
  await shot('start');
  await page.evaluate(() => controller.close());
  await start('reaction', 1050);
  await page.waitForTimeout(1240);
  await tap();
  const early = await page.evaluate(() => results);
  assert.equal(early[0].status, 'early');
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  assert.deepEqual(await page.evaluate(() => results), early);
  await start('reaction', 250);
  await page.waitForTimeout(480);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  assert.equal(await page.evaluate(() => results[0].status), 'technical');
  await start('bowling', 10);
  await page.waitForTimeout(520);
  await page.keyboard.down('Space');
  await page.waitForTimeout(196);
  await page.keyboard.down('Space');
  assert.equal(await page.locator('.snow-tap').innerText(), '방향 고정');
  await page.keyboard.up('Space');
  await page.keyboard.press('Space');
  await page.waitForTimeout(110);
  assert.equal(await page.locator('.snow-tap').innerText(), '굴리기');
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(() => document.querySelector('.snow-tap').ariaDisabled), 'true');
  await page.evaluate(() => controller.close());
  assert.equal(await page.locator('.snow-game').count(), 0);
  console.log('PASS early, double, hidden, keyboard repeat and cleanup');

  for (const [width, height, id] of [
    [390, 844, 'bowling'],
    [360, 640, 'ski'],
    [390, 844, 'reaction'],
    [768, 1024, 'bowling'],
    [1366, 768, 'ski'],
    [1920, 1080, 'reaction'],
    [844, 390, 'bowling'],
  ]) {
    await page.setViewportSize({ width, height });
    await start(id, id === 'reaction' ? 4600 : 100);
    await page.waitForTimeout(id === 'reaction' ? 1530 : 490);
    await check();
    assert.ok(
      await page.evaluate(() => {
        const a = document.querySelector('.snow-tip').getBoundingClientRect(),
          b = document.querySelector('.snow-tap').getBoundingClientRect();
        return a.bottom <= b.top || a.right <= b.left || b.right <= a.left || b.bottom <= a.top;
      }),
    );
    await shot(id + '-' + width);
    console.log('layout', width, height, id);
    if (id === 'bowling' && width === 390) {
      await tap();
      await page.waitForTimeout(380);
      await shot('direction');
      await tap();
      assert.equal(await page.locator('.snow-tap').innerText(), '굴리기');
      await page.waitForTimeout(480);
      await shot('power');
    }
  }
  await page.evaluate(async () => {
    controller.close();
    const { createSlalom } = await import('./snow-ski.js'),
      { snowPainter } = await import('./snow-art.js');
    const skier = createSlalom(4);
    let turn = 12;
    for (let t = 0; t < 2400 && skier.z < 214; t++) {
      if (skier.z >= turn) {
        skier.tap();
        turn += 26;
      }
      skier.step(1 / 120);
    }
    const c = document.createElement('canvas');
    c.width = 840;
    c.height = 1260;
    c.style.width = '420px';
    document.body.append(c);
    snowPainter(c, 'ski', false)(skier, skier.time);
  });
  await page.locator('canvas').last().screenshot({ path: 'test-results/402/snow-gold.jpg' });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
