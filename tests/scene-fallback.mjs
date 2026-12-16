import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

// Real taps on a small, deterministic adapter page. No room, remote origin or
// GPU is required; unlike scene-controller tests, pick() is the rendered view.
const b = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] });
try {
  const errors = [];
  const page = await b.newPage({
    viewport: { width: 390, height: 774 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const origin = 'http://127.0.0.1:3247/';
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(origin)) return route.abort();
    const path = new URL(url).pathname;
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `
      <!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <style>body {margin:0} canvas {position:absolute; inset:0; width:100%;height:100%;}</style>
      <canvas id="village-3d"></canvas><canvas id="village"></canvas><script type="module">
      import {createWorld} from './walk-world.js';
      import {spaces} from './scene-navigation.js';
      const canvas=document.querySelector('#village');
      window.actions=[];
      window.openArea=area=>{
        window.controller?.destroy();
        window.controller=createWorld(canvas,{
          onAction:g=>{window.near=g?.id;window.kind=g?.kind},
          profile:{id:'guest',name:'눈꽃별',species:'rabbit',hat:'santa'},
          onInteract:(kind,value)=>{if(kind!=='region')actions.push([kind,value]);},
        },area);
        controller.setPosition(spaces[area].start);
        controller.setPlayers([]);
      };
      openArea('plaza');
      </script>`,
      });
    const pathURL = new URL('../dist/' + path.slice(1), import.meta.url);
    if (!pathURL.href.startsWith(new URL('../dist/', import.meta.url).href)) return route.abort();
    return route.fulfill({ path: fileURLToPath(pathURL) });
  });
  await page.goto(origin);
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  assert.equal(await page.locator('#village').getAttribute('data-render'), 'map');
  async function shot(suffix) {
    if (process.env.TOWN_SHOTS)
      await page.screenshot({ path: process.env.TOWN_SHOTS + '/fallback-' + suffix + '.png' });
  }
  async function open(area) {
    await page.evaluate((area) => openArea(area), area);
    await page.waitForTimeout(400);
    assert.deepEqual(errors, []);
  }
  async function tap(x, y, kind) {
    const prev = await page.evaluate(() => actions.length);
    await page.touchscreen.tap(x, y);
    await page.waitForFunction((expected) => window.kind === expected, kind, { timeout: 10000 });
    assert.equal(await page.evaluate(() => actions.length), prev);
    await page.evaluate(() => controller.interact(window.near));
    await page.waitForFunction((n) => actions.length > n, prev, { timeout: 6000 });
    assert.equal(await page.evaluate(() => actions.at(-1)[0]), kind);
    assert.deepEqual(errors, []);
  }
  await shot('plaza-phone');
  await tap(50, 233, 'church');
  await open('plaza');
  await tap(311, 269, 'tree');
  await open('plaza');
  await tap(328, 589, 'gifts');
  await open('church');
  await shot('church-phone');
  await tap(25, 596, 'seat');
  await open('cafe');
  await shot('cafe-phone');
  await tap(357, 289, 'games');
  await page.setViewportSize({ width: 1300, height: 740 });
  for (const area of ['church', 'cafe', 'plaza']) {
    await open(area);
    await shot(area + '-desktop');
  }
  await tap(391, 113, 'church');
  await open('plaza');
  await tap(820, 322, 'tree');
  await open('plaza');
  await tap(1124, 421, 'gifts');
  await open('cafe');
  await tap(1014, 412, 'ribbon');
  assert.equal(await page.evaluate(() => actions.at(-1)[1].id), 'cafe-book');
  assert.deepEqual(errors, []);
  console.log('Canvas fallback passed 9 touch journeys across three rooms on desktop and mobile.');
} finally {
  await b.close();
}
