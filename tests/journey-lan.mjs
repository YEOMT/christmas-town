// Two independent Chrome contexts on one LAN server, no cloud account needed.
import { chromium } from 'playwright';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const directory = await mkdtemp(join(tmpdir(), 'town-hall-'));
const child = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, PORT: '0', TOWN_DATA_DIR: directory },
  windowsHide: true,
});
const out = process.env.JOURNEY_SHOTS || 'test-results/journey-lan';
await mkdir(out, { recursive: true });
const errors = [];
let b;
try {
  const [line] = await once(child.stdout, 'data');
  const home = 'http://127.0.0.1:' + /localhost:(\d+)/.exec(String(line))[1] + '/';
  b = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl', '--no-proxy-server'] });
  const page = async (width, height) => {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 760,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    p.on('dialog', (d) => d.accept());
    p.setDefaultTimeout(30000);
    return p;
  };
  const enter = async (p, name) => {
    await p.locator('.wardrobe-name input').fill(name);
    await p.locator('.wardrobe-submit').click();
    await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  };
  const doIt = (p, name) =>
    p
      .locator('[data-do="' + name + '"]')
      .first()
      .click();
  const phase = (p, name) => p.locator('dialog.jy[open][data-phase="' + name + '"]').waitFor();
  const snap = async (p, name) => {
    await p.waitForTimeout(280);
    await p.screenshot({ path: join(out, name + '.jpg'), quality: 91 });
    const view = await p.evaluate(() =>
      [...document.querySelectorAll('dialog.jy[open],.jy-panel,.jy-setup')].map((el) => [
        el.className,
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]),
    );
    console.log(name, view);
    for (const [, wide, high] of view) {
      assert.ok(wide <= 1);
      if (p.viewportSize().width > 949) assert.ok(high <= 4, 'Overflow at ' + name);
    }
  };
  const h = await page(1366, 768),
    g = await page(390, 844);
  await h.goto(home);
  await h.locator('[data-view=create]').click();
  await h.locator('#event-entry-value').fill('성탄 축제');
  await h.locator('.event-entry-form [type=submit]').click();
  await enter(h, '진행자');
  await g.goto(h.url());
  await enter(g, '은하별');
  const checkMenu = async (p, host = false) => {
    await p.locator('#town-menu').click();
    const menu = await p.locator('#town-dialog[open]').innerText();
    assert.doesNotMatch(menu, /성탄 여권|눈 던지기|행사 진행 연습/);
    assert.equal(menu.includes('언약의 여정'), host);
    assert.equal(menu.includes('진행자 메뉴'), host);
    await p.locator('#dialog-x').click();
  };
  await checkMenu(h, true);
  await checkMenu(g);
  await g.locator('#travel-open').tap();
  assert.doesNotMatch(await g.locator('#town-dialog[open]').innerText(), /언약의 여정/);
  await g.locator('#dialog-x').tap();
  await h.locator('#host-btn').click();
  await h.locator('#host-party').click();
  await phase(h, 'setup');
  await snap(h, 'pc-setup');
  await doIt(h, 'begin');
  await phase(h, 'lobby');
  await g.locator('#journey-invite').waitFor();
  assert.equal(await g.locator('dialog.jy[open]').count(), 0);
  await g.locator('#journey-invite').tap();
  await phase(g, 'lobby');
  await h.locator('[data-player]').first().waitFor({ state: 'attached' });
  await doIt(h, 'rename');
  await h.locator('[data-name="2"]').fill('푸른별');
  await doIt(h, 'saveNames');
  await h.locator('.jy-seats .jy-team').filter({ hasText: '푸른별' }).waitFor();
  await h.locator('[data-player]').first().selectOption('t2');
  await h.reload();
  await phase(h, 'lobby');
  await h.locator('[data-player]').first().waitFor({ state: 'attached' });
  assert.equal(await h.locator('[data-player]').first().inputValue(), 't2');
  await snap(h, 'pc-lobby');
  await snap(g, 'phone-lobby');
  await doIt(h, 'next');
  await phase(g, 'prologue');
  await snap(h, 'pc-prologue');
  await snap(g, 'phone-prologue');
  await doIt(h, 'next');
  await phase(g, 'verse');
  await doIt(h, 'next');
  await phase(g, 'quiz');
  await snap(g, 'phone-quiz');
  await snap(h, 'pc-quiz');
  assert.equal(await h.locator('button[data-do^=answer-]').count(), 0);
  await doIt(g, 'answer-0');
  await h.getByText('1 / 1명 응답', { exact: false }).first().waitFor();
  await doIt(h, 'next');
  await phase(g, 'reveal');
  await snap(h, 'pc-reveal');
  await doIt(h, 'next');
  await phase(g, 'quiz');
  await doIt(g, 'answer-1');
  await doIt(h, 'next');
  await phase(g, 'reveal');
  await doIt(h, 'next');
  for (const i of [2, 1]) {
    await phase(g, 'quiz');
    await doIt(g, 'answer-' + i);
    await doIt(h, 'next');
    await phase(g, 'reveal');
    await doIt(h, 'next');
  }
  await phase(g, 'board');
  await g.locator('.jy-hud').filter({ hasText: '푸른별' }).waitFor();
  {
    await doIt(g, 'roll');
    await g.locator('.jy-num').waitFor();
    if (await g.locator('[data-do^=path-]').count())
      await g.locator('[data-do^=path-]').first().click();
    await g
      .locator('[data-do=box-0], .jy-teamline strong:text("★"),.jy-teamline strong:text("지름길")')
      .first()
      .waitFor();
    if (await g.locator('[data-do=box-0]').count()) await doIt(g, 'box-0');
    await h
      .locator('.jy-teamline strong')
      .filter({ hasText: /★|지름길/ })
      .waitFor();
    await doIt(h, 'next');
  }
  await phase(g, 'ready');
  assert.equal(await g.locator('[data-do=practice],[data-do=ready]').count(), 0);
  await snap(h, 'pc-ready');
  await h.reload();
  await phase(h, 'ready');
  await h.getByRole('button', { name: '게임 시작', exact: true }).waitFor();
  await doIt(h, 'manage');
  await doIt(h, 'abort');
  await g.locator('dialog.jy[open]').waitFor({ state: 'hidden' });
  await g.locator('#journey-invite').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log(
    'PASS LAN host, participant, invitation, team, quiz, board, game ready, host reload and close.',
  );
} catch (e) {
  for (const c of b?.contexts() || [])
    for (const p of c.pages())
      console.error(
        p.url(),
        (
          await p
            .locator('body')
            .innerText({ timeout: 1000 })
            .catch(() => '')
        ).slice(-300),
      );
  throw e;
} finally {
  await b?.close();
  if (child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
  await rm(directory, { recursive: true, force: true });
}
