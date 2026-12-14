import { browser, page, start, shot, tap, check, assert, errors } from './snow-browser.mjs';
try {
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
  assert.equal(await page.locator('.snow-tap').innerText(), '굴리기');
  await page.keyboard.up('Space');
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
      await page.evaluate(
        () =>
          document.querySelector('.snow-tip').getBoundingClientRect().bottom <=
          document.querySelector('.snow-tap').getBoundingClientRect().top,
      ),
    );
    await shot(id + '-' + width);
    console.log('layout', width, height, id);
    if (id === 'bowling' && width === 390) {
      await tap();
      assert.equal(await page.locator('.snow-tap').innerText(), '굴리기');
      await page.waitForTimeout(480);
      await shot('power');
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
