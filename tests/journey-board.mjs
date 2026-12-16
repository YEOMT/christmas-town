import { recordFrames } from './record-frames.mjs';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { rewardKind } from '../dist/journey-tiles.js';
import { upperFace } from '../dist/journey-art-dice.js';
for (let n = 1; n <= 6; n++) {
  assert.equal(upperFace(n), n);
  const tiles = Array.from({ length: 20 }, (_, i) => rewardKind(n, i));
  assert.equal(tiles[0], 'start');
  assert.equal(new Set(tiles).size, 12);
  assert.deepEqual(
    tiles.flatMap((t, i) => (t === 'shortcut' ? [i] : [])),
    [8],
  );
  assert.equal(tiles[14], 'gift');
  assert.deepEqual(
    tiles,
    Array.from({ length: 20 }, (_, i) => rewardKind(1, i)),
  );
}
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
try {
  const p = await b.newPage({ viewport: { width: 1024, height: 600 }, hasTouch: true });
  const errors = [];
  p.on('pageerror', (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  await p.route('https://local.test/**', async (r) => {
    const pathname = new URL(r.request().url()).pathname;
    if (pathname === '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/journey-board.css"><link rel="stylesheet" href="/journey.css"><body class="jy" style="margin:0"><div id="board" style="position:absolute;inset:0"></div></body></html>',
      });
    const body = await readFile(new URL('../dist' + pathname, import.meta.url));
    await r.fulfill({
      body,
      contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript',
    });
  });
  await p.goto('https://local.test/');
  await mkdir('test-results/403', { recursive: true });
  await p.evaluate(async () => {
    const { mountBoard } = await import('./journey-board.js');
    const { modelDefaults } = await import('./character-styles.js');
    window.ready = () => (window.travel = mountBoard(document.getElementById('board')));
    window.ready();
    const teams = ['cat', 'robot', 'rabbit', 'human'].map((species, i) => ({
      id: 't' + i,
      look: { ...modelDefaults[species], species },
      name: ['호랑가시', '솔방울', '눈꽃', '금빛별'][i],
      color: ['#ea6560', '#46b492', '#6796eb', '#e2a535'][i],
    }));
    window.render = (data = {}) =>
      window.travel.update({
        round: 1,
        teams,
        paths: {},
        focus: '',
        scene: 'board',
        onChoose: (n) => (window.chosen = n),
        ...data,
      });
    window.render();
  });
  const sleep = (ms) => p.waitForTimeout(ms);
  const snap = async (name, delay = 80) => {
    await sleep(delay);
    await p.screenshot({ path: 'test-results/403/board-' + name + '.jpg', quality: 91 });
  };
  const draw = (data) => p.evaluate((data) => window.render(data), data);
  const paths = {
    t0: { from: 18, die: 4, node: 2, steps: 4, reward: 30 },
    t1: { from: 3, die: 1, node: 4, steps: 1, reward: 0 },
    t2: { from: 6, die: 1, node: 7, steps: 1, reward: 10 },
    t3: { from: 10, die: 3, node: 13, steps: 3, reward: 5 },
  };
  await snap('opening', 860);
  await draw({ paths, focus: 't0' });
  await snap('rolling', 480);
  await snap('choices', 2200);
  for (const [width, height] of [
    [320, 234],
    [1024, 600],
  ]) {
    await p.setViewportSize({ width, height });
    await draw({
      paths: {
        ...paths,
        t2: { from: 7, die: 1, node: 8, steps: 1, granted: true, reward: 0, rollId: 'gate' },
      },
      reduced: true,
    });
    assert.match(
      await p.locator('canvas').first().getAttribute('aria-label'),
      /다음 턴 지름길 선택 가능/,
    );
    await snap('gate-' + width);
  }
  await p.evaluate(() => {
    const source = document.querySelector('canvas');
    const copy = document.createElement('canvas');
    copy.width = 768;
    copy.height = 450;
    const g = copy.getContext('2d', { alpha: false });
    const frames = [];
    const handle = setInterval(() => {
      g.drawImage(source, 0, 0, copy.width, copy.height);
      frames.push({
        at: performance.now() / 1000,
        data: copy.toDataURL('image/jpeg', 0.93).split(',')[1],
      });
    }, 40);
    window.finishClip = () => {
      clearInterval(handle);
      return frames;
    };
  });
  await draw({
    paths: {
      ...paths,
      t0: {
        from: 8,
        die: 2,
        node: 15,
        rollId: 'bridge',
        shortcutUsed: true,
        travelTrace: [8, 14, 15],
        steps: 2,
      },
    },
    focus: 't0',
  });
  await snap('bridge', 1370);
  await snap('bridge-arrival', 1200);
  const frames = await p.evaluate(() => window.finishClip());
  assert.ok(frames.length > 15);
  const video = await recordFrames(p, frames, 768, 450);
  console.log('bridge clip bytes', video.length);
  assert.ok(video.length > 8000);
  await writeFile('test-results/403/bridge.webm', video);
  assert.equal(await p.locator('.journey-zoom').count(), 1);
  for (let i = 1; i <= 6; i++) {
    const paths = {
      t0: { die: 2, node: 2 },
      t1: { die: 1, node: 11 },
      t2: { die: 6, node: 6 },
      t3: { die: 4, node: 8 },
    };
    await draw({ round: i, paths, reduced: true });
    if (i === 2) await snap('kingdom');
    if (i === 5) await snap('bethlehem');
    if (i === 6) await snap('dawn');
  }
  await p.setViewportSize({ width: 360, height: 360 });
  await draw({ round: 3, paths, focus: 't0', reduced: true });
  await snap('phone');
  await p.locator('.journey-zoom').tap();
  await snap('zoom');
  assert.equal(await p.locator('.journey-zoom').getAttribute('aria-pressed'), 'true');
  await p.locator('.journey-zoom').tap();
  await draw({
    round: 4,
    paths: Object.fromEntries([0, 1, 2, 3].map((i) => ['t' + i, { die: 6, node: 6, reward: 20 }])),
    reduced: true,
  });
  await snap('group');
  // Actual host and participant panel sizes, including a narrow viewport
  // and high-resolution display at 100% desktop zoom.
  for (const [width, height] of [
    [320, 234],
    [360, 260],
    [390, 324],
    [850, 560],
    [1220, 832],
    [1920, 820],
  ]) {
    await p.setViewportSize({ width, height });
    for (let round = 1; round <= 6; round++) {
      for (const die of [1, 2, 3, 4, 5, 6]) {
        await draw({
          round,
          paths: { ...paths, t0: { from: 19, die, node: (19 + die) % 20, steps: die } },
          focus: 't0',
          viewerTeam: 't0',
          reduced: true,
        });
        const valid = await p.evaluate(async (die) => {
          const { circuit, route } = await import('./journey-board.js');
          const b = document.querySelector('.journey-zoom').getBoundingClientRect(),
            c = document.querySelector('canvas');
          const w = Math.min(innerWidth, innerHeight * 2.2),
            h = Math.min(innerHeight, innerWidth * 1.025),
            k = Math.min(w / 725, h / 508);
          return (
            circuit.length === 20 &&
            route(19, die).at(-1) === (19 + die) % 20 &&
            route(19, die)[1] === 0 &&
            circuit.every(([x, y], i) =>
              circuit.every(
                ([a, b], j) =>
                  i === j || Math.hypot(((x - a) * w) / 100 / 56, ((y - b) * h) / 100 / 42) > k,
              ),
            ) &&
            c.width >= innerWidth &&
            c.height >= innerHeight &&
            b.width >= 44 &&
            b.height >= 44 &&
            b.right <= innerWidth
          );
        }, die);
        assert.ok(valid, [width, height, round, die].join('/'));
        if (round === 3 && die === 1 && width === 320) await snap('small');
        if (round === 2 && die === 3 && width === 1220) await snap('projector');
      }
    }
  }
  await p.setViewportSize({ width: 455, height: 566 });
  for (let i = 0; i < 9; i++) {
    await draw({ round: Math.min(6, Math.max(1, i)), scene: 'verse', verseIndex: i });
    assert.equal(await p.locator('.journey-pick').count(), 0);
    if (i === 5) await snap('courtyard');
    if (i === 6) await snap('manger');
    if (i === 8) await snap('ending');
  }
  await p.setViewportSize({ width: 390, height: 184 });
  await draw({ scene: 'verse', verseIndex: 2 });
  await snap('reading-phone');
  await p.evaluate(() => {
    for (let i = 0; i < 10; i++) {
      window.travel.destroy();
      window.ready();
      window.render();
    }
    window.travel.destroy();
  });
  assert.equal(await p.locator('canvas').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS six stored die faces, 216 circuits, 9 illustrations, host and phone zoom, teardown',
  );
} finally {
  await b.close();
}
