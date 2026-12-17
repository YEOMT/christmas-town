import { chromium } from 'playwright';
import { BUILD_ID } from '../dist/firebase-config.js';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  offline: true,
});
const errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.setDefaultTimeout(8500);
await mkdir('evidence/world', { recursive: true });
const shot = async (name) => {
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'evidence/world/' + name + '.jpg', quality: 90 });
};
const tap = async (s) => p.locator(s).tap();
const drag = async (dx, dy = 0) => {
  await p.mouse.move(150, 310);
  await p.mouse.down();
  await p.mouse.move(150 + dx, 310 + dy, { steps: 4 });
  await p.mouse.up();
};
try {
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await tap('.event-solo');
  const tab = (n) => tap('#wardrobe-tab-' + n);
  const btn = (name) => p.getByRole('button', { name, exact: true }).tap();
  const selected = (s) =>
    p.getByRole('button', { name: s, exact: true }).getAttribute('aria-pressed');
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [390, 774],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    await tab(0);
    await btn('캐릭터 선택 남자');
    await tab(1);
    await btn('헤어스타일 빗어 넘긴 머리');
    await btn('머리색 포도빛');
    await btn('피부색 에스프레소');
    await shot('style' + width);
    for (const name of ['머리색 포도빛', '피부색 에스프레소'])
      assert.equal(await selected(name), 'true');
    const rect = await p.locator('.wardrobe-submit').boundingBox();
    assert.ok(rect.height >= 44 && rect.y + rect.height <= height);
  }
  await tab(2);
  await btn('안경 금빛 금속 테');
  await btn('눈 모양 웃는 눈');
  for (const i of [1, 2, 3]) {
    if (i > 1) {
      await tab(0);
      await btn('캐릭터 선택 ' + (i === 2 ? '토끼' : '로봇'));
    }
    await tab(5);
    await btn(i + '번 코디 저장');
  }
  await shot('slots');
  await btn('1번 코디 불러오기');
  await tap('.wardrobe-submit');
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  const look = () => p.evaluate(() => JSON.parse(localStorage.getItem('town-appearance')));
  const saved = await look();
  assert.equal(saved.hair, '#753c58');
  assert.equal(saved.skin, '#503731');
  assert.equal(saved.hat, 'santa');
  assert.equal(saved.frames, 'wire');
  assert.equal(saved.eyes, 'happy');
  await tap('#town-menu');
  await tap('#edit-avatar');
  await tab(5);
  await btn('2번 코디 불러오기');
  await tap('.wardrobe-edit');
  assert.deepEqual(await look(), saved);
  console.log('PASS small widths and last colors, 3 slots, hat, cancel');
  await tap('#town-menu');
  await btn('화면과 소리');
  for (const n of ['간편 지도', '움직임 줄이기', '큰 글씨']) await btn(n + ' · 꺼짐');
  await shot('accessibility');
  await tap('#dialog-x');
  await p.waitForSelector('#village[data-render="map"]');
  await shot('simple-map');
  await tap('#town-menu');
  await btn('화면과 소리');
  await btn('간편 지도 · 켜짐');
  await tap('#dialog-x');
  await p.waitForSelector('#village[data-render="3d"]');
  await tap('#travel-open');
  await btn('지도');
  await shot('atlas');
  await tap('#dialog-x');
  await tap('#daily');
  await tap('[data-note="cafe-book"]');
  await btn('이 쪽지 찾으러 가기');
  await tap('#near-action[data-id="note:cafe-book"]');
  await p.waitForSelector('.christmas-page', { timeout: 22000 });
  const verse = await p.locator('#dialog-body').innerText();
  assert.match(verse, /말씀이 육신이 되어/);
  assert.match(verse, /개역개정판 · 대한성서공회/);
  assert.doesNotMatch(verse, /함께 생각|내가 찾은 말씀|우리가 찾은 말씀/);
  await shot('solo-verse');
  await tap('#dialog-x');
  await tap('#travel-open');
  await btn('예배당');
  await p.waitForSelector('#stage.is-sanctuary');
  await tap('#travel-open');
  await btn('가까운 빈자리에 앉기');
  await p.waitForFunction(() => document.querySelector('#walk-stick').hidden, null, {
    timeout: 16000,
  });
  await tap('#camera-start');
  await tap('#pose-love');
  assert.ok(await p.locator('.camera-tool').isHidden());
  await shot('photo');
  await tap('#camera-end');
  await tap('#travel-open');
  assert.equal(await p.getByRole('button', { name: /내 자리/ }).count(), 1);
  assert.deepEqual(errors, []);
  console.log('PASS large text, simple map round trip, John first, chapel seating, photo');
} catch (e) {
  await shot('access-fail');
  throw e;
} finally {
  await b.close();
}
