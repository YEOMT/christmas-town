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
    assert.equal(await page.locator('.snow-tap').getAttribute('aria-disabled'),'true');
    await waitAt(7780);
  } else {
    await page.waitForSelector('canvas[aria-label="두더지가 나타났어요"]', { timeout: 8500 });
    await page.waitForTimeout(200);
    await tap();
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
  const webm = await page.evaluate(async (frames) => {
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8',
      videoBitsPerSecond: 1800000,
    });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    const images = await Promise.all(
      frames.map(async ({ data }) => {
        const img = new Image();
        img.src = 'data:image/jpeg;base64,' + data;
        await img.decode();
        return img;
      }),
    );
    ctx.drawImage(images[0], 0, 0, 390, 844);
    recorder.start();
    const start = performance.now();
    for (const [i, f] of frames.entries()) {
      const dt = (f.at - frames[0].at) * 1000 - (performance.now() - start);
      if (dt > 1) await new Promise((r) => setTimeout(r, dt));
      ctx.drawImage(images[i], 0, 0, 390, 844);
    }
    await new Promise((r) => setTimeout(r, 460));
    recorder.stop();
    await done;
    for (const track of stream.getTracks()) track.stop();
    const blob = new Blob(chunks, { type: 'video/webm' });
    return new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result.split(',')[1]);
      fr.readAsDataURL(blob);
    });
  }, frames);
  const bytes = Buffer.from(webm, 'base64');
  assert.ok(bytes.length > 10000);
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
