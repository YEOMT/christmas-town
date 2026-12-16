import { page, browser, assert, errors, shot, step } from './arcade-fixture.mjs';
try {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    startGame('tower', { record: { rawScore: 300 } });
    go();
  });
  const press = async (ms) => {
    await step(ms);
    await page.keyboard.press('Space');
  };
  const width = async () =>
    Number(await page.locator('[data-moving-box]').getAttribute('data-width'));
  await press(1100);
  assert.equal(await width(), 104);
  await press(900);
  await press(1100);
  await step(900);
  await page.locator('.arc-drop').tap();
  assert.equal(await width(), 114);
  assert.equal(await page.locator('[data-floor-box]').count(), 4);
  assert.equal(await page.locator('[data-recovery]').getAttribute('data-recovery'), '10');
  await shot('tower-ribbon');
  await step(3810);
  await page.locator('.arc-drop').tap();
  await step(1100);
  assert.equal(await page.evaluate(() => result.rawScore), 550);
  assert.match(await page.locator('.ctg-result-title').innerText(), /개인 최고 경신/);
  await page.evaluate(() => {
    startGame('tower');
    go();
  });
  await press(900);
  await page.evaluate(() => {
    window.now = 91000;
    window.session.update();
  });
  await page.keyboard.press('Space');
  await step(1000);
  assert.equal(await page.evaluate(() => result.rawScore), 150);
  await page
    .evaluate(() => {
      startGame('starlight', { record: { rawScore: 13000 } });
      go();
      const slider = document.querySelector('.sf-angle-slider');
      slider.value = '41';
      slider.dispatchEvent(new Event('input'));
      document.querySelector('.ob-action').click();
      for (let i = 0; i < 33; i++) advance(100);
      document.querySelector('.ob-action').click();
      advance(100);
      window.now = 91000;
      window.session.update();
      // Allow the fixed-step simulation to finish the flight and hold the landing for one second.
      for (let i = 0; i < 140 && !window.result; i++) advance(100);
      return window.now;
    })
    .then((stamp) => assert.ok(stamp < 106000));
  assert.equal(await page.evaluate(() => result?.rawScore), 17000);
  assert.deepEqual(errors, []);
  console.log('PASS trim, 3 perfect drops, exact recovery, record, miss, retry and deadline');
} finally {
  await browser.close();
}
