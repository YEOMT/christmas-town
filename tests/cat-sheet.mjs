import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 840, height: 1150 }, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.log(e.message.slice(0, 120));
});
await page.route('https://local.test/**', async (r) => {
  const p = new URL(r.request().url()).pathname;
  if (p === '/')
    return r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><body style="background:#324460;margin:0"><canvas width="840" height="1150"></canvas>',
    });
  const file = new URL('../dist' + p, import.meta.url);
  await r.fulfill({
    body: await readFile(file),
    contentType: p.endsWith('.css') ? 'text/css' : 'text/javascript',
  });
});
await page.goto('https://local.test/');
try {
  const rendered = await page.evaluate(async () => {
    const { normalizeLook } = await import('./character-styles.js');
    const { paintPreview } = await import('./winter-doll.js');
    const c = document.querySelector('canvas').getContext('2d');
    for (const [i, marking] of ['plain', 'blaze', 'patch', 'speckles', 'plain'].entries()) {
      for (const [j, degrees] of [0, 45, 90, 180].entries()) {
        const p = normalizeLook({
          species: 'cat',
          marking,
          hat: i === 4 ? 'santa' : 'none',
          frames: i === 4 ? 'round' : 'none',
          accessory: 'scarf',
          fur: ['#aaa2af', '#e79748', '#c69275', '#f9dec8', '#ce8d65'][i],
        });
        c.save();
        c.translate(210 * j, 230 * i);
        if (!paintPreview(c, p, 210, 230, 2, { angle: (degrees * Math.PI) / 180 })) return false;
        c.restore();
      }
    }
    return true;
  });
  assert.ok(rendered);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: 'evidence/cats.png' });
  await page.setViewportSize({ width: 840, height: 690 });
  await page.evaluate(async () => {
    const { normalizeLook } = await import('./character-styles.js');
    const { paintPreview } = await import('./winter-doll.js');
    const c = document.querySelector('canvas').getContext('2d');
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    for (const [i, species] of ['human', 'cat', 'robot'].entries())
      for (const [j, frames] of ['none', 'round', 'square', 'wire'].entries()) {
        c.save();
        c.translate(210 * j, 230 * i);
        const p = normalizeLook({ species, hat: 'none', frames, accessory: 'scarf' });
        if (!paintPreview(c, p, 210, 230, 2, { angle: 0 })) throw Error(species + ' ' + frames);
        c.restore();
      }
  });
  assert.deepEqual(errors, []);
  await page.screenshot({ path: 'evidence/frames.png' });
  console.log('PASS 20 cat renderings, 12 eyewear renderings');
} finally {
  await browser.close();
}
