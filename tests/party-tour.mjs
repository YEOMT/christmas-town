import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { BUILD_ID } from '../dist/firebase-config.js';
import { sampleCSV } from '../dist/covenant-host.js';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({
  viewport: { width: 1366, height: 768 },
  offline: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
p.setDefaultTimeout(30000);
p.setDefaultNavigationTimeout(60000);
const errors = [];
p.on('pageerror', (e) => {
  console.error(e.message, e.stack?.slice(0, 200));
  errors.push(e.message);
});
p.on('dialog', (d) => d.accept());
const wait = (n) => p.waitForTimeout(n);
const tap = (sel) => p.locator(sel).first().tap();
const action = (a) => tap('[data-do="' + a + '"]');
const snap = () =>
  p.evaluate(() => JSON.parse(sessionStorage.getItem('christmas-town:journey404:preview')));
const phase = (f) =>
  p.waitForFunction(
    (f) =>
      JSON.parse(sessionStorage.getItem('christmas-town:journey404:preview'))?.state.phase === f,
    f,
  );
const shot = async (name) => {
  await wait(350);
  await p.screenshot({ path: 'test-results/407/' + name + '.jpg', quality: 87 });
};
const menu = async () => {
  await tap('#town-menu');
  await p.getByRole('button', { name: /언약의 여정/ }).tap();
};
const move = async (f) => {
  await action('next');
  await phase(f);
};
const space = () => p.keyboard.press('Space');
try {
  await mkdir('test-results/407', { recursive: true });
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await shot('welcome');
  await tap('.event-solo');
  await tap('.wardrobe-submit');
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  await menu();
  await shot('setup');
  await p
    .locator('#jy-upload')
    .setInputFiles({ name: 'sample.csv', mimeType: 'text/csv', buffer: Buffer.from(sampleCSV()) });
  await p.getByText(/가져온 20문제/).waitFor();
  await action('sample');
  await action('begin');
  await phase('prologue');
  await shot('prologue');
  await move('verse');
  for (let n = 1; n <= 6; n++) {
    console.log('round', n);
    if (n === 1) {
      await action('manage');
      await action('pause');
      await action('resume');
      await p.setViewportSize({ width: 360, height: 640 });
      await shot('reading-small');
    }
    if (n <= 5) {
      while ((await snap()).state.phase === 'verse') await action('next');
      await phase('quiz');
      for (let i = 0; i < 4; i++) {
        if (n === 1 && !i) await shot('quiz-small');
        await action('answer-0');
        await move('reveal');
        if (n === 1 && !i) await shot('reveal-small');
        if (n === 2 || (n === 5 && i > 0)) {
          await move('verse');
          assert.equal((await snap()).state.sceneIndex, i + 1);
          if (n === 5 && i === 2) await shot('cross');
        }
        await move(i === 3 ? 'board' : 'quiz');
      }
      if (n === 1) await shot('board-solo');
      {
        await action((await snap()).state.teams[0].shortcutReady ? 'route-shortcut' : 'roll');
        for (let k = 0; k < 70; k++) {
          await wait(200);
          const path = (await snap()).state.paths.t0;
          if (path.reward != null) break;
          if (path.die && !path.node && (await p.locator('[data-do^=path-]').count()))
            await action('path-' + path.die);
          if (path.node && (await p.locator('[data-do=box-0]').count())) await action('box-0');
        }
        assert.ok(Number.isInteger((await snap()).state.paths.t0.reward));
        if (n === 1) {
          await p.setViewportSize({ width: 1366, height: 768 });
          await shot('board-after');
        }
        await move('ready');
      }
    }
    if (n === 1) await shot('ready-demo');
    if (n === 3) await p.setViewportSize({ width: 390, height: 844 });
    assert.equal(await p.locator('[data-do=practice],[data-do=ready]').count(), 0);
    await p.evaluate(() => {
      window.cues = [];
      const watch = (window.watch = new MutationObserver(() => {
        const counter = document.querySelector(
          'dialog[open]:not(.jy) .snow-count,dialog[open]:not(.jy) .arcade-count',
        );
        if (
          counter &&
          !counter.hidden &&
          /^[123]$/.test(counter.textContent) &&
          cues.at(-1) !== counter.textContent
        )
          cues.push(counter.textContent);
      }));
      watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await move('game');
    await wait(4450);
    const cues = await p.evaluate(() => {
      watch.disconnect();
      return window.cues;
    });
    console.log('playing', n, cues);
    assert.deepEqual(cues, ['3', '2', '1']);
    if (n === 4) {
      await tap('.ob-action');
      await wait(1950);
      await tap('.ob-action');
    } else if (n === 6) {
      await space();
      await wait(430);
      await space();
    } else if (n === 2) {
      for (let i = 0; i < 22; i++) {
        await wait(1320);
        await space();
      }
    } else if (n === 1) {
      await wait(1100);
      await space();
    } else if (n === 5) {
      await p.keyboard.down('ArrowRight');
      await wait(420);
      await p.keyboard.up('ArrowRight');
      await space();
    } else {
      for (let j = 0; j < 2; j++) {
        const aim = p.getByRole('button', { name: '회전 고정', exact: true });
        await p.waitForFunction(
          () =>
            ['회전 고정', '돌아가기'].includes(document.querySelector('.snow-tap')?.textContent),
          null,
          { timeout: 16000 },
        );
        if (!(await aim.count())) break;
        await wait(500);
        await tap('.snow-tap');
        await wait(530);
        await tap('.snow-tap');
        await wait(590);
        await tap('.snow-tap');
      }
    }
    await p.waitForFunction(
      () =>
        JSON.parse(sessionStorage.getItem('christmas-town:journey404:preview')).inputs.results
          ?.rehearsal,
      null,
      { timeout: 95000 },
    );
    console.log((await snap()).inputs.results.rehearsal);
    if (await p.locator('.snow-tap').count()) {
      await wait(750);
      await tap('.snow-tap');
    } else if (await p.locator('.ctg-close').count()) await tap('.ctg-close');
    else assert.equal((await snap()).inputs.results.rehearsal.status, 'miss');
    assert.equal((await snap()).state.phase, 'game', 'return tap must not advance the host stage');
    await move('result');
    if (n === 2) await shot('result');
    await move(n === 6 ? 'awards' : n === 5 ? 'ready' : 'verse');
  }
  await shot('awards');
  const s = (await snap()).state;
  assert.equal(s.ledger.length, 6);
  assert.equal(s.audit.length, 2);
  for (const type of ['csv', 'json']) {
    const file = p.waitForEvent('download');
    await action(type);
    const contents = await readFile(await (await file).path(), 'utf8');
    if (type === 'json') assert.deepEqual(JSON.parse(contents), s);
    else assert.ok(contents.includes(s.finalResults.people[0].name));
  }
  for (const step of ['verse', 'prayer', 'farewell']) {
    await move('epilogue');
    assert.equal((await snap()).state.closingStep, step);
    await shot('closing-' + step);
    assert.equal(await p.locator('.jy-hud,.jy-clock,.jy-prizes').count(), 0);
  }
  await action('next');
  await phase('closed');
  await p.locator('.jy').waitFor({ state: 'hidden' });
  await menu();
  await action('last');
  await action('individual');
  await shot('personal');
  await action('dismiss');
  assert.deepEqual(errors, []);
  console.log('PASS five chapters + bonus + finale rehearsal, downloads, return, archive');
} catch (e) {
  await p.screenshot({ path: 'test-results/v4failure.jpg' });
  console.error(
    (
      await p
        .locator('.jy')
        .innerText({ timeout: 1000 })
        .catch(() => '')
    ).slice(-300),
  );
  throw e;
} finally {
  await b.close();
}
