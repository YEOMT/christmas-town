import { recordFrames } from './record-frames.mjs';
import { browser, page, out, start, tap, assert, writeFile, errors } from './snow-browser.mjs';
// Record actual Chrome compositor frames, including controls and results.
// Re-encode the captured frames in Chromium, without system-wide screen capture.
const cdp = await page.context().newCDPSession(page);
let frames = [];
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  frames.push({ data, at: metadata.timestamp });
});
async function clip(id) {
  frames = [];
  await start(id, id === 'reaction' ? 3300 : 2000);
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 86,
    maxWidth: 390,
    maxHeight: 844,
    everyNthFrame: 1,
  });
  const waitAt = async (t) =>
    page.waitForTimeout(Math.max(0, await page.evaluate((t) => epoch - Date.now() + t, t)));
  if (id === 'ski') {
    for (const t of [1140, 3080, 4690, 6240]) {
      await waitAt(t);
      await tap();
    }
    await waitAt(7850);
  } else if (id === 'bowling') {
    await waitAt(642);
    await tap();
    await waitAt(1430);
    await tap();
    await waitAt(2280);
    await tap();
    assert.equal(await page.locator('.snow-tap').getAttribute('aria-disabled'), 'true');
    await waitAt(7780);
  } else {
    // Do not spend the visible interval waiting for locator stability during recording.
    const pad = await page.locator('.snow-tap').boundingBox();
    await page.waitForFunction(
      () => document.querySelector('canvas')?.getAttribute('aria-label') === '두더지가 나타났어요',
      null,
      { timeout: 10000, polling: 'raf' },
    );
    await page.waitForTimeout(160);
    await page.touchscreen.tap(pad.x + pad.width / 2, pad.y + pad.height / 2);
    await page.waitForTimeout(820);
    assert.equal(await page.evaluate(() => results[0]?.status), 'ok');
  }
  await cdp.send('Page.stopScreencast');
  await page.evaluate(() => controller.close());
  const count = frames.length;
  console.log(
    id,
    count,
    'captured frames',
    Math.round(count / (frames.at(-1).at - frames[0].at)),
    'fps',
  );
  assert.ok(count > 15);
  const bytes = await recordFrames(page, frames, 390, 844);
  await writeFile(out + 'snow-' + id + '.webm', bytes);
  console.log(id, bytes.length, 'bytes');
}
try {
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : ['reaction', 'ski', 'bowling'])
    await clip(id);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
