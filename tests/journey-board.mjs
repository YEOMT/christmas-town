import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { rewardKind } from '../dist/journey-tiles.js';
import { upperFace } from '../dist/journey-art-dice.js';
for (let n = 1; n <= 6; n++) {
  assert.equal(upperFace(n), n);
  assert.equal(rewardKind(n, 0), 'gate');
  assert.equal(rewardKind(n, 6), 'gold');
  assert.deepEqual(
    new Set(Array.from({ length: 12 }, (_, i) => rewardKind(n, i))),
    new Set(['gate', 'star', 'gold', 'gift', 'bell']),
  );
  for (let j = 1; j < 6; j++) assert.notEqual(rewardKind(n, j), rewardKind(n, 12 - j));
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
  await mkdir('evidence/v4-polish', { recursive: true });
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
    await p.screenshot({ path: 'evidence/v4-polish/board-' + name + '.jpg', quality: 91 });
  };
  const draw = (data) => p.evaluate((data) => window.render(data), data);
  const paths = {
    t0: { die: 2 },
    t1: { die: 1 },
    t2: { die: 6, node: 6, reward: 20 },
    t3: { die: 3 },
  };
  await snap('opening', 860);
  await draw({ paths, focus: 't0' });
  await snap('rolling', 480);
  await snap('choices', 2200);
  assert.equal(await p.locator('.journey-pick').count(), 2);
  await p.locator('.journey-pick').first().tap();
  assert.equal(await p.evaluate(() => window.chosen), 2);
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
  assert.equal(await p.locator('.journey-pick').count(), 2);
  await p.locator('.journey-pick').last().tap();
  assert.equal(await p.evaluate(() => window.chosen), 10);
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
      for (const die of [1, 2, 3, 4, 5]) {
        await draw({
          round,
          paths: { ...paths, t0: { die } },
          focus: 't0',
          viewerTeam: 't0',
          reduced: true,
        });
        const layout = await p.evaluate(() => {
          const w = window.innerWidth,
            h = window.innerHeight;
          const canvas = document.querySelector('canvas');
          const pick = [...document.querySelectorAll('.journey-pick')];
          const signs = pick.map((b) => b.firstElementChild.getBoundingClientRect());
          return {
            sharp: canvas.width >= w && canvas.height >= h,
            count: pick.length,
            visible: signs.every((r) => r.left >= 0 && r.right <= w && r.bottom <= h && r.top >= 0),
            separate: signs[0].right < signs[1].left,
            large: pick.every((b) => b.offsetWidth >= 44 && b.offsetHeight >= 44),
          };
        });
        assert.deepEqual(
          layout,
          { sharp: true, count: 2, visible: true, separate: true, large: true },
          [width, height, round, die].join('/'),
        );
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
    'PASS six stored die faces, all routes, 9 illustrations, host and phone choices, teardown',
  );
} finally {
  await b.close();
}
