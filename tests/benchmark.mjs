import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { BUILD_ID } from '../dist/firebase-config.js';
const version = process.argv[2] || BUILD_ID,
  out = 'evidence/' + version;
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
try {
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
      offline: true,
    });
    const shot = (name) => p.screenshot({ path: out + '/' + name + width + '.jpg', quality: 87 });
    await p.goto(new URL('../release/Christmas-Town-' + version + '.html', import.meta.url).href);
    await p.locator('.event-solo').click();
    await p.locator('.wardrobe-name input').fill('별빛');
    await shot('entry');
    {
      await p.getByRole('button', { name: '캐릭터 선택 고양이' }).click();
      await p.waitForTimeout(440);
      await shot('cat');
      await p.getByRole('button', { name: '오른쪽으로 돌려 보기' }).click();
      await p.waitForTimeout(500);
      await shot('cat-side');
      await p.getByRole('button', { name: '캐릭터 선택 남자' }).click();
    }
    const start = Date.now();
    await p.locator('.wardrobe-submit').click();
    await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
    const wait = Date.now() - start;
    await p.waitForTimeout(1500);
    await shot('world');
    const result = await p.evaluate(
      () =>
        new Promise((done) => {
          let t0 = performance.now(),
            n = 0;
          function step(t) {
            n++;
            if (t - t0 > 5100) {
              const c = document.querySelector('#village-3d'),
                g = c.getContext('webgl2'),
                e = g?.getExtension('WEBGL_debug_renderer_info');
              done({
                renderWidth: c.width,
                fps: (n * 1000) / (t - t0),
                frames: n,
                elapsed: t - t0,
                gpu: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL),
                userAgent: navigator.userAgent,
              });
            } else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        }),
    );
    console.log(width, wait, result);
    await writeFile(
      out + '/bench' + width + '.json',
      JSON.stringify({ width, height, wait, ...result }, null, 2) + '\n',
    );
    await p.close();
  }
} finally {
  await b.close();
}
